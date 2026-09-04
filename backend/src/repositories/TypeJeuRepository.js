const { rethrowMysql } = require('../utils/mysqlErrors');

class TypeJeuRepository {
  constructor(database) {
    this.database = database;
  }

  async findActifs() {
    const [rows] = await this.database.query(
      `SELECT type_jeu_id, libelle, actif
       FROM type_jeu
       WHERE actif = 1
       ORDER BY libelle`,
    );
    return rows;
  }

  async findAll() {
    const [rows] = await this.database.query(
      `SELECT type_jeu_id, libelle, actif
       FROM type_jeu
       ORDER BY libelle`,
    );
    return rows;
  }

  async findById(typeJeuId, executor = this.database) {
    const [rows] = await executor.query(
      `SELECT type_jeu_id, libelle, actif
       FROM type_jeu
       WHERE type_jeu_id = :typeJeuId`,
      { typeJeuId },
    );
    return rows[0] || null;
  }

  async create({ libelle, actif }) {
    try {
      const [result] = await this.database.query(
        `INSERT INTO type_jeu (libelle, actif)
         VALUES (:libelle, :actif)`,
        { libelle, actif: actif ? 1 : 0 },
      );
      return this.findById(result.insertId);
    } catch (error) {
      rethrowMysql(error);
    }
  }

  async update(typeJeuId, fields) {
    const assignments = [];
    const params = { typeJeuId };

    if (fields.libelle !== undefined) {
      assignments.push('libelle = :libelle');
      params.libelle = fields.libelle;
    }

    if (fields.actif !== undefined) {
      assignments.push('actif = :actif');
      params.actif = fields.actif ? 1 : 0;
    }

    if (assignments.length === 0) {
      return this.findById(typeJeuId);
    }

    try {
      await this.database.query(
        `UPDATE type_jeu SET ${assignments.join(', ')} WHERE type_jeu_id = :typeJeuId`,
        params,
      );
      return this.findById(typeJeuId);
    } catch (error) {
      rethrowMysql(error);
    }
  }
}

module.exports = TypeJeuRepository;
