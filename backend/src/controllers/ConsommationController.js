const { parseRequiredId } = require('../utils/parseParams');

class ConsommationController {
  constructor(consommationService) {
    this.consommationService = consommationService;
  }

  listPublic = async (req, res, next) => {
    try {
      const consommations = await this.consommationService.listPublic(req.query);
      res.json(consommations);
    } catch (error) {
      next(error);
    }
  };

  listGestion = async (_req, res, next) => {
    try {
      const consommations = await this.consommationService.listGestion();
      res.json(consommations);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req, res, next) => {
    try {
      const consommationId = parseRequiredId(
        req.params.id,
        'Identifiant de la consommation',
      );
      const consommation = await this.consommationService.getById(consommationId);
      res.json(consommation);
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const consommation = await this.consommationService.create(req.body || {});
      res.status(201).json(consommation);
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const consommationId = parseRequiredId(
        req.params.id,
        'Identifiant de la consommation',
      );
      const consommation = await this.consommationService.update(
        consommationId,
        req.body || {},
      );
      res.json(consommation);
    } catch (error) {
      next(error);
    }
  };

  createFormat = async (req, res, next) => {
    try {
      const consommationId = parseRequiredId(
        req.params.id,
        'Identifiant de la consommation',
      );
      const format = await this.consommationService.createFormat(
        consommationId,
        req.body || {},
      );
      res.status(201).json(format);
    } catch (error) {
      next(error);
    }
  };

  updateFormat = async (req, res, next) => {
    try {
      const formatId = parseRequiredId(req.params.id, 'Identifiant du format');
      const format = await this.consommationService.updateFormat(
        formatId,
        req.body || {},
      );
      res.json(format);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = ConsommationController;
