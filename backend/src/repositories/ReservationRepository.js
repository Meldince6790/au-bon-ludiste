const { rethrowMysql } = require('../utils/mysqlErrors');

class ReservationRepository {
  constructor(database) {
    this.database = database;
  }

  async findById(reservationId, executor = this.database) {
    const [rows] = await executor.query(
      `SELECT reservation_id, nom, email, telephone, date_reservation, heure_arrivee,
              nombre_personnes, statut, motif_refus, motif_annulation, annulee_par,
              table_bar_id, date_creation
       FROM reservation
       WHERE reservation_id = :reservationId`,
      { reservationId },
    );
    return rows[0] || null;
  }

  async findByIdForUpdate(reservationId, executor) {
    const [rows] = await executor.query(
      `SELECT reservation_id, nom, email, telephone, date_reservation, heure_arrivee,
              nombre_personnes, statut, motif_refus, motif_annulation, annulee_par,
              table_bar_id, date_creation
       FROM reservation
       WHERE reservation_id = :reservationId
       FOR UPDATE`,
      { reservationId },
    );
    return rows[0] || null;
  }

  async findConfirmedFutureByTable(
    tableBarId,
    nowDatetime,
    executor = this.database,
  ) {
    const [rows] = await executor.query(
      `SELECT reservation_id, date_reservation, heure_arrivee
       FROM reservation
       WHERE table_bar_id = :tableBarId
         AND statut = 'CONFIRMEE'
         AND TIMESTAMP(date_reservation, heure_arrivee) > :nowDatetime
       ORDER BY date_reservation, heure_arrivee, reservation_id`,
      { tableBarId, nowDatetime },
    );
    return rows;
  }

  async findByTokenHash(tokenHash) {
    const [rows] = await this.database.query(
      `SELECT reservation_id, nom, email, telephone, date_reservation, heure_arrivee,
              nombre_personnes, statut, motif_refus, motif_annulation, annulee_par,
              table_bar_id, date_creation, token_annulation_expire_le
       FROM reservation
       WHERE token_annulation_hash = :tokenHash`,
      { tokenHash },
    );
    return rows[0] || null;
  }

  async findAll(filters) {
    const [rows] = await this.database.query(
      `SELECT reservation_id, nom, email, telephone, date_reservation, heure_arrivee,
              nombre_personnes, statut, motif_refus, motif_annulation, annulee_par,
              table_bar_id, date_creation
       FROM reservation
       WHERE (:statut IS NULL OR statut = :statut)
         AND (:dateReservation IS NULL OR date_reservation = :dateReservation)
         AND (:dateDebut IS NULL OR date_reservation >= :dateDebut)
         AND (:dateFin IS NULL OR date_reservation <= :dateFin)
         AND (:email IS NULL OR email = :email)
       ORDER BY date_reservation, heure_arrivee, reservation_id`,
      {
        statut: filters.statut,
        dateReservation: filters.date,
        dateDebut: filters.dateDebut,
        dateFin: filters.dateFin,
        email: filters.email,
      },
    );
    return rows;
  }

  async findConfirmedConflict(tableBarId, dateReservation, heureArrivee, excludeId) {
    const [rows] = await this.database.query(
      `SELECT reservation_id
       FROM reservation
       WHERE table_bar_id = :tableBarId
         AND date_reservation = :dateReservation
         AND heure_arrivee = :heureArrivee
         AND statut = 'CONFIRMEE'
         AND (:excludeId IS NULL OR reservation_id <> :excludeId)`,
      {
        tableBarId,
        dateReservation,
        heureArrivee,
        excludeId,
      },
    );
    return rows[0] || null;
  }

  async insert(reservation) {
    try {
      const [result] = await this.database.query(
        `INSERT INTO reservation (
           nom, email, telephone, date_reservation, heure_arrivee, nombre_personnes,
           statut, token_annulation_hash, token_annulation_expire_le
         ) VALUES (
           :nom, :email, :telephone, :date_reservation, :heure_arrivee, :nombre_personnes,
           'EN_ATTENTE', :token_annulation_hash, :token_annulation_expire_le
         )`,
        reservation,
      );
      return this.findById(result.insertId);
    } catch (error) {
      rethrowMysql(error);
    }
  }

  async update(reservationId, fields, executor = this.database) {
    const mapping = {
      statut: 'statut',
      motif_refus: 'motif_refus',
      motif_annulation: 'motif_annulation',
      annulee_par: 'annulee_par',
      table_bar_id: 'table_bar_id',
      token_annulation_hash: 'token_annulation_hash',
      token_annulation_expire_le: 'token_annulation_expire_le',
    };

    const assignments = [];
    const params = { reservationId };

    for (const [field, column] of Object.entries(mapping)) {
      if (Object.prototype.hasOwnProperty.call(fields, field)) {
        assignments.push(`${column} = :${field}`);
        params[field] = fields[field];
      }
    }

    if (assignments.length === 0) {
      return this.findById(reservationId, executor);
    }

    try {
      await executor.query(
        `UPDATE reservation
         SET ${assignments.join(', ')}
         WHERE reservation_id = :reservationId`,
        params,
      );
      return this.findById(reservationId, executor);
    } catch (error) {
      rethrowMysql(error);
    }
  }
}

module.exports = ReservationRepository;
