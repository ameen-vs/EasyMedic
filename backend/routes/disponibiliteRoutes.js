// Routes de gestion des disponibilités des médecins et calcul des créneaux libres
import express from 'express';
import poolConnexions from '../config/db.js';
import { verifierToken, autoriserRoles } from '../middleware/authMiddleware.js';

const routeur = express.Router();

/**
 * Vérifie au chargement que la colonne `description` existe dans la table `disponibilites`
 * et l'ajoute de manière sécurisée si elle est absente.
 */
const assurerColonneDescription = async () => {
  try {
    const [colonnes] = await poolConnexions.query(
      `SELECT COLUMN_NAME
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'disponibilites'
         AND COLUMN_NAME = 'description'`
    );
    if (colonnes.length === 0) {
      await poolConnexions.query(
        'ALTER TABLE disponibilites ADD COLUMN description VARCHAR(255) NULL'
      );
    }
  } catch (erreur) {
    console.warn(
      'Avertissement : Impossible de vérifier ou ajouter la colonne description dans disponibilites :',
      erreur.message
    );
  }
};

assurerColonneDescription();

// Correspondance des jours de la semaine (1=Lundi à 7=Dimanche)
const LIBELLES_JOURS = {
  1: 'Lundi',
  2: 'Mardi',
  3: 'Mercredi',
  4: 'Jeudi',
  5: 'Vendredi',
  6: 'Samedi',
  7: 'Dimanche',
};

/**
 * Convertit une heure au format HH:MM ou HH:MM:SS en minutes depuis minuit.
 * Retourne null si le format est invalide.
 */
const convertirHeureEnMinutes = (chaineHeure) => {
  if (typeof chaineHeure !== 'string') return null;
  const correspondance = chaineHeure.trim().match(/^(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!correspondance) return null;

  const heures = parseInt(correspondance[1], 10);
  const minutes = parseInt(correspondance[2], 10);
  const secondes = correspondance[3] ? parseInt(correspondance[3], 10) : 0;

  if (heures < 0 || heures > 23 || minutes < 0 || minutes > 59 || secondes < 0 || secondes > 59) {
    return null;
  }

  return heures * 60 + minutes;
};

/**
 * Formate un nombre de minutes depuis minuit en chaîne HH:MM.
 */
const formaterMinutesEnHeure = (totalMinutes) => {
  const heures = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const minutes = String(totalMinutes % 60).padStart(2, '0');
  return `${heures}:${minutes}`;
};

/**
 * Valide une date au format YYYY-MM-DD et vérifie son existence dans le calendrier.
 * Retourne un objet { annee, mois, jour } ou null si invalide.
 */
const analyserDateIso = (chaineDate) => {
  if (typeof chaineDate !== 'string') return null;
  const correspondance = chaineDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!correspondance) return null;

  const annee = parseInt(correspondance[1], 10);
  const mois = parseInt(correspondance[2], 10);
  const jour = parseInt(correspondance[3], 10);

  const objetDate = new Date(annee, mois - 1, jour);
  if (
    objetDate.getFullYear() !== annee ||
    objetDate.getMonth() !== mois - 1 ||
    objetDate.getDate() !== jour
  ) {
    return null;
  }

  return { annee, mois, jour, objetDate };
};

/**
 * Récupère l'identifiant du médecin associé à un utilisateur connecté.
 */
const obtenirMedecinIdParUtilisateur = async (utilisateurId) => {
  const [lignes] = await poolConnexions.query(
    'SELECT id FROM medecins WHERE utilisateur_id = ?',
    [utilisateurId]
  );
  return lignes.length > 0 ? lignes[0].id : null;
};

/**
 * GET /api/disponibilites/creneaux/:medecinId?date=YYYY-MM-DD
 * Moteur de calcul dynamique des créneaux libres d'un médecin pour une date donnée
 * Accès : Public ou authentifié
 */
