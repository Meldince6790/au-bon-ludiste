# MCD — Au Bon Ludiste

Modèle conceptuel des données métier. MariaDB est la source de vérité transactionnelle. MongoDB n’appartient pas à ce MCD : il historise uniquement des snapshots statistiques calculés à la demande.

Aucune table **CLIENT** : le client n’a pas de compte. Ses coordonnées sont portées par la réservation.

## Entités MariaDB

### TYPE_JEU

Types administrables de la ludothèque (ambiance, familial, initié, expert, coopératif, duel, etc.).

| Attribut | Rôle |
| --- | --- |
| `type_jeu_id` | Identifiant |
| `libelle` | Nom du type, unique |
| `actif` | Désactivation logique (un type inactif n’est plus proposé à l’affectation, l’historique des jeux est conservé) |

### JEU

Un enregistrement = un jeu physique unique de la ludothèque. Pas d’exemplaires multiples, pas de réservation de jeu, pas d’affectation à une table ou à une partie.

| Attribut | Rôle |
| --- | --- |
| `jeu_id` | Identifiant |
| `nom` | Titre |
| `description` | Présentation |
| `age_minimum` | Âge minimum conseillé (filtre public) |
| `joueurs_min` | Nombre minimum de joueurs (filtre public) |
| `joueurs_max` | Nombre maximum de joueurs (filtre public) |
| `duree_moyenne` | Durée moyenne en minutes (filtre public) |
| `disponible` | `true` : visible dans la ludothèque publique ; `false` : masqué, conservé en base |

### JEU_TYPE_JEU

Table associative many-to-many. Un jeu peut avoir plusieurs types ; un type peut concerner plusieurs jeux.

| Attribut | Rôle |
| --- | --- |
| `jeu_id` | Identifiant du jeu |
| `type_jeu_id` | Identifiant du type |

Identifiant : couple (`jeu_id`, `type_jeu_id`).

### CATEGORIE_CONSOMMATION

Catégories administrables de la carte (boissons, softs, snacks, etc.).

| Attribut | Rôle |
| --- | --- |
| `categorie_consommation_id` | Identifiant |
| `libelle` | Libellé unique |
| `actif` | Désactivation logique |

### CONSOMMATION

Produit de la carte. Le site public permet uniquement la consultation. Les commandes sont saisies par le personnel.

| Attribut | Rôle |
| --- | --- |
| `consommation_id` | Identifiant |
| `nom` | Nom affiché |
| `description` | Présentation optionnelle |
| `disponible` | Visible ou masquée sur la carte publique |
| `categorie_consommation_id` | Catégorie obligatoire |

### FORMAT_CONSOMMATION

Tarif / conditionnement d’une consommation (25 cl, 50 cl, bouteille, tasse, etc.).

| Attribut | Rôle |
| --- | --- |
| `format_consommation_id` | Identifiant |
| `consommation_id` | Consommation parente |
| `libelle` | Libellé du format |
| `prix` | Tarif courant (`DECIMAL`) |
| `actif` | Désactivation logique (une suppression physique casserait l’historique des lignes de commande) |

Le couple (`consommation_id`, `libelle`) est unique.

### TABLE_BAR

Table physique numérotée. Pas de coordonnées X/Y.

| Attribut | Rôle |
| --- | --- |
| `table_bar_id` | Identifiant |
| `numero` | Numéro unique affiché |
| `capacite` | Nombre de places |
| `actif` | Désactivation logique (pas de suppression physique s’il existe un historique) |

L’état libre / occupé **n’est pas stocké** sur cette entité : il se déduit des occupations ouvertes et des réservations pertinentes.

### HORAIRE_HEBDOMADAIRE

Grille récurrente, un enregistrement par jour de semaine.

| Attribut | Rôle |
| --- | --- |
| `horaire_hebdomadaire_id` | Identifiant |
| `jour_semaine` | 1 = lundi … 7 = dimanche (ISO 8601) |
| `heure_ouverture` | Heure d’ouverture si le jour n’est pas fermé |
| `heure_fermeture` | Heure de fermeture si le jour n’est pas fermé |
| `ferme` | Jour habituellement fermé |

`jour_semaine` est unique.

Si `ferme = 1`, `heure_ouverture` et `heure_fermeture` sont NULL. Si `ferme = 0`, les deux heures sont obligatoires.

Convention des horaires :
- `heure_fermeture > heure_ouverture` : fermeture le **même jour** (ex. 17:00 → 23:00) ;
- `heure_fermeture < heure_ouverture` : fermeture **après minuit, le lendemain** (ex. 18:00 → 02:00).

Le schéma n’impose pas `heure_fermeture > heure_ouverture`. La validation des réservations (jour fermé, hors horaires, fermeture exceptionnelle, overnight) est appliquée dans `ReservationService`.

