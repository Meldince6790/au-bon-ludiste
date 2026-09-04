const { rethrowMysql } = require('../utils/mysqlErrors');

class CategorieConsommationRepository {
  constructor(database) {
    this.database = database;
  }

  async findActives() {
    const [rows] = await this.database.query(
      `SELECT categorie_consommation_id, libelle, actif
       FROM categorie_consommation
       WHERE actif = 1
       ORDER BY libelle`,
    );
    return rows;
  }

  async findAll() {
    const [rows] = await this.database.query(
      `SELECT categorie_consommation_id, libelle, actif
       FROM categorie_consommation
       ORDER BY libelle`,
    );
    return rows;
  }

  async findById(categorieId, executor = this.database) {
    const [rows] = await executor.query(
      `SELECT categorie_consommation_id, libelle, actif
       FROM categorie_consommation
       WHERE categorie_consommation_id = :categorieId`,
      { categorieId },
    );
    return rows[0] || null;
  }

  async countDisponibles(categorieId) {
    const [rows] = await this.database.query(
      `SELECT COUNT(*) AS total
       FROM consommation
       WHERE categorie_consommation_id = :categorieId
         AND disponible = 1`,
      { categorieId },
    );
    return Number(rows[0].total);
  }

  async create({ libelle, actif }) {
    try {
      const [result] = await this.database.query(
        `INSERT INTO categorie_consommation (libelle, actif)
         VALUES (:libelle, :actif)`,
        { libelle, actif: actif ? 1 : 0 },
      );
      return this.findById(result.insertId);
    } catch (error) {
      rethrowMysql(error);
    }
  }

  async update(categorieId, fields) {
    const assignments = [];
    const params = { categorieId };

    if (fields.libelle !== undefined) {
      assignments.push('libelle = :libelle');
      params.libelle = fields.libelle;
    }

    if (fields.actif !== undefined) {
      assignments.push('actif = :actif');
      params.actif = fields.actif ? 1 : 0;
    }

    if (assignments.length === 0) {
      return this.findById(categorieId);
    }

    try {
      await this.database.query(
        `UPDATE categorie_consommation
         SET ${assignments.join(', ')}
         WHERE categorie_consommation_id = :categorieId`,
        params,
      );
      return this.findById(categorieId);
    } catch (error) {
      rethrowMysql(error);
    }
  }
}

module.exports = CategorieConsommationRepository;
