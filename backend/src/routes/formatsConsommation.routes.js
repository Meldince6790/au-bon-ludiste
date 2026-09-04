const express = require('express');

function createFormatsConsommationRouter(consommationController) {
  const router = express.Router();

  router.patch('/:id', consommationController.updateFormat);

  return router;
}

module.exports = createFormatsConsommationRouter;
