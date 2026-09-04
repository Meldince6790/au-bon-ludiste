const { moneyJson } = require('../utils/money');

class Reglement {
  constructor(row) {
    this.reglement_id = Number(row.reglement_id);
    this.commande_id = Number(row.commande_id);
    this.mode_paiement_id = Number(row.mode_paiement_id);
    this.montant = moneyJson(row.montant);
    this.mode_libelle = row.mode_libelle || null;
  }

  toJson() {
    return {
      reglement_id: this.reglement_id,
      commande_id: this.commande_id,
      mode_paiement_id: this.mode_paiement_id,
      montant: this.montant,
      mode_libelle: this.mode_libelle,
    };
  }
}

module.exports = Reglement;
