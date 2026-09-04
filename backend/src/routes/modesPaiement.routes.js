const express = require('express');

function createModesPaiementRouter(modePaiementController, personnel = []) {
  const router = express.Router();

  router.get('/', ...personnel, modePaiementController.list);
  router.post('/', ...personnel, modePaiementController.create);
  router.patch('/:id', ...personnel, modePaiementController.update);

  return router;
}

module.exports = createModesPaiementRouter;
