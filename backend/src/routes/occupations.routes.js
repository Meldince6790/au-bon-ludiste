const express = require('express');

function createOccupationsRouter(occupationTableController, personnel = []) {
  const router = express.Router();

  router.get('/', ...personnel, occupationTableController.list);
  router.post('/', ...personnel, occupationTableController.create);
  router.get('/:id', ...personnel, occupationTableController.getById);
  router.patch('/:id', ...personnel, occupationTableController.update);

  return router;
}

module.exports = createOccupationsRouter;
