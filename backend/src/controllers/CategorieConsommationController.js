const { parseRequiredId } = require('../utils/parseParams');

class CategorieConsommationController {
  constructor(categorieConsommationService) {
    this.categorieConsommationService = categorieConsommationService;
  }

  listActives = async (_req, res, next) => {
    try {
      const categories = await this.categorieConsommationService.listActives();
      res.json(categories);
    } catch (error) {
      next(error);
    }
  };

  listAll = async (_req, res, next) => {
    try {
      const categories = await this.categorieConsommationService.listAll();
      res.json(categories);
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const categorie = await this.categorieConsommationService.create(
        req.body || {},
      );
      res.status(201).json(categorie);
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const categorieId = parseRequiredId(
        req.params.id,
        'Identifiant de la catégorie',
      );
      const categorie = await this.categorieConsommationService.update(
        categorieId,
        req.body || {},
      );
      res.json(categorie);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = CategorieConsommationController;
