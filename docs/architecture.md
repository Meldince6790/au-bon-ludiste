# Architecture technique

Document de cadrage technique. Les features métier exposées sont la **ludothèque**, la **carte des consommations**, les **réservations / horaires / fermetures exceptionnelles**, les **tables / occupations**, les **commandes / règlements**, l’**authentification / personnel** et les **statistiques**.

## MVC

Le backend est organisé selon une architecture **MVC** adaptée à une API REST :

- **Routes** : déclarent les URLs et délèguent aux contrôleurs.
- **Controllers** : point d’entrée HTTP. Ils lisent `req`, appellent un service, renvoient une réponse. Pas de SQL ni de requête MongoDB ici.
- **Services** : logique métier (règles, orchestrations). Ce sont des classes.
- **Repositories** : accès aux données uniquement. Ce sont des classes, une par source si besoin (MariaDB ou MongoDB).
- **Models** : objets métier JavaScript et, séparément, schémas Mongoose.

Le frontend n’implémente pas MVC côté React : SPA Vite avec pages, layout et services d’appel API sous `frontend/src/services`.

## Programmation orientée objet

Les couches métier du backend sont conçues en **classes** :

```javascript
class ReservationRepository {
  constructor(database) {
    this.database = database;
  }
}

class ReservationService {
  constructor(reservationRepository) {
    this.reservationRepository = reservationRepository;
  }
}
```

L’injection de dépendances est **manuelle** : le service reçoit son repository dans le constructeur. Aucun framework d’IoC n’est utilisé.

Exemple déjà en place sur le contrôleur technique de santé : `HealthController` reçoit les fonctions de ping des bases par le constructeur.

## Rôle des couches

| Couche | Responsabilité | Ne fait pas |
| --- | --- | --- |
| Controller | HTTP : entrée / sortie | SQL, Mongoose, règles métier |
| Service | Règles et cas d’usage | Détail du driver de base |
| Repository | Requêtes MariaDB ou MongoDB | Décisions métier, `res.json` |
| Model JS | Représentation métier | Accès réseau |
| Schéma Mongoose | Forme des documents MongoDB | Source de vérité des réservations / commandes |

## MariaDB et MongoDB

**MariaDB** est la source de vérité relationnelle et transactionnelle : ludothèque, carte, horaires, tables, réservations (sans compte client), occupations, commandes, règlements, comptes du personnel. Le schéma est dans `database/mariadb/schema.sql`. Le MCD est décrit dans [mcd.md](mcd.md).

**MongoDB** n’est pas une seconde base métier. Lorsqu’un administrateur demande des statistiques, le calcul se fait **en temps réel depuis MariaDB** ; le résultat renvoyé est ensuite **historisé** dans la collection `statistiques` (`backend/src/models/mongoose/statistique.schema.js`). Ces documents peuvent être régénérés. Ils ne remplacent pas les tables métier.

## Rôles applicatifs

Les clients n’ont pas de compte. Seul le personnel s’authentifie (JWT + bcrypt).

- **EMPLOYE** : exploitation courante (ludothèque, carte, réservations, salle, commandes, horaires).
- **ADMINISTRATEUR** : droits EMPLOYE, gestion des comptes EMPLOYE uniquement, consultation des statistiques. Un administrateur ne crée pas d’autre administrateur depuis l’application.

### Bootstrap administrateur

`seed.sql` ne crée aucun utilisateur. Il n’existe **aucun endpoint HTTP** (public ou authentifié) pour créer un `ADMINISTRATEUR` : `POST /api/utilisateurs` est réservé aux administrateurs déjà connectés et ne produit que des `EMPLOYE`.

Le premier compte se crée uniquement en CLI, depuis le backend :

```bash
npm run create-admin -- --nom=Dupont --prenom=Alice --email=alice@example.com --password=<mot-de-passe>
```

Dans Docker :

