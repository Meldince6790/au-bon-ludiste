const { rethrowMysql } = require('../utils/mysqlErrors');

class FermetureExceptionnelleRepository {
  constructor(database) {
    this.database = database;
  }

  async findAll() {
    const [rows] = await this.database.query(
      `SELECT fermeture_exceptionnelle_id, date_fermeture, motif
       FROM fermeture_exceptionnelle
       ORDER BY date_fermeture`,
    );
    return rows;
  }

  async findById(fermetureId) {
    const [rows] = await this.database.query(
      `SELECT fermeture_exceptionnelle_id, date_fermeture, motif
       FROM fermeture_exceptionnelle
       WHERE fermeture_exceptionnelle_id = :fermetureId`,
      { fermetureId },
    );
    return rows[0] || null;
  }

  async findByDate(dateFermeture) {
    const [rows] = await this.database.query(
      `SELECT fermeture_exceptionnelle_id, date_fermeture, motif
       FROM fermeture_exceptionnelle
       WHERE date_fermeture = :dateFermeture`,
      { dateFermeture },
    );
    return rows[0] || null;
  }

  async create({ date_fermeture, motif }) {
    try {
      const [result] = await this.database.query(
        `INSERT INTO fermeture_exceptionnelle (date_fermeture, motif)
         VALUES (:date_fermeture, :motif)`,
        { date_fermeture, motif },
      );
      return this.findById(result.insertId);
    } catch (error) {
      rethrowMysql(error);
    }
  }

  async update(fermetureId, fields) {
    const assignments = [];
    const params = { fermetureId };

    if (fields.date_fermeture !== undefined) {
      assignments.push('date_fermeture = :date_fermeture');
      params.date_fermeture = fields.date_fermeture;
    }

    if (fields.motif !== undefined) {
      assignments.push('motif = :motif');
      params.motif = fields.motif;
    }

    if (assignments.length === 0) {
      return this.findById(fermetureId);
    }

    try {
      await this.database.query(
        `UPDATE fermeture_exceptionnelle
         SET ${assignments.join(', ')}
         WHERE fermeture_exceptionnelle_id = :fermetureId`,
        params,
      );
      return this.findById(fermetureId);
    } catch (error) {
      rethrowMysql(error);
    }
  }

  async delete(fermetureId) {
    const [result] = await this.database.query(
      `DELETE FROM fermeture_exceptionnelle
       WHERE fermeture_exceptionnelle_id = :fermetureId`,
      { fermetureId },
    );
    return result.affectedRows > 0;
  }
}

module.exports = FermetureExceptionnelleRepository;
