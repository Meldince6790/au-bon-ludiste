# Architecture technique

Document de cadrage du socle. Les features métier exposées sont la **ludothèque**, la **carte des consommations**, les **réservations / horaires / fermetures exceptionnelles**, les **tables / occupations**, les **commandes / règlements** et l’**authentification / personnel**.

## MVC

Le backend est organisé selon une architecture **MVC** adaptée à une API REST :

- **Routes** : déclarent les URLs et délèguent aux contrôleurs.
- **Controllers** : point d’entrée HTTP. Ils lisent `req`, appellent un service, renvoient une réponse. Pas de SQL ni de requête MongoDB ici.
- **Services** : logique métier (règles, orchestrations). Ce sont des classes.
- **Repositories** : accès aux données uniquement. Ce sont des classes, une par source si besoin (MariaDB ou MongoDB).
- **Models** : objets métier JavaScript et, séparément, schémas Mongoose.

Le frontend n’implémente pas MVC côté React : il s’agit d’une SPA avec pages, layout et futurs services d’appel API.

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
- **ADMINISTRATEUR** : droits EMPLOYE, gestion des comptes EMPLOYE uniquement, consultation des statistiques (non implémentée). Un administrateur ne crée pas d’autre administrateur depuis l’application.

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

La ludothèque, la carte, les réservations, les tables / occupations, les commandes / règlements et l’authentification / personnel suivent déjà ce flux :
`jeux.routes` / `typesJeu.routes` / `consommations.routes` / `categoriesConsommation.routes` / `formatsConsommation.routes` / `reservations.routes` / `horaires.routes` / `fermeturesExceptionnelles.routes` / `tables.routes` / `occupations.routes` / `commandes.routes` / `modesPaiement.routes` / `auth.routes` / `utilisateurs.routes`
→ contrôleurs correspondants → services → repositories → MariaDB.
L’injection est manuelle dans `routes/index.js`.

Les statistiques ne sont pas encore implémentées. Routes techniques : `/`, `/health`, `/health/databases`.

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

### Matrice d’autorisation

| Groupe | PUBLIC | EMPLOYE + ADMINISTRATEUR | ADMINISTRATEUR uniquement |
| --- | --- | --- | --- |
| Auth | `POST /api/auth/login` | `GET /api/auth/me` | — |
| Jeux | `GET /api/jeux` (disponibles seulement), `GET /api/types-jeu` (actifs) | `GET /api/jeux/:id`, mutations jeux/types | — |
| Carte | `GET /api/consommations`, `GET /api/categories-consommation` (actives) | `GET /api/consommations/:id`, mutations consommations / formats / catégories | — |
| Réservations | `POST /api/reservations`, `POST /api/reservations/annulation` | `GET` liste/détail, `PATCH` gestion | — |
| Horaires | `GET /api/horaires` | `PATCH /api/horaires/:id` | — |
| Fermetures | — | CRUD `/api/fermetures-exceptionnelles` | — |
| Tables / occupations | — | CRUD gestion | — |
| Commandes / règlements / modes | — | CRUD gestion | — |
| Utilisateurs | — | — | `GET/POST/PATCH /api/utilisateurs` |

Décisions public / gestion sur des GET partagés :

- `GET /api/jeux` et `GET /api/consommations` restent **publics** : le site public et l’administration s’en servent ; le contrat actuel ne liste que les éléments vendables / disponibles.
- `GET /api/jeux/:id` et `GET /api/consommations/:id` exposent aussi les fiches non publiées → **personnel**.
- `GET /api/fermetures-exceptionnelles` n’est pas utilisé par le frontend public (la règle d’ouverture est appliquée côté serveur à la création de réservation) → **personnel**.
- `GET /api/tables`, `/occupations`, `/commandes`, `/modes-paiement` et `GET /api/reservations` → **personnel**.

### Frontend SPA

- Jeton dans `localStorage` (`abl_auth_token`), via `getToken` / `setToken` / `clearToken`. Choix **pédagogique** pour une SPA sans cookies httpOnly : un XSS pourrait lire le jeton. Acceptable ici, pas un modèle de production.
- `apiClient` ajoute `Authorization: Bearer` dès qu’un jeton est présent. Un **401** sur une requête authentifiée (hors login) supprime le jeton et ramène l’état à non connecté. Un **403** ne déconnecte pas.
- `AuthProvider` restaure la session au chargement via `GET /api/auth/me`. `/administration` est protégé côté React ; la sécurité réelle reste le backend.
