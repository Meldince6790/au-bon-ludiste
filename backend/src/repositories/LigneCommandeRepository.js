const { rethrowMysql } = require('../utils/mysqlErrors');

const LIGNE_SELECT = `SELECT l.ligne_commande_id, l.commande_id, l.format_consommation_id,
              l.quantite, l.prix_unitaire,
              CAST(l.quantite * l.prix_unitaire AS DECIMAL(10, 2)) AS sous_total,
              f.libelle AS format_libelle,
              c.nom AS consommation_nom
       FROM ligne_commande l
       INNER JOIN format_consommation f
         ON f.format_consommation_id = l.format_consommation_id
       INNER JOIN consommation c ON c.consommation_id = f.consommation_id`;

class LigneCommandeRepository {
  constructor(database) {
    this.database = database;
  }

  async findAllByCommandeId(commandeId, executor = this.database) {
    const [rows] = await executor.query(
      `${LIGNE_SELECT}
       WHERE l.commande_id = :commandeId
       ORDER BY l.ligne_commande_id`,
      { commandeId },
    );
    return rows;
  }

  async findById(ligneId, executor = this.database) {
    const [rows] = await executor.query(
      `${LIGNE_SELECT}
       WHERE l.ligne_commande_id = :ligneId`,
      { ligneId },
    );
    return rows[0] || null;
  }

  async findByCommandeAndFormat(commandeId, formatId, executor) {
    const [rows] = await executor.query(
      `${LIGNE_SELECT}
       WHERE l.commande_id = :commandeId
         AND l.format_consommation_id = :formatId`,
      { commandeId, formatId },
    );
    return rows[0] || null;
  }

  async insertFromFormat(commandeId, formatId, quantite, executor) {
    try {
      const [result] = await executor.query(
        `INSERT INTO ligne_commande (
           commande_id, format_consommation_id, quantite, prix_unitaire
         )
         SELECT :commandeId, f.format_consommation_id, :quantite, f.prix
         FROM format_consommation f
         WHERE f.format_consommation_id = :formatId`,
        { commandeId, formatId, quantite },
      );
      return this.findById(result.insertId, executor);
    } catch (error) {
      rethrowMysql(error);
    }
  }

  async incrementQuantite(ligneId, quantiteAjoutee, executor) {
    await executor.query(
      `UPDATE ligne_commande
       SET quantite = quantite + :quantiteAjoutee
       WHERE ligne_commande_id = :ligneId`,
      { ligneId, quantiteAjoutee },
    );
    return this.findById(ligneId, executor);
  }

  async updateQuantite(ligneId, quantite, executor) {
    await executor.query(
      `UPDATE ligne_commande
       SET quantite = :quantite
       WHERE ligne_commande_id = :ligneId`,
      { ligneId, quantite },
    );
    return this.findById(ligneId, executor);
  }

  async delete(ligneId, executor) {
    const [result] = await executor.query(
      `DELETE FROM ligne_commande
       WHERE ligne_commande_id = :ligneId`,
      { ligneId },
    );
    return result.affectedRows > 0;
  }
}

module.exports = LigneCommandeRepository;
