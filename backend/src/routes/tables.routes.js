const express = require('express');

function createTablesRouter(tableBarController) {
  const router = express.Router();

  router.get('/', tableBarController.list);
  router.post('/', tableBarController.create);
  router.get('/:id', tableBarController.getById);
  router.patch('/:id', tableBarController.update);

  return router;
}

module.exports = createTablesRouter;
