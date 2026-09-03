const express = require('express');
const HealthController = require('../controllers/HealthController');
const mariadb = require('../config/mariadb');
const mongodb = require('../config/mongodb');

const router = express.Router();

const healthController = new HealthController({
  checkMariaDb: mariadb.checkConnection,
  checkMongoDb: mongodb.checkConnection,
});

router.get('/', (_req, res) => {
  res.json({ message: 'API Au Bon Ludiste opérationnelle' });
});

router.get('/health', (req, res) => healthController.getHealth(req, res));
router.get('/health/databases', (req, res, next) =>
  healthController.getDatabases(req, res, next),
);

module.exports = router;
