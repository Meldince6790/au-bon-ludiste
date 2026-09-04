const AppError = require('../errors/AppError');
const TypeJeu = require('../models/TypeJeu');
const { parseOptionalBoolean, parseOptionalString } = require('../utils/parseParams');

class TypeJeuService {
  constructor(typeJeuRepository) {
    this.typeJeuRepository = typeJeuRepository;
  }

  async listActifs() {
    const rows = await this.typeJeuRepository.findActifs();
    return rows.map((row) => new TypeJeu(row).toPublicJson());
  }

  async listAll() {
    const rows = await this.typeJeuRepository.findAll();
    return rows.map((row) => new TypeJeu(row).toJson());
  }

  async getById(typeJeuId) {
    const row = await this.typeJeuRepository.findById(typeJeuId);
    if (!row) {
      throw new AppError('Type de jeu introuvable', 404);
    }
    return new TypeJeu(row);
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
    const row = await this.typeJeuRepository.create({
      libelle,
      actif: actif === undefined ? true : actif,
    });
    return new TypeJeu(row).toJson();
  }

  async update(typeJeuId, payload) {
    await this.getById(typeJeuId);

    const fields = {};
    if (payload.libelle !== undefined) {
      const libelle = parseOptionalString(payload.libelle);
      if (!libelle) {
        throw new AppError('Le libellé est obligatoire', 400);
      }
      if (libelle.length > 80) {
        throw new AppError('Le libellé est trop long', 400);
      }
      fields.libelle = libelle;
    }

    if (payload.actif !== undefined) {
      fields.actif = parseOptionalBoolean(payload.actif, 'actif');
    }

    const row = await this.typeJeuRepository.update(typeJeuId, fields);
    return new TypeJeu(row).toJson();
  }
}

module.exports = TypeJeuService;
