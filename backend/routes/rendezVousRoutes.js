// Routes de gestion des rendez-vous médicaux avec prévention stricte des conflits horaires
import express from 'express';
import poolConnexions from '../config/db.js';
import { verifierToken, autoriserRoles } from '../middleware/authMiddleware.js';

const routeur = express.Router();

/**
 * Convertit une heure au format HH:MM ou HH:MM:SS en minutes depuis minuit.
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
 * Valide une date au format AAAA-MM-JJ et vérifie son existence dans le calendrier.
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
 * Requête SQL commune pour récupérer les rendez-vous enrichis.
 */
const REQUETE_DETAILS_RDV = `
  SELECT
    r.id,
    r.patient_id,
    r.medecin_id,
    DATE_FORMAT(r.date_heure_debut, '%Y-%m-%d') AS date_rdv,
    TIME_FORMAT(r.date_heure_debut, '%H:%i') AS heure_debut,
    TIME_FORMAT(r.date_heure_fin, '%H:%i') AS heure_fin,
    r.date_heure_debut,
    r.date_heure_fin,
    r.statut,
    r.motif,
    m.nom AS medecin_nom,
    m.prenom AS medecin_prenom,
    m.specialite AS medecin_specialite,
    m.tarif AS medecin_tarif,
    m.duree_creneau_min AS medecin_duree_creneau_min,
    p.nom AS patient_nom,
    p.prenom AS patient_prenom,
    p.numero_dossier AS patient_numero_dossier,
    up.telephone AS patient_telephone
  FROM rendez_vous r
  INNER JOIN medecins m ON r.medecin_id = m.id
  INNER JOIN patients p ON r.patient_id = p.id
  INNER JOIN utilisateurs up ON p.utilisateur_id = up.id
`;

/**
 * POST /api/rendez-vous
 * Crée un nouveau rendez-vous dans une transaction SQL avec verrouillage FOR UPDATE
 * Protégé : PATIENT, SECRETAIRE, ADMIN
 */
