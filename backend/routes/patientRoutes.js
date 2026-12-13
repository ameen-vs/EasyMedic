// Routes de gestion des dossiers patients pour EasyMedic
import express from 'express';
import poolConnexions from '../config/db.js';
import { verifierToken, autoriserRoles } from '../middleware/authMiddleware.js';

const routeur = express.Router();

/**
 * GET /api/patients
 * Récupère la liste de tous les patients avec jointure utilisateur
 * Protégé : Accessible uniquement par les rôles MEDECIN, SECRETAIRE et ADMIN
 * Filtre de recherche optionnel via le paramètre d'URL ?recherche=
 */
routeur.get(
  '/',
  verifierToken,
  autoriserRoles('MEDECIN', 'SECRETAIRE', 'ADMIN'),
  async (requete, reponse) => {
    try {
      const termeRecherche = requete.query.recherche
        ? requete.query.recherche.trim()
        : '';

      let requeteSql = `
        SELECT 
          p.id,
          p.utilisateur_id,
          p.nom,
          p.prenom,
          p.date_naissance,
          p.numero_dossier,
          p.allergies,
          p.antecedents,
          u.email,
          u.telephone,
          u.date_creation
        FROM patients p
        INNER JOIN utilisateurs u ON p.utilisateur_id = u.id
      `;

      const parametresSql = [];

      if (termeRecherche) {
        requeteSql += `
          WHERE p.nom LIKE ? 
             OR p.prenom LIKE ? 
             OR p.numero_dossier LIKE ?
             OR u.email LIKE ?
             OR u.telephone LIKE ?
        `;
        const masqueRecherche = `%${termeRecherche}%`;
        parametresSql.push(
          masqueRecherche,
          masqueRecherche,
          masqueRecherche,
          masqueRecherche,
          masqueRecherche
        );
      }

      requeteSql += ' ORDER BY p.nom ASC, p.prenom ASC';

      const [listePatients] = await poolConnexions.query(requeteSql, parametresSql);

      return reponse.status(200).json({
        succes: true,
        nombre: listePatients.length,
        patients: listePatients,
      });
    } catch (erreur) {
      return reponse.status(500).json({
        message: 'Erreur lors de la récupération de la liste des patients.',
        erreur: erreur.message,
      });
    }
  }
);

/**
 * GET /api/patients/mon-profil
 * Renvoie le dossier médical complet du patient actuellement connecté
 * Protégé : Accessible uniquement par le rôle PATIENT
 */
routeur.get(
  '/mon-profil',
  verifierToken,
  autoriserRoles('PATIENT'),
  async (requete, reponse) => {
    try {
      const identifiantUtilisateur = requete.utilisateur.id;

      const [resultats] = await poolConnexions.query(
        `SELECT 
          p.id,
          p.utilisateur_id,
          p.nom,
          p.prenom,
          p.date_naissance,
          p.numero_dossier,
          p.allergies,
          p.antecedents,
          u.email,
          u.telephone,
          u.date_creation
        FROM patients p
        INNER JOIN utilisateurs u ON p.utilisateur_id = u.id
        WHERE p.utilisateur_id = ?`,
        [identifiantUtilisateur]
      );

      if (resultats.length === 0) {
        return reponse.status(404).json({
          message: 'Aucun dossier médical associé à ce compte patient.',
        });
      }

      return reponse.status(200).json({
        succes: true,
        patient: resultats[0],
      });
    } catch (erreur) {
      return reponse.status(500).json({
        message: 'Erreur lors de la récupération de votre dossier médical.',
        erreur: erreur.message,
      });
    }
  }
);

/**
 * GET /api/patients/:id
 * Renvoie les détails complets d'un patient par son identifiant unique
 * Protégé : PATIENT (si son propre dossier), MEDECIN, SECRETAIRE, ADMIN
 */
routeur.get(
  '/:id',
  verifierToken,
  autoriserRoles('PATIENT', 'MEDECIN', 'SECRETAIRE', 'ADMIN'),
  async (requete, reponse) => {
    try {
      const identifiantPatient = parseInt(requete.params.id, 10);

      if (Number.isNaN(identifiantPatient)) {
        return reponse.status(400).json({
          message: 'L’identifiant du patient fourni est invalide.',
        });
      }

      const [resultats] = await poolConnexions.query(
        `SELECT 
          p.id,
          p.utilisateur_id,
          p.nom,
          p.prenom,
          p.date_naissance,
          p.numero_dossier,
          p.allergies,
          p.antecedents,
          u.email,
          u.telephone,
          u.date_creation
        FROM patients p
        INNER JOIN utilisateurs u ON p.utilisateur_id = u.id
        WHERE p.id = ?`,
        [identifiantPatient]
      );

      if (resultats.length === 0) {
        return reponse.status(404).json({
          message: 'Dossier patient introuvable.',
        });
      }

      const patientTrouve = resultats[0];

      // Vérification des droits : si c'est un patient, il ne peut voir que son propre dossier
      if (
        requete.utilisateur.role === 'PATIENT' &&
        patientTrouve.utilisateur_id !== requete.utilisateur.id
      ) {
        return reponse.status(403).json({
          message: 'Accès refusé : vous ne pouvez consulter que votre propre dossier médical.',
        });
      }

      return reponse.status(200).json({
        succes: true,
        patient: patientTrouve,
      });
    } catch (erreur) {
      return reponse.status(500).json({
        message: 'Erreur lors de la consultation du dossier patient.',
        erreur: erreur.message,
      });
    }
  }
);

