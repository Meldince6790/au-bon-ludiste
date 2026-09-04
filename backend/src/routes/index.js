const express = require('express');
const HealthController = require('../controllers/HealthController');
const JeuController = require('../controllers/JeuController');
const TypeJeuController = require('../controllers/TypeJeuController');
const JeuService = require('../services/JeuService');
const TypeJeuService = require('../services/TypeJeuService');
const JeuRepository = require('../repositories/JeuRepository');
const TypeJeuRepository = require('../repositories/TypeJeuRepository');
const mariadb = require('../config/mariadb');
const mongodb = require('../config/mongodb');
const createJeuxRouter = require('./jeux.routes');
const createTypesJeuRouter = require('./typesJeu.routes');

const router = express.Router();

const healthController = new HealthController({
  checkMariaDb: mariadb.checkConnection,
  checkMongoDb: mongodb.checkConnection,
});

const typeJeuRepository = new TypeJeuRepository(mariadb.pool);
const jeuRepository = new JeuRepository(mariadb.pool);
const typeJeuService = new TypeJeuService(typeJeuRepository);
const jeuService = new JeuService(jeuRepository, typeJeuRepository);
const typeJeuController = new TypeJeuController(typeJeuService);
const jeuController = new JeuController(jeuService);

router.get('/', (_req, res) => {
  res.json({ message: 'API Au Bon Ludiste opérationnelle' });
});

router.get('/health', (req, res) => healthController.getHealth(req, res));
router.get('/health/databases', (req, res, next) =>
  healthController.getDatabases(req, res, next),
);

router.use('/api/jeux', createJeuxRouter(jeuController));
router.use('/api/types-jeu', createTypesJeuRouter(typeJeuController));

module.exports = router;
