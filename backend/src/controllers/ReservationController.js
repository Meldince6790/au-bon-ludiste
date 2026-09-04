const { parseRequiredId } = require('../utils/parseParams');

class ReservationController {
  constructor(reservationService) {
    this.reservationService = reservationService;
  }

  list = async (req, res, next) => {
    try {
      const reservations = await this.reservationService.list(req.query);
      res.json(reservations);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req, res, next) => {
    try {
      const reservationId = parseRequiredId(
        req.params.id,
        'Identifiant de la réservation',
      );
      const reservation = await this.reservationService.getById(reservationId);
      res.json(reservation.toJson());
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const reservation = await this.reservationService.create(req.body || {});
      res.status(201).json(reservation);
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const reservationId = parseRequiredId(
        req.params.id,
        'Identifiant de la réservation',
      );
      const reservation = await this.reservationService.update(
        reservationId,
        req.body || {},
      );
      res.json(reservation);
    } catch (error) {
      next(error);
    }
  };

  cancelByToken = async (req, res, next) => {
    try {
      const reservation = await this.reservationService.cancelByToken(
        req.body || {},
      );
      res.json(reservation);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = ReservationController;
