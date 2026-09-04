const { parseRequiredId } = require('../utils/parseParams');

class CommandeController {
  constructor(commandeService) {
    this.commandeService = commandeService;
  }

  list = async (req, res, next) => {
    try {
      const commandes = await this.commandeService.list(req.query);
      res.json(commandes);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req, res, next) => {
    try {
      const commandeId = parseRequiredId(req.params.id, 'Identifiant de la commande');
      const commande = await this.commandeService.getById(commandeId);
      res.json(commande);
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const commande = await this.commandeService.create(req.body || {});
      res.status(201).json(commande);
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const commandeId = parseRequiredId(req.params.id, 'Identifiant de la commande');
      const commande = await this.commandeService.update(commandeId, req.body || {});
      res.json(commande);
    } catch (error) {
      next(error);
    }
  };

  addLigne = async (req, res, next) => {
    try {
      const commandeId = parseRequiredId(req.params.id, 'Identifiant de la commande');
      const commande = await this.commandeService.addLigne(commandeId, req.body || {});
      res.status(201).json(commande);
    } catch (error) {
      next(error);
    }
  };

  updateLigne = async (req, res, next) => {
    try {
      const commandeId = parseRequiredId(req.params.id, 'Identifiant de la commande');
      const ligneId = parseRequiredId(req.params.ligneId, 'Identifiant de la ligne');
      const commande = await this.commandeService.updateLigne(
        commandeId,
        ligneId,
        req.body || {},
      );
      res.json(commande);
    } catch (error) {
      next(error);
    }
  };

  deleteLigne = async (req, res, next) => {
    try {
      const commandeId = parseRequiredId(req.params.id, 'Identifiant de la commande');
      const ligneId = parseRequiredId(req.params.ligneId, 'Identifiant de la ligne');
      await this.commandeService.deleteLigne(commandeId, ligneId);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };

  addReglement = async (req, res, next) => {
    try {
      const commandeId = parseRequiredId(req.params.id, 'Identifiant de la commande');
      const commande = await this.commandeService.addReglement(
        commandeId,
        req.body || {},
      );
      res.status(201).json(commande);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = CommandeController;