### FERMETURE_EXCEPTIONNELLE

Fermeture ponctuelle (jour férié, événement, etc.).

| Attribut | Rôle |
| --- | --- |
| `fermeture_exceptionnelle_id` | Identifiant |
| `date_fermeture` | Date unique |
| `motif` | Motif obligatoire |

### UTILISATEUR

Compte du **personnel** uniquement. Deux rôles : `EMPLOYE`, `ADMINISTRATEUR`.

| Attribut | Rôle |
| --- | --- |
| `utilisateur_id` | Identifiant |
| `nom` | Nom |
| `prenom` | Prénom |
| `email` | Unique, identifiant de connexion |
| `password_hash` | Empreinte bcrypt du mot de passe (coût 12) |
| `role` | `EMPLOYE` ou `ADMINISTRATEUR` |
| `actif` | Un compte inactif ne pourra pas se connecter |

### RESERVATION

Demande sans compte. Pas d’heure de fin : la durée de présence n’est pas prévisible.

| Attribut | Rôle |
| --- | --- |
| `reservation_id` | Identifiant |
| `nom` | Nom du contact |
| `email` | Email du contact |
| `telephone` | Téléphone du contact |
| `date_reservation` | Jour de venue |
| `heure_arrivee` | Heure d’arrivée prévue |
| `nombre_personnes` | Taille du groupe |
| `statut` | Voir statuts ci-dessous |
| `motif_refus` | Obligatoire si `REFUSEE` |
| `motif_annulation` | Obligatoire si `ANNULEE` par le personnel |
| `annulee_par` | `CLIENT` ou `PERSONNEL` si `ANNULEE`, sinon NULL |
| `token_annulation_hash` | Empreinte du jeton d’annulation (affiché une fois au client, pas d’e-mail) |
| `token_annulation_expire_le` | Expiration du jeton |
| `table_bar_id` | Table pré-affectée, optionnelle |
| `date_creation` | Horodatage de la demande |

Statuts : `EN_ATTENTE`, `CONFIRMEE`, `REFUSEE`, `ANNULEE`, `HONOREE`, `NON_HONOREE`.

Une nouvelle demande est créée en `EN_ATTENTE`.

### OCCUPATION_TABLE

Utilisation réelle d’une table. L’heure de départ est NULL tant que le groupe est présent.

| Attribut | Rôle |
| --- | --- |
| `occupation_table_id` | Identifiant |
| `table_bar_id` | Table occupée (figée une fois l’occupation commencée) |
| `reservation_id` | Réservation liée, NULL si walk-in |
| `date_heure_arrivee` | Début d’occupation |
| `date_heure_depart` | Fin d’occupation, nullable |
| `nombre_personnes` | Effectif réel |

### COMMANDE

Au plus une commande par occupation. Une occupation peut n’avoir aucune commande.

| Attribut | Rôle |
| --- | --- |
| `commande_id` | Identifiant |
| `occupation_table_id` | Occupation unique associée |
| `date_heure_creation` | Création |
| `statut` | `OUVERTE`, `CLOTUREE`, `ANNULEE` |
| `montant_total` | Total conservé pour l’historique et le contrôle des règlements |

### LIGNE_COMMANDE

Ligne vendue. Pointe vers le **format** réellement commandé. `prix_unitaire` est le prix appliqué au moment de la vente.

| Attribut | Rôle |
| --- | --- |
| `ligne_commande_id` | Identifiant |
| `commande_id` | Commande |
| `format_consommation_id` | Format vendu |
| `quantite` | Quantité |
| `prix_unitaire` | Prix historique (`DECIMAL`) |

### MODE_PAIEMENT

Moyens de paiement administrables (CB, espèces, etc.). Pas de pourboire.

| Attribut | Rôle |
| --- | --- |
| `mode_paiement_id` | Identifiant |
| `libelle` | Libellé unique |
| `actif` | Désactivation logique |

### REGLEMENT

Un règlement partiel. Plusieurs règlements par commande sont possibles.

| Attribut | Rôle |
| --- | --- |
| `reglement_id` | Identifiant |
| `commande_id` | Commande réglée |
| `mode_paiement_id` | Mode utilisé |
| `montant` | Montant (`DECIMAL`) |

## Relations et cardinalités

