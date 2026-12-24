# Au Bon Ludiste — Cas d’utilisation et encaissement

Ces deux diagrammes complètent le [modèle conceptuel de données](mcd.md). Ils ont été reconstitués à partir du code de la révision `cbef71d`. Le premier présente les principales actions par rôle. Le second détaille le cas **Enregistrer un règlement**.

## Cas d’utilisation

![Le visiteur consulte le site, réserve sans compte et peut annuler avec un code valide. L’employé gère l’activité du bar. L’administration des comptes et les statistiques sont réservées à l’administrateur.](diagrammes/cas-utilisation.svg)

[Source PlantUML du diagramme de cas d’utilisation](diagrammes/cas-utilisation.puml)

Le diagramme distingue trois acteurs.

- Le **visiteur** consulte la carte, les horaires et la ludothèque. Il peut filtrer les jeux, demander une réservation et l’annuler avec son code.
- L’**employé** se connecte et gère notamment la salle, les commandes, les règlements et les réservations.
- L’**administrateur** dispose des mêmes fonctions que l’employé. Il gère également les comptes du personnel et peut consulter et historiser les statistiques. Le triangle de généralisation pointe donc vers l’employé.

### Pourquoi un seul acteur public ?

Le visiteur peut réserver sans créer de compte. Après sa demande, l’interface affiche un code d’annulation à conserver. Pour annuler, le visiteur saisit ce code. Le service recherche la réservation associée, vérifie que le code est encore valide et contrôle le statut de la réservation. Seuls les statuts `EN_ATTENTE` et `CONFIRMEE` permettent cette annulation.

Le code autorise une action sur une réservation précise. Le visiteur conserve donc le même rôle dans les deux parcours. La note attachée au cas « Annuler sa réservation » précise les conditions de cette action.

Dans MariaDB, le champ `reservation.annulee_par` indique l’origine de l’annulation, `CLIENT` ou `PERSONNEL`. Les deux rôles de connexion définis dans `utilisateur.role` sont `EMPLOYE` et `ADMINISTRATEUR`.

Le terme **Personnel** du diagramme de séquence désigne l’employé ou l’administrateur qui effectue l’encaissement. Dans l’API, le contrôle `personnel` autorise ces deux rôles et le contrôle `admin` est réservé à l’administrateur.

Le schéma regroupe les opérations courantes par objectif. Par exemple, la gestion de la carte couvre les consommations et leurs formats. Les fonctions publiques restent accessibles sans authentification.

| Point à vérifier | Code du projet |
| --- | --- |
| Acteurs et comptes | [Schéma MariaDB](../database/mariadb/schema.sql) et [routes de l’interface](../frontend/src/App.jsx) |
| Code affiché et utilisé pour annuler | [Réservation](../frontend/src/pages/Reservation.jsx) et [annulation](../frontend/src/pages/AnnulationReservation.jsx) |
| Réservation et annulation par code | [Routes de réservation](../backend/src/routes/reservations.routes.js) et [service](../backend/src/services/ReservationService.js) |
| Sections communes et réservées | [Interface d’administration](../frontend/src/pages/Administration.jsx) et [contrôles des rôles dans l’API](../backend/src/routes/index.js) |
| Comptes et statistiques | [Routes du personnel](../backend/src/routes/utilisateurs.routes.js) et [routes des statistiques](../backend/src/routes/statistiques.routes.js) |

## Séquence d’enregistrement d’un règlement

![Pour un solde de 7 €, le service valide un règlement de 7 € et refuse un règlement de 8 €.](diagrammes/sequence-reglement.svg)

[Source PlantUML du diagramme de séquence](diagrammes/sequence-reglement.puml)

Un membre du personnel sélectionne une commande ouverte, choisit un mode de paiement actif et saisit un montant. L’interface envoie une requête `POST /api/commandes/{id}/reglements`. Le montant affiché dans le formulaire peut avoir changé depuis l’ouverture de la page, par exemple si un collègue a encaissé une partie du solde.

Le service vérifie donc le reste à payer dans la transaction. La requête `SELECT … FOR UPDATE` verrouille la ligne de la commande pendant cette opération. Un autre encaissement qui suit le même parcours doit attendre la fin de la transaction avant de relire la commande. Le calcul déduit du total la somme des règlements déjà enregistrés.

Le fragment UML **alt** présente deux issues possibles à partir du même solde initial. Chaque ligne du tableau repart d’une commande de 7 € sans règlement antérieur.

| Montant saisi | Décision du service | Réponse de l’API | Reste à payer |
| --- | --- | --- | --- |
| 7 € | Enregistrement et validation de la transaction | 201 | 0 € |
| 8 € | Refus avant insertion et annulation de la transaction | 409 | 7 € |
| 3 € | Paiement partiel, même branche que pour 7 € | 201 | 4 € |

En cas de dépassement, l’interface affiche « Le règlement dépasse le reste à payer ». Après un paiement intégral, la commande reste **OUVERTE**. La clôture demande une action distincte, envoyée par `PATCH /api/commandes/{id}` avec l’action `CLOTURER`. Cette séparation explique les deux cas d’utilisation distincts.

### Correspondance avec le code

Le diagramme regroupe les contrôles Express avec le contrôleur et les accès SQL avec le service pour faciliter la lecture. Il résume les relectures du règlement, de la commande et de ses lignes. Les requêtes de rafraîchissement de la salle après succès sont hors du scénario illustré.

| Étape | Code du projet |
| --- | --- |
| Saisie et envoi | [SalleAdmin](../frontend/src/components/admin/SalleAdmin.jsx) et [commandesApi](../frontend/src/services/commandesApi.js) |
| Routage et réponse | [Routes](../backend/src/routes/commandes.routes.js), [contrôleur](../backend/src/controllers/CommandeController.js) et [gestion des erreurs](../backend/src/middleware/errorHandler.js) |
| Règles d’encaissement et de clôture | [CommandeService](../backend/src/services/CommandeService.js) |
| Transaction, verrou et calcul du solde | [CommandeRepository](../backend/src/repositories/CommandeRepository.js) |
| Écriture du règlement | [ReglementRepository](../backend/src/repositories/ReglementRepository.js) |
| Cas de 7 € et 8 € dans les tests existants | [Tests des commandes](../backend/test/commandes.test.js) |

### Mise à jour des diagrammes

Les fichiers `.puml` sont les sources modifiables. Après une modification, régénérer les SVG avec PlantUML en UTF-8 et vérifier le rendu des deux figures. Depuis la racine du dépôt, avec la commande `plantuml` disponible dans le terminal, utiliser le bloc suivant.

```bash
plantuml -charset UTF-8 -nometadata -tsvg docs/diagrammes/cas-utilisation.puml docs/diagrammes/sequence-reglement.puml
```