routeur.get('/creneaux/:medecinId', async (requete, reponse) => {
  try {
    const identifiantMedecin = parseInt(requete.params.medecinId, 10);
    if (Number.isNaN(identifiantMedecin) || identifiantMedecin <= 0) {
      return reponse.status(400).json({
        message: 'L’identifiant du médecin fourni est invalide.',
      });
    }

    const chaineDate = requete.query.date ? String(requete.query.date).trim() : '';
    const dateAnalysee = analyserDateIso(chaineDate);
    if (!dateAnalysee) {
      return reponse.status(400).json({
        message: 'Veuillez fournir une date valide au format AAAA-MM-JJ.',
      });
    }

    // 1. Récupération de la durée de créneau du médecin
    const [medecins] = await poolConnexions.query(
      'SELECT id, duree_creneau_min FROM medecins WHERE id = ?',
      [identifiantMedecin]
    );

    if (medecins.length === 0) {
      return reponse.status(404).json({
        message: 'Médecin introuvable.',
      });
    }

    const dureeCreneauMin = medecins[0].duree_creneau_min || 30;

    // 2. Détermination du jour de la semaine (1=Lundi à 7=Dimanche)
    const jourJs = dateAnalysee.objetDate.getDay();
    const jourSemaine = jourJs === 0 ? 7 : jourJs;

    // 3. Récupération des plages OUVERT pour ce jour et des CONGE pour cette date
    const [plagesOuvertes] = await poolConnexions.query(
      `SELECT
        TIME_FORMAT(heure_debut, '%H:%i') AS heure_debut,
        TIME_FORMAT(heure_fin, '%H:%i') AS heure_fin
      FROM disponibilites
      WHERE medecin_id = ? AND type_flux = 'OUVERT' AND jour_semaine = ?
      ORDER BY heure_debut ASC`,
      [identifiantMedecin, jourSemaine]
    );

    const [plagesConge] = await poolConnexions.query(
      `SELECT
        TIME_FORMAT(heure_debut, '%H:%i') AS heure_debut,
        TIME_FORMAT(heure_fin, '%H:%i') AS heure_fin
      FROM disponibilites
      WHERE medecin_id = ? AND type_flux = 'CONGE' AND date_specifique = ?`,
      [identifiantMedecin, chaineDate]
    );

    // 4. Récupération des rendez-vous non annulés pour cette date
    const [rendezVousExistants] = await poolConnexions.query(
      `SELECT
        TIME_FORMAT(date_heure_debut, '%H:%i') AS heure_debut,
        TIME_FORMAT(date_heure_fin, '%H:%i') AS heure_fin
      FROM rendez_vous
      WHERE medecin_id = ?
        AND DATE(date_heure_debut) = ?
        AND statut != 'ANNULE'`,
      [identifiantMedecin, chaineDate]
    );

    // Conversion des indisponibilités et rendez-vous en intervalles en minutes
    const intervallesIndisponibles = [
      ...plagesConge.map((conge) => ({
        debut: convertirHeureEnMinutes(conge.heure_debut),
        fin: convertirHeureEnMinutes(conge.heure_fin),
      })),
      ...rendezVousExistants.map((rdv) => ({
        debut: convertirHeureEnMinutes(rdv.heure_debut),
        fin: convertirHeureEnMinutes(rdv.heure_fin),
      })),
    ].filter((intervalle) => intervalle.debut !== null && intervalle.fin !== null);

    // Vérification de la date du jour pour exclure les créneaux déjà passés
    const maintenant = new Date();
    const dateAujourdhui = `${maintenant.getFullYear()}-${String(maintenant.getMonth() + 1).padStart(2, '0')}-${String(maintenant.getDate()).padStart(2, '0')}`;
    const estAujourdhui = chaineDate === dateAujourdhui;
    const minutesActuelles = maintenant.getHours() * 60 + maintenant.getMinutes();

    // 5. Découpage des plages ouvertes en créneaux libres
    const creneauxLibres = [];

    for (const plage of plagesOuvertes) {
      const debutPlage = convertirHeureEnMinutes(plage.heure_debut);
      const finPlage = convertirHeureEnMinutes(plage.heure_fin);

      if (debutPlage === null || finPlage === null || debutPlage >= finPlage) {
        continue;
      }

      for (
        let debutCreneau = debutPlage;
        debutCreneau + dureeCreneauMin <= finPlage;
        debutCreneau += dureeCreneauMin
      ) {
        const finCreneau = debutCreneau + dureeCreneauMin;

        // Exclure si le créneau est déjà passé aujourd'hui
        if (estAujourdhui && debutCreneau <= minutesActuelles) {
          continue;
        }

        // Exclure si le créneau chevauche un congé ou un rendez-vous existant
        const enConflit = intervallesIndisponibles.some(
          (indispo) => debutCreneau < indispo.fin && finCreneau > indispo.debut
        );

        if (!enConflit) {
          creneauxLibres.push({
            heure_debut: formaterMinutesEnHeure(debutCreneau),
            heure_fin: formaterMinutesEnHeure(finCreneau),
          });
        }
      }
    }

    return reponse.status(200).json({
      date: chaineDate,
      medecin_id: identifiantMedecin,
      duree_creneau_min: dureeCreneauMin,
      creneaux: creneauxLibres,
    });
  } catch (erreur) {
    return reponse.status(500).json({
      message: 'Erreur lors du calcul des créneaux disponibles.',
      erreur: erreur.message,
    });
  }
});

