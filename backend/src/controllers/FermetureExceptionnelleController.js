const { parseRequiredId } = require('../utils/parseParams');

class FermetureExceptionnelleController {
  constructor(fermetureExceptionnelleService) {
    this.fermetureExceptionnelleService = fermetureExceptionnelleService;
  }

  list = async (_req, res, next) => {
    try {
      const fermetures = await this.fermetureExceptionnelleService.list();
      res.json(fermetures);
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const fermeture = await this.fermetureExceptionnelleService.create(
        req.body || {},
      );
      res.status(201).json(fermeture);
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const fermetureId = parseRequiredId(
        req.params.id,
        'Identifiant de la fermeture exceptionnelle',
      );
      const fermeture = await this.fermetureExceptionnelleService.update(
        fermetureId,
        req.body || {},
      );
      res.json(fermeture);
    } catch (error) {
      next(error);
    }
  };

  delete = async (req, res, next) => {
    try {
      const fermetureId = parseRequiredId(
        req.params.id,
        'Identifiant de la fermeture exceptionnelle',
      );
      await this.fermetureExceptionnelleService.delete(fermetureId);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

module.exports = FermetureExceptionnelleController;
