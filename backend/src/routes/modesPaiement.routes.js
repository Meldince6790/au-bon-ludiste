const express = require('express');

function createModesPaiementRouter(modePaiementController) {
  const router = express.Router();

  router.get('/', modePaiementController.list);
  router.post('/', modePaiementController.create);
  router.patch('/:id', modePaiementController.update);

  return router;
}

module.exports = createModesPaiementRouter;
