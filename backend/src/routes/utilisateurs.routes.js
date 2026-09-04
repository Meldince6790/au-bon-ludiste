const express = require('express');

function createUtilisateursRouter(utilisateurController, admin) {
  const router = express.Router();

  router.get('/', ...admin, utilisateurController.list);
  router.post('/', ...admin, utilisateurController.create);
  router.get('/:id', ...admin, utilisateurController.getById);
  router.patch('/:id', ...admin, utilisateurController.update);

  return router;
}

module.exports = createUtilisateursRouter;
