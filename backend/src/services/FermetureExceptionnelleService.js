const AppError = require('../errors/AppError');
const FermetureExceptionnelle = require('../models/FermetureExceptionnelle');
const {
  parseDate,
  parseOptionalDate,
  parseOptionalString,
} = require('../utils/parseParams');

class FermetureExceptionnelleService {
  constructor(fermetureExceptionnelleRepository) {
    this.fermetureExceptionnelleRepository = fermetureExceptionnelleRepository;
  }

  async list() {
    const rows = await this.fermetureExceptionnelleRepository.findAll();
    return rows.map((row) => new FermetureExceptionnelle(row).toJson());
  }

  async getById(fermetureId) {
    const row = await this.fermetureExceptionnelleRepository.findById(
      fermetureId,
    );
    if (!row) {
      throw new AppError('Fermeture exceptionnelle introuvable', 404);
    }
    return new FermetureExceptionnelle(row);
  }

  async create(payload) {
    const date_fermeture = parseDate(
      payload.date_fermeture,
      'date_fermeture',
    );
    const motif = this.#parseMotif(payload.motif, { required: true });
    const row = await this.fermetureExceptionnelleRepository.create({
      date_fermeture,
      motif,
    });
    return new FermetureExceptionnelle(row).toJson();
  }

  async update(fermetureId, payload) {
    await this.getById(fermetureId);
    const fields = {};

    if (Object.prototype.hasOwnProperty.call(payload, 'date_fermeture')) {
      const date_fermeture = parseOptionalDate(
        payload.date_fermeture,
        'date_fermeture',
      );
      if (!date_fermeture) {
        throw new AppError('date_fermeture est obligatoire', 400);
      }
      fields.date_fermeture = date_fermeture;
    }

    if (Object.prototype.hasOwnProperty.call(payload, 'motif')) {
      fields.motif = this.#parseMotif(payload.motif, { required: true });
    }

    const row = await this.fermetureExceptionnelleRepository.update(
      fermetureId,
      fields,
    );
    return new FermetureExceptionnelle(row).toJson();
  }

  async delete(fermetureId) {
    await this.getById(fermetureId);
    await this.fermetureExceptionnelleRepository.delete(fermetureId);
  }

  #parseMotif(value, { required }) {
    const motif = parseOptionalString(value);
    if (!motif) {
      if (required) {
        throw new AppError('Le motif est obligatoire', 400);
      }
      return undefined;
    }
    if (motif.length > 255) {
      throw new AppError('Le motif est trop long', 400);
    }
    return motif;
  }
}

module.exports = FermetureExceptionnelleService;
