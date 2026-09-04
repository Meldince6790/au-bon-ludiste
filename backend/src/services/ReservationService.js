const AppError = require('../errors/AppError');
const Reservation = require('../models/Reservation');
const TableBar = require('../models/TableBar');
const {
  generateAnnulationToken,
  hashAnnulationToken,
} = require('../utils/annulationToken');
const { isWithinOpeningHours, isoWeekday } = require('../utils/horaireOpening');
const {
  parseDate,
  parseOptionalDate,
  parseEmail,
  parseOptionalInteger,
  parseOptionalString,
  parseTelephone,
  parseTime,
} = require('../utils/parseParams');

const STATUTS = [
  'EN_ATTENTE',
  'CONFIRMEE',
  'REFUSEE',
  'ANNULEE',
  'HONOREE',
  'NON_HONOREE',
];

const STATUTS_TERMINAUX = ['REFUSEE', 'ANNULEE', 'HONOREE', 'NON_HONOREE'];
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

class ReservationService {
  constructor(
    reservationRepository,
    horaireHebdomadaireRepository,
    fermetureExceptionnelleRepository,
    tableBarRepository,
    clock,
  ) {
    this.reservationRepository = reservationRepository;
    this.horaireHebdomadaireRepository = horaireHebdomadaireRepository;
    this.fermetureExceptionnelleRepository = fermetureExceptionnelleRepository;
    this.tableBarRepository = tableBarRepository;
    this.clock = clock;
  }

  async list(query) {
    const filters = this.#parseListFilters(query);
    const rows = await this.reservationRepository.findAll(filters);
    return rows.map((row) => new Reservation(row).toJson());
  }

  async getById(reservationId) {
    const row = await this.reservationRepository.findById(reservationId);
    if (!row) {
      throw new AppError('Réservation introuvable', 404);
    }
    return new Reservation(row);
  }

  async create(payload) {
    const nom = parseOptionalString(payload.nom);
    if (!nom) {
      throw new AppError('Le nom est obligatoire', 400);
    }
    if (nom.length > 100) {
      throw new AppError('Le nom est trop long', 400);
    }

    const email = parseEmail(payload.email);
    const telephone = parseTelephone(payload.telephone);
    const date_reservation = parseDate(
      payload.date_reservation,
      'date_reservation',
    );
    const heure_arrivee = parseTime(payload.heure_arrivee, 'heure_arrivee');
    const nombre_personnes = this.#parseNombrePersonnes(
      payload.nombre_personnes,
    );

    await this.#assertOuverture(date_reservation, heure_arrivee);

    const token = generateAnnulationToken();
    const expire = new Date(this.clock.now().getTime() + TOKEN_TTL_MS);
    const row = await this.reservationRepository.insert({
      nom,
      email,
      telephone,
      date_reservation,
      heure_arrivee,
      nombre_personnes,
      token_annulation_hash: hashAnnulationToken(token),
      token_annulation_expire_le: this.#formatDateTime(expire),
    });

