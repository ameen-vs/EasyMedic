// Routes de gestion de l'annuaire et des profils des médecins pour EasyMedic
import express from 'express';
import bcrypt from 'bcryptjs';
import poolConnexions from '../config/db.js';
import { verifierToken, autoriserRoles } from '../middleware/authMiddleware.js';

const routeur = express.Router();

/**
 * GET /api/medecins
 * Renvoie la liste des médecins avec possibilité de filtres
 * Accès : Public ou authentifié
 * Paramètres optionnels : ?specialite= & ?recherche= (ou ?nom=)
 */
routeur.get('/', async (requete, reponse) => {
  try {
    const specialiteFiltre = requete.query.specialite
      ? requete.query.specialite.trim()
      : '';
    const termeRecherche = requete.query.recherche
      ? requete.query.recherche.trim()
      : requete.query.nom
      ? requete.query.nom.trim()
      : '';

    let requeteSql = `
      SELECT 
        m.id,
        m.utilisateur_id,
        m.nom,
        m.prenom,
        m.specialite,
        m.numero_ordre,
        m.duree_creneau_min,
        m.tarif,
        u.email,
        u.telephone
      FROM medecins m
      INNER JOIN utilisateurs u ON m.utilisateur_id = u.id
      WHERE 1=1
    `;

    const parametresSql = [];

    if (specialiteFiltre) {
      requeteSql += ' AND LOWER(m.specialite) = LOWER(?)';
      parametresSql.push(specialiteFiltre);
    }

    if (termeRecherche) {
      requeteSql += ` AND (
        m.nom LIKE ? 
        OR m.prenom LIKE ? 
        OR CONCAT(m.prenom, ' ', m.nom) LIKE ?
        OR CONCAT(m.nom, ' ', m.prenom) LIKE ?
        OR m.specialite LIKE ?
      )`;
      const masque = `%${termeRecherche}%`;
      parametresSql.push(masque, masque, masque, masque, masque);
    }

    requeteSql += ' ORDER BY m.nom ASC, m.prenom ASC';

    const [listeMedecins] = await poolConnexions.query(requeteSql, parametresSql);

    return reponse.status(200).json({
      succes: true,
      nombre: listeMedecins.length,
      medecins: listeMedecins,
    });
  } catch (erreur) {
    return reponse.status(500).json({
      message: 'Erreur lors de la récupération de la liste des médecins.',
      erreur: erreur.message,
    });
  }
});

/**
 * GET /api/medecins/:id
 * Renvoie la fiche détaillée d'un médecin spécifique
 * Accès : Public ou authentifié
 */
routeur.get('/:id', async (requete, reponse) => {
  try {
    const identifiantMedecin = parseInt(requete.params.id, 10);

    if (Number.isNaN(identifiantMedecin)) {
      return reponse.status(400).json({
        message: 'L’identifiant du médecin fourni est invalide.',
      });
    }

    const [resultats] = await poolConnexions.query(
      `SELECT 
        m.id,
        m.utilisateur_id,
        m.nom,
        m.prenom,
        m.specialite,
        m.numero_ordre,
        m.duree_creneau_min,
        m.tarif,
        u.email,
        u.telephone,
        u.date_creation
      FROM medecins m
      INNER JOIN utilisateurs u ON m.utilisateur_id = u.id
      WHERE m.id = ?`,
      [identifiantMedecin]
    );

    if (resultats.length === 0) {
      return reponse.status(404).json({
        message: 'Médecin introuvable.',
      });
    }

    return reponse.status(200).json({
      succes: true,
      medecin: resultats[0],
    });
  } catch (erreur) {
    return reponse.status(500).json({
      message: 'Erreur lors de la consultation de la fiche du médecin.',
      erreur: erreur.message,
    });
  }
});

/**
 * POST /api/medecins
 * Crée un nouveau praticien (compte utilisateur avec role='MEDECIN' et profil médecin)
 * Protégé : Accessible uniquement par SECRETAIRE et ADMIN
 */
