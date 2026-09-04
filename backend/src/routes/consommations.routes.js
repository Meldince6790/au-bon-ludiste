const express = require('express');

function createConsommationsRouter(consommationController) {
  const router = express.Router();

  router.get('/', consommationController.listPublic);
  router.post('/', consommationController.create);
  router.get('/:id', consommationController.getById);
  router.patch('/:id', consommationController.update);
  router.post('/:id/formats', consommationController.createFormat);

  return router;
}

module.exports = createConsommationsRouter;
