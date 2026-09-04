const AppError = require('../errors/AppError');
const { rethrowMysql } = require('../utils/mysqlErrors');

const PUBLIC_COLUMNS = `utilisateur_id, nom, prenom, email, role, actif`;

class UtilisateurRepository {
  constructor(database) {
    this.database = database;
  }

  async findAll() {
    const [rows] = await this.database.query(
      `SELECT ${PUBLIC_COLUMNS}
       FROM utilisateur
       ORDER BY nom, prenom, utilisateur_id`,
    );
    return rows;
  }

  async findById(utilisateurId) {
    const [rows] = await this.database.query(
      `SELECT ${PUBLIC_COLUMNS}
       FROM utilisateur
       WHERE utilisateur_id = :utilisateurId`,
      { utilisateurId },
    );
    return rows[0] || null;
  }

  async findByEmailForAuth(email) {
    const [rows] = await this.database.query(
      `SELECT utilisateur_id, nom, prenom, email, role, actif, password_hash
       FROM utilisateur
       WHERE email = :email`,
      { email },
    );
    return rows[0] || null;
  }

  async insert(utilisateur) {
    try {
      const [result] = await this.database.query(
        `INSERT INTO utilisateur (nom, prenom, email, password_hash, role, actif)
         VALUES (:nom, :prenom, :email, :password_hash, 'EMPLOYE', 1)`,
        utilisateur,
      );
      return this.findById(result.insertId);
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new AppError('Cet email est déjà utilisé', 409);
      }
      rethrowMysql(error);
    }
  }

  async insertAdministrateur(utilisateur) {
    try {
      const [result] = await this.database.query(
        `INSERT INTO utilisateur (nom, prenom, email, password_hash, role, actif)
         VALUES (:nom, :prenom, :email, :password_hash, 'ADMINISTRATEUR', 1)`,
        utilisateur,
      );
      return this.findById(result.insertId);
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new AppError('Cet email est déjà utilisé', 409);
      }
      rethrowMysql(error);
    }
  }

  async update(utilisateurId, fields) {
    const mapping = {
      nom: 'nom',
      prenom: 'prenom',
      email: 'email',
      password_hash: 'password_hash',
      actif: 'actif',
    };
    const assignments = [];
    const params = { utilisateurId };

    for (const [field, column] of Object.entries(mapping)) {
      if (Object.prototype.hasOwnProperty.call(fields, field)) {
        assignments.push(`${column} = :${field}`);
        params[field] = field === 'actif' ? (fields[field] ? 1 : 0) : fields[field];
      }
    }

    if (assignments.length === 0) {
      return this.findById(utilisateurId);
    }

    try {
      await this.database.query(
        `UPDATE utilisateur
         SET ${assignments.join(', ')}
         WHERE utilisateur_id = :utilisateurId`,
        params,
      );
      return this.findById(utilisateurId);
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new AppError('Cet email est déjà utilisé', 409);
      }
      rethrowMysql(error);
    }
  }
}

module.exports = UtilisateurRepository;
