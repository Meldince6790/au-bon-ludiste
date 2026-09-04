const { parseRequiredId } = require('../utils/parseParams');

class TableBarController {
  constructor(tableBarService) {
    this.tableBarService = tableBarService;
  }

  list = async (req, res, next) => {
    try {
      const tables = await this.tableBarService.list(req.query);
      res.json(tables);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req, res, next) => {
    try {
      const tableBarId = parseRequiredId(req.params.id, 'Identifiant de la table');
      const table = await this.tableBarService.getById(tableBarId);
      res.json(table);
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const table = await this.tableBarService.create(req.body || {});
      res.status(201).json(table);
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const tableBarId = parseRequiredId(req.params.id, 'Identifiant de la table');
      const table = await this.tableBarService.update(tableBarId, req.body || {});
      res.json(table);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = TableBarController;
