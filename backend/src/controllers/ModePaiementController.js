const { parseRequiredId } = require('../utils/parseParams');

class ModePaiementController {
  constructor(modePaiementService) {
    this.modePaiementService = modePaiementService;
  }

  list = async (_req, res, next) => {
    try {
      const modes = await this.modePaiementService.list();
      res.json(modes);
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const mode = await this.modePaiementService.create(req.body || {});
      res.status(201).json(mode);
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const modeId = parseRequiredId(
        req.params.id,
        'Identifiant du mode de paiement',
      );
      const mode = await this.modePaiementService.update(modeId, req.body || {});
      res.json(mode);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = ModePaiementController;
