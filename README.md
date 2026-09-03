# Au Bon Ludiste

Application web pour un bar à jeux : présentation de la ludothèque et de la carte, réservations, commandes et statistiques.

Ce dépôt contient pour l’instant le **socle technique** (frontend, API, bases, Docker). Les fonctionnalités métier ne sont pas encore développées.

## Objectif

Disposer d’une base propre, cohérente et prête pour les features suivantes, tout en servant de support aux compétences du titre professionnel DWWM (interfaces dynamiques, SQL/NoSQL, MVC, POO, Docker).

## Stack

| Couche | Technologies |
| --- | --- |
| Frontend | React, Vite, JavaScript, React Router |
| Backend | Node.js, Express (CommonJS) |
| Bases | MariaDB (`mysql2/promise`), MongoDB (Mongoose) |
| Conteneurisation | Docker, Docker Compose |

## Architecture générale

```text
au-bon-ludiste/
├── frontend/          # SPA React (Vite)
├── backend/           # API Express (MVC + POO)
├── database/          # Scripts SQL / emplacement MongoDB
├── docs/              # Documentation technique
└── docker-compose.yml
```

Le backend suit le flux :

`Route → Controller → Service → Repository → BDD`

Les services et repositories sont prévus sous forme de **classes**, avec injection de dépendances manuelle (constructeur). Voir [docs/architecture.md](docs/architecture.md).

## Répartition MariaDB / MongoDB

- **MariaDB** : source de vérité métier (clients, jeux, réservations, consommations, commandes).
- **MongoDB** : données agrégées / statistiques calculées à partir de MariaDB. Pas de source de vérité pour les réservations ou commandes.

Le schéma relationnel n’est pas encore créé. Voir [docs/mcd.md](docs/mcd.md).

## Démarrage local (hors Docker)

Prérequis : Node.js 22, et éventuellement les bases si vous testez `/health/databases`.

1. Copier `.env.example` vers `.env` et renseigner les valeurs.
2. Pour un backend lancé via `npm` (hors Compose), utiliser `DB_HOST=localhost` et `MONGODB_URI=mongodb://localhost:27017/au_bon_ludiste`.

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

Le frontend écoute sur le port **5173**. L’API écoute sur le port **3000**.

`GET http://localhost:3000/` doit répondre :

```json
{ "message": "API Au Bon Ludiste opérationnelle" }
```

## Docker

Depuis la racine, après avoir créé un fichier `.env` (voir `.env.example`) :

```bash
docker compose config
docker compose build
docker compose up -d
docker compose ps
```

Arrêt :

```bash
docker compose down
```

Les volumes MariaDB, MongoDB et `node_modules` sont persistants.

## Ports utilisés

| Service | Port |
| --- | --- |
| Frontend (Vite) | 5173 |
| Backend (Express) | 3000 |
| MariaDB | 3306 |
| MongoDB | 27017 |

## Routes techniques actuelles

| Méthode | Chemin | Rôle |
| --- | --- | --- |
| GET | `/` | Message de disponibilité de l’API |
| GET | `/health` | Santé du processus Node |
| GET | `/health/databases` | Ping MariaDB et MongoDB (aucune donnée métier) |

Aucune route métier n’est exposée à ce stade.
