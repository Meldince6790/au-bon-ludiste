const ELIGIBLE_COMMANDES = `c.statut = 'CLOTUREE'
    AND c.date_heure_creation >= :periodStart
    AND c.date_heure_creation < :periodEnd
    AND c.montant_total = (
      SELECT CAST(COALESCE(SUM(r.montant), 0) AS DECIMAL(10, 2))
      FROM reglement r
      WHERE r.commande_id = c.commande_id
    )`;

class StatistiqueRepository {
  constructor(database) {
    this.database = database;
  }

  async sumChiffreAffaires(periodStart, periodEnd) {
    const [rows] = await this.database.query(
      `SELECT CAST(COALESCE(SUM(c.montant_total), 0) AS DECIMAL(10, 2)) AS chiffre_affaires,
              COUNT(*) AS nombre_commandes
       FROM commande c
       WHERE ${ELIGIBLE_COMMANDES}`,
      { periodStart, periodEnd },
    );
    return rows[0];
  }

  async chiffreAffairesParCategorie(periodStart, periodEnd) {
    const [rows] = await this.database.query(
      `SELECT cat.categorie_consommation_id AS categorie_id,
              cat.libelle,
              CAST(SUM(l.quantite * l.prix_unitaire) AS DECIMAL(10, 2)) AS chiffre_affaires
       FROM ligne_commande l
       INNER JOIN commande c ON c.commande_id = l.commande_id
       INNER JOIN format_consommation f
         ON f.format_consommation_id = l.format_consommation_id
       INNER JOIN consommation co ON co.consommation_id = f.consommation_id
       INNER JOIN categorie_consommation cat
         ON cat.categorie_consommation_id = co.categorie_consommation_id
       WHERE ${ELIGIBLE_COMMANDES}
       GROUP BY cat.categorie_consommation_id, cat.libelle
       ORDER BY chiffre_affaires DESC, cat.libelle ASC, cat.categorie_consommation_id ASC`,
      { periodStart, periodEnd },
    );
    return rows;
  }

  async countReservationsByStatut(dateDebut, dateFin) {
    const [rows] = await this.database.query(
      `SELECT statut, COUNT(*) AS nombre
       FROM reservation
       WHERE date_reservation >= :dateDebut
         AND date_reservation <= :dateFin
       GROUP BY statut`,
      { dateDebut, dateFin },
    );
    return rows;
  }

  async findOccupationsIntersecting(periodStart, periodEnd) {
    const [rows] = await this.database.query(
      `SELECT occupation_table_id, table_bar_id, date_heure_arrivee,
              date_heure_depart, nombre_personnes
       FROM occupation_table
       WHERE date_heure_arrivee < :periodEnd
         AND (date_heure_depart IS NULL OR date_heure_depart >= :periodStart)
       ORDER BY occupation_table_id`,
      { periodStart, periodEnd },
    );
    return rows;
  }

  async findHoraires() {
    const [rows] = await this.database.query(
      `SELECT horaire_hebdomadaire_id, jour_semaine, heure_ouverture, heure_fermeture, ferme
       FROM horaire_hebdomadaire
       ORDER BY jour_semaine`,
    );
    return rows;
  }

  async findFermetures() {
    const [rows] = await this.database.query(
      `SELECT fermeture_exceptionnelle_id, date_fermeture, motif
       FROM fermeture_exceptionnelle
       ORDER BY date_fermeture`,
    );
    return rows;
  }

  async findTables() {
    const [rows] = await this.database.query(
      `SELECT table_bar_id, numero, capacite, actif
       FROM table_bar
       ORDER BY table_bar_id`,
    );
    return rows;
  }
}

module.exports = StatistiqueRepository;
