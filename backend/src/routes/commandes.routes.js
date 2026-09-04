const express = require('express');

function createCommandesRouter(commandeController, personnel = []) {
  const router = express.Router();

  router.get('/', ...personnel, commandeController.list);
  router.post('/', ...personnel, commandeController.create);
  router.get('/:id', ...personnel, commandeController.getById);
  router.patch('/:id', ...personnel, commandeController.update);
  router.post('/:id/lignes', ...personnel, commandeController.addLigne);
  router.patch('/:id/lignes/:ligneId', ...personnel, commandeController.updateLigne);
  router.delete('/:id/lignes/:ligneId', ...personnel, commandeController.deleteLigne);
  router.post('/:id/reglements', ...personnel, commandeController.addReglement);

  return router;
}

module.exports = createCommandesRouter;
