const express = require('express');

function createJeuxRouter(jeuController, personnel = []) {
  const router = express.Router();

  router.get('/', jeuController.listPublic);
  router.get('/gestion', ...personnel, jeuController.listGestion);
  router.post('/', ...personnel, jeuController.create);
  router.get('/:id', ...personnel, jeuController.getById);
  router.patch('/:id', ...personnel, jeuController.update);
  router.post('/:id/types/:typeId', ...personnel, jeuController.associateType);
  router.delete('/:id/types/:typeId', ...personnel, jeuController.dissociateType);

  return router;
}

module.exports = createJeuxRouter;
