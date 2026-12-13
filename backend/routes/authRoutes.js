// Routes d'authentification pour EasyMedic
import express from 'express';
import bcrypt from 'bcryptjs';
import jsonwebtoken from 'jsonwebtoken';
import poolConnexions from '../config/db.js';
import { verifierToken } from '../middleware/authMiddleware.js';

const routeur = express.Router();
const cleSecreteJwt = process.env.JWT_SECRET || 'easymedic_cle_secrete_2026';

/**
 * Fonction utilitaire pour générer un numéro de dossier unique
 */
const genererNumeroDossier = () => {
  const horodatage = Date.now().toString().slice(-8);
  const aleatoire = Math.floor(1000 + Math.random() * 9000);
  return `DOS-${horodatage}-${aleatoire}`;
};

/**
 * POST /api/auth/inscription
 * Inscription d'un nouveau patient avec création de compte et dossier
 */
routeur.post('/inscription', async (requete, reponse) => {
  const { nom, prenom, email, telephone, mot_de_passe, date_naissance } = requete.body;

  // Validation des champs obligatoires
  if (!nom || !prenom || !email || !mot_de_passe) {
    return reponse.status(400).json({
      message: 'Veuillez renseigner tous les champs obligatoires (nom, prénom, courriel, mot de passe).',
    });
  }

  let connexionBdd;
  try {
    connexionBdd = await poolConnexions.getConnection();

    // 1. Vérification de l'existence préalable du courriel
    const [utilisateursExistants] = await connexionBdd.query(
      'SELECT id FROM utilisateurs WHERE email = ?',
      [email.toLowerCase().trim()]
    );

    if (utilisateursExistants.length > 0) {
      connexionBdd.release();
      return reponse.status(409).json({
        message: 'Cette adresse courriel est déjà utilisée par un autre compte.',
      });
    }

    // Début de la transaction SQL
    await connexionBdd.beginTransaction();

    // 2. Hachage sécurisé du mot de passe
    const sel = await bcrypt.genSalt(10);
    const motDePasseHache = await bcrypt.hash(mot_de_passe, sel);

    // 3. Insertion dans la table des utilisateurs
    const [resultatUtilisateur] = await connexionBdd.query(
      'INSERT INTO utilisateurs (email, mot_de_passe, telephone, role) VALUES (?, ?, ?, ?)',
      [email.toLowerCase().trim(), motDePasseHache, telephone || null, 'PATIENT']
    );

    const utilisateurId = resultatUtilisateur.insertId;

    // 4. Génération du numéro de dossier unique et insertion dans la table patients
    const numeroDossier = genererNumeroDossier();
    await connexionBdd.query(
      'INSERT INTO patients (utilisateur_id, nom, prenom, date_naissance, numero_dossier) VALUES (?, ?, ?, ?, ?)',
      [utilisateurId, nom.trim(), prenom.trim(), date_naissance || null, numeroDossier]
    );

    // Validation définitive de la transaction
    await connexionBdd.commit();
    connexionBdd.release();

    // 5. Génération du jeton JWT
    const jetonJwt = jsonwebtoken.sign(
      {
        id: utilisateurId,
        email: email.toLowerCase().trim(),
        role: 'PATIENT',
      },
      cleSecreteJwt,
      { expiresIn: '24h' }
    );

    const profilUtilisateur = {
      id: utilisateurId,
      email: email.toLowerCase().trim(),
      telephone: telephone || null,
      role: 'PATIENT',
      nom: nom.trim(),
      prenom: prenom.trim(),
      date_naissance: date_naissance || null,
      numero_dossier: numeroDossier,
    };

    return reponse.status(201).json({
      message: 'Inscription réalisée avec succès.',
      token: jetonJwt,
      jeton: jetonJwt,
      utilisateur: profilUtilisateur,
    });
  } catch (erreur) {
    if (connexionBdd) {
      await connexionBdd.rollback();
      connexionBdd.release();
    }
    return reponse.status(500).json({
      message: 'Une erreur interne est survenue lors de l’inscription du patient.',
      erreur: erreur.message,
    });
  }
});

/**
 * POST /api/auth/connexion
 * Authentification de l'utilisateur quel que soit son rôle
 */