```bash
docker compose exec backend npm run create-admin -- --nom=Dupont --prenom=Alice --email=alice@example.com --password=<mot-de-passe>
```

Le mot de passe n’a pas de valeur par défaut. Il est hashé avec bcrypt (coût 12), comme pour les employés. Un email déjà présent est refusé sans modification du compte existant.

## Flux de traitement

```text
Requête HTTP
    → Route (association URL / méthode du contrôleur)
        → Controller (extrait les données de req)
            → Service (applique la règle métier)
                → Repository (exécute SQL ou requête MongoDB)
                    → MariaDB ou MongoDB
                ← données brutes
            ← résultat métier
        ← res.status().json(...)
```

La ludothèque, la carte, les réservations, les tables / occupations, les commandes / règlements, l’authentification / personnel et les **statistiques** suivent déjà ce flux :
`jeux.routes` / `typesJeu.routes` / `consommations.routes` / `categoriesConsommation.routes` / `formatsConsommation.routes` / `reservations.routes` / `horaires.routes` / `fermeturesExceptionnelles.routes` / `tables.routes` / `occupations.routes` / `commandes.routes` / `modesPaiement.routes` / `auth.routes` / `utilisateurs.routes` / `statistiques.routes`
→ contrôleurs correspondants → services → repositories → MariaDB (et MongoDB uniquement pour les snapshots).
L’injection est manuelle dans `routes/index.js`, via la fabrique `createRouter(options)` appelée par `createApp(options)`. En production, `server.js` est le seul fichier qui appelle `listen()` : il fait `createApp()` sans options (Clock système, pool MariaDB de `config/mariadb.js`). Les tests HTTP injectent un pool dédié et, si besoin, une `FakeClock`.

Routes techniques : `/`, `/health`, `/health/databases`.

## Commandes et règlements

- **Prix historique** : `ligne_commande.prix_unitaire` copie `format_consommation.prix` au moment de l’ajout (INSERT … SELECT SQL). Un changement de tarif ultérieur ne modifie pas les lignes existantes.
- **Une ligne par format** : le schéma impose `UNIQUE (commande_id, format_consommation_id)`. Un second ajout du même format **incrémente la quantité** de la ligne existante.
- **Montant total** : dénormalisé, recalculé en SQL après chaque mutation de ligne : `SUM(quantite * prix_unitaire)`. Jamais accepté depuis le client.
- **DECIMAL / JSON** : les montants des commandes, lignes et règlements sont renvoyés en **chaînes à 2 décimales** (`"6.00"`). Les comparaisons métier utilisent des cents entiers ou des soustractions SQL `DECIMAL`, pas d’arithmétique flottante.
- **Paiements fractionnés** : plusieurs règlements sont autorisés tant que leur somme ne dépasse pas `montant_total`. Pas de DELETE/PATCH de règlement (pas de remboursement dans le modèle).
- **Clôture** : uniquement si `OUVERTE`, total > 0 et somme des règlements **exactement** égale au total. Ne ferme pas l’occupation.
- **Annulation** : uniquement si `OUVERTE` et **aucun** règlement. Sinon refus, car le modèle ne gère pas les remboursements.
- **Verrouillage** : `SELECT … FOR UPDATE` sur l’occupation à la création de commande, et sur la commande pour lignes, règlements, clôture et annulation, dans une transaction unique avec le recalcul / contrôle du reste à payer.

## Authentification et personnel

### JWT

- Variables d’environnement : `JWT_SECRET` (obligatoire, **aucun fallback**) et `JWT_EXPIRES_IN` (défaut `8h` si absent).
- Payload signé : `{ sub: utilisateur_id, role }`. Pas de mot de passe ni d’autre donnée sensible.
- Signature HMAC via `jsonwebtoken` et `JWT_SECRET`.
- Pas de blacklist : le logout SPA consiste à supprimer le jeton local. Un compte désactivé est refusé dès la requête suivante grâce au rechargement MariaDB (voir ci-dessous).