    return {
      ...new Reservation(row).toJson(),
      token_annulation: token,
    };
  }

  async update(reservationId, payload) {
    const existing = await this.getById(reservationId);
    const nextStatut = Object.prototype.hasOwnProperty.call(payload, 'statut')
      ? this.#parseStatut(payload.statut)
      : existing.statut;

    if (nextStatut === 'HONOREE') {
      throw new AppError(
        'Le statut HONOREE ne peut pas être positionné manuellement',
        400,
      );
    }

    if (STATUTS_TERMINAUX.includes(existing.statut)) {
      throw new AppError('Cette réservation ne peut plus être modifiée', 400);
    }

    const nextTableBarId = await this.#resolveTableBarId(payload, existing);

    if (nextStatut === 'REFUSEE') {
      const motif_refus = parseOptionalString(payload.motif_refus);
      if (!motif_refus) {
        throw new AppError('Le motif de refus est obligatoire', 400);
      }
      const row = await this.reservationRepository.update(reservationId, {
        statut: 'REFUSEE',
        motif_refus,
        motif_annulation: null,
        annulee_par: null,
        table_bar_id: null,
      });
      return new Reservation(row).toJson();
    }

    if (nextStatut === 'ANNULEE') {
      const annulee_par = this.#parseAnnuleePar(payload.annulee_par);
      let motif_annulation = parseOptionalString(payload.motif_annulation);
      if (annulee_par === 'PERSONNEL') {
        if (!motif_annulation) {
          throw new AppError('Le motif d’annulation est obligatoire', 400);
        }
      } else {
        motif_annulation = motif_annulation || null;
      }
      const row = await this.reservationRepository.update(reservationId, {
        statut: 'ANNULEE',
        annulee_par,
        motif_annulation,
        motif_refus: null,
        table_bar_id: null,
      });
      return new Reservation(row).toJson();
    }

    if (nextStatut === 'NON_HONOREE') {
      if (!['EN_ATTENTE', 'CONFIRMEE'].includes(existing.statut)) {
        throw new AppError(
          'Seule une réservation en attente ou confirmée peut être marquée non honorée',
          400,
        );
      }
      this.#assertHeurePrevuePassee(existing);
      const row = await this.reservationRepository.update(reservationId, {
        statut: 'NON_HONOREE',
        table_bar_id: existing.table_bar_id,
      });
      return new Reservation(row).toJson();
    }

    if (nextTableBarId !== null) {
      await this.#assertTableAssignable(nextTableBarId, existing.nombre_personnes);
    }

    if (nextStatut === 'CONFIRMEE' && nextTableBarId !== null) {
      await this.#assertPasDeConflitPreaffectation(
        nextTableBarId,
        existing.date_reservation,
        existing.heure_arrivee,
        reservationId,
      );
    }

    const row = await this.reservationRepository.update(reservationId, {
      statut: nextStatut,
      table_bar_id: nextTableBarId,
    });
    return new Reservation(row).toJson();
  }

  async cancelByToken(payload) {
    const token = parseOptionalString(payload.token);
    if (!token) {
      throw new AppError('Le token d’annulation est obligatoire', 400);
    }

    const row = await this.reservationRepository.findByTokenHash(
      hashAnnulationToken(token),
    );
    if (!row) {
      throw new AppError('Token d’annulation introuvable', 404);
    }

    if (
      !row.token_annulation_expire_le ||
      this.clock.now() >= this.#parseDateTime(row.token_annulation_expire_le)
    ) {
      throw new AppError('Le lien d’annulation a expiré', 410);
    }

    if (!['EN_ATTENTE', 'CONFIRMEE'].includes(row.statut)) {
      throw new AppError('Cette réservation ne peut plus être annulée', 400);
    }

    const updated = await this.reservationRepository.update(row.reservation_id, {
      statut: 'ANNULEE',
      annulee_par: 'CLIENT',
      motif_annulation: null,
      motif_refus: null,
      table_bar_id: null,
    });
    return new Reservation(updated).toJson();
  }

  #parseListFilters(query) {
    const filters = {
      statut: null,
      date: parseOptionalDate(query.date, 'date'),
      dateDebut: parseOptionalDate(query.dateDebut, 'dateDebut'),
      dateFin: parseOptionalDate(query.dateFin, 'dateFin'),
      email: null,
    };

    if (query.statut !== undefined && query.statut !== null && query.statut !== '') {
      filters.statut = this.#parseStatut(query.statut);
    }

    if (query.email !== undefined && query.email !== null && query.email !== '') {
      filters.email = parseEmail(query.email);
    }

    if (filters.dateDebut && filters.dateFin && filters.dateDebut > filters.dateFin) {
      throw new AppError('dateDebut ne peut pas être postérieure à dateFin', 400);
    }

    return filters;
  }

  #parseStatut(value) {
    const statut = parseOptionalString(value);
    if (!statut || !STATUTS.includes(statut)) {
      throw new AppError('statut invalide', 400);
    }
    return statut;
  }

  #parseAnnuleePar(value) {
    const annulee_par = parseOptionalString(value);
    if (annulee_par !== 'CLIENT' && annulee_par !== 'PERSONNEL') {
      throw new AppError('annulee_par invalide', 400);
    }
    return annulee_par;
  }

  #parseNombrePersonnes(value) {
    const parsed = parseOptionalInteger(value, 'nombre_personnes');
    if (parsed === null) {
      throw new AppError('nombre_personnes est obligatoire', 400);
    }
    if (parsed < 1) {
      throw new AppError('nombre_personnes doit être supérieur ou égal à 1', 400);
    }
    if (parsed > 255) {
      throw new AppError('nombre_personnes invalide', 400);
    }
    return parsed;
  }

  async #assertOuverture(dateReservation, heureArrivee) {
    const fermeture =
      await this.fermetureExceptionnelleRepository.findByDate(dateReservation);
    if (fermeture) {
      throw new AppError(
        'Une fermeture exceptionnelle s’applique à cette date',
        400,
      );
    }

    const horaires = await this.horaireHebdomadaireRepository.findAll();
    if (isWithinOpeningHours(dateReservation, heureArrivee, horaires)) {
      return;
    }

    const jour = isoWeekday(dateReservation);
    const horaireDuJour = horaires.find(
      (horaire) => Number(horaire.jour_semaine) === jour,
    );
    if (horaireDuJour && Number(horaireDuJour.ferme)) {
      throw new AppError('Le bar est fermé ce jour-là', 400);
    }

    throw new AppError(
      'L’heure d’arrivée est hors des horaires d’ouverture',
      400,
    );
  }

  async #resolveTableBarId(payload, existing) {
    if (!Object.prototype.hasOwnProperty.call(payload, 'table_bar_id')) {
      return existing.table_bar_id;
    }
    if (payload.table_bar_id === null || payload.table_bar_id === '') {
      return null;
    }
    const parsed = parseOptionalInteger(payload.table_bar_id, 'table_bar_id');
    if (parsed === null || parsed < 1) {
      throw new AppError('table_bar_id invalide', 400);
    }
    return parsed;
  }

  async #assertTableAssignable(tableBarId, nombrePersonnes) {
    const row = await this.tableBarRepository.findById(tableBarId);
    if (!row) {
      throw new AppError('Table introuvable', 404);
    }
    const table = new TableBar(row);
    if (!table.actif) {
      throw new AppError('Cette table n’est pas active', 400);
    }
    if (table.capacite < nombrePersonnes) {
      throw new AppError('La capacité de la table est insuffisante', 400);
    }
  }

  async #assertPasDeConflitPreaffectation(
    tableBarId,
    dateReservation,
    heureArrivee,
    excludeId,
  ) {
    const conflict = await this.reservationRepository.findConfirmedConflict(
      tableBarId,
      dateReservation,
      heureArrivee,
      excludeId,
    );
    if (conflict) {
      throw new AppError(
        'Cette table est déjà préaffectée à une autre réservation confirmée',
        409,
      );
    }
  }

  #assertHeurePrevuePassee(reservation) {
    const planned = this.#toDateTime(
      reservation.date_reservation,
      reservation.heure_arrivee,
    );
    if (this.clock.now() <= planned) {
      throw new AppError(
        'Une réservation ne peut être marquée non honorée avant l’heure prévue',
        400,
      );
    }
  }

  #toDateTime(dateStr, timeStr) {
    const [year, month, day] = String(dateStr).split('-').map(Number);
    const [hours, minutes, seconds = 0] = String(timeStr)
      .slice(0, 8)
      .split(':')
      .map(Number);
    return new Date(year, month - 1, day, hours, minutes, seconds);
  }

  #parseDateTime(value) {
    if (value instanceof Date) {
      return value;
    }
    const raw = String(value).trim();
    const [datePart, timePart = '00:00:00'] = raw.split(/[ T]/);
    return this.#toDateTime(datePart, timePart);
  }

  #formatDateTime(date) {
    const pad = (value) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  }
}

module.exports = ReservationService;
