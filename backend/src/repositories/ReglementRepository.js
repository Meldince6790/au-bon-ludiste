const { rethrowMysql } = require('../utils/mysqlErrors');

class ReglementRepository {
  constructor(database) {
    this.database = database;
  }

  async findAllByCommandeId(commandeId, executor = this.database) {
    const [rows] = await executor.query(
      `SELECT r.reglement_id, r.commande_id, r.mode_paiement_id, r.montant,
              m.libelle AS mode_libelle
       FROM reglement r
       INNER JOIN mode_paiement m ON m.mode_paiement_id = r.mode_paiement_id
       WHERE r.commande_id = :commandeId
       ORDER BY r.reglement_id`,
      { commandeId },
    );
    return rows;
  }

  async countByCommandeId(commandeId, executor) {
    const [rows] = await executor.query(
      `SELECT COUNT(*) AS total
       FROM reglement
       WHERE commande_id = :commandeId`,
      { commandeId },
    );
    return Number(rows[0].total);
  }

  async insert(reglement, executor) {
    try {
      const [result] = await executor.query(
        `INSERT INTO reglement (commande_id, mode_paiement_id, montant)
         VALUES (:commande_id, :mode_paiement_id, :montant)`,
        reglement,
      );
      const [rows] = await executor.query(
        `SELECT r.reglement_id, r.commande_id, r.mode_paiement_id, r.montant,
                m.libelle AS mode_libelle
         FROM reglement r
         INNER JOIN mode_paiement m ON m.mode_paiement_id = r.mode_paiement_id
         WHERE r.reglement_id = :reglementId`,
        { reglementId: result.insertId },
      );
      return rows[0];
    } catch (error) {
      rethrowMysql(error);
    }
  }
}

module.exports = ReglementRepository;
