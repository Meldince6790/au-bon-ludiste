const express = require('express');

function createTypesJeuRouter(typeJeuController, personnel = []) {
  const router = express.Router();

  router.get('/', typeJeuController.listActifs);
  router.post('/', ...personnel, typeJeuController.create);
  router.patch('/:id', ...personnel, typeJeuController.update);

  return router;
}

module.exports = createTypesJeuRouter;
