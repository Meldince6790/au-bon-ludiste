const { rethrowMysql } = require('../utils/mysqlErrors');

const COMMANDE_SELECT = `SELECT c.commande_id, c.occupation_table_id, c.date_heure_creation,
              c.statut, c.montant_total,
              o.table_bar_id, o.nombre_personnes AS occupation_nombre_personnes,
              o.date_heure_arrivee, o.date_heure_depart,
              t.numero AS table_numero,
              CAST(COALESCE(p.total_paye, 0) AS DECIMAL(10, 2)) AS total_paye,
              CAST(c.montant_total - COALESCE(p.total_paye, 0) AS DECIMAL(10, 2)) AS reste_a_payer
       FROM commande c
       INNER JOIN occupation_table o ON o.occupation_table_id = c.occupation_table_id
       INNER JOIN table_bar t ON t.table_bar_id = o.table_bar_id
       LEFT JOIN (
         SELECT commande_id, SUM(montant) AS total_paye
         FROM reglement
         GROUP BY commande_id
       ) p ON p.commande_id = c.commande_id`;

class CommandeRepository {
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
      `${COMMANDE_SELECT}
       WHERE (:statut IS NULL OR c.statut = :statut)
         AND (:occupationId IS NULL OR c.occupation_table_id = :occupationId)
         AND (:dateCreation IS NULL OR DATE(c.date_heure_creation) = :dateCreation)
         AND (:dateDebut IS NULL OR DATE(c.date_heure_creation) >= :dateDebut)
         AND (:dateFin IS NULL OR DATE(c.date_heure_creation) <= :dateFin)
       ORDER BY c.date_heure_creation, c.commande_id`,
      {
        statut: filters.statut,
        occupationId: filters.occupationId,
        dateCreation: filters.date,
        dateDebut: filters.dateDebut,
        dateFin: filters.dateFin,
      },
    );
    return rows;
  }

  async findById(commandeId, executor = this.database) {
    const [rows] = await executor.query(
      `${COMMANDE_SELECT}
       WHERE c.commande_id = :commandeId`,
      { commandeId },
    );
    return rows[0] || null;
  }

  async findByIdForUpdate(commandeId, executor) {
    const [rows] = await executor.query(
      `SELECT commande_id, occupation_table_id, date_heure_creation, statut, montant_total
       FROM commande
       WHERE commande_id = :commandeId
       FOR UPDATE`,
      { commandeId },
    );
    return rows[0] || null;
  }

  async findByOccupationId(occupationId, executor = this.database) {
    const [rows] = await executor.query(
      `SELECT commande_id, occupation_table_id, date_heure_creation, statut, montant_total
       FROM commande
       WHERE occupation_table_id = :occupationId`,
      { occupationId },
    );
    return rows[0] || null;
  }

  async insert(commande, executor) {
    try {
      const [result] = await executor.query(
        `INSERT INTO commande (
           occupation_table_id, date_heure_creation, statut, montant_total
         ) VALUES (
           :occupation_table_id, :date_heure_creation, 'OUVERTE', '0.00'
         )`,
        commande,
      );
      return this.findById(result.insertId, executor);
    } catch (error) {
      rethrowMysql(error);
    }
  }

  async updateStatut(commandeId, statut, executor) {
    await executor.query(
      `UPDATE commande
       SET statut = :statut
       WHERE commande_id = :commandeId`,
      { commandeId, statut },
    );
    return this.findById(commandeId, executor);
  }

  async recalcMontantTotal(commandeId, executor) {
    await executor.query(
      `UPDATE commande
       SET montant_total = (
         SELECT COALESCE(SUM(quantite * prix_unitaire), 0)
         FROM ligne_commande
         WHERE commande_id = :commandeId
       )
       WHERE commande_id = :commandeId`,
      { commandeId },
    );
  }

  async getSoldes(commandeId, executor) {
    const [rows] = await executor.query(
      `SELECT
         CAST(c.montant_total AS DECIMAL(10, 2)) AS montant_total,
         CAST(COALESCE((
           SELECT SUM(r.montant) FROM reglement r WHERE r.commande_id = c.commande_id
         ), 0) AS DECIMAL(10, 2)) AS total_paye,
         CAST(
           c.montant_total - COALESCE((
             SELECT SUM(r.montant) FROM reglement r WHERE r.commande_id = c.commande_id
           ), 0)
           AS DECIMAL(10, 2)
         ) AS reste_a_payer
       FROM commande c
       WHERE c.commande_id = :commandeId`,
      { commandeId },
    );
    return rows[0] || null;
  }
}

module.exports = CommandeRepository;
