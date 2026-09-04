const { parseRequiredId } = require('../utils/parseParams');

class UtilisateurController {
  constructor(utilisateurService) {
    this.utilisateurService = utilisateurService;
  }

  list = async (_req, res, next) => {
    try {
      const utilisateurs = await this.utilisateurService.list();
      res.json(utilisateurs);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req, res, next) => {
    try {
      const utilisateurId = parseRequiredId(
        req.params.id,
        'Identifiant de l’utilisateur',
      );
      const utilisateur = await this.utilisateurService.getById(utilisateurId);
      res.json(utilisateur);
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const utilisateur = await this.utilisateurService.create(req.body || {});
      res.status(201).json(utilisateur);
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const utilisateurId = parseRequiredId(
        req.params.id,
        'Identifiant de l’utilisateur',
      );
      const utilisateur = await this.utilisateurService.update(
        utilisateurId,
        req.body || {},
      );
      res.json(utilisateur);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = UtilisateurController;
