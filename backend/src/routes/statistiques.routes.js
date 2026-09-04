const express = require('express');

function createStatistiquesRouter(statistiqueController, admin = []) {
  const router = express.Router();

  router.get('/', ...admin, statistiqueController.getStatistiques);
  router.post('/snapshots', ...admin, statistiqueController.createSnapshot);
  router.get('/snapshots', ...admin, statistiqueController.listSnapshots);
  router.get('/snapshots/:id', ...admin, statistiqueController.getSnapshot);

  return router;
}

module.exports = createStatistiquesRouter;
