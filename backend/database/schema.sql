-- =====================================================================
-- Script de création de la base de données EasyMedic
-- Système de gestion des rendez-vous médicaux
-- =====================================================================

-- Création de la base de données avec encodage complet UTF-8
CREATE DATABASE IF NOT EXISTS `easymedic`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `easymedic`;

-- ---------------------------------------------------------------------
-- 1. Table des utilisateurs (comptes d'authentification)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `utilisateurs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `email` VARCHAR(191) NOT NULL UNIQUE,
  `mot_de_passe` VARCHAR(255) NOT NULL,
  `telephone` VARCHAR(20) NULL,
  `role` ENUM('PATIENT', 'MEDECIN', 'SECRETAIRE', 'ADMIN') NOT NULL,
  `date_creation` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_utilisateurs_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2. Table des patients (profil médical et administratif)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `patients` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `utilisateur_id` INT NOT NULL UNIQUE,
  `nom` VARCHAR(100) NOT NULL,
  `prenom` VARCHAR(100) NOT NULL,
  `date_naissance` DATE NULL,
  `numero_dossier` VARCHAR(50) NOT NULL UNIQUE,
  `allergies` TEXT NULL,
  `antecedents` TEXT NULL,
  CONSTRAINT `fk_patients_utilisateur`
    FOREIGN KEY (`utilisateur_id`) REFERENCES `utilisateurs` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX `idx_patients_nom_prenom` (`nom`, `prenom`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 3. Table des médecins (praticiens de santé)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `medecins` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `utilisateur_id` INT NOT NULL UNIQUE,
  `nom` VARCHAR(100) NOT NULL,
  `prenom` VARCHAR(100) NOT NULL,
  `specialite` VARCHAR(100) NOT NULL,
  `numero_ordre` VARCHAR(50) NOT NULL UNIQUE,
  `duree_creneau_min` INT DEFAULT 30,
  `tarif` DECIMAL(10,2) NULL,
  CONSTRAINT `fk_medecins_utilisateur`
    FOREIGN KEY (`utilisateur_id`) REFERENCES `utilisateurs` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX `idx_medecins_specialite` (`specialite`),
  INDEX `idx_medecins_nom_prenom` (`nom`, `prenom`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 4. Table des disponibilités (planning d'ouverture et congés)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `disponibilites` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `medecin_id` INT NOT NULL,
  `jour_semaine` TINYINT NULL COMMENT '1=Lundi à 7=Dimanche',
  `date_specifique` DATE NULL,
  `heure_debut` TIME NOT NULL,
  `heure_fin` TIME NOT NULL,
  `type_flux` ENUM('OUVERT', 'CONGE') DEFAULT 'OUVERT',
  `description` VARCHAR(255) NULL,
  CONSTRAINT `fk_disponibilites_medecin`
    FOREIGN KEY (`medecin_id`) REFERENCES `medecins` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX `idx_disponibilites_medecin` (`medecin_id`),
  INDEX `idx_disponibilites_date` (`date_specifique`),
  INDEX `idx_disponibilites_jour` (`jour_semaine`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 5. Table des rendez-vous
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `rendez_vous` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `patient_id` INT NOT NULL,
  `medecin_id` INT NOT NULL,
  `date_heure_debut` DATETIME NOT NULL,
  `date_heure_fin` DATETIME NOT NULL,
  `statut` ENUM('EN_ATTENTE', 'CONFIRME', 'EN_SALLE', 'EN_COURS', 'TERMINE', 'ANNULE') NOT NULL DEFAULT 'CONFIRME',
  `motif` VARCHAR(255) NULL,
  CONSTRAINT `fk_rdv_patient`
    FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_rdv_medecin`
    FOREIGN KEY (`medecin_id`) REFERENCES `medecins` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX `idx_rdv_patient` (`patient_id`),
  INDEX `idx_rdv_medecin` (`medecin_id`),
  INDEX `idx_rdv_debut` (`date_heure_debut`),
  INDEX `idx_rdv_statut` (`statut`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 6. Table des consultations (dossier médical et ordonnances)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `consultations` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `rendez_vous_id` INT NOT NULL UNIQUE,
  `medecin_id` INT NOT NULL,
  `patient_id` INT NOT NULL,
  `date_consultation` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `diagnostic` TEXT NOT NULL,
  `observations` TEXT NULL,
  `prescription` TEXT NULL,
  `recommandations` TEXT NULL,
  CONSTRAINT `fk_consultations_rendez_vous`
    FOREIGN KEY (`rendez_vous_id`) REFERENCES `rendez_vous` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_consultations_medecin`
    FOREIGN KEY (`medecin_id`) REFERENCES `medecins` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_consultations_patient`
    FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX `idx_consultations_medecin` (`medecin_id`),
  INDEX `idx_consultations_patient` (`patient_id`),
  INDEX `idx_consultations_date` (`date_consultation`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