### bcrypt

- Hash des mots de passe uniquement avec `bcrypt`, coût **12**.
- Politique : au moins 8 caractères. Jamais de mot de passe en clair en base ni dans les réponses JSON.
- Les emails personnel sont normalisés (`trim` + minuscules) à la création, à la modification et à la connexion.

### Middlewares

- `authenticate` (`createAuthenticate`) : lit `Authorization: Bearer <token>`. Header absent, format incorrect, jeton invalide ou expiré → **401**.
- Après `jwt.verify`, l’utilisateur est **rechargé depuis MariaDB** par `sub`. S’il n’existe pas ou si `actif = false` → **401**. Le rôle d’autorisation est celui de la base, pas celui du JWT.
- `authorizeRoles(...roles)` : utilisateur authentifié mais rôle insuffisant → **403** (jamais transformé en 401).
- Helmet est appliqué globalement dans `createApp` : headers de sécurité par défaut, **sans CSP** (l’API ne sert pas le HTML ; le domaine d’hébergement n’est pas encore fixé). `Cross-Origin-Resource-Policy: cross-origin` pour ne pas casser CORS avec le frontend sur une autre origine.
- Rate limiting (`express-rate-limit`), **uniquement** sur :
  - `POST /api/auth/login` — 10 requêtes / 15 min / IP (brute force) ;
  - `POST /api/reservations` — 10 / 15 min / IP (spam) ;
  - `POST /api/reservations/annulation` — 20 / 15 min / IP (endpoint public, charge DB/hash même si le jeton est imprévisible).
  Dépassement → **429** `{ "message": "Trop de requêtes, réessayez plus tard." }`. Pas de limiteur global : les GET publics (ludothèque, carte, horaires, health) restent libres.
- `trust proxy` n’est **pas** configuré. Le limiteur utilise `req.ip` de la connexion directe (dev, CI, Docker actuel). Derrière un reverse proxy, il faudra l’activer de façon **contrôlée** pour que l’IP client soit correcte, sinon le rate limiting serait inefficace ou trop large.

### Configuration au démarrage

`server.js` appelle `validateEnv` **avant** `createApp()`. Variables exigées (valeur jamais loguée) : `JWT_SECRET`, `DB_HOST`, `DB_PORT` (entier 1–65535), `DB_USER`, `DB_PASSWORD` (peut être une chaîne vide), `DB_NAME`, `MONGODB_URI`, `FRONTEND_ORIGIN` (URL `http`/`https`). `NODE_ENV` est optionnel ; s’il est défini, uniquement `development`, `test` ou `production`. `production` masque les messages des erreurs 500.

`MONGODB_URI` est une **variable de configuration** obligatoire. La **disponibilité** de Mongo reste optionnelle : `connectMongo()` peut échouer, l’API démarre, les KPI live MariaDB fonctionnent, les snapshots → 503.

Les tests HTTP n’utilisent pas `server.js` : `createApp({ pool, clock })` reste importable sans valider tout le `.env` ni écouter un port fixe.

### Arrêt propre

`SIGTERM` et `SIGINT` : plus de nouvelles connexions HTTP, `server.close()`, `pool.end()`, `mongoose.disconnect()` si une connexion existe. Un second signal est ignoré. Délai max 10 s puis exit 1. Cette logique n’est pas dans `app.js`.

### Matrice d’autorisation

