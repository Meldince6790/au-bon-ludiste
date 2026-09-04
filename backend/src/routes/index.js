const express = require('express');
const HealthController = require('../controllers/HealthController');
const JeuController = require('../controllers/JeuController');
const TypeJeuController = require('../controllers/TypeJeuController');
const JeuService = require('../services/JeuService');
const TypeJeuService = require('../services/TypeJeuService');
const JeuRepository = require('../repositories/JeuRepository');
const TypeJeuRepository = require('../repositories/TypeJeuRepository');
const mongodb = require('../config/mongodb');
const createJeuxRouter = require('./jeux.routes');
const createTypesJeuRouter = require('./typesJeu.routes');
const ConsommationController = require('../controllers/ConsommationController');
const CategorieConsommationController = require('../controllers/CategorieConsommationController');
const ConsommationService = require('../services/ConsommationService');
const CategorieConsommationService = require('../services/CategorieConsommationService');
const ConsommationRepository = require('../repositories/ConsommationRepository');
const FormatConsommationRepository = require('../repositories/FormatConsommationRepository');
const CategorieConsommationRepository = require('../repositories/CategorieConsommationRepository');
const createConsommationsRouter = require('./consommations.routes');
const createFormatsConsommationRouter = require('./formatsConsommation.routes');
const createCategoriesConsommationRouter = require('./categoriesConsommation.routes');
const ReservationController = require('../controllers/ReservationController');
const HoraireHebdomadaireController = require('../controllers/HoraireHebdomadaireController');
const FermetureExceptionnelleController = require('../controllers/FermetureExceptionnelleController');
const ReservationService = require('../services/ReservationService');
const HoraireHebdomadaireService = require('../services/HoraireHebdomadaireService');
const FermetureExceptionnelleService = require('../services/FermetureExceptionnelleService');
const ReservationRepository = require('../repositories/ReservationRepository');
const HoraireHebdomadaireRepository = require('../repositories/HoraireHebdomadaireRepository');
const FermetureExceptionnelleRepository = require('../repositories/FermetureExceptionnelleRepository');
const TableBarRepository = require('../repositories/TableBarRepository');
const OccupationTableRepository = require('../repositories/OccupationTableRepository');
const TableBarService = require('../services/TableBarService');
const OccupationTableService = require('../services/OccupationTableService');
const TableBarController = require('../controllers/TableBarController');
const OccupationTableController = require('../controllers/OccupationTableController');
const Clock = require('../utils/clock');
const createReservationsRouter = require('./reservations.routes');
const createHorairesRouter = require('./horaires.routes');
const createFermeturesExceptionnellesRouter = require('./fermeturesExceptionnelles.routes');
const createTablesRouter = require('./tables.routes');
const createOccupationsRouter = require('./occupations.routes');
const CommandeRepository = require('../repositories/CommandeRepository');
const LigneCommandeRepository = require('../repositories/LigneCommandeRepository');
const ReglementRepository = require('../repositories/ReglementRepository');
const ModePaiementRepository = require('../repositories/ModePaiementRepository');
const CommandeService = require('../services/CommandeService');
const ModePaiementService = require('../services/ModePaiementService');
const CommandeController = require('../controllers/CommandeController');
const ModePaiementController = require('../controllers/ModePaiementController');
const createCommandesRouter = require('./commandes.routes');
const createModesPaiementRouter = require('./modesPaiement.routes');
const JwtService = require('../services/JwtService');
const AuthService = require('../services/AuthService');
const UtilisateurService = require('../services/UtilisateurService');
const UtilisateurRepository = require('../repositories/UtilisateurRepository');
const AuthController = require('../controllers/AuthController');
const UtilisateurController = require('../controllers/UtilisateurController');
const { createAuthenticate, authorizeRoles } = require('../middleware/auth');
const createAuthRouter = require('./auth.routes');
const createUtilisateursRouter = require('./utilisateurs.routes');
const StatistiqueRepository = require('../repositories/StatistiqueRepository');
const StatistiqueSnapshotRepository = require('../repositories/StatistiqueSnapshotRepository');
const StatistiqueService = require('../services/StatistiqueService');
const StatistiqueController = require('../controllers/StatistiqueController');
const { Statistique } = require('../models/mongoose/statistique.schema');
const createStatistiquesRouter = require('./statistiques.routes');

function resolveMariaDb(options) {
  if (options.pool) {
    return {
      pool: options.pool,
      checkMariaDb:
        options.checkMariaDb ||
        (async () => {
          await options.pool.query('SELECT 1 AS ok');
        }),
    };
  }

  const mariadb = require('../config/mariadb');
  return {
    pool: mariadb.pool,
    checkMariaDb: options.checkMariaDb || mariadb.checkConnection,
  };
}

