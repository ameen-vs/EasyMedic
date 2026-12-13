// Configuration et connexion au pool de base de données MySQL
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

// Chargement des variables d'environnement
dotenv.config();

// Création du pool de connexions
const poolConnexions = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3307,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'easymedic',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Test immédiat de la connectivité avec la base de données
export const testerConnexion = async () => {
  try {
    const connexion = await poolConnexions.getConnection();
    console.log('Connexion à la base de données MySQL "easymedic" établie avec succès.');
    connexion.release();
    return true;
  } catch (erreur) {
    console.warn(
      'Avertissement : Impossible de se connecter à la base de données MySQL pour le moment.',
      erreur.code,
      erreur.message
    );
    return false;
  }
};

/**
 * Migration SQL sécurisée au démarrage pour assurer la prise en charge
 * de tous les statuts du parcours patient en cabinet.
 */
export const migrerSchemaRendezVous = async () => {
  try {
    await poolConnexions.query(
      `UPDATE rendez_vous SET statut = 'CONFIRME' WHERE statut = 'PLANIFIE'`
    );
    await poolConnexions.query(
      `UPDATE rendez_vous SET statut = 'ANNULE' WHERE statut = 'ABSENT'`
    );
    await poolConnexions.query(
      `ALTER TABLE rendez_vous
       MODIFY COLUMN statut ENUM('EN_ATTENTE','CONFIRME','EN_SALLE','EN_COURS','TERMINE','ANNULE')
       NOT NULL DEFAULT 'CONFIRME'`
    );
    await poolConnexions.query(
      `UPDATE rendez_vous SET statut = 'CONFIRME' WHERE statut = '' OR statut IS NULL`
    );
    console.log('Vérification et migration du schéma "rendez_vous.statut" effectuées.');
  } catch (erreur) {
    console.warn(
      'Avertissement : Migration du schéma "rendez_vous.statut" ignorée ou impossible :',
      erreur.message
    );
  }
};

/**
 * Création et migration SQL sécurisée de la table `consultations` au démarrage.
 */
export const migrerSchemaConsultations = async () => {
  try {
    await poolConnexions.query(`
      CREATE TABLE IF NOT EXISTS consultations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        rendez_vous_id INT NOT NULL UNIQUE,
        medecin_id INT NOT NULL,
        patient_id INT NOT NULL,
        date_consultation DATETIME DEFAULT CURRENT_TIMESTAMP,
        diagnostic TEXT NOT NULL,
        observations TEXT NULL,
        prescription TEXT NULL,
        recommandations TEXT NULL,
        CONSTRAINT fk_consultations_rendez_vous
          FOREIGN KEY (rendez_vous_id) REFERENCES rendez_vous (id)
          ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_consultations_medecin
          FOREIGN KEY (medecin_id) REFERENCES medecins (id)
          ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_consultations_patient
          FOREIGN KEY (patient_id) REFERENCES patients (id)
          ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    const [colonnes] = await poolConnexions.query('SHOW COLUMNS FROM consultations');
    const nomsColonnes = new Set(colonnes.map((colonne) => colonne.Field));

    if (!nomsColonnes.has('medecin_id')) {
      await poolConnexions.query(
        'ALTER TABLE consultations ADD COLUMN medecin_id INT NULL AFTER rendez_vous_id'
      );
      await poolConnexions.query(`
        UPDATE consultations c
        INNER JOIN rendez_vous r ON c.rendez_vous_id = r.id
        SET c.medecin_id = r.medecin_id
        WHERE c.medecin_id IS NULL
      `);
    }

    if (!nomsColonnes.has('patient_id')) {
      await poolConnexions.query(
        'ALTER TABLE consultations ADD COLUMN patient_id INT NULL AFTER medecin_id'
      );
      await poolConnexions.query(`
        UPDATE consultations c
        INNER JOIN rendez_vous r ON c.rendez_vous_id = r.id
        SET c.patient_id = r.patient_id
        WHERE c.patient_id IS NULL
      `);
    }

    if (!nomsColonnes.has('observations')) {
      await poolConnexions.query(
        'ALTER TABLE consultations ADD COLUMN observations TEXT NULL AFTER diagnostic'
      );
      if (nomsColonnes.has('notes_cliniques')) {
        await poolConnexions.query(
          'UPDATE consultations SET observations = notes_cliniques WHERE observations IS NULL'
        );
      }
    }

    if (!nomsColonnes.has('recommandations')) {
      await poolConnexions.query(
        'ALTER TABLE consultations ADD COLUMN recommandations TEXT NULL AFTER prescription'
      );
    }

    await poolConnexions.query(
      'ALTER TABLE consultations MODIFY COLUMN date_consultation DATETIME DEFAULT CURRENT_TIMESTAMP'
    );

    console.log('Vérification et migration du schéma "consultations" effectuées.');
  } catch (erreur) {
    console.warn(
      'Avertissement : Migration du schéma "consultations" ignorée ou impossible :',
      erreur.message
    );
  }
};

export default poolConnexions;