routeur.post(
  '/',
  verifierToken,
  autoriserRoles('PATIENT', 'SECRETAIRE', 'ADMIN'),
  async (requete, reponse) => {
    const {
      medecin_id,
      patient_id,
      date_rdv,
      heure_debut,
      heure_fin,
      motif,
    } = requete.body;

    // 1. Validation des champs obligatoires
    const identifiantMedecin = parseInt(medecin_id, 10);
    if (Number.isNaN(identifiantMedecin) || identifiantMedecin <= 0) {
      return reponse.status(400).json({
        message: 'Veuillez sélectionner un médecin valide.',
      });
    }

    const chaineDate = typeof date_rdv === 'string' ? date_rdv.trim() : '';
    const dateAnalysee = analyserDateIso(chaineDate);
    if (!dateAnalysee) {
      return reponse.status(400).json({
        message: 'Veuillez fournir une date de rendez-vous valide au format AAAA-MM-JJ.',
      });
    }

    const minutesDebut = convertirHeureEnMinutes(heure_debut);
    const minutesFin = convertirHeureEnMinutes(heure_fin);
    if (minutesDebut === null || minutesFin === null || minutesDebut >= minutesFin) {
      return reponse.status(400).json({
        message: 'Les heures de début et de fin du créneau sont invalides.',
      });
    }

    const motifNettoye = typeof motif === 'string' ? motif.trim() : '';
    if (!motifNettoye) {
      return reponse.status(400).json({
        message: 'Veuillez indiquer le motif de la consultation.',
      });
    }

    // Vérification que la date et l'heure ne sont pas dans le passé
    const maintenant = new Date();
    const dateAujourdhui = `${maintenant.getFullYear()}-${String(maintenant.getMonth() + 1).padStart(2, '0')}-${String(maintenant.getDate()).padStart(2, '0')}`;
    const minutesActuelles = maintenant.getHours() * 60 + maintenant.getMinutes();

    if (chaineDate < dateAujourdhui || (chaineDate === dateAujourdhui && minutesDebut <= minutesActuelles)) {
      return reponse.status(400).json({
        message: 'Impossible de réserver un rendez-vous sur un créneau déjà passé.',
      });
    }

    const heureDebutFormatee = formaterMinutesEnHeure(minutesDebut);
    const heureFinFormatee = formaterMinutesEnHeure(minutesFin);
    const heureDebutSql = `${heureDebutFormatee}:00`;
    const heureFinSql = `${heureFinFormatee}:00`;
    const dateHeureDebutSql = `${chaineDate} ${heureDebutSql}`;
    const dateHeureFinSql = `${chaineDate} ${heureFinSql}`;

    let connexion;
    try {
      connexion = await poolConnexions.getConnection();
      await connexion.beginTransaction();

      // 2. Résolution du patient concerné
      let identifiantPatient;
      if (requete.utilisateur.role === 'PATIENT') {
        const [lignesPatients] = await connexion.query(
          'SELECT id FROM patients WHERE utilisateur_id = ?',
          [requete.utilisateur.id]
        );
        if (lignesPatients.length === 0) {
          await connexion.rollback();
          return reponse.status(404).json({
            message: 'Profil patient introuvable pour ce compte utilisateur.',
          });
        }
        identifiantPatient = lignesPatients[0].id;
      } else {
        identifiantPatient = parseInt(patient_id, 10);
        if (Number.isNaN(identifiantPatient) || identifiantPatient <= 0) {
          await connexion.rollback();
          return reponse.status(400).json({
            message: 'Veuillez sélectionner le patient concerné.',
          });
        }
        const [lignesPatients] = await connexion.query(
          'SELECT id FROM patients WHERE id = ?',
          [identifiantPatient]
        );
        if (lignesPatients.length === 0) {
          await connexion.rollback();
          return reponse.status(404).json({
            message: 'Le patient sélectionné est introuvable.',
          });
        }
      }

      // 3. Vérification de l'existence du médecin
      const [lignesMedecins] = await connexion.query(
        'SELECT id FROM medecins WHERE id = ?',
        [identifiantMedecin]
      );
      if (lignesMedecins.length === 0) {
        await connexion.rollback();
        return reponse.status(404).json({
          message: 'Le médecin sélectionné est introuvable.',
        });
      }

      // 4. Vérification que le créneau est couvert par une plage OUVERT et hors CONGE
      const jourJs = dateAnalysee.objetDate.getDay();
      const jourSemaine = jourJs === 0 ? 7 : jourJs;

      const [plagesOuvertes] = await connexion.query(
        `SELECT id FROM disponibilites
         WHERE medecin_id = ?
           AND type_flux = 'OUVERT'
           AND jour_semaine = ?
           AND heure_debut <= ?
           AND heure_fin >= ?`,
        [identifiantMedecin, jourSemaine, heureDebutSql, heureFinSql]
      );

      if (plagesOuvertes.length === 0) {
        await connexion.rollback();
        return reponse.status(400).json({
          message: 'Ce créneau ne correspond pas aux horaires d’ouverture du médecin.',
        });
      }

      const [plagesConge] = await connexion.query(
        `SELECT id FROM disponibilites
         WHERE medecin_id = ?
           AND type_flux = 'CONGE'
           AND date_specifique = ?
           AND heure_debut < ?
           AND heure_fin > ?`,
        [identifiantMedecin, chaineDate, heureFinSql, heureDebutSql]
      );

      if (plagesConge.length > 0) {
        await connexion.rollback();
        return reponse.status(409).json({
          message: 'Ce créneau chevauche une indisponibilité ou un congé du médecin.',
        });
      }

      // 5. Requête verrouillée (FOR UPDATE) pour détecter tout conflit horaire du médecin
      const [conflitsMedecin] = await connexion.query(
        `SELECT id FROM rendez_vous
         WHERE medecin_id = ?
           AND statut != 'ANNULE'
           AND date_heure_debut < ?
           AND date_heure_fin > ?
         FOR UPDATE`,
        [identifiantMedecin, dateHeureFinSql, dateHeureDebutSql]
      );

      if (conflitsMedecin.length > 0) {
        await connexion.rollback();
        return reponse.status(409).json({
          message:
            "Conflit d'horaire : ce créneau vient d'être réservé ou chevauche un autre rendez-vous.",
        });
      }

      // 6. Vérification qu'il n'y a pas de chevauchement pour le patient lui-même
      const [conflitsPatient] = await connexion.query(
        `SELECT id FROM rendez_vous
         WHERE patient_id = ?
           AND statut != 'ANNULE'
           AND date_heure_debut < ?
           AND date_heure_fin > ?
         FOR UPDATE`,
        [identifiantPatient, dateHeureFinSql, dateHeureDebutSql]
      );

      if (conflitsPatient.length > 0) {
        await connexion.rollback();
        return reponse.status(409).json({
          message: 'Vous avez déjà un rendez-vous programmé sur cette plage horaire.',
        });
      }

      // 7. Insertion du rendez-vous confirmé
      const [resultatInsertion] = await connexion.query(
        `INSERT INTO rendez_vous (
          patient_id,
          medecin_id,
          date_heure_debut,
          date_heure_fin,
          statut,
          motif
        ) VALUES (?, ?, ?, ?, 'CONFIRME', ?)`,
        [
          identifiantPatient,
          identifiantMedecin,
          dateHeureDebutSql,
          dateHeureFinSql,
          motifNettoye.slice(0, 255),
        ]
      );

      await connexion.commit();

      const [nouveauRdv] = await connexion.query(
        `${REQUETE_DETAILS_RDV} WHERE r.id = ?`,
        [resultatInsertion.insertId]
      );

      return reponse.status(201).json({
        succes: true,
        message: 'Rendez-vous confirmé avec succès.',
        rendez_vous: nouveauRdv[0],
      });
    } catch (erreur) {
      if (connexion) {
        await connexion.rollback();
      }
      return reponse.status(500).json({
        message: 'Erreur lors de la création du rendez-vous.',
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
 * GET /api/rendez-vous
 * Renvoie la liste des rendez-vous filtrée selon le rôle et les critères optionnels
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

      // Filtrage automatique selon le rôle de l'utilisateur connecté
      if (requete.utilisateur.role === 'PATIENT') {
        conditions.push('p.utilisateur_id = ?');
        parametres.push(requete.utilisateur.id);
      } else if (requete.utilisateur.role === 'MEDECIN') {
        conditions.push('m.utilisateur_id = ?');
        parametres.push(requete.utilisateur.id);
      }

      // Filtres optionnels
      const { statut, date, medecin_id } = requete.query;

      if (statut && typeof statut === 'string' && statut.trim() !== '') {
        conditions.push('r.statut = ?');
        parametres.push(statut.trim().toUpperCase());
      }

      if (date && typeof date === 'string' && date.trim() !== '') {
        conditions.push('DATE(r.date_heure_debut) = ?');
        parametres.push(date.trim());
      }

      if (
        medecin_id &&
        (requete.utilisateur.role === 'SECRETAIRE' || requete.utilisateur.role === 'ADMIN')
      ) {
        const medId = parseInt(medecin_id, 10);
        if (!Number.isNaN(medId) && medId > 0) {
          conditions.push('r.medecin_id = ?');
          parametres.push(medId);
        }
      }

      let requeteSql = REQUETE_DETAILS_RDV;
      if (conditions.length > 0) {
        requeteSql += ` WHERE ${conditions.join(' AND ')}`;
      }

      requeteSql += ' ORDER BY DATE(r.date_heure_debut) DESC, TIME(r.date_heure_debut) ASC';

      const [rendezVous] = await poolConnexions.query(requeteSql, parametres);

      return reponse.status(200).json({
        succes: true,
        nombre: rendezVous.length,
        rendez_vous: rendezVous,
      });
    } catch (erreur) {
      return reponse.status(500).json({
        message: 'Erreur lors de la récupération des rendez-vous.',
        erreur: erreur.message,
      });
    }
  }
);

/**
 * DELETE /api/rendez-vous/annules
 * Supprime définitivement les rendez-vous annulés selon le rôle de l'utilisateur connecté
 * Protégé : PATIENT, MEDECIN, SECRETAIRE, ADMIN
 */
routeur.delete(
  '/annules',
  verifierToken,
  autoriserRoles('PATIENT', 'MEDECIN', 'SECRETAIRE', 'ADMIN'),
  async (requete, reponse) => {
    try {
      if (requete.utilisateur.role === 'PATIENT') {
        const [lignesPatients] = await poolConnexions.query(
          'SELECT id FROM patients WHERE utilisateur_id = ?',
          [requete.utilisateur.id]
        );
        if (lignesPatients.length === 0) {
          return reponse.status(404).json({
            message: 'Profil patient introuvable pour ce compte utilisateur.',
          });
        }

        await poolConnexions.query(
          "DELETE FROM rendez_vous WHERE statut = 'ANNULE' AND patient_id = ?",
          [lignesPatients[0].id]
        );
      } else if (requete.utilisateur.role === 'MEDECIN') {
        const [lignesMedecins] = await poolConnexions.query(
          'SELECT id FROM medecins WHERE utilisateur_id = ?',
          [requete.utilisateur.id]
        );
        if (lignesMedecins.length === 0) {
          return reponse.status(404).json({
            message: 'Profil médecin introuvable pour ce compte utilisateur.',
          });
        }

        await poolConnexions.query(
          "DELETE FROM rendez_vous WHERE statut = 'ANNULE' AND medecin_id = ?",
          [lignesMedecins[0].id]
        );
      } else {
        await poolConnexions.query(
          "DELETE FROM rendez_vous WHERE statut = 'ANNULE'"
        );
      }

      return reponse.status(200).json({
        succes: true,
        message: 'Les rendez-vous annulés ont été supprimés avec succès.',
      });
    } catch (erreur) {
      return reponse.status(500).json({
        message: 'Erreur lors de la suppression des rendez-vous annulés.',
        erreur: erreur.message,
      });
    }
  }
);

/**
 * PATCH /api/rendez-vous/:id/annuler
 * Annule un rendez-vous et libère immédiatement le créneau dans le moteur de disponibilités
 * Protégé : PATIENT, MEDECIN, SECRETAIRE, ADMIN
 */
routeur.patch(
  '/:id/annuler',
  verifierToken,
  autoriserRoles('PATIENT', 'MEDECIN', 'SECRETAIRE', 'ADMIN'),
  async (requete, reponse) => {
    try {
      const identifiantRdv = parseInt(requete.params.id, 10);
      if (Number.isNaN(identifiantRdv) || identifiantRdv <= 0) {
        return reponse.status(400).json({
          message: 'L’identifiant du rendez-vous est invalide.',
        });
      }

      const [lignes] = await poolConnexions.query(
        `SELECT
          r.id,
          r.statut,
          p.utilisateur_id AS patient_utilisateur_id,
          m.utilisateur_id AS medecin_utilisateur_id
        FROM rendez_vous r
        INNER JOIN patients p ON r.patient_id = p.id
        INNER JOIN medecins m ON r.medecin_id = m.id
        WHERE r.id = ?`,
        [identifiantRdv]
      );

      if (lignes.length === 0) {
        return reponse.status(404).json({
          message: 'Rendez-vous introuvable.',
        });
      }

      const rdv = lignes[0];

      // Vérification des droits d'annulation
      if (
        requete.utilisateur.role === 'PATIENT' &&
        rdv.patient_utilisateur_id !== requete.utilisateur.id
      ) {
        return reponse.status(403).json({
          message: 'Accès refusé : vous ne pouvez annuler que vos propres rendez-vous.',
        });
      }

      if (
        requete.utilisateur.role === 'MEDECIN' &&
        rdv.medecin_utilisateur_id !== requete.utilisateur.id
      ) {
        return reponse.status(403).json({
          message: 'Accès refusé : vous ne pouvez annuler que vos propres rendez-vous.',
        });
      }

      if (rdv.statut === 'TERMINE') {
        return reponse.status(400).json({
          message: 'Impossible d’annuler un rendez-vous déjà terminé.',
        });
      }

      if (rdv.statut === 'ANNULE') {
        return reponse.status(400).json({
          message: 'Ce rendez-vous est déjà annulé.',
        });
      }

      await poolConnexions.query(
        "UPDATE rendez_vous SET statut = 'ANNULE' WHERE id = ?",
        [identifiantRdv]
      );

      return reponse.status(200).json({
        succes: true,
        message: 'Rendez-vous annulé avec succès. Le créneau est de nouveau disponible.',
      });
    } catch (erreur) {
      return reponse.status(500).json({
        message: 'Erreur lors de l’annulation du rendez-vous.',
        erreur: erreur.message,
      });
    }
  }
);

export default routeur;
