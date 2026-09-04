const { parseRequiredId } = require('../utils/parseParams');

class TypeJeuController {
  constructor(typeJeuService) {
    this.typeJeuService = typeJeuService;
  }

  listActifs = async (_req, res, next) => {
    try {
      const types = await this.typeJeuService.listActifs();
      res.json(types);
    } catch (error) {
      next(error);
    }
  };

  listAll = async (_req, res, next) => {
    try {
      const types = await this.typeJeuService.listAll();
      res.json(types);
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const type = await this.typeJeuService.create(req.body || {});
      res.status(201).json(type);
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const typeId = parseRequiredId(req.params.id, 'Identifiant du type');
      const type = await this.typeJeuService.update(typeId, req.body || {});
      res.json(type);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = TypeJeuController;
