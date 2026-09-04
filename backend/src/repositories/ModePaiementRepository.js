const { rethrowMysql } = require('../utils/mysqlErrors');

class ModePaiementRepository {
  constructor(database) {
    this.database = database;
  }

  async findAll() {
    const [rows] = await this.database.query(
      `SELECT mode_paiement_id, libelle, actif
       FROM mode_paiement
       ORDER BY libelle`,
    );
    return rows;
  }

  async findById(modeId, executor = this.database) {
    const [rows] = await executor.query(
      `SELECT mode_paiement_id, libelle, actif
       FROM mode_paiement
       WHERE mode_paiement_id = :modeId`,
      { modeId },
    );
    return rows[0] || null;
  }

  async insert({ libelle, actif }) {
    try {
      const [result] = await this.database.query(
        `INSERT INTO mode_paiement (libelle, actif)
         VALUES (:libelle, :actif)`,
        { libelle, actif: actif ? 1 : 0 },
      );
      return this.findById(result.insertId);
    } catch (error) {
      rethrowMysql(error);
    }
  }

  async update(modeId, fields) {
    const assignments = [];
    const params = { modeId };

    if (fields.libelle !== undefined) {
      assignments.push('libelle = :libelle');
      params.libelle = fields.libelle;
    }

    if (fields.actif !== undefined) {
      assignments.push('actif = :actif');
      params.actif = fields.actif ? 1 : 0;
    }

    if (assignments.length === 0) {
      return this.findById(modeId);
    }

    try {
      await this.database.query(
        `UPDATE mode_paiement
         SET ${assignments.join(', ')}
         WHERE mode_paiement_id = :modeId`,
        params,
      );
      return this.findById(modeId);
    } catch (error) {
      rethrowMysql(error);
    }
  }
}

module.exports = ModePaiementRepository;
