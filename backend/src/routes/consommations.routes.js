const express = require('express');

function createConsommationsRouter(consommationController, personnel = []) {
  const router = express.Router();

  router.get('/', consommationController.listPublic);
  router.get('/gestion', ...personnel, consommationController.listGestion);
  router.post('/', ...personnel, consommationController.create);
  router.get('/:id', ...personnel, consommationController.getById);
  router.patch('/:id', ...personnel, consommationController.update);
  router.post('/:id/formats', ...personnel, consommationController.createFormat);

  return router;
}

module.exports = createConsommationsRouter;