| Relation | Cardinalités | Commentaire |
| --- | --- | --- |
| TYPE_JEU — JEU | 0,n — 0,n | Via JEU_TYPE_JEU |
| CATEGORIE_CONSOMMATION — CONSOMMATION | 0,n — 1,1 | Toute consommation a une catégorie |
| CONSOMMATION — FORMAT_CONSOMMATION | 0,n — 1,1 | Plusieurs tarifs par produit |
| TABLE_BAR — RESERVATION | 0,n — 0,1 | Pré-affectation optionnelle |
| TABLE_BAR — OCCUPATION_TABLE | 0,n — 1,1 | Toute occupation a une table |
| RESERVATION — OCCUPATION_TABLE | 0,1 — 0,1 | Walk-in : occupation sans réservation |
| OCCUPATION_TABLE — COMMANDE | 0,1 — 1,1 | Au plus une commande par occupation |
| COMMANDE — LIGNE_COMMANDE | 0,n — 1,1 | |
| FORMAT_CONSOMMATION — LIGNE_COMMANDE | 0,n — 1,1 | Historique des ventes |
| COMMANDE — REGLEMENT | 0,n — 1,1 | Paiements multiples |
| MODE_PAIEMENT — REGLEMENT | 0,n — 1,1 | |

HORAIRE_HEBDOMADAIRE, FERMETURE_EXCEPTIONNELLE et UTILISATEUR n’ont pas de clé étrangère vers les autres entités : les horaires et fermetures contraignent les réservations et le taux d’occupation **dans les services**, pas par FK.

## Diagramme

Vue simplifiée des relations principales (attributs non exhaustifs). Référence : `database/mariadb/schema.sql`. Le fichier [diagrammes/mcd.svg](diagrammes/mcd.svg) reprend cette vue.

```mermaid
erDiagram
    TYPE_JEU ||--o{ JEU_TYPE_JEU : classifie
    JEU ||--o{ JEU_TYPE_JEU : possede
    CATEGORIE_CONSOMMATION ||--o{ CONSOMMATION : regroupe
    CONSOMMATION ||--o{ FORMAT_CONSOMMATION : propose
    TABLE_BAR ||--o{ RESERVATION : pre_affecte
    TABLE_BAR ||--o{ OCCUPATION_TABLE : accueille
    RESERVATION ||--o| OCCUPATION_TABLE : honore
    OCCUPATION_TABLE ||--o| COMMANDE : facture
    COMMANDE ||--o{ LIGNE_COMMANDE : contient
    FORMAT_CONSOMMATION ||--o{ LIGNE_COMMANDE : vendu_comme
    COMMANDE ||--o{ REGLEMENT : recouvre
    MODE_PAIEMENT ||--o{ REGLEMENT : utilise

    TYPE_JEU {
        int type_jeu_id PK
        string libelle UK
        bool actif
    }
    JEU {
        int jeu_id PK
        string nom
        int age_minimum
        int joueurs_min
        int joueurs_max
        int duree_moyenne
        bool disponible
    }
    RESERVATION {
        int reservation_id PK
        string nom
        string email
        date date_reservation
        time heure_arrivee
        string statut
        int table_bar_id FK
    }
    OCCUPATION_TABLE {
        int occupation_table_id PK
        int table_bar_id FK
        int reservation_id FK
        datetime date_heure_arrivee
        datetime date_heure_depart
    }
    COMMANDE {
        int commande_id PK
        int occupation_table_id FK
        string statut
        decimal montant_total
    }
```

## Contraintes métier importantes (services)

Ces règles sont portées par le modèle autant que possible (NULL, UNIQUE, CHECK) et, pour le reste, par les **services** actuels. Détail d’implémentation : [architecture.md](architecture.md).

### Ludothèque et carte

- La ludothèque publique n’affiche que les jeux `disponible = true`.
- Un jeu ne peut être rendu `disponible = true` que s’il possède au moins un `TYPE_JEU` associé (règle Service, pas de trigger SQL).
- Filtres publics : type, âge minimum, joueurs min, joueurs max, durée moyenne.
- La carte publique n’affiche que les consommations `disponible = true` (et, côté service, les formats `actif`).
- Une consommation ne peut être rendue `disponible = true` que si elle possède au moins un `FORMAT_CONSOMMATION` actif (règle Service, pas de trigger SQL).
- Le client ne commande pas depuis le site.

### Réservations

- Création toujours en `EN_ATTENTE`.
- `REFUSEE` : `motif_refus` obligatoire.
- `ANNULEE` par le personnel : `annulee_par = PERSONNEL` et `motif_annulation` obligatoire.
- `ANNULEE` par le client (jeton) : `annulee_par = CLIENT`, pas de motif.
- Jeton d’annulation : seul le hash et une date d’expiration sont stockés. Le jeton en clair est renvoyé à la création puis saisi sur `/reservation/annulation`. **Pas d’envoi d’e-mail.**
- Pas d’heure de fin.
- Le personnel peut changer la table pré-affectée tant que le groupe n’est pas arrivé.
- `REFUSEE` ou `ANNULEE` : libérer `table_bar_id`.
- Une réservation ne passe en `HONOREE` que si une table est affectée **et** qu’une occupation correspondante est créée.
- Contrôles horaires : jour fermé, fermeture exceptionnelle, hors horaires, plage overnight (`heure_fermeture < heure_ouverture`).

