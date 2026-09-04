const { rethrowMysql } = require('../utils/mysqlErrors');

class HoraireHebdomadaireRepository {
  constructor(database) {
    this.database = database;
  }

  async findAll() {
    const [rows] = await this.database.query(
      `SELECT horaire_hebdomadaire_id, jour_semaine, heure_ouverture, heure_fermeture, ferme
       FROM horaire_hebdomadaire
       ORDER BY jour_semaine`,
    );
    return rows;
  }

  async findById(horaireId) {
    const [rows] = await this.database.query(
      `SELECT horaire_hebdomadaire_id, jour_semaine, heure_ouverture, heure_fermeture, ferme
       FROM horaire_hebdomadaire
       WHERE horaire_hebdomadaire_id = :horaireId`,
      { horaireId },
    );
    return rows[0] || null;
  }

  async update(horaireId, fields) {
    try {
      await this.database.query(
        `UPDATE horaire_hebdomadaire
         SET ferme = :ferme,
             heure_ouverture = :heure_ouverture,
             heure_fermeture = :heure_fermeture
         WHERE horaire_hebdomadaire_id = :horaireId`,
        {
          horaireId,
          ferme: fields.ferme ? 1 : 0,
          heure_ouverture: fields.heure_ouverture,
          heure_fermeture: fields.heure_fermeture,
        },
      );
      return this.findById(horaireId);
    } catch (error) {
      rethrowMysql(error);
    }
  }
}

module.exports = HoraireHebdomadaireRepository;