routeur.post(
  '/',
  verifierToken,
  autoriserRoles('SECRETAIRE', 'ADMIN'),
  async (requete, reponse) => {
    const {
      nom,
      prenom,
      email,
      mot_de_passe,
      telephone,
      specialite,
      numero_ordre,
      duree_creneau_min,
      tarif,
    } = requete.body;

    // Validation des champs indispensables
    if (!nom || !prenom || !email || !mot_de_passe || !specialite || !numero_ordre) {
      return reponse.status(400).json({
        message:
          'Champs obligatoires manquants : nom, prénom, email, mot de passe, spécialité et numéro d’ordre sont requis.',
      });
    }

    let connexionBdd;
    try {
      connexionBdd = await poolConnexions.getConnection();

      // 1. Contrôle de l'unicité de l'adresse courriel
      const [courrielsExistants] = await connexionBdd.query(
        'SELECT id FROM utilisateurs WHERE email = ?',
        [email.toLowerCase().trim()]
      );

      if (courrielsExistants.length > 0) {
        connexionBdd.release();
        return reponse.status(409).json({
          message: 'Cette adresse courriel est déjà utilisée par un autre compte.',
        });
      }

      // 2. Contrôle de l'unicité du numéro d'ordre des médecins
      const [ordresExistants] = await connexionBdd.query(
        'SELECT id FROM medecins WHERE numero_ordre = ?',
        [numero_ordre.trim()]
      );

      if (ordresExistants.length > 0) {
        connexionBdd.release();
        return reponse.status(409).json({
          message: 'Ce numéro d’ordre est déjà enregistré pour un autre praticien.',
        });
      }

      // 3. Début de la transaction SQL
      await connexionBdd.beginTransaction();

      // Hachage du mot de passe
      const sel = await bcrypt.genSalt(10);
      const motDePasseHache = await bcrypt.hash(mot_de_passe, sel);

      // Insertion du compte utilisateur
      const [resultatUtilisateur] = await connexionBdd.query(
        'INSERT INTO utilisateurs (email, mot_de_passe, telephone, role) VALUES (?, ?, ?, ?)',
        [email.toLowerCase().trim(), motDePasseHache, telephone || null, 'MEDECIN']
      );

      const identifiantUtilisateur = resultatUtilisateur.insertId;

      // Insertion de la fiche praticien
      const dureeCreneau = duree_creneau_min ? parseInt(duree_creneau_min, 10) : 30;
      const montantTarif = tarif !== undefined && tarif !== null && tarif !== ''
        ? parseFloat(tarif)
        : null;

      const [resultatMedecin] = await connexionBdd.query(
        `INSERT INTO medecins (
          utilisateur_id,
          nom,
          prenom,
          specialite,
          numero_ordre,
          duree_creneau_min,
          tarif
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          identifiantUtilisateur,
          nom.trim(),
          prenom.trim(),
          specialite.trim(),
          numero_ordre.trim(),
          dureeCreneau,
          montantTarif,
        ]
      );

      await connexionBdd.commit();

      const nouvelIdMedecin = resultatMedecin.insertId;

      // Récupération de la fiche créée
      const [nouveauMedecin] = await connexionBdd.query(
        `SELECT 
          m.id,
          m.utilisateur_id,
          m.nom,
          m.prenom,
          m.specialite,
          m.numero_ordre,
          m.duree_creneau_min,
          m.tarif,
          u.email,
          u.telephone
        FROM medecins m
        INNER JOIN utilisateurs u ON m.utilisateur_id = u.id
        WHERE m.id = ?`,
        [nouvelIdMedecin]
      );

      connexionBdd.release();

      return reponse.status(201).json({
        succes: true,
        message: 'Nouveau médecin enregistré avec succès dans l’annuaire.',
        medecin: nouveauMedecin[0],
      });
    } catch (erreur) {
      if (connexionBdd) {
        await connexionBdd.rollback();
        connexionBdd.release();
      }
      return reponse.status(500).json({
        message: 'Erreur lors de l’enregistrement du praticien.',
        erreur: erreur.message,
      });
    }
  }
);

/**
 * PUT /api/medecins/:id
 * Met à jour le profil professionnel d'un médecin
 * Protégé : MEDECIN (son propre profil), SECRETAIRE, ADMIN
 */
routeur.put(
  '/:id',
  verifierToken,
  autoriserRoles('MEDECIN', 'SECRETAIRE', 'ADMIN'),
  async (requete, reponse) => {
    const identifiantMedecin = parseInt(requete.params.id, 10);

    if (Number.isNaN(identifiantMedecin)) {
      return reponse.status(400).json({
        message: 'L’identifiant du médecin fourni est invalide.',
      });
    }

    let connexionBdd;
    try {
      connexionBdd = await poolConnexions.getConnection();

      // Recherche du médecin cible
      const [medecinsExistants] = await connexionBdd.query(
        'SELECT id, utilisateur_id, nom, prenom, specialite, numero_ordre, duree_creneau_min, tarif FROM medecins WHERE id = ?',
        [identifiantMedecin]
      );

      if (medecinsExistants.length === 0) {
        connexionBdd.release();
        return reponse.status(404).json({
          message: 'Médecin introuvable pour la mise à jour.',
        });
      }

      const ficheActuelle = medecinsExistants[0];

      // Vérification des privilèges si l'utilisateur connecté est médecin
      if (
        requete.utilisateur.role === 'MEDECIN' &&
        ficheActuelle.utilisateur_id !== requete.utilisateur.id
      ) {
        connexionBdd.release();
        return reponse.status(403).json({
          message: 'Accès refusé : vous n’êtes pas autorisé à modifier le profil d’un autre médecin.',
        });
      }

      const {
        nom,
        prenom,
        specialite,
        numero_ordre,
        duree_creneau_min,
        tarif,
        telephone,
      } = requete.body;

      // Si le numéro d'ordre est modifié, vérifier qu'il reste unique
      if (numero_ordre && numero_ordre.trim() !== ficheActuelle.numero_ordre) {
        const [doublonOrdre] = await connexionBdd.query(
          'SELECT id FROM medecins WHERE numero_ordre = ? AND id != ?',
          [numero_ordre.trim(), identifiantMedecin]
        );
        if (doublonOrdre.length > 0) {
          connexionBdd.release();
          return reponse.status(409).json({
            message: 'Ce numéro d’ordre est déjà utilisé par un autre médecin.',
          });
        }
      }

      await connexionBdd.beginTransaction();

      // Mise à jour de la table medecins
      await connexionBdd.query(
        `UPDATE medecins
         SET nom = COALESCE(?, nom),
             prenom = COALESCE(?, prenom),
             specialite = COALESCE(?, specialite),
             numero_ordre = COALESCE(?, numero_ordre),
             duree_creneau_min = COALESCE(?, duree_creneau_min),
             tarif = ?
         WHERE id = ?`,
        [
          nom !== undefined ? nom.trim() : ficheActuelle.nom,
          prenom !== undefined ? prenom.trim() : ficheActuelle.prenom,
          specialite !== undefined ? specialite.trim() : ficheActuelle.specialite,
          numero_ordre !== undefined ? numero_ordre.trim() : ficheActuelle.numero_ordre,
          duree_creneau_min !== undefined ? parseInt(duree_creneau_min, 10) : ficheActuelle.duree_creneau_min,
          tarif !== undefined ? (tarif !== '' && tarif !== null ? parseFloat(tarif) : null) : ficheActuelle.tarif,
          identifiantMedecin,
        ]
      );

      // Mise à jour du téléphone dans la table utilisateurs si précisé
      if (telephone !== undefined) {
        await connexionBdd.query(
          'UPDATE utilisateurs SET telephone = ? WHERE id = ?',
          [telephone || null, ficheActuelle.utilisateur_id]
        );
      }

      await connexionBdd.commit();

      // Récupération de la fiche actualisée
      const [medecinActualise] = await connexionBdd.query(
        `SELECT 
          m.id,
          m.utilisateur_id,
          m.nom,
          m.prenom,
          m.specialite,
          m.numero_ordre,
          m.duree_creneau_min,
          m.tarif,
          u.email,
          u.telephone
        FROM medecins m
        INNER JOIN utilisateurs u ON m.utilisateur_id = u.id
        WHERE m.id = ?`,
        [identifiantMedecin]
      );

      connexionBdd.release();

      return reponse.status(200).json({
        succes: true,
        message: 'Profil professionnel du médecin mis à jour avec succès.',
        medecin: medecinActualise[0],
      });
    } catch (erreur) {
      if (connexionBdd) {
        await connexionBdd.rollback();
        connexionBdd.release();
      }
      return reponse.status(500).json({
        message: 'Erreur lors de la mise à jour du profil médecin.',
        erreur: erreur.message,
      });
    }
  }
);

export default routeur;
