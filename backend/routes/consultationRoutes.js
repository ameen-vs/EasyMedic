// Routes de gestion des consultations médicales et des ordonnances imprimables
import express from 'express';
import poolConnexions from '../config/db.js';
import { verifierToken, autoriserRoles } from '../middleware/authMiddleware.js';

const routeur = express.Router();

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
 * Analyse une chaîne JSON de prescription en tableau d'objets structuré.
 */
const analyserPrescription = (valeurPrescription) => {
  if (!valeurPrescription) return [];
  if (Array.isArray(valeurPrescription)) return valeurPrescription;

  try {
    const resultat = JSON.parse(valeurPrescription);
    return Array.isArray(resultat) ? resultat : [];
  } catch {
    return [];
  }
};

/**
 * Nettoie et normalise la liste des médicaments reçue depuis le formulaire.
 */
const normaliserMedicaments = (medicamentsBruts) => {
  if (!Array.isArray(medicamentsBruts)) return [];

  return medicamentsBruts
    .map((ligne) => ({
      medicament: typeof ligne?.medicament === 'string' ? ligne.medicament.trim() : '',
      posologie: typeof ligne?.posologie === 'string' ? ligne.posologie.trim() : '',
      frequence: typeof ligne?.frequence === 'string' ? ligne.frequence.trim() : '',
      duree: typeof ligne?.duree === 'string' ? ligne.duree.trim() : '',
    }))
    .filter((ligne) => ligne.medicament !== '');
};

/**
 * POST /api/consultations
 * Enregistre une consultation médicale et clôture le rendez-vous associé dans une transaction atomique
 * Protégé : MEDECIN, ADMIN
 */
