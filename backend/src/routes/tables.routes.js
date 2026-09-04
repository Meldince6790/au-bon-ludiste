const express = require('express');

function createTablesRouter(tableBarController, personnel = []) {
  const router = express.Router();

  router.get('/', ...personnel, tableBarController.list);
  router.post('/', ...personnel, tableBarController.create);
  router.get('/:id', ...personnel, tableBarController.getById);
  router.patch('/:id', ...personnel, tableBarController.update);

  return router;
}

module.exports = createTablesRouter;
