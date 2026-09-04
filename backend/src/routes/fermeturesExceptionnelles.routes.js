const express = require('express');

function createFermeturesExceptionnellesRouter(
  fermetureExceptionnelleController,
) {
  const router = express.Router();

  router.get('/', fermetureExceptionnelleController.list);
  router.post('/', fermetureExceptionnelleController.create);
  router.patch('/:id', fermetureExceptionnelleController.update);
  router.delete('/:id', fermetureExceptionnelleController.delete);

  return router;
}

module.exports = createFermeturesExceptionnellesRouter;