function createRouter(options = {}) {
  const { pool, checkMariaDb } = resolveMariaDb(options);
  const clock = options.clock || new Clock();
  const jwtSecret =
    options.jwtSecret !== undefined ? options.jwtSecret : process.env.JWT_SECRET;
  const jwtExpiresIn =
    options.jwtExpiresIn !== undefined
      ? options.jwtExpiresIn
      : process.env.JWT_EXPIRES_IN;
  const checkMongoDb = options.checkMongoDb || mongodb.checkConnection;

  const router = express.Router();

  const healthController = new HealthController({
    checkMariaDb,
    checkMongoDb,
  });

  const typeJeuRepository = new TypeJeuRepository(pool);
  const jeuRepository = new JeuRepository(pool);
const typeJeuService = new TypeJeuService(typeJeuRepository);
const jeuService = new JeuService(jeuRepository, typeJeuRepository);
const typeJeuController = new TypeJeuController(typeJeuService);
const jeuController = new JeuController(jeuService);

const categorieConsommationRepository = new CategorieConsommationRepository(
  pool,
);
const formatConsommationRepository = new FormatConsommationRepository(
  pool,
);
const consommationRepository = new ConsommationRepository(pool);
const categorieConsommationService = new CategorieConsommationService(
  categorieConsommationRepository,
);
const consommationService = new ConsommationService(
  consommationRepository,
  formatConsommationRepository,
  categorieConsommationRepository,
);
const categorieConsommationController = new CategorieConsommationController(
  categorieConsommationService,
);
const consommationController = new ConsommationController(consommationService);

const horaireHebdomadaireRepository = new HoraireHebdomadaireRepository(
  pool,
);
const fermetureExceptionnelleRepository = new FermetureExceptionnelleRepository(
  pool,
);
const tableBarRepository = new TableBarRepository(pool);
const occupationTableRepository = new OccupationTableRepository(pool);
const reservationRepository = new ReservationRepository(pool);
const horaireHebdomadaireService = new HoraireHebdomadaireService(
  horaireHebdomadaireRepository,
);
const fermetureExceptionnelleService = new FermetureExceptionnelleService(
  fermetureExceptionnelleRepository,
);
const reservationService = new ReservationService(
  reservationRepository,
  horaireHebdomadaireRepository,
  fermetureExceptionnelleRepository,
  tableBarRepository,
  clock,
);
const tableBarService = new TableBarService(
  tableBarRepository,
  occupationTableRepository,
  reservationRepository,
  clock,
);
const occupationTableService = new OccupationTableService(
  occupationTableRepository,
  tableBarRepository,
  reservationRepository,
  clock,
);
const horaireHebdomadaireController = new HoraireHebdomadaireController(
  horaireHebdomadaireService,
);
const fermetureExceptionnelleController = new FermetureExceptionnelleController(
  fermetureExceptionnelleService,
);
const reservationController = new ReservationController(reservationService);
const tableBarController = new TableBarController(tableBarService);
const occupationTableController = new OccupationTableController(
  occupationTableService,
);

const commandeRepository = new CommandeRepository(pool);
const ligneCommandeRepository = new LigneCommandeRepository(pool);
const reglementRepository = new ReglementRepository(pool);
const modePaiementRepository = new ModePaiementRepository(pool);
const modePaiementService = new ModePaiementService(modePaiementRepository);
const commandeService = new CommandeService(
  commandeRepository,
  ligneCommandeRepository,
  reglementRepository,
  occupationTableRepository,
  formatConsommationRepository,
  modePaiementRepository,
  clock,
);
const commandeController = new CommandeController(commandeService);
const modePaiementController = new ModePaiementController(modePaiementService);

const utilisateurRepository = new UtilisateurRepository(pool);
const jwtService = new JwtService(jwtSecret, jwtExpiresIn);
const authService = new AuthService(utilisateurRepository, jwtService);
const utilisateurService = new UtilisateurService(utilisateurRepository);
const authController = new AuthController(authService);
const utilisateurController = new UtilisateurController(utilisateurService);
const authenticate = createAuthenticate(utilisateurRepository, jwtService);
const personnel = [
  authenticate,
  authorizeRoles('EMPLOYE', 'ADMINISTRATEUR'),
];
const admin = [authenticate, authorizeRoles('ADMINISTRATEUR')];

const statistiqueRepository = new StatistiqueRepository(pool);
const statistiqueSnapshotRepository = new StatistiqueSnapshotRepository(
  Statistique,
);
const statistiqueService = new StatistiqueService(
  statistiqueRepository,
  statistiqueSnapshotRepository,
  clock,
);
const statistiqueController = new StatistiqueController(statistiqueService);

router.get('/', (_req, res) => {
  res.json({ message: 'API Au Bon Ludiste opérationnelle' });
});

router.get('/health', (req, res) => healthController.getHealth(req, res));
router.get('/health/databases', (req, res, next) =>
  healthController.getDatabases(req, res, next),
);

router.use('/api/jeux', createJeuxRouter(jeuController, personnel));
router.use('/api/types-jeu', createTypesJeuRouter(typeJeuController, personnel));
router.use(
  '/api/consommations',
  createConsommationsRouter(consommationController, personnel),
);
router.use(
  '/api/formats-consommation',
  createFormatsConsommationRouter(consommationController, personnel),
);
router.use(
  '/api/categories-consommation',
  createCategoriesConsommationRouter(categorieConsommationController, personnel),
);
router.use(
  '/api/reservations',
  createReservationsRouter(reservationController, personnel, {
    createLimiter: options.rateLimiters && options.rateLimiters.reservations,
    cancelLimiter: options.rateLimiters && options.rateLimiters.annulation,
  }),
);
router.use('/api/horaires', createHorairesRouter(horaireHebdomadaireController, personnel));
router.use(
  '/api/fermetures-exceptionnelles',
  createFermeturesExceptionnellesRouter(fermetureExceptionnelleController, personnel),
);
router.use('/api/tables', createTablesRouter(tableBarController, personnel));
router.use(
  '/api/occupations',
  createOccupationsRouter(occupationTableController, personnel),
);
router.use('/api/commandes', createCommandesRouter(commandeController, personnel));
router.use(
  '/api/modes-paiement',
  createModesPaiementRouter(modePaiementController, personnel),
);
router.use(
  '/api/auth',
  createAuthRouter(authController, authenticate, {
    loginLimiter: options.rateLimiters && options.rateLimiters.login,
  }),
);
router.use('/api/utilisateurs', createUtilisateursRouter(utilisateurController, admin));
router.use(
  '/api/statistiques',
  createStatistiquesRouter(statistiqueController, admin),
);

  return router;
}

module.exports = createRouter;
