const AppError = require('../errors/AppError');
const CategorieConsommation = require('../models/CategorieConsommation');
const {
  parseOptionalBoolean,
  parseOptionalString,
} = require('../utils/parseParams');

class CategorieConsommationService {
  constructor(categorieConsommationRepository) {
    this.categorieConsommationRepository = categorieConsommationRepository;
  }

  async listActives() {
    const rows = await this.categorieConsommationRepository.findActives();
    return rows.map((row) => new CategorieConsommation(row).toPublicJson());
  }

  async listAll() {
    const rows = await this.categorieConsommationRepository.findAll();
    return rows.map((row) => new CategorieConsommation(row).toJson());
  }

  async getById(categorieId) {
    const row = await this.categorieConsommationRepository.findById(categorieId);
    if (!row) {
      throw new AppError('Catégorie introuvable', 404);
    }
    return new CategorieConsommation(row);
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
    const row = await this.categorieConsommationRepository.create({
      libelle,
      actif: actif === undefined ? true : actif,
    });
    return new CategorieConsommation(row).toJson();
  }

  async update(categorieId, payload) {
    await this.getById(categorieId);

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
      if (fields.actif === false) {
        const disponibles =
          await this.categorieConsommationRepository.countDisponibles(categorieId);
        if (disponibles > 0) {
          throw new AppError(
            'Impossible de désactiver une catégorie contenant des consommations disponibles',
            400,
          );
        }
      }
    }

    const row = await this.categorieConsommationRepository.update(
      categorieId,
      fields,
    );
    return new CategorieConsommation(row).toJson();
  }
}

module.exports = CategorieConsommationService;
