const AppError = require('../errors/AppError');
const OccupationTable = require('../models/OccupationTable');
const {
  formatDateTime,
  parseOptionalBoolean,
  parseOptionalDate,
  parseOptionalDateTime,
  parseOptionalInteger,
  parseOptionalString,
} = require('../utils/parseParams');

class OccupationTableService {
  constructor(
    occupationTableRepository,
    tableBarRepository,
    reservationRepository,
    clock,
  ) {
    this.occupationTableRepository = occupationTableRepository;
    this.tableBarRepository = tableBarRepository;
    this.reservationRepository = reservationRepository;
    this.clock = clock;
  }

  async list(query) {
    const filters = this.#parseListFilters(query);
    const rows = await this.occupationTableRepository.findAll(filters);
    return rows.map((row) => new OccupationTable(row).toJson());
  }

  async getById(occupationId) {
    const row = await this.occupationTableRepository.findById(occupationId);
    if (!row) {
      throw new AppError('Occupation introuvable', 404);
    }
    return new OccupationTable(row).toJson();
  }

  async create(payload) {
    const reservationId = this.#parseOptionalId(
      payload.reservation_id,
      'reservation_id',
    );
    const explicitTableId = this.#parseOptionalId(
      payload.table_bar_id,
      'table_bar_id',
    );
    const nombrePersonnes = this.#parseOptionalNombrePersonnes(
      payload.nombre_personnes,
    );
    const dateHeureArrivee =
      parseOptionalDateTime(payload.date_heure_arrivee, 'date_heure_arrivee') ||
      formatDateTime(this.clock.now());

    if (!reservationId && explicitTableId === null) {
      throw new AppError('table_bar_id est obligatoire', 400);
    }

    if (!reservationId && nombrePersonnes === null) {
      throw new AppError('nombre_personnes est obligatoire', 400);
    }

    return this.occupationTableRepository.withTransaction(async (connection) => {
      let reservation = null;
      if (reservationId !== null) {
        reservation = await this.reservationRepository.findByIdForUpdate(
          reservationId,
          connection,
        );
        if (!reservation) {
          throw new AppError('Réservation introuvable', 404);
        }

        const existingOccupation =
          await this.occupationTableRepository.findByReservationId(
            reservationId,
            connection,
          );
        if (existingOccupation) {
          throw new AppError('Cette réservation a déjà une occupation', 409);
        }

        if (reservation.statut !== 'CONFIRMEE') {
          throw new AppError(
            'Seule une réservation confirmée peut donner lieu à une occupation',
            400,
          );
        }
      }

      const tableBarId =
        explicitTableId !== null
          ? explicitTableId
          : reservation.table_bar_id === null
            ? null
            : Number(reservation.table_bar_id);

      if (tableBarId === null) {
        throw new AppError(
          'Une table doit être indiquée pour cette arrivée',
          400,
        );
      }

      const table = await this.tableBarRepository.findByIdForUpdate(
        tableBarId,
        connection,
      );
      if (!table) {
        throw new AppError('Table introuvable', 404);
      }
      if (!Number(table.actif)) {
        throw new AppError('Cette table n’est pas active', 400);
      }

      const personnes =
        nombrePersonnes !== null
          ? nombrePersonnes
          : Number(reservation.nombre_personnes);
      if (Number(table.capacite) < personnes) {
        throw new AppError('La capacité de la table est insuffisante', 400);
      }

      const open = await this.occupationTableRepository.findOpenByTableId(
        tableBarId,
        connection,
      );
      if (open) {
        throw new AppError('Cette table est déjà occupée', 409);
      }

      const created = await this.occupationTableRepository.insert(
        {
          table_bar_id: tableBarId,
          reservation_id: reservationId,
          date_heure_arrivee: dateHeureArrivee,
          nombre_personnes: personnes,
        },
        connection,
      );

      if (reservation) {
        await this.reservationRepository.update(
          reservationId,
          {
            statut: 'HONOREE',
            table_bar_id: tableBarId,
          },
          connection,
        );
      }

      return new OccupationTable(created).toJson();
    });
  }

  async update(occupationId, payload) {
    if (Object.prototype.hasOwnProperty.call(payload, 'table_bar_id')) {
      throw new AppError(
        'La table d’une occupation ne peut pas être modifiée',
        400,
      );
    }

    const action = parseOptionalString(payload.action);
    if (action !== 'FERMER') {
      throw new AppError('Opération non supportée', 400);
    }

    return this.#fermer(occupationId);
  }

  async #fermer(occupationId) {
    return this.occupationTableRepository.withTransaction(async (connection) => {
      const occupation = await this.occupationTableRepository.findByIdForUpdate(
        occupationId,
        connection,
      );
      if (!occupation) {
        throw new AppError('Occupation introuvable', 404);
      }
      if (occupation.date_heure_depart) {
        throw new AppError('Cette occupation est déjà fermée', 400);
      }

      this.#assertFermetureCommandeAutorisee(
        await this.occupationTableRepository.findCommandePaiementByOccupationId(
          occupationId,
          connection,
        ),
      );

      const closed = await this.occupationTableRepository.close(
        occupationId,
        formatDateTime(this.clock.now()),
        connection,
      );
      if (!closed) {
        throw new AppError('Cette occupation est déjà fermée', 400);
      }

      const row = await this.occupationTableRepository.findById(
        occupationId,
        connection,
      );
      return new OccupationTable(row).toJson();
    });
  }

  #assertFermetureCommandeAutorisee(commande) {
    if (!commande) {
      return;
    }

    if (commande.statut === 'ANNULEE') {
      return;
    }

    if (commande.statut === 'OUVERTE') {
      throw new AppError(
        'Impossible de fermer une occupation dont la commande est encore ouverte',
        409,
      );
    }

    if (commande.statut === 'CLOTUREE') {
      const total = Number(commande.montant_total).toFixed(2);
      const paye = Number(commande.montant_regle).toFixed(2);
      if (total !== paye) {
        throw new AppError(
          'Impossible de fermer une occupation dont la commande n’est pas entièrement payée',
          409,
        );
      }
      return;
    }

    throw new AppError('Statut de commande incompatible avec la fermeture', 400);
  }

  #parseListFilters(query) {
    const filters = {
      ouvertes: null,
      tableId: this.#parseOptionalId(query.tableId, 'tableId'),
      reservationId: this.#parseOptionalId(query.reservationId, 'reservationId'),
      date: parseOptionalDate(query.date, 'date'),
      dateDebut: parseOptionalDate(query.dateDebut, 'dateDebut'),
      dateFin: parseOptionalDate(query.dateFin, 'dateFin'),
    };

    if (
      query.ouvertes !== undefined &&
      query.ouvertes !== null &&
      query.ouvertes !== ''
    ) {
      const ouvertes = parseOptionalBoolean(query.ouvertes, 'ouvertes');
      if (ouvertes === undefined) {
        throw new AppError('ouvertes invalide', 400);
      }
      filters.ouvertes = ouvertes ? 1 : 0;
    }

    if (filters.dateDebut && filters.dateFin && filters.dateDebut > filters.dateFin) {
      throw new AppError('dateDebut ne peut pas être postérieure à dateFin', 400);
    }

    return filters;
  }

  #parseOptionalId(value, label) {
    const parsed = parseOptionalInteger(value, label);
    if (parsed === null) {
      return null;
    }
    if (parsed < 1) {
      throw new AppError(`${label} invalide`, 400);
    }
    return parsed;
  }

  #parseOptionalNombrePersonnes(value) {
    if (value === undefined || value === null || value === '') {
      return null;
    }
    const parsed = parseOptionalInteger(value, 'nombre_personnes');
    if (parsed === null || parsed < 1 || parsed > 255) {
      throw new AppError(
        parsed !== null && parsed < 1
          ? 'nombre_personnes doit être supérieur ou égal à 1'
          : 'nombre_personnes invalide',
        400,
      );
    }
    return parsed;
  }
}

module.exports = OccupationTableService;
