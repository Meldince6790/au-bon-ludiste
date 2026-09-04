# Au Bon Ludiste

Application web pour un bar à jeux : ludothèque et carte consultables en ligne, réservation de table, exploitation en salle (occupations, commandes, règlements) et statistiques pour l’administrateur.

Le dépôt contient une SPA React, une API Express et deux bases (MariaDB métier, MongoDB pour l’historique des snapshots statistiques).

## Objectif

Offrir un parcours public réel (consultation + demande de réservation) et un back-office personnel, tout en illustrant une architecture **MVC + POO**, SQL/NoSQL et Docker, dans l’esprit du titre professionnel DWWM.

Les clients n’ont **pas de compte**. Seul le personnel s’authentifie.

## Fonctionnalités

### Public

- Accueil et horaires d’ouverture
- Ludothèque filtrable (type, âge, joueurs, durée) — jeux `disponible`
- Carte des consommations — produits `disponible` et formats `actif`
- Demande de réservation (créneau d’ouverture, hors jour fermé / fermeture exceptionnelle)
- Code d’annulation affiché à la confirmation (pas d’e-mail) ; annulation sur `/reservation/annulation`

### Personnel (`EMPLOYE` et `ADMINISTRATEUR`)

Connexion sur `/connexion`, back-office sur `/administration` :

- Réservations (confirmation, refus, no-show, pré-affectation de table)
- Salle : tables, occupations (dont walk-in), commandes, lignes, règlements, modes de paiement
- Ludothèque et carte (création / modification, y compris éléments non publiés)
- Horaires hebdomadaires et fermetures exceptionnelles

### Administrateur uniquement

- Comptes `EMPLOYE` (création, modification, désactivation) — **pas** de création d’un autre `ADMINISTRATEUR` par l’API
- Statistiques live et snapshots MongoDB

## Stack

| Couche | Technologies |
| --- | --- |
| Frontend | React 19, Vite, JavaScript, React Router |
| Backend | Node.js 22, Express CommonJS, Helmet, express-rate-limit |
| Bases | MariaDB 11 (`mysql2/promise`), MongoDB 7 (Mongoose) |
| Auth | JWT (`jsonwebtoken`), bcrypt coût 12 |
| Tests API | `node:test`, `fetch` natif, MariaDB réelle |
| Conteneurisation | Docker Compose |

## Architecture générale

```text
au-bon-ludiste/
├── frontend/                 # SPA Vite (pages, services d’API)
├── backend/
│   ├── src/                  # API MVC (routes, controllers, services, repositories)
│   └── test/                 # Suite persistante node:test
├── database/mariadb/         # schema.sql + seed.sql
├── docs/                     # architecture, MCD, diagramme
├── docker-compose.yml
└── .env.example
```

Flux backend :

`Route → Controller → Service → Repository → MariaDB ou MongoDB`

Injection **manuelle** : `createApp(options)` / `createRouter(options)`. En production, `server.js` est le seul fichier qui appelle `listen()` (`new Clock()`, pool MariaDB). Détail : [docs/architecture.md](docs/architecture.md). Modèle de données : [docs/mcd.md](docs/mcd.md).

## Bases de données

- **MariaDB** (`au_bon_ludiste`) : source de vérité (ludothèque, carte, horaires, tables, réservations, occupations, commandes, règlements, comptes personnel). Schéma : `database/mariadb/schema.sql`. Au premier démarrage du volume Docker, `schema.sql` puis `seed.sql` sont appliqués via `/docker-entrypoint-initdb.d`.
- **MongoDB** : collection `statistiques` uniquement. Les KPI **live** sont calculés depuis MariaDB ; un snapshot est une copie historisée, régénérable. Mongo n’est pas requis pour consulter le live.

Le seed **ne crée aucun utilisateur**.

## Prérequis

- Docker et Docker Compose (chemin recommandé)
- ou Node.js **22+** si vous lancez frontend/backend à l’hôte
- Un fichier `.env` à la racine (jamais commité)

## Configuration

```bash
cp .env.example .env
```

Renseigner au minimum :

