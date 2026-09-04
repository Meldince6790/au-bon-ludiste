const express = require('express');

function createReservationsRouter(reservationController, personnel = []) {
  const router = express.Router();

  router.get('/', ...personnel, reservationController.list);
  router.post('/', reservationController.create);
  router.post('/annulation', reservationController.cancelByToken);
  router.get('/:id', ...personnel, reservationController.getById);
  router.patch('/:id', ...personnel, reservationController.update);

  return router;
}

module.exports = createReservationsRouter;
