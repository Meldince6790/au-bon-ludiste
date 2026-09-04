const { rethrowMysql } = require('../utils/mysqlErrors');

class TableBarRepository {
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
      `SELECT t.table_bar_id, t.numero, t.capacite, t.actif,
              o.occupation_table_id
       FROM table_bar t
       LEFT JOIN occupation_table o
         ON o.table_bar_id = t.table_bar_id
        AND o.date_heure_depart IS NULL
       WHERE (:actif IS NULL OR t.actif = :actif)
       ORDER BY CAST(t.numero AS UNSIGNED), t.numero, t.table_bar_id`,
      { actif: filters.actif },
    );
    return rows;
  }

  async findById(tableBarId, executor = this.database) {
    const [rows] = await executor.query(
      `SELECT t.table_bar_id, t.numero, t.capacite, t.actif,
              o.occupation_table_id
       FROM table_bar t
       LEFT JOIN occupation_table o
         ON o.table_bar_id = t.table_bar_id
        AND o.date_heure_depart IS NULL
       WHERE t.table_bar_id = :tableBarId`,
      { tableBarId },
    );
    return rows[0] || null;
  }

  async findByIdForUpdate(tableBarId, executor) {
    const [rows] = await executor.query(
      `SELECT table_bar_id, numero, capacite, actif
       FROM table_bar
       WHERE table_bar_id = :tableBarId
       FOR UPDATE`,
      { tableBarId },
    );
    return rows[0] || null;
  }

  async insert(table) {
    try {
      const [result] = await this.database.query(
        `INSERT INTO table_bar (numero, capacite, actif)
         VALUES (:numero, :capacite, :actif)`,
        {
          numero: table.numero,
          capacite: table.capacite,
          actif: table.actif ? 1 : 0,
        },
      );
      return this.findById(result.insertId);
    } catch (error) {
      rethrowMysql(error);
    }
  }

  async update(tableBarId, fields, executor = this.database) {
    const mapping = {
      numero: 'numero',
      capacite: 'capacite',
      actif: 'actif',
    };
    const assignments = [];
    const params = { tableBarId };

    for (const [field, column] of Object.entries(mapping)) {
      if (Object.prototype.hasOwnProperty.call(fields, field)) {
        assignments.push(`${column} = :${field}`);
        params[field] =
          field === 'actif' ? (fields[field] ? 1 : 0) : fields[field];
      }
    }

    if (assignments.length === 0) {
      return this.findById(tableBarId, executor);
    }

    try {
      await executor.query(
        `UPDATE table_bar
         SET ${assignments.join(', ')}
         WHERE table_bar_id = :tableBarId`,
        params,
      );
      return this.findById(tableBarId, executor);
    } catch (error) {
      rethrowMysql(error);
    }
  }
}

module.exports = TableBarRepository;
