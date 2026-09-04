class StatistiqueController {
  constructor(statistiqueService) {
    this.statistiqueService = statistiqueService;
  }

  getStatistiques = async (req, res, next) => {
    try {
      const statistiques = await this.statistiqueService.getStatistiques(req.query);
      res.json(statistiques);
    } catch (error) {
      next(error);
    }
  };

  createSnapshot = async (req, res, next) => {
    try {
      const snapshot = await this.statistiqueService.createSnapshot(req.body || {});
      res.status(201).json(snapshot);
    } catch (error) {
      next(error);
    }
  };

  listSnapshots = async (_req, res, next) => {
    try {
      const snapshots = await this.statistiqueService.listSnapshots();
      res.json(snapshots);
    } catch (error) {
      next(error);
    }
  };

  getSnapshot = async (req, res, next) => {
    try {
      const snapshot = await this.statistiqueService.getSnapshot(req.params.id);
      res.json(snapshot);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = StatistiqueController;
