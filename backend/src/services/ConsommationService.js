const AppError = require('../errors/AppError');
const Consommation = require('../models/Consommation');
const FormatConsommation = require('../models/FormatConsommation');
const {
  parseOptionalBoolean,
  parseOptionalInteger,
  parseOptionalString,
  parsePrix,
  parseRequiredId,
} = require('../utils/parseParams');

class ConsommationService {
  constructor(
    consommationRepository,
    formatConsommationRepository,
    categorieConsommationRepository,
  ) {
    this.consommationRepository = consommationRepository;
    this.formatConsommationRepository = formatConsommationRepository;
    this.categorieConsommationRepository = categorieConsommationRepository;
  }

  async listPublic(query) {
    const categorieId = parseOptionalInteger(
      query.categorieId ?? query.categorie_consommation_id,
      'categorieId',
    );
    if (categorieId !== null && categorieId < 1) {
      throw new AppError('categorieId invalide', 400);
    }

    const rows = await this.consommationRepository.findPublic({ categorieId });
    return rows.map((row) => new Consommation(row, row.formats).toPublicJson());
  }

  async listGestion() {
    const rows = await this.consommationRepository.findAll();
    return rows.map((row) => new Consommation(row, row.formats).toJson());
  }

  async getById(consommationId) {
    const row = await this.consommationRepository.findById(consommationId);
    if (!row) {
      throw new AppError('Consommation introuvable', 404);
    }
    return new Consommation(row, row.formats).toJson();
  }

  async create(payload) {
    const consommation = await this.#parseConsommationPayload(payload, {
      partial: false,
    });
    const formats = this.#parseFormats(payload.formats);

    if (consommation.disponible && !this.#hasActiveFormat(formats)) {
      throw new AppError(
        'Une consommation disponible doit posséder au moins un format actif',
        400,
      );
    }

    return this.consommationRepository.withTransaction(async (connection) => {
      const consommationId = await this.consommationRepository.insert(
        consommation,
        connection,
      );

      for (const format of formats) {
        await this.formatConsommationRepository.insert(
          { ...format, consommation_id: consommationId },
          connection,
        );
      }

      const created = await this.consommationRepository.findById(
        consommationId,
        connection,
      );
      return new Consommation(created, created.formats).toJson();
    });
  }

  async update(consommationId, payload) {
    const existing = await this.getById(consommationId);
    const fields = await this.#parseConsommationPayload(payload, {
      partial: true,
    });

    const nextDisponible =
      fields.disponible === undefined ? existing.disponible : fields.disponible;
    const activeFormats = existing.formats.filter((format) => format.actif).length;

    if (nextDisponible && activeFormats === 0) {
      throw new AppError(
        'Une consommation disponible doit posséder au moins un format actif',
        400,
      );
    }

    await this.consommationRepository.update(consommationId, fields);
    return this.getById(consommationId);
  }

  async createFormat(consommationId, payload) {
    await this.getById(consommationId);
    const format = this.#parseFormatPayload(payload, { partial: false });

    const created = await this.formatConsommationRepository.insert({
      ...format,
      consommation_id: consommationId,
    }, this.consommationRepository.database);

    return new FormatConsommation(created).toJson();
  }

  async updateFormat(formatId, payload) {
    const existing = await this.formatConsommationRepository.findById(formatId);
    if (!existing) {
      throw new AppError('Format introuvable', 404);
    }

    const fields = this.#parseFormatPayload(payload, { partial: true });
    const nextActif = fields.actif === undefined ? Boolean(existing.actif) : fields.actif;

    if (Boolean(existing.actif) && nextActif === false) {
      const consommation = await this.getById(existing.consommation_id);
      const activeCount = consommation.formats.filter((format) => format.actif).length;
      if (consommation.disponible && activeCount <= 1) {
        throw new AppError(
          'Impossible de désactiver le dernier format actif d’une consommation disponible',
          400,
        );
      }
    }

    const updated = await this.formatConsommationRepository.update(formatId, fields);
    return new FormatConsommation(updated).toJson();
  }

  async #parseConsommationPayload(payload, { partial }) {
    const nom =
      payload.nom !== undefined ? parseOptionalString(payload.nom) : undefined;
    const description =
      payload.description !== undefined
        ? parseOptionalString(payload.description) || null
        : undefined;

    if (!partial && !nom) {
      throw new AppError('Le nom est obligatoire', 400);
    }
    if (nom !== undefined && !nom) {
      throw new AppError('Le nom est obligatoire', 400);
    }
    if (nom && nom.length > 150) {
      throw new AppError('Le nom est trop long', 400);
    }

    let categorieId;
    if (payload.categorie_consommation_id !== undefined) {
      categorieId = parseRequiredId(
        payload.categorie_consommation_id,
        'categorie_consommation_id',
      );
    } else if (!partial) {
      throw new AppError('categorie_consommation_id est obligatoire', 400);
    }

    if (categorieId !== undefined) {
      const categorie =
        await this.categorieConsommationRepository.findById(categorieId);
      if (!categorie) {
        throw new AppError('Catégorie introuvable', 404);
      }
      if (!categorie.actif) {
        throw new AppError(
          'Impossible d’associer une consommation à une catégorie inactive',
          400,
        );
      }
    }

    const disponible = parseOptionalBoolean(payload.disponible, 'disponible');

    const consommation = {};
    if (nom !== undefined) consommation.nom = nom;
    if (description !== undefined) consommation.description = description;
    if (categorieId !== undefined) {
      consommation.categorie_consommation_id = categorieId;
    }
    if (disponible !== undefined) consommation.disponible = disponible;
    if (!partial && disponible === undefined) consommation.disponible = false;

    return consommation;
  }

  #parseFormats(value) {
    if (value === undefined || value === null) {
      return [];
    }
    if (!Array.isArray(value)) {
      throw new AppError('formats doit être un tableau', 400);
    }
    return value.map((item) => this.#parseFormatPayload(item, { partial: false }));
  }

  #parseFormatPayload(payload, { partial }) {
    const libelle =
      payload.libelle !== undefined
        ? parseOptionalString(payload.libelle)
        : undefined;

    if (!partial && !libelle) {
      throw new AppError('Le libellé du format est obligatoire', 400);
    }
    if (libelle !== undefined && !libelle) {
      throw new AppError('Le libellé du format est obligatoire', 400);
    }
    if (libelle && libelle.length > 80) {
      throw new AppError('Le libellé du format est trop long', 400);
    }

    const prix = parsePrix(payload.prix);
    if (!partial && prix === undefined) {
      throw new AppError('Le prix est obligatoire', 400);
    }

    const actif = parseOptionalBoolean(payload.actif, 'actif');

    const format = {};
    if (libelle !== undefined) format.libelle = libelle;
    if (prix !== undefined) format.prix = prix;
    if (actif !== undefined) format.actif = actif;
    if (!partial && actif === undefined) format.actif = true;

    return format;
  }

  #hasActiveFormat(formats) {
    return formats.some((format) => format.actif !== false);
  }
}

module.exports = ConsommationService;
