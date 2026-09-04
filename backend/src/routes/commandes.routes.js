const express = require('express');

function createCommandesRouter(commandeController) {
  const router = express.Router();

  router.get('/', commandeController.list);
  router.post('/', commandeController.create);
  router.get('/:id', commandeController.getById);
  router.patch('/:id', commandeController.update);
  router.post('/:id/lignes', commandeController.addLigne);
  router.patch('/:id/lignes/:ligneId', commandeController.updateLigne);
  router.delete('/:id/lignes/:ligneId', commandeController.deleteLigne);
  router.post('/:id/reglements', commandeController.addReglement);

  return router;
}

module.exports = createCommandesRouter;
