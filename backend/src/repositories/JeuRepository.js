const { rethrowMysql } = require('../utils/mysqlErrors');

class JeuRepository {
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
      `SELECT j.jeu_id, j.nom, j.description, j.age_minimum, j.joueurs_min,
              j.joueurs_max, j.duree_moyenne, j.disponible
       FROM jeu j
       WHERE j.disponible = 1
         AND (:typeId IS NULL OR EXISTS (
           SELECT 1 FROM jeu_type_jeu jt
           WHERE jt.jeu_id = j.jeu_id AND jt.type_jeu_id = :typeId
         ))
         AND (:age IS NULL OR j.age_minimum <= :age)
         AND (:joueursMin IS NULL OR (
           j.joueurs_min <= :joueursMin AND j.joueurs_max >= :joueursMax
         ))
         AND (:dureeMax IS NULL OR j.duree_moyenne <= :dureeMax)
       ORDER BY j.nom`,
      {
        typeId: filters.typeId,
        age: filters.age,
        joueursMin: filters.joueursMin,
        joueursMax: filters.joueursMax,
        dureeMax: filters.dureeMax,
      },
    );

    return this.#attachTypes(rows);
  }

  async findAll() {
    const [rows] = await this.database.query(
      `SELECT j.jeu_id, j.nom, j.description, j.age_minimum, j.joueurs_min,
              j.joueurs_max, j.duree_moyenne, j.disponible
       FROM jeu j
       ORDER BY j.nom`,
    );
    return this.#attachTypes(rows);
  }

  async findById(jeuId, executor = this.database) {
    const [rows] = await executor.query(
      `SELECT jeu_id, nom, description, age_minimum, joueurs_min,
              joueurs_max, duree_moyenne, disponible
       FROM jeu
       WHERE jeu_id = :jeuId`,
      { jeuId },
    );

    if (!rows[0]) {
      return null;
    }

    const [withTypes] = await this.#attachTypes(rows, executor);
    return withTypes || null;
  }

  async insert(jeu, executor) {
    try {
      const [result] = await executor.query(
        `INSERT INTO jeu (
           nom, description, age_minimum, joueurs_min, joueurs_max, duree_moyenne, disponible
         ) VALUES (
           :nom, :description, :age_minimum, :joueurs_min, :joueurs_max, :duree_moyenne, :disponible
         )`,
        {
          nom: jeu.nom,
          description: jeu.description,
          age_minimum: jeu.age_minimum,
          joueurs_min: jeu.joueurs_min,
          joueurs_max: jeu.joueurs_max,
          duree_moyenne: jeu.duree_moyenne,
          disponible: jeu.disponible ? 1 : 0,
        },
      );
      return result.insertId;
    } catch (error) {
      rethrowMysql(error);
    }
  }

  async update(jeuId, fields, executor) {
    const assignments = [];
    const params = { jeuId };

    const mapping = {
      nom: 'nom',
      description: 'description',
      age_minimum: 'age_minimum',
      joueurs_min: 'joueurs_min',
      joueurs_max: 'joueurs_max',
      duree_moyenne: 'duree_moyenne',
    };

    for (const [field, column] of Object.entries(mapping)) {
      if (fields[field] !== undefined) {
        assignments.push(`${column} = :${field}`);
        params[field] = fields[field];
      }
    }

    if (fields.disponible !== undefined) {
      assignments.push('disponible = :disponible');
      params.disponible = fields.disponible ? 1 : 0;
    }

    if (assignments.length === 0) {
      return;
    }

    try {
      await executor.query(
        `UPDATE jeu SET ${assignments.join(', ')} WHERE jeu_id = :jeuId`,
        params,
      );
    } catch (error) {
      rethrowMysql(error);
    }
  }

  async replaceTypes(jeuId, typeIds, executor) {
    await executor.query('DELETE FROM jeu_type_jeu WHERE jeu_id = :jeuId', {
      jeuId,
    });

    for (const typeJeuId of typeIds) {
      await this.addType(jeuId, typeJeuId, executor);
    }
  }

  async addType(jeuId, typeJeuId, executor = this.database) {
    try {
      await executor.query(
        `INSERT INTO jeu_type_jeu (jeu_id, type_jeu_id)
         VALUES (:jeuId, :typeJeuId)`,
        { jeuId, typeJeuId },
      );
    } catch (error) {
      rethrowMysql(error);
    }
  }

  async removeType(jeuId, typeJeuId) {
    const [result] = await this.database.query(
      `DELETE FROM jeu_type_jeu
       WHERE jeu_id = :jeuId AND type_jeu_id = :typeJeuId`,
      { jeuId, typeJeuId },
    );
    return result.affectedRows > 0;
  }

  async countTypes(jeuId, executor = this.database) {
    const [rows] = await executor.query(
      `SELECT COUNT(*) AS total
       FROM jeu_type_jeu
       WHERE jeu_id = :jeuId`,
      { jeuId },
    );
    return Number(rows[0].total);
  }

  async hasType(jeuId, typeJeuId, executor = this.database) {
    const [rows] = await executor.query(
      `SELECT 1 AS present
       FROM jeu_type_jeu
       WHERE jeu_id = :jeuId AND type_jeu_id = :typeJeuId`,
      { jeuId, typeJeuId },
    );
    return rows.length > 0;
  }

  async #attachTypes(jeux, executor = this.database) {
    if (jeux.length === 0) {
      return [];
    }

    const ids = jeux.map((jeu) => jeu.jeu_id);
    const placeholders = ids.map((_, index) => `:id${index}`).join(', ');
    const params = {};
    ids.forEach((id, index) => {
      params[`id${index}`] = id;
    });

    const [typeRows] = await executor.query(
      `SELECT jt.jeu_id, t.type_jeu_id, t.libelle, t.actif
       FROM jeu_type_jeu jt
       INNER JOIN type_jeu t ON t.type_jeu_id = jt.type_jeu_id
       WHERE jt.jeu_id IN (${placeholders})
       ORDER BY t.libelle`,
      params,
    );

    const typesByJeu = new Map();
    for (const row of typeRows) {
      const list = typesByJeu.get(row.jeu_id) || [];
      list.push(row);
      typesByJeu.set(row.jeu_id, list);
    }

    return jeux.map((jeu) => ({
      ...jeu,
      types: typesByJeu.get(jeu.jeu_id) || [],
    }));
  }
}

module.exports = JeuRepository;
