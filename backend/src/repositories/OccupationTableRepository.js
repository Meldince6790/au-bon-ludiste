const { rethrowMysql } = require('../utils/mysqlErrors');

const OCCUPATION_SELECT = `SELECT o.occupation_table_id, o.table_bar_id, o.reservation_id,
              o.date_heure_arrivee, o.date_heure_depart, o.nombre_personnes,
              t.numero AS table_numero, t.capacite AS table_capacite,
              r.nom AS reservation_nom, r.statut AS reservation_statut
       FROM occupation_table o
       INNER JOIN table_bar t ON t.table_bar_id = o.table_bar_id
       LEFT JOIN reservation r ON r.reservation_id = o.reservation_id`;

class OccupationTableRepository {
  constructor(database) {
    this.database = database;
  }

  async withTransaction(work) {
    const connection = await this.database.getConnection();

    try {
      await connection.beginTransaction();
      const result = await work(connection);
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      rethrowMysql(error);
    } finally {
      connection.release();
    }
  }

  async findAll(filters) {
    const [rows] = await this.database.query(
      `${OCCUPATION_SELECT}
       WHERE (:ouvertes IS NULL
              OR (:ouvertes = 1 AND o.date_heure_depart IS NULL)
              OR (:ouvertes = 0 AND o.date_heure_depart IS NOT NULL))
         AND (:tableId IS NULL OR o.table_bar_id = :tableId)
         AND (:reservationId IS NULL OR o.reservation_id = :reservationId)
         AND (:dateArrivee IS NULL OR DATE(o.date_heure_arrivee) = :dateArrivee)
         AND (:dateDebut IS NULL OR DATE(o.date_heure_arrivee) >= :dateDebut)
         AND (:dateFin IS NULL OR DATE(o.date_heure_arrivee) <= :dateFin)
       ORDER BY o.date_heure_arrivee, o.occupation_table_id`,
      {
        ouvertes: filters.ouvertes,
        tableId: filters.tableId,
        reservationId: filters.reservationId,
        dateArrivee: filters.date,
        dateDebut: filters.dateDebut,
        dateFin: filters.dateFin,
      },
    );
    return rows;
  }

  async findById(occupationId, executor = this.database) {
    const [rows] = await executor.query(
      `${OCCUPATION_SELECT}
       WHERE o.occupation_table_id = :occupationId`,
      { occupationId },
    );
    return rows[0] || null;
  }

  async findByIdForUpdate(occupationId, executor) {
    const [rows] = await executor.query(
      `SELECT occupation_table_id, table_bar_id, reservation_id,
              date_heure_arrivee, date_heure_depart, nombre_personnes
       FROM occupation_table
       WHERE occupation_table_id = :occupationId
       FOR UPDATE`,
      { occupationId },
    );
    return rows[0] || null;
  }

  async findByReservationId(reservationId, executor = this.database) {
    const [rows] = await executor.query(
      `SELECT occupation_table_id
       FROM occupation_table
       WHERE reservation_id = :reservationId`,
      { reservationId },
    );
    return rows[0] || null;
  }

  async findOpenByTableId(tableBarId, executor = this.database) {
    const [rows] = await executor.query(
      `SELECT occupation_table_id, table_bar_id, reservation_id,
              date_heure_arrivee, date_heure_depart, nombre_personnes
       FROM occupation_table
       WHERE table_bar_id = :tableBarId
         AND date_heure_depart IS NULL
       FOR UPDATE`,
      { tableBarId },
    );
    return rows[0] || null;
  }

  async insert(occupation, executor) {
    try {
      const [result] = await executor.query(
        `INSERT INTO occupation_table (
           table_bar_id, reservation_id, date_heure_arrivee, nombre_personnes
         ) VALUES (
           :table_bar_id, :reservation_id, :date_heure_arrivee, :nombre_personnes
         )`,
        occupation,
      );
      return this.findById(result.insertId, executor);
    } catch (error) {
      rethrowMysql(error);
    }
  }

  async close(occupationId, dateHeureDepart, executor) {
    const [result] = await executor.query(
      `UPDATE occupation_table
       SET date_heure_depart = :dateHeureDepart
       WHERE occupation_table_id = :occupationId
         AND date_heure_depart IS NULL`,
      { occupationId, dateHeureDepart },
    );
    return result.affectedRows > 0;
  }

  async findCommandePaiementByOccupationId(occupationId, executor = this.database) {
    const [rows] = await executor.query(
      `SELECT c.commande_id, c.statut, c.montant_total,
              COALESCE(SUM(r.montant), 0) AS montant_regle
       FROM commande c
       LEFT JOIN reglement r ON r.commande_id = c.commande_id
       WHERE c.occupation_table_id = :occupationId
       GROUP BY c.commande_id, c.statut, c.montant_total`,
      { occupationId },
    );
    return rows[0] || null;
  }
}

module.exports = OccupationTableRepository;