### Occupations

- Avec réservation : RESERVATION → TABLE_BAR → OCCUPATION_TABLE.
- Sans réservation : TABLE_BAR → OCCUPATION_TABLE (`reservation_id` NULL).
- Une fois commencée, la table de l’occupation est figée.
- Clôture : renseigner `date_heure_depart` ; la table redevient libre. Autorisée s’il n’y a aucune commande, ou si la commande est `ANNULEE`, ou si elle est `CLOTUREE` et intégralement réglée. Une commande `OUVERTE` bloque la clôture.
- Au plus une occupation ouverte par table (contrainte applicative : MariaDB n’offre pas d’index unique partiel simple ici).
- Une réservation a au plus une occupation (`reservation_id` UNIQUE).

### Commandes et règlements

- Au plus une commande par occupation (`occupation_table_id` UNIQUE).
- Commande `OUVERTE` : ajout / modification / suppression de lignes.
- `prix_unitaire` figé à la vente : un changement de tarif ultérieur ne réécrit pas l’historique.
- Clôture de commande seulement si `somme(REGLEMENT.montant) = montant_total`.
- Les pourboires n’existent pas dans le modèle et n’entrent pas dans le CA.
- Clôture d’occupation autorisée si : aucune commande associée, **ou** commande `ANNULEE`, **ou** commande `CLOTUREE` et intégralement réglée. Une commande `OUVERTE` l’interdit. Le schéma (une commande max, `ANNULEE` autorisé) ne contredit pas cette règle.

### Personnel

- Pas de compte client.
- `EMPLOYE` : exploitation courante (ludothèque, carte, réservations, tables, occupations, commandes, règlements, horaires, fermetures, modes de paiement).
- `ADMINISTRATEUR` : droits EMPLOYE + gestion des comptes EMPLOYE + consultation des statistiques.
- Un administrateur ne peut **pas** créer un autre administrateur depuis l’application.
- Les comptes administrateurs initiaux se créent **hors HTTP**, via `npm run create-admin` (bcrypt). Pas de seed d’utilisateur.
- Compte `actif = false` : connexion et routes protégées refusées (rechargement MariaDB après JWT).

### Statistiques (lecture MariaDB, historique MongoDB)

Accessibles aux administrateurs uniquement. Période libre (date début / date fin). Calcul **en temps réel** depuis MariaDB, puis historisation du résultat dans MongoDB.

Indicateurs retenus, et uniquement ceux-ci :

1. Chiffre d’affaires total — commandes `CLOTUREE` intégralement réglées ; pourboires exclus.
2. Chiffre d’affaires par catégorie de consommation.
3. Nombre de réservations — toutes les demandes dont `date_reservation` est dans la période, **tous statuts confondus**. Les taux d’annulation et de non-présentation qualifient ensuite cet ensemble.
4. Taux de remplissage — définition retenue : occupation réelle des places pendant les heures d’ouverture de la période.  
   `somme des places-personnes occupées dans le temps / capacité totale disponible dans le temps pendant les heures d’ouverture`.  
   Données : `OCCUPATION_TABLE.nombre_personnes`, `date_heure_arrivee`, `date_heure_depart` (ou `Clock.now()` si ouverte), `TABLE_BAR.capacite` et `actif` **actuels**, horaires, fermetures exceptionnelles. Pas d’historique de capacité. Formule détaillée dans [architecture.md](architecture.md).
5. Taux d’annulation des réservations.
6. Taux de non-présentation (`NON_HONOREE`).
7. Panier moyen = CA des commandes clôturées / nombre de commandes clôturées sur la période.

## Décisions métier retenues

1. **Taux de remplissage** — formule ci-dessus, calculée en live depuis MariaDB. Pas d’historique de capacité des tables.
2. **Nombre de réservations** — toutes les demandes dont `date_reservation` ∈ période, quel que soit le statut.
3. **Horaires après minuit** — `fermeture < ouverture` signifie fermeture le lendemain (ex. 18:00 → 02:00). Autorisé par le schéma.
4. **Clôture d’occupation** — possible si aucune commande, ou commande `ANNULEE`, ou commande `CLOTUREE` réglée. Une commande `OUVERTE` bloque.
5. **Publication** — `disponible = true` exige au moins un type (jeu) ou au moins un format actif (consommation). Règles Service uniquement.

## Hors périmètre volontaire

- Table CLIENT, authentification client.
- Réservation de jeu, `RESERVATION_JEU`, lien JEU ↔ OCCUPATION_TABLE.
- Exemplaires multiples, plan de salle X/Y, pourboires, remboursements.
- Envoi d’e-mail (le code d’annulation s’affiche à l’écran).
- Rate limiting, HTTPS/reverse proxy de production, CI.
