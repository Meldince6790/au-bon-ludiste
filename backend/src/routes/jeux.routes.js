const express = require('express');

function createJeuxRouter(jeuController) {
  const router = express.Router();

  router.get('/', jeuController.listPublic);
  router.post('/', jeuController.create);
  router.get('/:id', jeuController.getById);
  router.patch('/:id', jeuController.update);
  router.post('/:id/types/:typeId', jeuController.associateType);
  router.delete('/:id/types/:typeId', jeuController.dissociateType);

  return router;
}

module.exports = createJeuxRouter;
