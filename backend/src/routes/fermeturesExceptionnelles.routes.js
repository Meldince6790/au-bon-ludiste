const express = require('express');

function createFermeturesExceptionnellesRouter(
  fermetureExceptionnelleController,
  personnel = [],
) {
  const router = express.Router();

  router.get('/', ...personnel, fermetureExceptionnelleController.list);
  router.post('/', ...personnel, fermetureExceptionnelleController.create);
  router.patch('/:id', ...personnel, fermetureExceptionnelleController.update);
  router.delete('/:id', ...personnel, fermetureExceptionnelleController.delete);

  return router;
}

module.exports = createFermeturesExceptionnellesRouter;
