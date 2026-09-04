const AppError = require('../errors/AppError');
const Jeu = require('../models/Jeu');
const {
  parseOptionalBoolean,
  parseOptionalInteger,
  parseOptionalString,
} = require('../utils/parseParams');

class JeuService {
  constructor(jeuRepository, typeJeuRepository) {
    this.jeuRepository = jeuRepository;
    this.typeJeuRepository = typeJeuRepository;
  }

  async listPublic(query) {
    const filters = this.#parsePublicFilters(query);
    const rows = await this.jeuRepository.findPublic(filters);
    return rows.map((row) => new Jeu(row, row.types).toPublicJson());
  }

  async listGestion() {
    const rows = await this.jeuRepository.findAll();
    return rows.map((row) => new Jeu(row, row.types).toJson());
  }

  async getById(jeuId) {
    const row = await this.jeuRepository.findById(jeuId);
    if (!row) {
      throw new AppError('Jeu introuvable', 404);
    }
    return new Jeu(row, row.types).toJson();
  }

  async create(payload) {
    const jeu = this.#parseJeuPayload(payload, { partial: false });
    const typeIds = this.#parseTypeIds(payload.type_ids, { required: false });

    if (jeu.disponible && typeIds.length === 0) {
      throw new AppError(
        'Un jeu disponible doit posséder au moins un type associé',
        400,
      );
    }

    await this.#assertTypesExist(typeIds);

    return this.jeuRepository.withTransaction(async (connection) => {
      const jeuId = await this.jeuRepository.insert(jeu, connection);
      if (typeIds.length > 0) {
        await this.jeuRepository.replaceTypes(jeuId, typeIds, connection);
      }
      const created = await this.jeuRepository.findById(jeuId, connection);
      return new Jeu(created, created.types).toJson();
    });
  }

  async update(jeuId, payload) {
    const existing = await this.getById(jeuId);
    const fields = this.#parseJeuPayload(payload, { partial: true });
    const hasTypeIds = Object.prototype.hasOwnProperty.call(payload, 'type_ids');
    const typeIds = hasTypeIds
      ? this.#parseTypeIds(payload.type_ids, { required: false })
      : null;

    if (hasTypeIds) {
      await this.#assertTypesExist(typeIds);
    }

    const nextDisponible =
      fields.disponible === undefined ? existing.disponible : fields.disponible;
    const nextTypeCount = hasTypeIds ? typeIds.length : existing.types.length;

    if (nextDisponible && nextTypeCount === 0) {
      throw new AppError(
        'Un jeu disponible doit posséder au moins un type associé',
        400,
      );
    }

    return this.jeuRepository.withTransaction(async (connection) => {
      await this.jeuRepository.update(jeuId, fields, connection);
      if (hasTypeIds) {
        await this.jeuRepository.replaceTypes(jeuId, typeIds, connection);
      }
      const updated = await this.jeuRepository.findById(jeuId, connection);
      return new Jeu(updated, updated.types).toJson();
    });
  }

  async associateType(jeuId, typeJeuId) {
    await this.getById(jeuId);
    const type = await this.typeJeuRepository.findById(typeJeuId);
    if (!type) {
      throw new AppError('Type de jeu introuvable', 404);
    }

    const alreadyLinked = await this.jeuRepository.hasType(jeuId, typeJeuId);
    if (alreadyLinked) {
      throw new AppError('Ce type est déjà associé au jeu', 409);
    }

    await this.jeuRepository.addType(jeuId, typeJeuId);
    return this.getById(jeuId);
  }

  async dissociateType(jeuId, typeJeuId) {
    const jeu = await this.getById(jeuId);
    const linked = await this.jeuRepository.hasType(jeuId, typeJeuId);
    if (!linked) {
      throw new AppError('Association introuvable', 404);
    }

    if (jeu.disponible && jeu.types.length <= 1) {
      throw new AppError(
        'Impossible de retirer le dernier type d’un jeu disponible',
        400,
      );
    }

    await this.jeuRepository.removeType(jeuId, typeJeuId);
    return this.getById(jeuId);
  }

