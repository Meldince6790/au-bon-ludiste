const express = require('express');

function createReservationsRouter(reservationController) {
  const router = express.Router();

  router.get('/', reservationController.list);
  router.post('/', reservationController.create);
  router.post('/annulation', reservationController.cancelByToken);
  router.get('/:id', reservationController.getById);
  router.patch('/:id', reservationController.update);

  return router;
}

module.exports = createReservationsRouter;
