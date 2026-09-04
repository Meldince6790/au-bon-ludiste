class FermetureExceptionnelle {
  constructor(row) {
    this.fermeture_exceptionnelle_id = Number(row.fermeture_exceptionnelle_id);
    this.date_fermeture = row.date_fermeture;
    this.motif = row.motif;
  }

  toJson() {
    return {
      fermeture_exceptionnelle_id: this.fermeture_exceptionnelle_id,
      date_fermeture: this.date_fermeture,
      motif: this.motif,
    };
  }
}

module.exports = FermetureExceptionnelle;
