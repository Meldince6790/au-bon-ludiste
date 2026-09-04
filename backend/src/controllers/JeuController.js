const { parseRequiredId } = require('../utils/parseParams');

class JeuController {
  constructor(jeuService) {
    this.jeuService = jeuService;
  }

  listPublic = async (req, res, next) => {
    try {
      const jeux = await this.jeuService.listPublic(req.query);
      res.json(jeux);
    } catch (error) {
      next(error);
    }
  };

  listGestion = async (_req, res, next) => {
    try {
      const jeux = await this.jeuService.listGestion();
      res.json(jeux);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req, res, next) => {
    try {
      const jeuId = parseRequiredId(req.params.id, 'Identifiant du jeu');
      const jeu = await this.jeuService.getById(jeuId);
      res.json(jeu);
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const jeu = await this.jeuService.create(req.body || {});
      res.status(201).json(jeu);
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const jeuId = parseRequiredId(req.params.id, 'Identifiant du jeu');
      const jeu = await this.jeuService.update(jeuId, req.body || {});
      res.json(jeu);
    } catch (error) {
      next(error);
    }
  };

  associateType = async (req, res, next) => {
    try {
      const jeuId = parseRequiredId(req.params.id, 'Identifiant du jeu');
      const typeId = parseRequiredId(req.params.typeId, 'Identifiant du type');
      const jeu = await this.jeuService.associateType(jeuId, typeId);
      res.json(jeu);
    } catch (error) {
      next(error);
    }
  };

  dissociateType = async (req, res, next) => {
    try {
      const jeuId = parseRequiredId(req.params.id, 'Identifiant du jeu');
      const typeId = parseRequiredId(req.params.typeId, 'Identifiant du type');
      const jeu = await this.jeuService.dissociateType(jeuId, typeId);
      res.json(jeu);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = JeuController;
