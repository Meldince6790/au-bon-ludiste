const { rethrowMysql } = require('../utils/mysqlErrors');

class ConsommationRepository {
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

  async findPublic(filters) {
    const [rows] = await this.database.query(
      `SELECT c.consommation_id, c.nom, c.description, c.disponible,
              c.categorie_consommation_id,
              cat.libelle AS categorie_libelle,
              cat.actif AS categorie_actif
       FROM consommation c
       INNER JOIN categorie_consommation cat
         ON cat.categorie_consommation_id = c.categorie_consommation_id
       WHERE c.disponible = 1
         AND (:categorieId IS NULL OR c.categorie_consommation_id = :categorieId)
       ORDER BY c.nom`,
      { categorieId: filters.categorieId },
    );

    return this.#attachFormats(rows, { actifsOnly: true });
  }

  async findAll() {
    const [rows] = await this.database.query(
      `SELECT c.consommation_id, c.nom, c.description, c.disponible,
              c.categorie_consommation_id,
              cat.libelle AS categorie_libelle,
              cat.actif AS categorie_actif
       FROM consommation c
       INNER JOIN categorie_consommation cat
         ON cat.categorie_consommation_id = c.categorie_consommation_id
       ORDER BY c.nom`,
    );
    return this.#attachFormats(rows, { actifsOnly: false });
  }

  async findById(consommationId, executor = this.database) {
    const [rows] = await executor.query(
      `SELECT c.consommation_id, c.nom, c.description, c.disponible,
              c.categorie_consommation_id,
              cat.libelle AS categorie_libelle,
              cat.actif AS categorie_actif
       FROM consommation c
       INNER JOIN categorie_consommation cat
         ON cat.categorie_consommation_id = c.categorie_consommation_id
       WHERE c.consommation_id = :consommationId`,
      { consommationId },
    );

    if (!rows[0]) {
      return null;
    }

    const [withFormats] = await this.#attachFormats(rows, {
      actifsOnly: false,
      executor,
    });
    return withFormats || null;
  }

  async insert(consommation, executor) {
    try {
      const [result] = await executor.query(
        `INSERT INTO consommation (
           nom, description, disponible, categorie_consommation_id
         ) VALUES (
           :nom, :description, :disponible, :categorie_consommation_id
         )`,
        {
          nom: consommation.nom,
          description: consommation.description,
          disponible: consommation.disponible ? 1 : 0,
          categorie_consommation_id: consommation.categorie_consommation_id,
        },
      );
      return result.insertId;
    } catch (error) {
      rethrowMysql(error);
    }
  }

  async update(consommationId, fields, executor = this.database) {
    const assignments = [];
    const params = { consommationId };

    if (fields.nom !== undefined) {
      assignments.push('nom = :nom');
      params.nom = fields.nom;
    }

    if (fields.description !== undefined) {
      assignments.push('description = :description');
      params.description = fields.description;
    }

    if (fields.disponible !== undefined) {
      assignments.push('disponible = :disponible');
      params.disponible = fields.disponible ? 1 : 0;
    }

    if (fields.categorie_consommation_id !== undefined) {
      assignments.push('categorie_consommation_id = :categorie_consommation_id');
      params.categorie_consommation_id = fields.categorie_consommation_id;
    }

    if (assignments.length === 0) {
      return;
    }

    try {
      await executor.query(
        `UPDATE consommation
         SET ${assignments.join(', ')}
         WHERE consommation_id = :consommationId`,
        params,
      );
    } catch (error) {
      rethrowMysql(error);
    }
  }

  async #attachFormats(consommations, { actifsOnly, executor = this.database }) {
    if (consommations.length === 0) {
      return [];
    }

    const ids = consommations.map((item) => item.consommation_id);
    const placeholders = ids.map((_, index) => `:id${index}`).join(', ');
    const params = {};
    ids.forEach((id, index) => {
      params[`id${index}`] = id;
    });

    const actifClause = actifsOnly ? 'AND f.actif = 1' : '';
    const [formatRows] = await executor.query(
      `SELECT f.format_consommation_id, f.consommation_id, f.libelle, f.prix, f.actif
       FROM format_consommation f
       WHERE f.consommation_id IN (${placeholders})
         ${actifClause}
       ORDER BY f.prix, f.libelle`,
      params,
    );

    const formatsByConsommation = new Map();
    for (const row of formatRows) {
      const list = formatsByConsommation.get(row.consommation_id) || [];
      list.push(row);
      formatsByConsommation.set(row.consommation_id, list);
    }

    return consommations.map((item) => ({
      ...item,
      formats: formatsByConsommation.get(item.consommation_id) || [],
    }));
  }
}

module.exports = ConsommationRepository;