| Variable | Rôle |
| --- | --- |
| `DB_USER` / `DB_PASSWORD` | Utilisateur MariaDB applicatif |
| `DB_NAME` | Base métier (défaut `au_bon_ludiste`) |
| `MARIADB_ROOT_PASSWORD` | Root MariaDB (Compose + création éventuelle de la base de test) |
| `JWT_SECRET` | Secret HMAC **obligatoire**, sans valeur par défaut |
| `JWT_EXPIRES_IN` | Durée du jeton (défaut `8h` si omis) |
| `FRONTEND_ORIGIN` | Origine CORS, **obligatoire** au démarrage de l’API |
| `VITE_API_URL` | URL de l’API **vue par le navigateur** (défaut `http://localhost:3000`) |
| `MONGODB_URI` | URI de configuration Mongo (Compose la surcharge vers le service `mongodb`). Une panne Mongo n’empêche pas l’API de démarrer. |

Dans Compose, `DB_HOST=mariadb` est imposé au conteneur backend. `VITE_API_URL` doit rester joignable **depuis le navigateur** (en local : `http://localhost:3000`), pas le hostname Docker `backend`.

## Lancement avec Docker

Depuis la racine, une fois `.env` renseigné :

```bash
docker compose config
docker compose build
docker compose up -d
docker compose ps
```

Arrêt (conserve les volumes) :

```bash
docker compose down
```

Les volumes `mariadb_data`, `mongodb_data` et `node_modules` sont persistants. Un `down -v` les détruirait : ce n’est pas le flux normal.

Le frontend Docker lance le serveur de **développement** Vite (`npm run dev`), pas un build de production.

## URLs et ports locaux

| Service | URL / port |
| --- | --- |
| Site public / back-office | http://localhost:5173 |
| Connexion personnel | http://localhost:5173/connexion |
| Administration | http://localhost:5173/administration |
| API | http://localhost:3000 |
| Disponibilité API | `GET http://localhost:3000/` |
| Santé processus | `GET http://localhost:3000/health` |
| Ping bases | `GET http://localhost:3000/health/databases` |
| MariaDB | 3306 |
| MongoDB | 27017 |

`GET /` répond `{ "message": "API Au Bon Ludiste opérationnelle" }`.

## Premier administrateur (CLI)

Aucun compte dans `seed.sql`. Aucun endpoint HTTP ne crée un `ADMINISTRATEUR` : `POST /api/utilisateurs` (admin déjà connecté) ne produit que des `EMPLOYE`.

Le premier compte se crée en CLI, mot de passe hashé bcrypt (coût 12), au moins 8 caractères. Exemple **fictif** :

```bash
docker compose exec backend npm run create-admin -- --nom=Dupont --prenom=Alice --email=alice@example.com --password=ChangezMoi12
```

Hors Docker, depuis `backend/` :

```bash
npm run create-admin -- --nom=Dupont --prenom=Alice --email=alice@example.com --password=ChangezMoi12
```

Un e-mail déjà utilisé est refusé, sans modifier le compte existant. `--help` affiche l’usage.

Ensuite : http://localhost:5173/connexion avec cet e-mail et ce mot de passe, puis `/administration`.

## Tests backend

Suite persistante sous `backend/test/` (`node:test`, `fetch` natif, application Express réelle sur port éphémère, **vraie MariaDB**). Pas de Vitest/Jest/Mocha/Supertest, pas de mocks massifs des repositories. Mongo n’est pas requis (snapshots hors tests obligatoires).

- Base exclusive : `au_bon_ludiste_test` (schema + seed, fixtures, nettoyage)
- Garde : les helpers destructifs refusent de s’exécuter si `SELECT DATABASE()` n’est pas exactement `au_bon_ludiste_test`
- Horloge : `FakeClock` injectable via `createApp({ clock })`
- Domaines : auth/autorisations, réservations (dont overnight et expiration du jeton), commandes/règlements, un scénario de KPI live

```bash
cd backend
npm test
```

Dans Compose (MariaDB du projet, port publié 3306) :

```bash
docker compose exec backend npm test
```

Hors conteneur, si `.env` contient `DB_HOST=mariadb`, les tests se connectent à `127.0.0.1`. Ils imposent un `JWT_SECRET` de test en mémoire, distinct de la production. Ils ne tronquent jamais `au_bon_ludiste`.

La CI GitHub Actions (`.github/workflows/ci.yml`) exécute `npm test` dans `backend/` (MariaDB `au_bon_ludiste_test` uniquement) et `npm run lint` + `npm run build` dans `frontend/`.

## Lancement hors Docker

Prérequis : Node 22, MariaDB et Mongo accessibles. Dans `.env` : `DB_HOST=localhost` (ou `127.0.0.1`) et `MONGODB_URI=mongodb://localhost:27017/au_bon_ludiste`. Appliquer `schema.sql` / `seed.sql` sur la base métier si elle n’a pas été initialisée par Compose.

