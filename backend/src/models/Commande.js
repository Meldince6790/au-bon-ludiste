const { moneyJson } = require('../utils/money');

class Commande {
  constructor(row, extras = {}) {
    this.commande_id = Number(row.commande_id);
    this.occupation_table_id = Number(row.occupation_table_id);
    this.date_heure_creation = row.date_heure_creation;
    this.statut = row.statut;
    this.montant_total = moneyJson(row.montant_total);
    this.total_paye = moneyJson(
      row.total_paye === undefined ? extras.total_paye : row.total_paye,
    );
    this.reste_a_payer = moneyJson(
      row.reste_a_payer === undefined
        ? extras.reste_a_payer
        : row.reste_a_payer,
    );
    this.table_bar_id =
      row.table_bar_id === undefined || row.table_bar_id === null
        ? null
        : Number(row.table_bar_id);
    this.table_numero = row.table_numero || null;
    this.occupation_nombre_personnes =
      row.occupation_nombre_personnes === undefined ||
      row.occupation_nombre_personnes === null
        ? null
        : Number(row.occupation_nombre_personnes);
    this.date_heure_arrivee = row.date_heure_arrivee || null;
    this.date_heure_depart = row.date_heure_depart || null;
    this.lignes = extras.lignes || [];
    this.reglements = extras.reglements || [];
  }

  toListJson() {
    return {
      commande_id: this.commande_id,
      occupation_table_id: this.occupation_table_id,
      date_heure_creation: this.date_heure_creation,
      statut: this.statut,
      montant_total: this.montant_total,
      total_paye: this.total_paye,
      reste_a_payer: this.reste_a_payer,
      occupation: {
        occupation_table_id: this.occupation_table_id,
        table_bar_id: this.table_bar_id,
        table_numero: this.table_numero,
      },
    };
  }

  toDetailJson() {
    return {
      ...this.toListJson(),
      occupation: {
        occupation_table_id: this.occupation_table_id,
        table_bar_id: this.table_bar_id,
        table_numero: this.table_numero,
        nombre_personnes: this.occupation_nombre_personnes,
        date_heure_arrivee: this.date_heure_arrivee,
        date_heure_depart: this.date_heure_depart,
      },
      lignes: this.lignes,
      reglements: this.reglements,
    };
  }
}

module.exports = Commande;