/**
 * PUT /api/patients/:id
 * Met à jour les informations du dossier patient et les coordonnées utilisateur
 * Protégé : PATIENT (si son propre dossier), MEDECIN, SECRETAIRE, ADMIN
 */
routeur.put(
  '/:id',
  verifierToken,
  autoriserRoles('PATIENT', 'MEDECIN', 'SECRETAIRE', 'ADMIN'),
  async (requete, reponse) => {
    const identifiantPatient = parseInt(requete.params.id, 10);

    if (Number.isNaN(identifiantPatient)) {
      return reponse.status(400).json({
        message: 'L’identifiant du patient fourni est invalide.',
      });
    }

    let connexionBdd;
    try {
      connexionBdd = await poolConnexions.getConnection();

      // Vérification préalable de l'existence du patient
      const [patientsExistants] = await connexionBdd.query(
        'SELECT id, utilisateur_id, nom, prenom, date_naissance, numero_dossier, allergies, antecedents FROM patients WHERE id = ?',
        [identifiantPatient]
      );

      if (patientsExistants.length === 0) {
        connexionBdd.release();
        return reponse.status(404).json({
          message: 'Dossier patient introuvable pour la mise à jour.',
        });
      }

      const dossierActuel = patientsExistants[0];

      // Contrôle de restriction pour le rôle PATIENT
      if (
        requete.utilisateur.role === 'PATIENT' &&
        dossierActuel.utilisateur_id !== requete.utilisateur.id
      ) {
        connexionBdd.release();
        return reponse.status(403).json({
          message: 'Accès refusé : vous n’êtes pas autorisé à modifier ce dossier médical.',
        });
      }

      const {
        nom,
        prenom,
        date_naissance,
        allergies,
        antecedents,
        telephone,
      } = requete.body;

      // Début de la transaction de mise à jour
      await connexionBdd.beginTransaction();

      // Mise à jour de la table patients
      await connexionBdd.query(
        `UPDATE patients 
         SET nom = COALESCE(?, nom),
             prenom = COALESCE(?, prenom),
             date_naissance = ?,
             allergies = ?,
             antecedents = ?
         WHERE id = ?`,
        [
          nom !== undefined ? nom.trim() : dossierActuel.nom,
          prenom !== undefined ? prenom.trim() : dossierActuel.prenom,
          date_naissance !== undefined ? (date_naissance || null) : dossierActuel.date_naissance,
          allergies !== undefined ? (allergies || null) : dossierActuel.allergies,
          antecedents !== undefined ? (antecedents || null) : dossierActuel.antecedents,
          identifiantPatient,
        ]
      );

      // Mise à jour du numéro de téléphone dans la table utilisateurs si fourni
      if (telephone !== undefined) {
        await connexionBdd.query(
          'UPDATE utilisateurs SET telephone = ? WHERE id = ?',
          [telephone || null, dossierActuel.utilisateur_id]
        );
      }

      await connexionBdd.commit();

      // Récupération de l'enregistrement actualisé
      const [patientMisAJour] = await connexionBdd.query(
        `SELECT 
          p.id,
          p.utilisateur_id,
          p.nom,
          p.prenom,
          p.date_naissance,
          p.numero_dossier,
          p.allergies,
          p.antecedents,
          u.email,
          u.telephone,
          u.date_creation
        FROM patients p
        INNER JOIN utilisateurs u ON p.utilisateur_id = u.id
        WHERE p.id = ?`,
        [identifiantPatient]
      );

      connexionBdd.release();

      return reponse.status(200).json({
        succes: true,
        message: 'Dossier patient mis à jour avec succès.',
        patient: patientMisAJour[0],
      });
    } catch (erreur) {
      if (connexionBdd) {
        await connexionBdd.rollback();
        connexionBdd.release();
      }
      return reponse.status(500).json({
        message: 'Erreur lors de la mise à jour du dossier patient.',
        erreur: erreur.message,
      });
    }
  }
);

export default routeur;
