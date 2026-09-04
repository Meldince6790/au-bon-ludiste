const express = require('express');

function createOccupationsRouter(occupationTableController) {
  const router = express.Router();

  router.get('/', occupationTableController.list);
  router.post('/', occupationTableController.create);
  router.get('/:id', occupationTableController.getById);
  router.patch('/:id', occupationTableController.update);

  return router;
}

module.exports = createOccupationsRouter;