| Groupe | PUBLIC | EMPLOYE + ADMINISTRATEUR | ADMINISTRATEUR uniquement |
| --- | --- | --- | --- |
| Auth | `POST /api/auth/login` | `GET /api/auth/me` | — |
| Jeux | `GET /api/jeux` (disponibles seulement), `GET /api/types-jeu` (actifs) | `GET …/gestion`, `GET /api/jeux/:id`, mutations jeux/types | — |
| Carte | `GET /api/consommations`, `GET /api/categories-consommation` (actives) | `GET …/gestion`, `GET /api/consommations/:id`, mutations consommations / formats / catégories | — |
| Réservations | `POST /api/reservations`, `POST /api/reservations/annulation` | `GET` liste/détail, `PATCH` gestion | — |
| Horaires | `GET /api/horaires` | `PATCH /api/horaires/:id` | — |
| Fermetures | — | CRUD `/api/fermetures-exceptionnelles` | — |
| Tables / occupations | — | CRUD gestion | — |
| Commandes / règlements / modes | — | CRUD gestion | — |
| Utilisateurs | — | — | `GET/POST/PATCH /api/utilisateurs` |
| Statistiques | — | — | `GET /api/statistiques`, `POST/GET /api/statistiques/snapshots` |

Décisions public / gestion sur des GET partagés :

- `GET /api/jeux` et `GET /api/consommations` restent **publics** : le site public s’en sert ; le contrat liste les éléments vendables / disponibles.
- Le back-office personnel charge les listes complètes via `GET /api/jeux/gestion`, `GET /api/types-jeu/gestion`, `GET /api/consommations/gestion` et `GET /api/categories-consommation/gestion`.
- `GET /api/jeux/:id` et `GET /api/consommations/:id` exposent aussi les fiches non publiées → **personnel**.
- `GET /api/fermetures-exceptionnelles` n’est pas utilisé par le frontend public (la règle d’ouverture est appliquée côté serveur à la création de réservation) → **personnel**.
- `GET /api/tables`, `/occupations`, `/commandes`, `/modes-paiement` et `GET /api/reservations` → **personnel**.

### Frontend SPA

- Jeton dans `localStorage` (`abl_auth_token`), via `getToken` / `setToken` / `clearToken`. Choix **pédagogique** pour une SPA sans cookies httpOnly : un XSS pourrait lire le jeton. Acceptable ici, pas un modèle de production.
- `apiClient` ajoute `Authorization: Bearer` dès qu’un jeton est présent. Un **401** sur une requête authentifiée (hors login) supprime le jeton et ramène l’état à non connecté. Un **403** ne déconnecte pas.
- `AuthProvider` restaure la session au chargement via `GET /api/auth/me`. `/administration` est protégé côté React ; la sécurité réelle reste le backend.
- Le jeton d’annulation de réservation est renvoyé **une fois** dans la réponse de `POST /api/reservations` et affiché sur la page de confirmation. Il n’y a pas d’envoi d’e-mail. Seul le hash est stocké en MariaDB.

## Statistiques

Accessibles aux **ADMINISTRATEUR** uniquement (EMPLOYE → 403, sans JWT → 401).

### Période

Intervalle civil inclusif `[dateDebut 00:00:00 ; lendemain(dateFin) 00:00:00[`, en heure locale du serveur (même convention que MariaDB `dateStrings: true`). Pas de conversion UTC.

### Les 7 KPI

1. **Chiffre d’affaires** — commandes `CLOTUREE` dont la somme des règlements est **exactement** égale à `montant_total`. `OUVERTE`, `ANNULEE` et clôtures incohérentes (non intégralement payées) sont exclues. Pas de pourboires dans le modèle.
2. **CA par catégorie** — `SUM(quantite * prix_unitaire)` des lignes des commandes éligibles, via format → consommation → catégorie. Le **prix historique** de la ligne est utilisé, pas le tarif actuel. Catégorie/consommation/format inactifs restent comptés. Ordre : CA décroissant, puis libellé.
3. **Nombre de réservations** — toutes les demandes dont `date_reservation` est dans la période, **tous statuts**.
4. **Taux d’occupation** — personne-minutes réellement occupées / place-minutes théoriques pendant les plages d’ouverture de la période, × 100.
5. **Taux d’annulation** — `ANNULEE / total * 100`. `REFUSEE` n’est pas une annulation. Sans réservation : `"0.00"`.
6. **Taux de no-show** — `NON_HONOREE / total * 100`. Sans réservation : `"0.00"`.
7. **Panier moyen** — CA / nombre de commandes éligibles. Sans commande : `"0.00"`.

