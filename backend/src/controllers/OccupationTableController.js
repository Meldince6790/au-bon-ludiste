const { parseRequiredId } = require('../utils/parseParams');

class OccupationTableController {
  constructor(occupationTableService) {
    this.occupationTableService = occupationTableService;
  }

  list = async (req, res, next) => {
    try {
      const occupations = await this.occupationTableService.list(req.query);
      res.json(occupations);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req, res, next) => {
    try {
      const occupationId = parseRequiredId(
        req.params.id,
        'Identifiant de l’occupation',
      );
      const occupation = await this.occupationTableService.getById(occupationId);
      res.json(occupation);
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const occupation = await this.occupationTableService.create(req.body || {});
      res.status(201).json(occupation);
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const occupationId = parseRequiredId(
        req.params.id,
        'Identifiant de l’occupation',
      );
      const occupation = await this.occupationTableService.update(
        occupationId,
        req.body || {},
      );
      res.json(occupation);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = OccupationTableController;