/**
 * GET /api/disponibilites/medecin/:medecinId
 * Renvoie toutes les plages hebdomadaires récurrentes (OUVERT) et congés (CONGE) d'un médecin
 * Accès : Public ou authentifié
 */
routeur.get('/medecin/:medecinId', async (requete, reponse) => {
  try {
    const identifiantMedecin = parseInt(requete.params.medecinId, 10);
    if (Number.isNaN(identifiantMedecin) || identifiantMedecin <= 0) {
      return reponse.status(400).json({
        message: 'L’identifiant du médecin fourni est invalide.',
      });
    }

    const [medecins] = await poolConnexions.query(
      'SELECT id, nom, prenom, specialite, duree_creneau_min FROM medecins WHERE id = ?',
      [identifiantMedecin]
    );

    if (medecins.length === 0) {
      return reponse.status(404).json({
        message: 'Médecin introuvable.',
      });
    }

    const [disponibilites] = await poolConnexions.query(
      `SELECT
        id,
        medecin_id,
        jour_semaine,
        DATE_FORMAT(date_specifique, '%Y-%m-%d') AS date_specifique,
        TIME_FORMAT(heure_debut, '%H:%i') AS heure_debut,
        TIME_FORMAT(heure_fin, '%H:%i') AS heure_fin,
        type_flux,
        description
      FROM disponibilites
      WHERE medecin_id = ?
      ORDER BY
        CASE WHEN type_flux = 'OUVERT' THEN 0 ELSE 1 END ASC,
        jour_semaine ASC,
        date_specifique ASC,
        heure_debut ASC`,
      [identifiantMedecin]
    );

    const horairesHebdomadaires = disponibilites.filter((item) => item.type_flux === 'OUVERT');
    const conges = disponibilites.filter((item) => item.type_flux === 'CONGE');

    return reponse.status(200).json({
      succes: true,
      medecin: medecins[0],
      disponibilites,
      horaires_hebdomadaires: horairesHebdomadaires,
      conges,
    });
  } catch (erreur) {
    return reponse.status(500).json({
      message: 'Erreur lors de la récupération des disponibilités du médecin.',
      erreur: erreur.message,
    });
  }
});

/**
 * POST /api/disponibilites
 * Enregistre une plage récurrente (OUVERT) ou une indisponibilité ponctuelle (CONGE)
 * Protégé : MEDECIN, SECRETAIRE, ADMIN
 */
