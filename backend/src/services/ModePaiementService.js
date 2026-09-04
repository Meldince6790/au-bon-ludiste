const AppError = require('../errors/AppError');
const ModePaiement = require('../models/ModePaiement');
const {
  parseOptionalBoolean,
  parseOptionalString,
} = require('../utils/parseParams');

class ModePaiementService {
  constructor(modePaiementRepository) {
    this.modePaiementRepository = modePaiementRepository;
  }

  async list() {
    const rows = await this.modePaiementRepository.findAll();
    return rows.map((row) => new ModePaiement(row).toJson());
  }

  async getById(modeId) {
    const row = await this.modePaiementRepository.findById(modeId);
    if (!row) {
      throw new AppError('Mode de paiement introuvable', 404);
    }
    return new ModePaiement(row);
  }

  async create(payload) {
    const libelle = parseOptionalString(payload.libelle);
    if (!libelle) {
      throw new AppError('Le libellé est obligatoire', 400);
    }
    if (libelle.length > 80) {
      throw new AppError('Le libellé est trop long', 400);
    }

    const actif = parseOptionalBoolean(payload.actif, 'actif');
    const row = await this.modePaiementRepository.insert({
      libelle,
      actif: actif === undefined ? true : actif,
    });
    return new ModePaiement(row).toJson();
  }

  async update(modeId, payload) {
    await this.getById(modeId);
    const fields = {};

    if (Object.prototype.hasOwnProperty.call(payload, 'libelle')) {
      const libelle = parseOptionalString(payload.libelle);
      if (!libelle) {
        throw new AppError('Le libellé est obligatoire', 400);
      }
      if (libelle.length > 80) {
        throw new AppError('Le libellé est trop long', 400);
      }
      fields.libelle = libelle;
    }

    if (Object.prototype.hasOwnProperty.call(payload, 'actif')) {
      const actif = parseOptionalBoolean(payload.actif, 'actif');
      if (actif === undefined) {
        throw new AppError('actif invalide', 400);
      }
      fields.actif = actif;
    }

    const row = await this.modePaiementRepository.update(modeId, fields);
    return new ModePaiement(row).toJson();
  }
}

module.exports = ModePaiementService;