```bash
cd frontend
npm install
npm run dev
```

```bash
cd backend
npm install
npm start
```

## Familles d’API (vue synthétique)

Pas de Swagger. Contrôle d’accès réel : JWT + rechargement MariaDB + rôles.

| Famille | Public | Personnel | Admin seulement |
| --- | --- | --- | --- |
| Auth | `POST /api/auth/login` | `GET /api/auth/me` | — |
| Jeux / types | listes publiées / actives | `/gestion`, fiches, mutations | — |
| Carte / formats / catégories | listes publiées / actives | `/gestion`, mutations | — |
| Réservations | `POST /` et `POST /annulation` | liste, détail, `PATCH` | — |
| Horaires | `GET /api/horaires` | `PATCH` | — |
| Fermetures | — | CRUD | — |
| Tables, occupations, commandes, règlements, modes | — | gestion | — |
| Utilisateurs | — | — | `GET/POST/PATCH /api/utilisateurs` |
| Statistiques | — | — | live + snapshots |

Routes techniques : `/`, `/health`, `/health/databases`.

## Sécurité (ce qui existe)

- Helmet : headers de sécurité sobres (pas de CSP liée à un domaine d’hébergement)
- Rate limiting (`express-rate-limit`) : `POST /api/auth/login` (10 / 15 min), `POST /api/reservations` (10 / 15 min), `POST /api/reservations/annulation` (20 / 15 min). Pas de limiteur global. Dépassement → **429** générique.
- Validation d’environnement au démarrage de `server.js` (noms des variables uniquement)
- Arrêt propre : SIGTERM / SIGINT ferment HTTP, le pool MariaDB, puis Mongoose
- `trust proxy` n’est **pas** activé : à revoir seulement lorsque l’API sera derrière un reverse proxy
- Mots de passe : bcrypt, coût **12** ; jamais renvoyés en JSON
- `JWT_SECRET` obligatoire (aucun fallback)
- Route protégée : `jwt.verify` puis **rechargement** de l’utilisateur et du rôle depuis MariaDB ; compte inexistant ou `actif = false` → 401
- Rôle insuffisant → 403
- Les valeurs utilisateur sont transmises via des paramètres SQL ; l’audit des repositories n’a identifié aucune construction SQL client-contrôlée connue
- Jeton d’annulation : seul le hash est stocké ; usage unique métier (réservation déjà `ANNULEE` refusée)
- Premier admin : CLI uniquement
- Règles métier (prix historique, totaux, horaires, clôture, etc.) dans les **services**, pas dans le client

Ce n’est pas une « sécurité absolue » ni une conformité réglementaire.

Limites avant une mise en production réelle :

- JWT dans `localStorage` (`abl_auth_token`) : un XSS pourrait le lire
- HTTPS / reverse proxy à prévoir (`trust proxy` n’est pas activé pour l’instant)
- Ports MariaDB (3306) et MongoDB (27017) publiés pour le développement : ne pas les exposer publiquement
- Pas d’e-mail transactionnel (le code d’annulation s’affiche à l’écran)

## Statistiques (7 KPI)

`GET /api/statistiques?dateDebut=YYYY-MM-DD&dateFin=YYYY-MM-DD` (admin). Calcul **live MariaDB**. Période civile inclusive `[dateDebut 00:00:00 ; lendemain(dateFin) 00:00:00[`.

1. Chiffre d’affaires — commandes `CLOTUREE` intégralement payées (`date_heure_creation` dans la période)
2. CA par catégorie (prix historique des lignes)
3. Nombre de réservations (`date_reservation`, tous statuts)
4. Taux d’occupation (personne-minutes / place-minutes d’ouverture)
5. Taux d’annulation (`ANNULEE` / total)
6. Taux de no-show (`NON_HONOREE` / total)
7. Panier moyen (CA / nombre de commandes éligibles)

Le dénominateur d’occupation utilise les tables **actuellement** actives et leurs capacités actuelles (pas d’historique). Détail : [docs/architecture.md](docs/architecture.md). Snapshots : `POST/GET /api/statistiques/snapshots` (Mongo). Mongo HS : le live reste disponible.

## Limites connues

- Projet pédagogique : Docker sert le frontend en mode `dev`, pas un reverse proxy durci
- Pas de compte client, pas de réservation de jeu, pas de plan de salle X/Y, pas de pourboire, pas de remboursement
- `schema.sql` est un reset de développement, pas une migration de production
