const { rethrowMysql } = require('../utils/mysqlErrors');

class FormatConsommationRepository {
  constructor(database) {
    this.database = database;
  }

  async findById(formatId, executor = this.database) {
    const [rows] = await executor.query(
      `SELECT format_consommation_id, consommation_id, libelle, prix, actif
       FROM format_consommation
       WHERE format_consommation_id = :formatId`,
      { formatId },
    );
    return rows[0] || null;
  }

  async findWithDisponibilite(formatId, executor = this.database) {
    const [rows] = await executor.query(
      `SELECT f.format_consommation_id, f.consommation_id, f.libelle, f.prix, f.actif,
              c.disponible AS consommation_disponible,
              c.nom AS consommation_nom,
              cat.actif AS categorie_actif
       FROM format_consommation f
       INNER JOIN consommation c ON c.consommation_id = f.consommation_id
       INNER JOIN categorie_consommation cat
         ON cat.categorie_consommation_id = c.categorie_consommation_id
       WHERE f.format_consommation_id = :formatId`,
      { formatId },
    );
    return rows[0] || null;
  }

  async countActifs(consommationId, executor = this.database) {
    const [rows] = await executor.query(
      `SELECT COUNT(*) AS total
       FROM format_consommation
       WHERE consommation_id = :consommationId
         AND actif = 1`,
      { consommationId },
    );
    return Number(rows[0].total);
  }

  async insert(format, executor) {
    try {
      const [result] = await executor.query(
        `INSERT INTO format_consommation (consommation_id, libelle, prix, actif)
         VALUES (:consommation_id, :libelle, :prix, :actif)`,
        {
          consommation_id: format.consommation_id,
          libelle: format.libelle,
          prix: format.prix,
          actif: format.actif ? 1 : 0,
        },
      );
      return this.findById(result.insertId, executor);
    } catch (error) {
      rethrowMysql(error);
    }
  }

  async update(formatId, fields, executor = this.database) {
    const assignments = [];
    const params = { formatId };

    if (fields.libelle !== undefined) {
      assignments.push('libelle = :libelle');
      params.libelle = fields.libelle;
    }

    if (fields.prix !== undefined) {
      assignments.push('prix = :prix');
      params.prix = fields.prix;
    }

    if (fields.actif !== undefined) {
      assignments.push('actif = :actif');
      params.actif = fields.actif ? 1 : 0;
    }

    if (assignments.length === 0) {
      return this.findById(formatId, executor);
    }

    try {
      await executor.query(
        `UPDATE format_consommation
         SET ${assignments.join(', ')}
         WHERE format_consommation_id = :formatId`,
        params,
      );
      return this.findById(formatId, executor);
    } catch (error) {
      rethrowMysql(error);
    }
  }
}

module.exports = FormatConsommationRepository;
