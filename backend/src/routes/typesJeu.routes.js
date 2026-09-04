const express = require('express');

function createTypesJeuRouter(typeJeuController) {
  const router = express.Router();

  router.get('/', typeJeuController.listActifs);
  router.post('/', typeJeuController.create);
  router.patch('/:id', typeJeuController.update);

  return router;
}

module.exports = createTypesJeuRouter;