Montants et pourcentages : **chaînes à 2 décimales**. Agrégats financiers en `DECIMAL` SQL ; comparaisons JS via cents entiers (`money.js`). Un taux d’occupation **> 100 % n’est pas plafonné** : il signalerait une incohérence (occupation vs capacité actuelle).

### Datation du CA

`commande` n’a **pas** de date de clôture, seulement `date_heure_creation`. Le CA d’une période filtre donc sur **`date_heure_creation`** (dans l’intervalle ci-dessus). Une commande clôturée plus tard que sa création reste rattachée au jour de création.

### Occupation

- **Numérateur** : pour chaque occupation, `nombre_personnes × durée` de l’intersection entre `[arrivée, départ)` (ou borne d’occupation ouverte), la période demandée, et les plages d’ouverture réellement disponibles.
- **Dénominateur** : somme des capacités des tables **actuellement** `actif = 1` × durée de chaque plage d’ouverture disponible. **Pas d’historique** de capacité ni d’activation : c’est une approximation documentée, pas une reconstruction parfaite.
- **Overnight** : `heure_fermeture < heure_ouverture` (ex. samedi 18:00 → dimanche 02:00) produit une plage qui traverse minuit, comme pour les réservations. La période reste civile : le dimanche 00:00–02:00 compte dans une période qui **inclut le dimanche**, pas dans un samedi seul.
- **Fermeture exceptionnelle** : date **civile** entière retirée. Si le dimanche est fermé, la portion 00:00–02:00 du service samedi n’est pas disponible. Si le samedi est fermé, 18:00–24:00 est retiré ; 00:00–02:00 dimanche reste disponible si le dimanche n’est pas fermé.
- **Occupation ouverte** (`depart` NULL) : borne supérieure = `min(Clock.now(), fin de période)`. Jamais d’infini vers le futur.
- Sans plage d’ouverture (donc capacité théorique nulle) : taux `"0.00"`.

### MongoDB

- `GET /api/statistiques` calcule uniquement depuis MariaDB. **Indépendant de Mongo.**
- `POST /api/statistiques/snapshots` recalcule côté serveur (le client n’envoie que les dates) et enregistre un document immuable. Même période, plusieurs snapshots autorisés.
- `GET /api/statistiques/snapshots` : plus récent d’abord. `GET /:id` optionnel.
- Mongo HS : live OK ; snapshots → 503.
- Stockage : chaînes à 2 décimales pour montants et taux ; `generatedAt` Date Mongo.

## Tests backend

Suite persistante sous `backend/test/`, lancée depuis `backend/` par `npm test` :

```bash
node --test --test-concurrency=1 --test-timeout=120000 test/*.test.js
```

- Runner natif `node:test` (un fichier à la fois), HTTP réel via `fetch` et `createApp` sur un port éphémère.
- MariaDB réelle exclusivement sur `au_bon_ludiste_test` (application de `schema.sql` / `seed.sql`, fixtures, nettoyage). Jamais la base de développement.
- Garde : les helpers destructifs refusent de s’exécuter si `SELECT DATABASE()` n’est pas exactement `au_bon_ludiste_test`.
- Pas de Mongo (KPI live MariaDB-only), pas de Vitest/Jest/Supertest, pas de mocks massifs des repositories.
- Horloge : `FakeClock` injectée (`now()`, `set()`, `advanceMs`), pas l’horloge système pour les scénarios temporels.
- Secret JWT de test imposé en mémoire par les helpers, distinct de `JWT_SECRET` de production.
- Domaines couverts : authentification / autorisation, réservations (créneau ouvert, jour fermé, overnight, annulation, expiration du jeton), commandes / règlements, un scénario de statistiques live, headers Helmet, rate limiting, validation d’environnement, arrêt propre unitaire.
