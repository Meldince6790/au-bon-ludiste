class ModePaiement {
  constructor(row) {
    this.mode_paiement_id = Number(row.mode_paiement_id);
    this.libelle = row.libelle;
    this.actif = Boolean(row.actif);
  }

  toJson() {
    return {
      mode_paiement_id: this.mode_paiement_id,
      libelle: this.libelle,
      actif: this.actif,
    };
  }
}

module.exports = ModePaiement;
