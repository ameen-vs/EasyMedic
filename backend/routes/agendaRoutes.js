// Routes du tableau de bord du cabinet, de l'agenda quotidien et de la file d'attente
import express from 'express';
import poolConnexions from '../config/db.js';
import { verifierToken, autoriserRoles } from '../middleware/authMiddleware.js';

const routeur = express.Router();

// Migration automatique au chargement du module pour garantir les statuts en cabinet
const initialiserColonneStatut = async () => {
  try {
    await poolConnexions.query(
      "ALTER TABLE rendez_vous MODIFY COLUMN statut ENUM('EN_ATTENTE','CONFIRME','EN_SALLE','EN_COURS','TERMINE','ANNULE') NOT NULL DEFAULT 'CONFIRME'"
    );
    await poolConnexions.query(
      "UPDATE rendez_vous SET statut = 'CONFIRME' WHERE statut = '' OR statut IS NULL"
    );
  } catch (erreur) {
    console.warn(
      'Avertissement : Initialisation de la colonne "rendez_vous.statut" impossible au chargement :',
      erreur.message
    );
  }
};

initialiserColonneStatut();

// Statuts autorisés lors de la mise à jour du parcours patient en cabinet
const STATUTS_AUTORISES = ['CONFIRME', 'EN_SALLE', 'EN_COURS', 'TERMINE', 'ANNULE'];

// Messages explicites en français associés à chaque transition de statut
const MESSAGES_STATUT = {
  CONFIRME: 'Statut mis à jour : rendez-vous confirmé.',
  EN_SALLE: "Statut mis à jour : patient installé en salle d'attente.",
  EN_COURS: 'Statut mis à jour : consultation en cours.',
  TERMINE: 'Statut mis à jour : consultation terminée.',
  ANNULE: 'Statut mis à jour : rendez-vous annulé.',
};

// Cache léger pour savoir si la colonne optionnelle groupe_sanguin existe dans patients
let colonneGroupeSanguinPresente = null;

/**
 * Vérifie une fois si la table `patients` possède la colonne `groupe_sanguin`.
 */
const verifierColonneGroupeSanguin = async () => {
  if (colonneGroupeSanguinPresente !== null) {
    return colonneGroupeSanguinPresente;
  }

  try {
    const [colonnes] = await poolConnexions.query(
      "SHOW COLUMNS FROM patients LIKE 'groupe_sanguin'"
    );
    colonneGroupeSanguinPresente = colonnes.length > 0;
  } catch {
    colonneGroupeSanguinPresente = false;
  }

  return colonneGroupeSanguinPresente;
};

/**
 * Retourne la date du jour au format AAAA-MM-JJ (heure locale).
 */
const obtenirDateDuJourIso = () => {
  const maintenant = new Date();
  const annee = maintenant.getFullYear();
  const mois = String(maintenant.getMonth() + 1).padStart(2, '0');
  const jour = String(maintenant.getDate()).padStart(2, '0');
  return `${annee}-${mois}-${jour}`;
};

/**
 * Valide une date au format AAAA-MM-JJ et vérifie son existence calendaire.
 */
const validerDateIso = (chaineDate) => {
  if (typeof chaineDate !== 'string') return false;
  const correspondance = chaineDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!correspondance) return false;

  const annee = parseInt(correspondance[1], 10);
  const mois = parseInt(correspondance[2], 10);
  const jour = parseInt(correspondance[3], 10);

  const objetDate = new Date(annee, mois - 1, jour);
  return (
    objetDate.getFullYear() === annee &&
    objetDate.getMonth() === mois - 1 &&
    objetDate.getDate() === jour
  );
};

// Protection globale de toutes les routes de l'agenda
routeur.use(verifierToken, autoriserRoles('MEDECIN', 'SECRETAIRE', 'ADMIN'));

/**
 * GET /api/agenda
 * Récupère l'agenda quotidien du cabinet (ou d'un praticien) ainsi que les statistiques du jour
 * Paramètres optionnels : ?date=AAAA-MM-JJ&medecin_id=...
 */
