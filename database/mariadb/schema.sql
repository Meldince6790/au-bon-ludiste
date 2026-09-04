-- Au Bon Ludiste — schéma MariaDB (développement)
-- Source de vérité métier et transactionnelle.
-- Recréer la structure est volontairement destructeur : adapté au reset de dev,
-- pas à la production.

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS reglement;
DROP TABLE IF EXISTS ligne_commande;
DROP TABLE IF EXISTS commande;
DROP TABLE IF EXISTS occupation_table;
DROP TABLE IF EXISTS reservation;
DROP TABLE IF EXISTS format_consommation;
DROP TABLE IF EXISTS consommation;
DROP TABLE IF EXISTS categorie_consommation;
DROP TABLE IF EXISTS jeu_type_jeu;
DROP TABLE IF EXISTS jeu;
DROP TABLE IF EXISTS type_jeu;
DROP TABLE IF EXISTS table_bar;
DROP TABLE IF EXISTS horaire_hebdomadaire;
DROP TABLE IF EXISTS fermeture_exceptionnelle;
DROP TABLE IF EXISTS mode_paiement;
DROP TABLE IF EXISTS utilisateur;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE type_jeu (
  type_jeu_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  libelle VARCHAR(80) NOT NULL,
  actif TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (type_jeu_id),
  UNIQUE KEY uk_type_jeu_libelle (libelle)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE jeu (
  jeu_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nom VARCHAR(150) NOT NULL,
  description TEXT NULL,
  age_minimum TINYINT UNSIGNED NOT NULL,
  joueurs_min TINYINT UNSIGNED NOT NULL,
  joueurs_max TINYINT UNSIGNED NOT NULL,
  duree_moyenne SMALLINT UNSIGNED NOT NULL COMMENT 'Durée moyenne en minutes',
  disponible TINYINT(1) NOT NULL DEFAULT 1 COMMENT '1 = visible ludothèque publique',
  PRIMARY KEY (jeu_id),
  KEY idx_jeu_disponible (disponible),
  KEY idx_jeu_filtres (age_minimum, joueurs_min, joueurs_max, duree_moyenne),
  CONSTRAINT chk_jeu_joueurs CHECK (joueurs_min >= 1 AND joueurs_max >= joueurs_min)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE jeu_type_jeu (
  jeu_id INT UNSIGNED NOT NULL,
  type_jeu_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (jeu_id, type_jeu_id),
  KEY idx_jeu_type_jeu_type (type_jeu_id),
  CONSTRAINT fk_jeu_type_jeu_jeu
    FOREIGN KEY (jeu_id) REFERENCES jeu (jeu_id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT fk_jeu_type_jeu_type
    FOREIGN KEY (type_jeu_id) REFERENCES type_jeu (type_jeu_id)
    ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE categorie_consommation (
  categorie_consommation_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  libelle VARCHAR(80) NOT NULL,
  actif TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (categorie_consommation_id),
  UNIQUE KEY uk_categorie_consommation_libelle (libelle)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE consommation (
  consommation_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nom VARCHAR(150) NOT NULL,
  description TEXT NULL,
  disponible TINYINT(1) NOT NULL DEFAULT 1 COMMENT '1 = visible carte publique',
  categorie_consommation_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (consommation_id),
  KEY idx_consommation_disponible (disponible),
  KEY idx_consommation_categorie (categorie_consommation_id),
  CONSTRAINT fk_consommation_categorie
    FOREIGN KEY (categorie_consommation_id)
    REFERENCES categorie_consommation (categorie_consommation_id)
    ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE format_consommation (
  format_consommation_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  consommation_id INT UNSIGNED NOT NULL,
  libelle VARCHAR(80) NOT NULL,
  prix DECIMAL(8, 2) NOT NULL,
  actif TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (format_consommation_id),
  UNIQUE KEY uk_format_consommation_libelle (consommation_id, libelle),
  CONSTRAINT fk_format_consommation
    FOREIGN KEY (consommation_id) REFERENCES consommation (consommation_id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT chk_format_prix CHECK (prix >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE table_bar (
  table_bar_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  numero VARCHAR(10) NOT NULL,
  capacite TINYINT UNSIGNED NOT NULL,
  actif TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (table_bar_id),
  UNIQUE KEY uk_table_bar_numero (numero),
  CONSTRAINT chk_table_bar_capacite CHECK (capacite >= 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE horaire_hebdomadaire (
  horaire_hebdomadaire_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  jour_semaine TINYINT UNSIGNED NOT NULL COMMENT '1 = lundi … 7 = dimanche',
  heure_ouverture TIME NULL COMMENT 'Début de service du jour',
  heure_fermeture TIME NULL COMMENT 'Si > ouverture : même jour ; si < ouverture : lendemain après minuit',
  ferme TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (horaire_hebdomadaire_id),
  UNIQUE KEY uk_horaire_jour (jour_semaine),
  CONSTRAINT chk_horaire_jour CHECK (jour_semaine BETWEEN 1 AND 7),
  -- Pas de contrainte heure_fermeture > heure_ouverture : 18:00 → 02:00 est valide.
  CONSTRAINT chk_horaire_ouvert CHECK (
    (ferme = 1 AND heure_ouverture IS NULL AND heure_fermeture IS NULL)
    OR
    (ferme = 0 AND heure_ouverture IS NOT NULL AND heure_fermeture IS NOT NULL)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE fermeture_exceptionnelle (
  fermeture_exceptionnelle_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  date_fermeture DATE NOT NULL,
  motif VARCHAR(255) NOT NULL,
  PRIMARY KEY (fermeture_exceptionnelle_id),
  UNIQUE KEY uk_fermeture_date (date_fermeture)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE utilisateur (
  utilisateur_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nom VARCHAR(100) NOT NULL,
  prenom VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('EMPLOYE', 'ADMINISTRATEUR') NOT NULL,
  actif TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (utilisateur_id),
  UNIQUE KEY uk_utilisateur_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE reservation (
  reservation_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nom VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  telephone VARCHAR(30) NOT NULL,
  date_reservation DATE NOT NULL,
  heure_arrivee TIME NOT NULL,
  nombre_personnes TINYINT UNSIGNED NOT NULL,
  statut ENUM(
    'EN_ATTENTE',
    'CONFIRMEE',
    'REFUSEE',
    'ANNULEE',
    'HONOREE',
    'NON_HONOREE'
  ) NOT NULL DEFAULT 'EN_ATTENTE',
  motif_refus TEXT NULL,
  motif_annulation TEXT NULL,
  annulee_par ENUM('CLIENT', 'PERSONNEL') NULL,
  token_annulation_hash VARCHAR(255) NULL,
  token_annulation_expire_le DATETIME NULL,
  table_bar_id INT UNSIGNED NULL,
  date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (reservation_id),
  KEY idx_reservation_date_statut (date_reservation, statut),
  KEY idx_reservation_email (email),
  KEY idx_reservation_table (table_bar_id),
  UNIQUE KEY uk_reservation_token_hash (token_annulation_hash),
  CONSTRAINT fk_reservation_table
    FOREIGN KEY (table_bar_id) REFERENCES table_bar (table_bar_id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT chk_reservation_personnes CHECK (nombre_personnes >= 1),
  CONSTRAINT chk_reservation_refus CHECK (
    statut <> 'REFUSEE'
    OR (motif_refus IS NOT NULL AND motif_refus <> '')
  ),
  CONSTRAINT chk_reservation_annulation CHECK (
    statut <> 'ANNULEE'
    OR (
      annulee_par IS NOT NULL
      AND (
        annulee_par <> 'PERSONNEL'
        OR (motif_annulation IS NOT NULL AND motif_annulation <> '')
      )
    )
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE occupation_table (
  occupation_table_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  table_bar_id INT UNSIGNED NOT NULL,
  reservation_id INT UNSIGNED NULL,
  date_heure_arrivee DATETIME NOT NULL,
  date_heure_depart DATETIME NULL,
  nombre_personnes TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (occupation_table_id),
  UNIQUE KEY uk_occupation_reservation (reservation_id),
  KEY idx_occupation_table_periode (table_bar_id, date_heure_depart),
  CONSTRAINT fk_occupation_table
    FOREIGN KEY (table_bar_id) REFERENCES table_bar (table_bar_id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT fk_occupation_reservation
    FOREIGN KEY (reservation_id) REFERENCES reservation (reservation_id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT chk_occupation_personnes CHECK (nombre_personnes >= 1),
  CONSTRAINT chk_occupation_periode CHECK (
    date_heure_depart IS NULL
    OR date_heure_depart >= date_heure_arrivee
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE commande (
  commande_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  occupation_table_id INT UNSIGNED NOT NULL,
  date_heure_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  statut ENUM('OUVERTE', 'CLOTUREE', 'ANNULEE') NOT NULL DEFAULT 'OUVERTE',
  montant_total DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (commande_id),
  UNIQUE KEY uk_commande_occupation (occupation_table_id),
  KEY idx_commande_statut_date (statut, date_heure_creation),
  CONSTRAINT fk_commande_occupation
    FOREIGN KEY (occupation_table_id) REFERENCES occupation_table (occupation_table_id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT chk_commande_montant CHECK (montant_total >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE ligne_commande (
  ligne_commande_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  commande_id INT UNSIGNED NOT NULL,
  format_consommation_id INT UNSIGNED NOT NULL,
  quantite SMALLINT UNSIGNED NOT NULL,
  prix_unitaire DECIMAL(8, 2) NOT NULL COMMENT 'Prix appliqué au moment de la vente',
  PRIMARY KEY (ligne_commande_id),
  UNIQUE KEY uk_ligne_commande_format (commande_id, format_consommation_id),
  KEY idx_ligne_commande_format (format_consommation_id),
  CONSTRAINT fk_ligne_commande
    FOREIGN KEY (commande_id) REFERENCES commande (commande_id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT fk_ligne_format
    FOREIGN KEY (format_consommation_id) REFERENCES format_consommation (format_consommation_id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT chk_ligne_quantite CHECK (quantite >= 1),
  CONSTRAINT chk_ligne_prix CHECK (prix_unitaire >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE mode_paiement (
  mode_paiement_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  libelle VARCHAR(80) NOT NULL,
  actif TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (mode_paiement_id),
  UNIQUE KEY uk_mode_paiement_libelle (libelle)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE reglement (
  reglement_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  commande_id INT UNSIGNED NOT NULL,
  mode_paiement_id INT UNSIGNED NOT NULL,
  montant DECIMAL(10, 2) NOT NULL,
  PRIMARY KEY (reglement_id),
  KEY idx_reglement_commande (commande_id),
  KEY idx_reglement_mode (mode_paiement_id),
  CONSTRAINT fk_reglement_commande
    FOREIGN KEY (commande_id) REFERENCES commande (commande_id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT fk_reglement_mode
    FOREIGN KEY (mode_paiement_id) REFERENCES mode_paiement (mode_paiement_id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT chk_reglement_montant CHECK (montant > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