routeur.post('/connexion', async (requete, reponse) => {
  const { email, mot_de_passe } = requete.body;

  if (!email || !mot_de_passe) {
    return reponse.status(400).json({
      message: 'Veuillez saisir votre adresse courriel et votre mot de passe.',
    });
  }

  try {
    // 1. Recherche de l'utilisateur par adresse courriel
    const [utilisateurs] = await poolConnexions.query(
      'SELECT id, email, mot_de_passe, telephone, role, date_creation FROM utilisateurs WHERE email = ?',
      [email.toLowerCase().trim()]
    );

    if (utilisateurs.length === 0) {
      return reponse.status(401).json({
        message: 'Adresse courriel ou mot de passe incorrect.',
      });
    }

    const utilisateurTrouve = utilisateurs[0];

    // 2. Vérification de la correspondance du mot de passe
    const motDePasseValide = await bcrypt.compare(
      mot_de_passe,
      utilisateurTrouve.mot_de_passe
    );

    if (!motDePasseValide) {
      return reponse.status(401).json({
        message: 'Adresse courriel ou mot de passe incorrect.',
      });
    }

    // 3. Récupération des informations complémentaires selon le rôle
    let nomUtilisateur = '';
    let prenomUtilisateur = '';
    let detailsSpecifiques = {};

    if (utilisateurTrouve.role === 'PATIENT') {
      const [patients] = await poolConnexions.query(
        'SELECT id, nom, prenom, date_naissance, numero_dossier, allergies, antecedents FROM patients WHERE utilisateur_id = ?',
        [utilisateurTrouve.id]
      );
      if (patients.length > 0) {
        const patient = patients[0];
        nomUtilisateur = patient.nom;
        prenomUtilisateur = patient.prenom;
        detailsSpecifiques = {
          patient_id: patient.id,
          date_naissance: patient.date_naissance,
          numero_dossier: patient.numero_dossier,
          allergies: patient.allergies,
          antecedents: patient.antecedents,
        };
      }
    } else if (utilisateurTrouve.role === 'MEDECIN') {
      const [medecins] = await poolConnexions.query(
        'SELECT id, nom, prenom, specialite, numero_ordre, duree_creneau_min, tarif FROM medecins WHERE utilisateur_id = ?',
        [utilisateurTrouve.id]
      );
      if (medecins.length > 0) {
        const medecin = medecins[0];
        nomUtilisateur = medecin.nom;
        prenomUtilisateur = medecin.prenom;
        detailsSpecifiques = {
          medecin_id: medecin.id,
          specialite: medecin.specialite,
          numero_ordre: medecin.numero_ordre,
          duree_creneau_min: medecin.duree_creneau_min,
          tarif: medecin.tarif,
        };
      }
    } else if (utilisateurTrouve.role === 'SECRETAIRE') {
      nomUtilisateur = 'Secrétariat';
      prenomUtilisateur = 'Médical';
    } else if (utilisateurTrouve.role === 'ADMIN') {
      nomUtilisateur = 'Administrateur';
      prenomUtilisateur = 'Système';
    }

    // 4. Génération du jeton JWT
    const jetonJwt = jsonwebtoken.sign(
      {
        id: utilisateurTrouve.id,
        email: utilisateurTrouve.email,
        role: utilisateurTrouve.role,
      },
      cleSecreteJwt,
      { expiresIn: '24h' }
    );

    const objetUtilisateur = {
      id: utilisateurTrouve.id,
      email: utilisateurTrouve.email,
      telephone: utilisateurTrouve.telephone,
      role: utilisateurTrouve.role,
      nom: nomUtilisateur,
      prenom: prenomUtilisateur,
      ...detailsSpecifiques,
    };

    return reponse.status(200).json({
      message: 'Connexion réussie.',
      token: jetonJwt,
      jeton: jetonJwt,
      utilisateur: objetUtilisateur,
    });
  } catch (erreur) {
    return reponse.status(500).json({
      message: 'Une erreur est survenue lors de la tentative de connexion.',
      erreur: erreur.message,
    });
  }
});

/**
 * GET /api/auth/profil
 * Récupération du profil complet de l'utilisateur connecté
 */
routeur.get('/profil', verifierToken, async (requete, reponse) => {
  try {
    const utilisateurId = requete.utilisateur.id;

    // Récupération des données du compte de base
    const [utilisateurs] = await poolConnexions.query(
      'SELECT id, email, telephone, role, date_creation FROM utilisateurs WHERE id = ?',
      [utilisateurId]
    );

    if (utilisateurs.length === 0) {
      return reponse.status(404).json({
        message: 'Utilisateur introuvable dans la base de données.',
      });
    }

    const utilisateur = utilisateurs[0];
    let nom = '';
    let prenom = '';
    let detailsSpecifiques = {};

    if (utilisateur.role === 'PATIENT') {
      const [patients] = await poolConnexions.query(
        'SELECT id, nom, prenom, date_naissance, numero_dossier, allergies, antecedents FROM patients WHERE utilisateur_id = ?',
        [utilisateurId]
      );
      if (patients.length > 0) {
        const patient = patients[0];
        nom = patient.nom;
        prenom = patient.prenom;
        detailsSpecifiques = {
          patient_id: patient.id,
          date_naissance: patient.date_naissance,
          numero_dossier: patient.numero_dossier,
          allergies: patient.allergies,
          antecedents: patient.antecedents,
        };
      }
    } else if (utilisateur.role === 'MEDECIN') {
      const [medecins] = await poolConnexions.query(
        'SELECT id, nom, prenom, specialite, numero_ordre, duree_creneau_min, tarif FROM medecins WHERE utilisateur_id = ?',
        [utilisateurId]
      );
      if (medecins.length > 0) {
        const medecin = medecins[0];
        nom = medecin.nom;
        prenom = medecin.prenom;
        detailsSpecifiques = {
          medecin_id: medecin.id,
          specialite: medecin.specialite,
          numero_ordre: medecin.numero_ordre,
          duree_creneau_min: medecin.duree_creneau_min,
          tarif: medecin.tarif,
        };
      }
    } else if (utilisateur.role === 'SECRETAIRE') {
      nom = 'Secrétariat';
      prenom = 'Médical';
    } else if (utilisateur.role === 'ADMIN') {
      nom = 'Administrateur';
      prenom = 'Système';
    }

    return reponse.status(200).json({
      utilisateur: {
        id: utilisateur.id,
        email: utilisateur.email,
        telephone: utilisateur.telephone,
        role: utilisateur.role,
        nom,
        prenom,
        ...detailsSpecifiques,
      },
    });
  } catch (erreur) {
    return reponse.status(500).json({
      message: 'Erreur lors de la récupération des informations du profil.',
      erreur: erreur.message,
    });
  }
});

export default routeur;
