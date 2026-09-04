-- Au Bon Ludiste — jeu de données de développement
-- Aucun mot de passe réel, aucun secret, aucun compte utilisateur.
-- Le premier administrateur se crée via la CLI backend (`npm run create-admin`), pas par ce seed.

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE reglement;
TRUNCATE TABLE ligne_commande;
TRUNCATE TABLE commande;
TRUNCATE TABLE occupation_table;
TRUNCATE TABLE reservation;
TRUNCATE TABLE format_consommation;
TRUNCATE TABLE consommation;
TRUNCATE TABLE categorie_consommation;
TRUNCATE TABLE jeu_type_jeu;
TRUNCATE TABLE jeu;
TRUNCATE TABLE type_jeu;
TRUNCATE TABLE table_bar;
TRUNCATE TABLE horaire_hebdomadaire;
TRUNCATE TABLE fermeture_exceptionnelle;
TRUNCATE TABLE mode_paiement;
TRUNCATE TABLE utilisateur;

SET FOREIGN_KEY_CHECKS = 1;

INSERT INTO type_jeu (type_jeu_id, libelle, actif) VALUES
  (1, 'ambiance', 1),
  (2, 'familial', 1),
  (3, 'initié', 1),
  (4, 'expert', 1),
  (5, 'coopératif', 1),
  (6, 'duel', 1);

INSERT INTO jeu (
  jeu_id, nom, description, age_minimum, joueurs_min, joueurs_max, duree_moyenne, disponible
) VALUES
  (1, 'Codenames', 'Association d’idées en équipes.', 10, 4, 8, 15, 1),
  (2, 'Les Aventuriers du Rail', 'Construction de routes ferroviaires.', 8, 2, 5, 45, 1),
  (3, '7 Wonders', 'Draft de cartes et civilisation.', 10, 3, 7, 30, 1),
  (4, 'The Mind', 'Coopération sans communication.', 8, 2, 4, 20, 1),
  (5, 'Splendor', 'Moteur de ressources et prestige.', 10, 2, 4, 30, 1),
  (6, 'Unlock! Mystery Adventures', 'Escape game coopératif.', 10, 2, 6, 60, 0);

INSERT INTO jeu_type_jeu (jeu_id, type_jeu_id) VALUES
  (1, 1),
  (1, 2),
  (2, 2),
  (2, 3),
  (3, 3),
  (4, 1),
  (4, 5),
  (5, 2),
  (5, 3),
  (6, 3),
  (6, 5);

INSERT INTO categorie_consommation (categorie_consommation_id, libelle, actif) VALUES
  (1, 'Bières', 1),
  (2, 'Softs', 1),
  (3, 'Boissons chaudes', 1),
  (4, 'Snacks', 1);

INSERT INTO consommation (
  consommation_id, nom, description, disponible, categorie_consommation_id
) VALUES
  (1, 'Bière blonde', 'Pression maison.', 1, 1),
  (2, 'Cola', NULL, 1, 2),
  (3, 'Café', 'Expresso.', 1, 3),
  (4, 'Planche fromage', 'Portion à partager.', 1, 4),
  (5, 'Limonade artisanale', 'Hors carte saisonnière.', 0, 2);

INSERT INTO format_consommation (
  format_consommation_id, consommation_id, libelle, prix, actif
) VALUES
  (1, 1, '25 cl', 3.50, 1),
  (2, 1, '50 cl', 6.00, 1),
  (3, 1, 'bouteille 33 cl', 4.50, 1),
  (4, 2, '33 cl', 3.00, 1),
  (5, 2, '50 cl', 4.50, 1),
  (6, 3, 'tasse', 2.00, 1),
  (7, 4, 'portion', 8.00, 1),
  (8, 5, '33 cl', 3.50, 0);

INSERT INTO table_bar (table_bar_id, numero, capacite, actif) VALUES
  (1, '1', 2, 1),
  (2, '2', 4, 1),
  (3, '3', 4, 1),
  (4, '4', 6, 1),
  (5, '5', 6, 1),
  (6, '6', 8, 1),
  (7, '7', 4, 0);

INSERT INTO horaire_hebdomadaire (
  horaire_hebdomadaire_id, jour_semaine, heure_ouverture, heure_fermeture, ferme
) VALUES
  (1, 1, NULL, NULL, 1),
  (2, 2, '17:00:00', '23:00:00', 0),
  (3, 3, '17:00:00', '23:00:00', 0),
  (4, 4, '17:00:00', '23:00:00', 0),
  (5, 5, '17:00:00', '23:30:00', 0),
  (6, 6, '18:00:00', '02:00:00', 0),
  (7, 7, '15:00:00', '21:00:00', 0);

INSERT INTO fermeture_exceptionnelle (fermeture_exceptionnelle_id, date_fermeture, motif) VALUES
  (1, '2026-12-25', 'Fermeture de Noël');

INSERT INTO mode_paiement (mode_paiement_id, libelle, actif) VALUES
  (1, 'Carte bancaire', 1),
  (2, 'Espèces', 1);

-- Réservations de démonstration (coordonnées fictives).
INSERT INTO reservation (
  reservation_id, nom, email, telephone, date_reservation, heure_arrivee,
  nombre_personnes, statut, motif_refus, motif_annulation, annulee_par,
  table_bar_id
) VALUES
  (1, 'Martin', 'lea.martin@example.test', '0000000001', '2026-09-10', '18:30:00',
    4, 'EN_ATTENTE', NULL, NULL, NULL, NULL),
  (2, 'Bernard', 'paul.bernard@example.test', '0000000002', '2026-09-11', '19:00:00',
    5, 'CONFIRMEE', NULL, NULL, NULL, 4),
  (3, 'Petit', 'nina.petit@example.test', '0000000003', '2026-09-12', '20:00:00',
    12, 'REFUSEE', 'Groupe trop important pour la salle ce soir.', NULL, NULL, NULL),
  (4, 'Durand', 'hugo.durand@example.test', '0000000004', '2026-09-08', '18:00:00',
    2, 'ANNULEE', NULL, NULL, 'CLIENT', NULL),
  (5, 'Leroy', 'chloe.leroy@example.test', '0000000005', '2026-09-09', '19:30:00',
    3, 'ANNULEE', NULL, 'Demande du personnel : événement privé.', 'PERSONNEL', NULL),
  (6, 'Moreau', 'adam.moreau@example.test', '0000000006', '2026-09-03', '17:30:00',
    4, 'HONOREE', NULL, NULL, NULL, 2);

INSERT INTO occupation_table (
  occupation_table_id, table_bar_id, reservation_id,
  date_heure_arrivee, date_heure_depart, nombre_personnes
) VALUES
  (1, 2, 6, '2026-09-03 17:35:00', '2026-09-03 20:10:00', 4),
  (2, 3, NULL, '2026-09-03 18:00:00', NULL, 3);

INSERT INTO commande (
  commande_id, occupation_table_id, date_heure_creation, statut, montant_total
) VALUES
  (1, 1, '2026-09-03 17:50:00', 'CLOTUREE', 20.00),
  (2, 2, '2026-09-03 18:10:00', 'OUVERTE', 6.00);

INSERT INTO ligne_commande (
  ligne_commande_id, commande_id, format_consommation_id, quantite, prix_unitaire
) VALUES
  (1, 1, 2, 2, 6.00),
  (2, 1, 7, 1, 8.00),
  (3, 2, 2, 1, 6.00);

INSERT INTO reglement (reglement_id, commande_id, mode_paiement_id, montant) VALUES
  (1, 1, 1, 12.00),
  (2, 1, 2, 8.00);