routeur.get('/', async (requete, reponse) => {
  try {
    const dateDemandee =
      typeof requete.query.date === 'string' && requete.query.date.trim() !== ''
        ? requete.query.date.trim()
        : obtenirDateDuJourIso();

    if (!validerDateIso(dateDemandee)) {
      return reponse.status(400).json({
        message: 'Le format de la date est invalide. Utilisez le format AAAA-MM-JJ.',
      });
    }

    const conditions = ['DATE(r.date_heure_debut) = ?'];
    const parametres = [dateDemandee];

    // Filtrage strict par rôle
    if (requete.utilisateur.role === 'MEDECIN') {
      conditions.push('m.utilisateur_id = ?');
      parametres.push(requete.utilisateur.id);
    } else if (
      requete.query.medecin_id !== undefined &&
      String(requete.query.medecin_id).trim() !== ''
    ) {
      const identifiantMedecin = parseInt(requete.query.medecin_id, 10);
      if (Number.isNaN(identifiantMedecin) || identifiantMedecin <= 0) {
        return reponse.status(400).json({
          message: "L'identifiant du médecin fourni est invalide.",
        });
      }
      conditions.push('r.medecin_id = ?');
      parametres.push(identifiantMedecin);
    }

    const avecGroupeSanguin = await verifierColonneGroupeSanguin();
    const champGroupeSanguin = avecGroupeSanguin
      ? 'p.groupe_sanguin AS patient_groupe_sanguin,'
      : '';

    const requeteSql = `
      SELECT
        r.id,
        r.patient_id,
        r.medecin_id,
        DATE_FORMAT(r.date_heure_debut, '%Y-%m-%d') AS date_rdv,
        TIME_FORMAT(r.date_heure_debut, '%H:%i') AS heure_debut,
        TIME_FORMAT(r.date_heure_fin, '%H:%i') AS heure_fin,
        r.motif,
        r.statut,
        p.nom AS patient_nom,
        p.prenom AS patient_prenom,
        up.telephone AS patient_telephone,
        p.numero_dossier AS patient_numero_dossier,
        ${champGroupeSanguin}
        p.allergies AS patient_allergies,
        m.nom AS medecin_nom,
        m.prenom AS medecin_prenom,
        m.specialite AS medecin_specialite,
        m.tarif AS tarif_dh
      FROM rendez_vous r
      INNER JOIN patients p ON r.patient_id = p.id
      INNER JOIN utilisateurs up ON p.utilisateur_id = up.id
      INNER JOIN medecins m ON r.medecin_id = m.id
      WHERE ${conditions.join(' AND ')}
      ORDER BY TIME(r.date_heure_debut) ASC, r.id ASC
    `;

    const [rendezVous] = await poolConnexions.query(requeteSql, parametres);

    // Calcul des indicateurs synthétiques du jour
    const statistiques = {
      total: rendezVous.length,
      confirmes: 0,
      en_salle: 0,
      en_cours: 0,
      termines: 0,
      annules: 0,
    };

    for (const rdv of rendezVous) {
      switch (rdv.statut) {
        case 'CONFIRME':
        case 'EN_ATTENTE':
          statistiques.confirmes += 1;
          break;
        case 'EN_SALLE':
          statistiques.en_salle += 1;
          break;
        case 'EN_COURS':
          statistiques.en_cours += 1;
          break;
        case 'TERMINE':
          statistiques.termines += 1;
          break;
        case 'ANNULE':
          statistiques.annules += 1;
          break;
        default:
          break;
      }
    }

    return reponse.status(200).json({
      date: dateDemandee,
      statistiques,
      rendez_vous: rendezVous,
    });
  } catch (erreur) {
    return reponse.status(500).json({
      message: "Erreur lors du chargement de l'agenda du cabinet.",
      erreur: erreur.message,
    });
  }
});

/**
 * PATCH /api/agenda/:id/statut
 * Met à jour le statut d'un rendez-vous dans le parcours patient en cabinet
 */
routeur.patch('/:id/statut', async (requete, reponse) => {
  try {
    const identifiantRdv = parseInt(requete.params.id, 10);
    if (Number.isNaN(identifiantRdv) || identifiantRdv <= 0) {
      return reponse.status(400).json({
        message: "L'identifiant du rendez-vous est invalide.",
      });
    }

    const nouveauStatut =
      typeof requete.body?.statut === 'string'
        ? requete.body.statut.trim().toUpperCase()
        : '';

    if (!STATUTS_AUTORISES.includes(nouveauStatut)) {
      return reponse.status(400).json({
        message: `Statut non autorisé. Valeurs acceptées : ${STATUTS_AUTORISES.join(', ')}.`,
      });
    }

    const [lignesRdv] = await poolConnexions.query(
      `SELECT r.id, r.statut, m.utilisateur_id AS medecin_utilisateur_id
       FROM rendez_vous r
       INNER JOIN medecins m ON r.medecin_id = m.id
       WHERE r.id = ?`,
      [identifiantRdv]
    );

    if (lignesRdv.length === 0) {
      return reponse.status(404).json({
        message: 'Rendez-vous introuvable.',
      });
    }

    const rendezVousExistant = lignesRdv[0];

    // Un médecin ne peut modifier que ses propres rendez-vous
    if (
      requete.utilisateur.role === 'MEDECIN' &&
      rendezVousExistant.medecin_utilisateur_id !== requete.utilisateur.id
    ) {
      return reponse.status(403).json({
        message: 'Accès refusé : vous ne pouvez modifier que vos propres rendez-vous.',
      });
    }

    const [resultatMiseAJour] = await poolConnexions.query(
      'UPDATE rendez_vous SET statut = ? WHERE id = ?',
      [nouveauStatut, identifiantRdv]
    );

    if (!resultatMiseAJour || resultatMiseAJour.affectedRows === 0) {
      return reponse.status(404).json({
        message: 'Aucune ligne mise à jour : rendez-vous introuvable ou inchangé.',
      });
    }

    return reponse.status(200).json({
      succes: true,
      message: MESSAGES_STATUT[nouveauStatut] || 'Statut du rendez-vous mis à jour.',
      id: identifiantRdv,
      statut: nouveauStatut,
    });
  } catch (erreur) {
    return reponse.status(500).json({
      message: 'Erreur lors de la mise à jour du statut du rendez-vous.',
      erreur: erreur.message,
    });
  }
});

export default routeur;