routeur.post(
  '/',
  verifierToken,
  autoriserRoles('MEDECIN', 'ADMIN'),
  async (requete, reponse) => {
    const {
      rendez_vous_id,
      diagnostic,
      observations,
      medicaments,
      recommandations,
    } = requete.body || {};

    const identifiantRdv = parseInt(rendez_vous_id, 10);
    if (Number.isNaN(identifiantRdv) || identifiantRdv <= 0) {
      return reponse.status(400).json({
        message: 'Veuillez sélectionner un rendez-vous valide.',
      });
    }

    const diagnosticNettoye = typeof diagnostic === 'string' ? diagnostic.trim() : '';
    if (!diagnosticNettoye) {
      return reponse.status(400).json({
        message: 'Le diagnostic médical est obligatoire.',
      });
    }

    const observationsNettoyees =
      typeof observations === 'string' && observations.trim() !== ''
        ? observations.trim()
        : null;
    const recommandationsNettoyees =
      typeof recommandations === 'string' && recommandations.trim() !== ''
        ? recommandations.trim()
        : null;

    const listeMedicaments = normaliserMedicaments(medicaments);
    const prescriptionJson = JSON.stringify(listeMedicaments);

    let connexion;
    try {
      connexion = await poolConnexions.getConnection();
      await connexion.beginTransaction();

      // 1. Vérifier l'existence du rendez-vous, son statut et sa propriété
      const [lignesRdv] = await connexion.query(
        `SELECT
           r.id,
           r.patient_id,
           r.medecin_id,
           r.statut,
           m.utilisateur_id AS medecin_utilisateur_id
         FROM rendez_vous r
         INNER JOIN medecins m ON r.medecin_id = m.id
         WHERE r.id = ?
         FOR UPDATE`,
        [identifiantRdv]
      );

      if (lignesRdv.length === 0) {
        await connexion.rollback();
        return reponse.status(404).json({
          message: 'Rendez-vous introuvable.',
        });
      }

      const rdv = lignesRdv[0];

      if (rdv.statut === 'ANNULE') {
        await connexion.rollback();
        return reponse.status(400).json({
          message: "Impossible d'enregistrer une consultation pour un rendez-vous annulé.",
        });
      }

      if (
        requete.utilisateur.role === 'MEDECIN' &&
        rdv.medecin_utilisateur_id !== requete.utilisateur.id
      ) {
        await connexion.rollback();
        return reponse.status(403).json({
          message: 'Accès refusé : ce rendez-vous ne vous est pas attribué.',
        });
      }

      // 2. Vérifier l'unicité de la consultation pour ce rendez-vous
      const [consultationsExistantes] = await connexion.query(
        'SELECT id FROM consultations WHERE rendez_vous_id = ? LIMIT 1',
        [identifiantRdv]
      );

      if (consultationsExistantes.length > 0) {
        await connexion.rollback();
        return reponse.status(409).json({
          message: 'Une consultation a déjà été enregistrée pour ce rendez-vous.',
        });
      }

      // 3. Insérer la consultation
      const [resultatInsertion] = await connexion.query(
        `INSERT INTO consultations (
          rendez_vous_id,
          medecin_id,
          patient_id,
          diagnostic,
          observations,
          prescription,
          recommandations
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          identifiantRdv,
          rdv.medecin_id,
          rdv.patient_id,
          diagnosticNettoye,
          observationsNettoyees,
          prescriptionJson,
          recommandationsNettoyees,
        ]
      );

      // 4. Clôturer automatiquement le rendez-vous
      await connexion.query(
        "UPDATE rendez_vous SET statut = 'TERMINE' WHERE id = ?",
        [identifiantRdv]
      );

      // 5. Valider la transaction
      await connexion.commit();

      return reponse.status(201).json({
        message: 'Consultation enregistrée et rendez-vous clôturé avec succès.',
        consultation_id: resultatInsertion.insertId,
      });
    } catch (erreur) {
      if (connexion) {
        await connexion.rollback();
      }
      return reponse.status(500).json({
        message: "Erreur lors de l'enregistrement de la consultation.",
        erreur: erreur.message,
      });
    } finally {
      if (connexion) {
        connexion.release();
      }
    }
  }
);

/**
 * GET /api/consultations
 * Renvoie la liste des consultations enrichies filtrée selon le rôle de l'utilisateur
 * Protégé : PATIENT, MEDECIN, SECRETAIRE, ADMIN
 */
routeur.get(
  '/',
  verifierToken,
  autoriserRoles('PATIENT', 'MEDECIN', 'SECRETAIRE', 'ADMIN'),
  async (requete, reponse) => {
    try {
      const conditions = [];
      const parametres = [];

      if (requete.utilisateur.role === 'PATIENT') {
        conditions.push('p.utilisateur_id = ?');
        parametres.push(requete.utilisateur.id);
      } else if (requete.utilisateur.role === 'MEDECIN') {
        conditions.push('m.utilisateur_id = ?');
        parametres.push(requete.utilisateur.id);
      }

      const avecGroupeSanguin = await verifierColonneGroupeSanguin();
      const champGroupeSanguin = avecGroupeSanguin
        ? 'p.groupe_sanguin AS patient_groupe_sanguin,'
        : '';

      let requeteSql = `
        SELECT
          c.id,
          c.rendez_vous_id,
          c.medecin_id,
          c.patient_id,
          c.date_consultation,
          c.diagnostic,
          c.observations,
          c.prescription,
          c.recommandations,
          DATE_FORMAT(r.date_heure_debut, '%Y-%m-%d') AS date_rdv,
          TIME_FORMAT(r.date_heure_debut, '%H:%i') AS heure_debut,
          r.motif AS rdv_motif,
          p.nom AS patient_nom,
          p.prenom AS patient_prenom,
          p.numero_dossier AS patient_numero_dossier,
          ${champGroupeSanguin}
          p.allergies AS patient_allergies,
          m.nom AS medecin_nom,
          m.prenom AS medecin_prenom,
          m.specialite AS medecin_specialite,
          m.numero_ordre AS medecin_numero_ordre
        FROM consultations c
        INNER JOIN rendez_vous r ON c.rendez_vous_id = r.id
        INNER JOIN patients p ON c.patient_id = p.id
        INNER JOIN medecins m ON c.medecin_id = m.id
      `;

      if (conditions.length > 0) {
        requeteSql += ` WHERE ${conditions.join(' AND ')}`;
      }

      requeteSql += ' ORDER BY c.date_consultation DESC, c.id DESC';

      const [lignes] = await poolConnexions.query(requeteSql, parametres);

      const consultations = lignes.map((ligne) => ({
        ...ligne,
        prescription: analyserPrescription(ligne.prescription),
      }));

      return reponse.status(200).json({
        succes: true,
        nombre: consultations.length,
        consultations,
      });
    } catch (erreur) {
      return reponse.status(500).json({
        message: 'Erreur lors de la récupération des consultations.',
        erreur: erreur.message,
      });
    }
  }
);

/**
 * GET /api/consultations/:id
 * Récupère les détails complets d'une consultation et son ordonnance structurée
 * Protégé : PATIENT, MEDECIN, SECRETAIRE, ADMIN
 */
routeur.get(
  '/:id',
  verifierToken,
  autoriserRoles('PATIENT', 'MEDECIN', 'SECRETAIRE', 'ADMIN'),
  async (requete, reponse) => {
    try {
      const identifiantConsultation = parseInt(requete.params.id, 10);
      if (Number.isNaN(identifiantConsultation) || identifiantConsultation <= 0) {
        return reponse.status(400).json({
          message: "L'identifiant de la consultation est invalide.",
        });
      }

      const avecGroupeSanguin = await verifierColonneGroupeSanguin();
      const champGroupeSanguin = avecGroupeSanguin
        ? 'p.groupe_sanguin AS patient_groupe_sanguin,'
        : '';

      const [lignes] = await poolConnexions.query(
        `SELECT
          c.id,
          c.rendez_vous_id,
          c.medecin_id,
          c.patient_id,
          c.date_consultation,
          c.diagnostic,
          c.observations,
          c.prescription,
          c.recommandations,
          DATE_FORMAT(r.date_heure_debut, '%Y-%m-%d') AS date_rdv,
          TIME_FORMAT(r.date_heure_debut, '%H:%i') AS heure_debut,
          r.motif AS rdv_motif,
          p.utilisateur_id AS patient_utilisateur_id,
          p.nom AS patient_nom,
          p.prenom AS patient_prenom,
          p.date_naissance AS patient_date_naissance,
          p.numero_dossier AS patient_numero_dossier,
          ${champGroupeSanguin}
          p.allergies AS patient_allergies,
          up.telephone AS patient_telephone,
          m.utilisateur_id AS medecin_utilisateur_id,
          m.nom AS medecin_nom,
          m.prenom AS medecin_prenom,
          m.specialite AS medecin_specialite,
          m.numero_ordre AS medecin_numero_ordre,
          um.telephone AS medecin_telephone,
          um.email AS medecin_email
        FROM consultations c
        INNER JOIN rendez_vous r ON c.rendez_vous_id = r.id
        INNER JOIN patients p ON c.patient_id = p.id
        INNER JOIN utilisateurs up ON p.utilisateur_id = up.id
        INNER JOIN medecins m ON c.medecin_id = m.id
        INNER JOIN utilisateurs um ON m.utilisateur_id = um.id
        WHERE c.id = ?`,
        [identifiantConsultation]
      );

      if (lignes.length === 0) {
        return reponse.status(404).json({
          message: 'Consultation ou ordonnance introuvable.',
        });
      }

      const consultation = lignes[0];

      // Vérification stricte des droits d'accès
      if (
        requete.utilisateur.role === 'PATIENT' &&
        consultation.patient_utilisateur_id !== requete.utilisateur.id
      ) {
        return reponse.status(403).json({
          message: 'Accès refusé : vous ne pouvez consulter que vos propres ordonnances.',
        });
      }

      if (
        requete.utilisateur.role === 'MEDECIN' &&
        consultation.medecin_utilisateur_id !== requete.utilisateur.id
      ) {
        return reponse.status(403).json({
          message: 'Accès refusé : vous ne pouvez consulter que vos propres consultations.',
        });
      }

      return reponse.status(200).json({
        succes: true,
        consultation: {
          ...consultation,
          prescription: analyserPrescription(consultation.prescription),
        },
      });
    } catch (erreur) {
      return reponse.status(500).json({
        message: "Erreur lors de la récupération de l'ordonnance.",
        erreur: erreur.message,
      });
    }
  }
);

export default routeur;
