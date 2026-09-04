const AppError = require('../errors/AppError');
const TableBar = require('../models/TableBar');
const {
  formatDateTime,
  parseOptionalBoolean,
  parseOptionalInteger,
  parseOptionalString,
} = require('../utils/parseParams');

class TableBarService {
  constructor(
    tableBarRepository,
    occupationTableRepository,
    reservationRepository,
    clock,
  ) {
    this.tableBarRepository = tableBarRepository;
    this.occupationTableRepository = occupationTableRepository;
    this.reservationRepository = reservationRepository;
    this.clock = clock;
  }

  async list(query) {
    const actif = this.#parseActifFilter(query.actif);
    const rows = await this.tableBarRepository.findAll({
      actif: actif === undefined ? null : actif ? 1 : 0,
    });
    return rows.map((row) => new TableBar(row).toJson());
  }

  async getById(tableBarId) {
    const row = await this.tableBarRepository.findById(tableBarId);
    if (!row) {
      throw new AppError('Table introuvable', 404);
    }
    return new TableBar(row).toJson();
  }

  async create(payload) {
    const table = this.#parsePayload(payload, { partial: false });
    const row = await this.tableBarRepository.insert(table);
    return new TableBar(row).toJson();
  }

  async update(tableBarId, payload) {
    const existing = await this.tableBarRepository.findById(tableBarId);
    if (!existing) {
      throw new AppError('Table introuvable', 404);
    }

    const fields = this.#parsePayload(payload, { partial: true });
    const nextActif =
      fields.actif === undefined ? Boolean(existing.actif) : fields.actif;

    if (Boolean(existing.actif) && nextActif === false) {
      return this.tableBarRepository.withTransaction(async (connection) => {
        const locked = await this.tableBarRepository.findByIdForUpdate(
          tableBarId,
          connection,
        );
        if (!locked) {
          throw new AppError('Table introuvable', 404);
        }

        const open = await this.occupationTableRepository.findOpenByTableId(
          tableBarId,
          connection,
        );
        if (open) {
          throw new AppError(
            'Impossible de désactiver une table actuellement occupée',
            409,
          );
        }

        const futures =
          await this.reservationRepository.findConfirmedFutureByTable(
            tableBarId,
            formatDateTime(this.clock.now()),
            connection,
          );
        if (futures.length > 0) {
          throw new AppError(
            'Impossible de désactiver une table préaffectée à une réservation confirmée à venir',
            409,
          );
        }

        const row = await this.tableBarRepository.update(
          tableBarId,
          fields,
          connection,
        );
        return new TableBar(row).toJson();
      });
    }

    const row = await this.tableBarRepository.update(tableBarId, fields);
    return new TableBar(row).toJson();
  }

  #parseActifFilter(value) {
    if (value === undefined || value === null || value === '') {
      return undefined;
    }
    const parsed = parseOptionalBoolean(value, 'actif');
    if (parsed === undefined) {
      throw new AppError('actif invalide', 400);
    }
    return parsed;
  }

  #parsePayload(payload, { partial }) {
    const fields = {};

    if (!partial || Object.prototype.hasOwnProperty.call(payload, 'numero')) {
      const numero = parseOptionalString(payload.numero);
      if (!numero) {
        throw new AppError('Le numéro est obligatoire', 400);
      }
      if (numero.length > 10) {
        throw new AppError('Le numéro est trop long', 400);
      }
      fields.numero = numero;
    }

    if (!partial || Object.prototype.hasOwnProperty.call(payload, 'capacite')) {
      const capacite = parseOptionalInteger(payload.capacite, 'capacite');
      if (capacite === null) {
        throw new AppError('La capacité est obligatoire', 400);
      }
      if (capacite < 1) {
        throw new AppError('La capacité doit être supérieure ou égale à 1', 400);
      }
      if (capacite > 255) {
        throw new AppError('capacite invalide', 400);
      }
      fields.capacite = capacite;
    }

    if (!partial || Object.prototype.hasOwnProperty.call(payload, 'actif')) {
      const actif = parseOptionalBoolean(payload.actif, 'actif');
      if (!partial && actif === undefined) {
        fields.actif = true;
      } else if (Object.prototype.hasOwnProperty.call(payload, 'actif')) {
        if (actif === undefined) {
          throw new AppError('actif invalide', 400);
        }
        fields.actif = actif;
      }
    }

    return fields;
  }
}

module.exports = TableBarService;
