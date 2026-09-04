const mongoose = require('mongoose');
const AppError = require('../errors/AppError');

class StatistiqueSnapshotRepository {
  constructor(StatistiqueModel) {
    this.Statistique = StatistiqueModel;
  }

  #assertConnected() {
    if (mongoose.connection.readyState !== 1) {
      throw new AppError('Historique statistique indisponible', 503);
    }
  }

  async insert(document) {
    this.#assertConnected();
    try {
      const created = await this.Statistique.create(document);
      return created.toObject();
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Historique statistique indisponible', 503);
    }
  }

  async findAll() {
    this.#assertConnected();
    try {
      return await this.Statistique.find().sort({ generatedAt: -1 }).lean();
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Historique statistique indisponible', 503);
    }
  }

  async findById(snapshotId) {
    this.#assertConnected();
    if (!mongoose.Types.ObjectId.isValid(snapshotId)) {
      throw new AppError('Identifiant de snapshot invalide', 400);
    }
    try {
      const document = await this.Statistique.findById(snapshotId).lean();
      if (!document) {
        throw new AppError('Snapshot introuvable', 404);
      }
      return document;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Historique statistique indisponible', 503);
    }
  }
}

module.exports = StatistiqueSnapshotRepository;
