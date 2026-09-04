const express = require('express');

function createReservationsRouter(
  reservationController,
  personnel = [],
  { createLimiter, cancelLimiter } = {},
) {
  const router = express.Router();
  const createGuards = createLimiter ? [createLimiter] : [];
  const cancelGuards = cancelLimiter ? [cancelLimiter] : [];

  router.get('/', ...personnel, reservationController.list);
  router.post('/', ...createGuards, reservationController.create);
  router.post('/annulation', ...cancelGuards, reservationController.cancelByToken);
  router.get('/:id', ...personnel, reservationController.getById);
  router.patch('/:id', ...personnel, reservationController.update);

  return router;
}

module.exports = createReservationsRouter;
