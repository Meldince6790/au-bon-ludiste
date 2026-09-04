const express = require('express');

function createFormatsConsommationRouter(consommationController, personnel = []) {
  const router = express.Router();

  router.patch('/:id', ...personnel, consommationController.updateFormat);

  return router;
}

module.exports = createFormatsConsommationRouter;
