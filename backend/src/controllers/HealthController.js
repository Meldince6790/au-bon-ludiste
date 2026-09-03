class HealthController {
  constructor({ checkMariaDb, checkMongoDb }) {
    this.checkMariaDb = checkMariaDb;
    this.checkMongoDb = checkMongoDb;
  }

  getHealth(_req, res) {
    res.json({ status: 'ok' });
  }

  async getDatabases(_req, res, next) {
    try {
      const mariadb = await this.#probe(this.checkMariaDb);
      const mongodb = await this.#probe(this.checkMongoDb);
      const healthy = mariadb === 'ok' && mongodb === 'ok';

      res.status(healthy ? 200 : 503).json({
        status: healthy ? 'ok' : 'degraded',
        databases: {
          mariadb,
          mongodb,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async #probe(checkFn) {
    try {
      await checkFn();
      return 'ok';
    } catch {
      return 'unavailable';
    }
  }
}

module.exports = HealthController;