  #parsePublicFilters(query) {
    const typeId = parseOptionalInteger(query.typeId ?? query.type_id, 'typeId');
    const age = parseOptionalInteger(query.age, 'age');
    const joueursMin = parseOptionalInteger(query.joueursMin ?? query.joueurs_min, 'joueursMin');
    const joueursMax = parseOptionalInteger(query.joueursMax ?? query.joueurs_max, 'joueursMax');
    const dureeMax = parseOptionalInteger(query.dureeMax ?? query.duree_max, 'dureeMax');

    if (typeId !== null && typeId < 1) {
      throw new AppError('typeId invalide', 400);
    }
    if (age !== null && age < 0) {
      throw new AppError('age invalide', 400);
    }
    if (joueursMin !== null && joueursMin < 1) {
      throw new AppError('joueursMin invalide', 400);
    }
    if (joueursMax !== null && joueursMax < 1) {
      throw new AppError('joueursMax invalide', 400);
    }
    if (dureeMax !== null && dureeMax < 0) {
      throw new AppError('dureeMax invalide', 400);
    }
    if (joueursMin !== null && joueursMax !== null && joueursMin > joueursMax) {
      throw new AppError('joueursMin ne peut pas dépasser joueursMax', 400);
    }

    const rangeMin = joueursMin ?? joueursMax;
    const rangeMax = joueursMax ?? joueursMin;

    return {
      typeId,
      age,
      joueursMin: rangeMin,
      joueursMax: rangeMax,
      dureeMax,
    };
  }

  #parseJeuPayload(payload, { partial }) {
    const nom = payload.nom !== undefined ? parseOptionalString(payload.nom) : undefined;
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

    const age_minimum = this.#parseBoundedInteger(
      payload.age_minimum,
      'age_minimum',
      0,
      99,
      { required: !partial },
    );
    const joueurs_min = this.#parseBoundedInteger(
      payload.joueurs_min,
      'joueurs_min',
      1,
      99,
      { required: !partial },
    );
    const joueurs_max = this.#parseBoundedInteger(
      payload.joueurs_max,
      'joueurs_max',
      1,
      99,
      { required: !partial },
    );
    const duree_moyenne = this.#parseBoundedInteger(
      payload.duree_moyenne,
      'duree_moyenne',
      1,
      1440,
      { required: !partial },
    );

    if (
      joueurs_min !== undefined &&
      joueurs_max !== undefined &&
      joueurs_min > joueurs_max
    ) {
      throw new AppError('joueurs_min ne peut pas dépasser joueurs_max', 400);
    }

    const disponible = parseOptionalBoolean(payload.disponible, 'disponible');

    const jeu = {};
    if (nom !== undefined) jeu.nom = nom;
    if (description !== undefined) jeu.description = description;
    if (age_minimum !== undefined) jeu.age_minimum = age_minimum;
    if (joueurs_min !== undefined) jeu.joueurs_min = joueurs_min;
    if (joueurs_max !== undefined) jeu.joueurs_max = joueurs_max;
    if (duree_moyenne !== undefined) jeu.duree_moyenne = duree_moyenne;
    if (disponible !== undefined) jeu.disponible = disponible;
    if (!partial && disponible === undefined) jeu.disponible = false;

    return jeu;
  }

  #parseBoundedInteger(value, label, min, max, { required }) {
    if (value === undefined || value === null || value === '') {
      if (required) {
        throw new AppError(`${label} est obligatoire`, 400);
      }
      return undefined;
    }

    const parsed = Number.parseInt(value, 10);
    if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
      throw new AppError(`${label} invalide`, 400);
    }
    return parsed;
  }

  #parseTypeIds(value, { required }) {
    if (value === undefined || value === null) {
      if (required) {
        throw new AppError('type_ids est obligatoire', 400);
      }
      return [];
    }

    if (!Array.isArray(value)) {
      throw new AppError('type_ids doit être un tableau', 400);
    }

    const ids = [...new Set(value.map((item) => Number.parseInt(item, 10)))];
    if (ids.some((id) => !Number.isInteger(id) || id < 1)) {
      throw new AppError('type_ids contient un identifiant invalide', 400);
    }
    return ids;
  }

  async #assertTypesExist(typeIds) {
    for (const typeId of typeIds) {
      const type = await this.typeJeuRepository.findById(typeId);
      if (!type) {
        throw new AppError(`Type de jeu ${typeId} introuvable`, 404);
      }
    }
  }
}

module.exports = JeuService;
