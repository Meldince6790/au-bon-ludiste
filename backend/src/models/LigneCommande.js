const { centsToMoney, moneyJson, moneyToCents } = require('../utils/money');

class LigneCommande {
  constructor(row) {
    this.ligne_commande_id = Number(row.ligne_commande_id);
    this.commande_id = Number(row.commande_id);
    this.format_consommation_id = Number(row.format_consommation_id);
    this.quantite = Number(row.quantite);
    this.prix_unitaire = moneyJson(row.prix_unitaire);
    this.sous_total =
      row.sous_total === undefined || row.sous_total === null
        ? centsToMoney(moneyToCents(this.prix_unitaire) * this.quantite)
        : moneyJson(row.sous_total);
    this.format_libelle = row.format_libelle || null;
    this.consommation_nom = row.consommation_nom || null;
  }

  toJson() {
    return {
      ligne_commande_id: this.ligne_commande_id,
      commande_id: this.commande_id,
      format_consommation_id: this.format_consommation_id,
      quantite: this.quantite,
      prix_unitaire: this.prix_unitaire,
      sous_total: this.sous_total,
      format_libelle: this.format_libelle,
      consommation_nom: this.consommation_nom,
    };
  }
}

module.exports = LigneCommande;