routeur.post(
  '/',
  verifierToken,
  autoriserRoles('MEDECIN', 'SECRETAIRE', 'ADMIN'),
  async (requete, reponse) => {
    try {
      let identifiantMedecin;

      if (requete.utilisateur.role === 'MEDECIN') {
        identifiantMedecin = await obtenirMedecinIdParUtilisateur(requete.utilisateur.id);
        if (!identifiantMedecin) {
          return reponse.status(404).json({
            message: 'Profil médecin introuvable pour ce compte utilisateur.',
          });
        }
      } else {
        identifiantMedecin = parseInt(requete.body.medecin_id, 10);
        if (Number.isNaN(identifiantMedecin) || identifiantMedecin <= 0) {
          return reponse.status(400).json({
            message: 'Veuillez sélectionner un médecin valide.',
          });
        }

        const [medecins] = await poolConnexions.query(
          'SELECT id FROM medecins WHERE id = ?',
          [identifiantMedecin]
        );
        if (medecins.length === 0) {
          return reponse.status(404).json({
            message: 'Médecin introuvable.',
          });
        }
      }

      const {
        type_flux = 'OUVERT',
        jour_semaine,
        date_specifique,
        heure_debut,
        heure_fin,
        description,
      } = requete.body;

      if (type_flux !== 'OUVERT' && type_flux !== 'CONGE') {
        return reponse.status(400).json({
          message: 'Le type de plage doit être "OUVERT" ou "CONGE".',
        });
      }

      const minutesDebut = convertirHeureEnMinutes(heure_debut);
      const minutesFin = convertirHeureEnMinutes(heure_fin);

      if (minutesDebut === null || minutesFin === null) {
        return reponse.status(400).json({
          message: 'Les heures de début et de fin doivent être au format HH:MM.',
        });
      }

      if (minutesDebut >= minutesFin) {
        return reponse.status(400).json({
          message: 'L’heure de début doit être strictement antérieure à l’heure de fin.',
        });
      }

      const heureDebutSql = `${formaterMinutesEnHeure(minutesDebut)}:00`;
      const heureFinSql = `${formaterMinutesEnHeure(minutesFin)}:00`;

      let jourSemaineSql = null;
      let dateSpecifiqueSql = null;

      if (type_flux === 'OUVERT') {
        const jourEntier = parseInt(jour_semaine, 10);
        if (Number.isNaN(jourEntier) || jourEntier < 1 || jourEntier > 7) {
          return reponse.status(400).json({
            message: 'Le jour de la semaine doit être compris entre 1 (Lundi) et 7 (Dimanche).',
          });
        }
        jourSemaineSql = jourEntier;

        // Vérification de chevauchement avec une plage OUVERT existante
        const [chevauchements] = await poolConnexions.query(
          `SELECT id FROM disponibilites
           WHERE medecin_id = ?
             AND type_flux = 'OUVERT'
             AND jour_semaine = ?
             AND heure_debut < ?
             AND heure_fin > ?`,
          [identifiantMedecin, jourSemaineSql, heureFinSql, heureDebutSql]
        );

        if (chevauchements.length > 0) {
          return reponse.status(409).json({
            message: `Cette plage horaire chevauche un horaire déjà enregistré pour ${LIBELLES_JOURS[jourSemaineSql]}.`,
          });
        }
      } else {
        const dateAnalysee = analyserDateIso(date_specifique);
        if (!dateAnalysee) {
          return reponse.status(400).json({
            message: 'Veuillez fournir une date valide au format AAAA-MM-JJ pour ce congé.',
          });
        }
        dateSpecifiqueSql = date_specifique.trim();

        // Vérification de chevauchement avec un CONGE existant
        const [chevauchements] = await poolConnexions.query(
          `SELECT id FROM disponibilites
           WHERE medecin_id = ?
             AND type_flux = 'CONGE'
             AND date_specifique = ?
             AND heure_debut < ?
             AND heure_fin > ?`,
          [identifiantMedecin, dateSpecifiqueSql, heureFinSql, heureDebutSql]
        );

        if (chevauchements.length > 0) {
          return reponse.status(409).json({
            message: 'Cette indisponibilité chevauche un congé déjà enregistré à cette date.',
          });
        }
      }

      const descriptionSql =
        type_flux === 'CONGE' && typeof description === 'string' && description.trim()
          ? description.trim().slice(0, 255)
          : null;

      const [resultatInsertion] = await poolConnexions.query(
        `INSERT INTO disponibilites (
          medecin_id,
          jour_semaine,
          date_specifique,
          heure_debut,
          heure_fin,
          type_flux,
          description
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          identifiantMedecin,
          jourSemaineSql,
          dateSpecifiqueSql,
          heureDebutSql,
          heureFinSql,
          type_flux,
          descriptionSql,
        ]
      );

      const [nouvellesLignes] = await poolConnexions.query(
        `SELECT
          id,
          medecin_id,
          jour_semaine,
          DATE_FORMAT(date_specifique, '%Y-%m-%d') AS date_specifique,
          TIME_FORMAT(heure_debut, '%H:%i') AS heure_debut,
          TIME_FORMAT(heure_fin, '%H:%i') AS heure_fin,
          type_flux,
          description
        FROM disponibilites
        WHERE id = ?`,
        [resultatInsertion.insertId]
      );

      return reponse.status(201).json({
        succes: true,
        message:
          type_flux === 'OUVERT'
            ? 'Plage horaire hebdomadaire ajoutée avec succès.'
            : 'Congé / indisponibilité ponctuelle ajouté avec succès.',
        disponibilite: nouvellesLignes[0],
      });
    } catch (erreur) {
      return reponse.status(500).json({
        message: 'Erreur lors de l’enregistrement de la disponibilité.',
        erreur: erreur.message,
      });
    }
  }
);

/**
 * DELETE /api/disponibilites/:id
 * Supprime une règle de disponibilité ou un congé
 * Protégé : MEDECIN (ses propres plages uniquement), SECRETAIRE, ADMIN
 */
routeur.delete(
  '/:id',
  verifierToken,
  autoriserRoles('MEDECIN', 'SECRETAIRE', 'ADMIN'),
  async (requete, reponse) => {
    try {
      const identifiantDisponibilite = parseInt(requete.params.id, 10);
      if (Number.isNaN(identifiantDisponibilite) || identifiantDisponibilite <= 0) {
        return reponse.status(400).json({
          message: 'L’identifiant de la disponibilité est invalide.',
        });
      }

      const [lignes] = await poolConnexions.query(
        'SELECT id, medecin_id FROM disponibilites WHERE id = ?',
        [identifiantDisponibilite]
      );

      if (lignes.length === 0) {
        return reponse.status(404).json({
          message: 'Disponibilité ou congé introuvable.',
        });
      }

      const disponibilite = lignes[0];

      if (requete.utilisateur.role === 'MEDECIN') {
        const medecinConnecteId = await obtenirMedecinIdParUtilisateur(requete.utilisateur.id);
        if (!medecinConnecteId || disponibilite.medecin_id !== medecinConnecteId) {
          return reponse.status(403).json({
            message: 'Accès refusé : vous ne pouvez supprimer que vos propres disponibilités.',
          });
        }
      }

      await poolConnexions.query('DELETE FROM disponibilites WHERE id = ?', [
        identifiantDisponibilite,
      ]);

      return reponse.status(200).json({
        succes: true,
        message: 'Disponibilité supprimée avec succès.',
      });
    } catch (erreur) {
      return reponse.status(500).json({
        message: 'Erreur lors de la suppression de la disponibilité.',
        erreur: erreur.message,
      });
    }
  }
);

export default routeur;
