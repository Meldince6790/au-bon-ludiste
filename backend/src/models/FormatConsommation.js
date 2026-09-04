class FormatConsommation {
  constructor(row) {
    this.format_consommation_id = Number(row.format_consommation_id);
    this.consommation_id = Number(row.consommation_id);
    this.libelle = row.libelle;
    this.prix = Number(row.prix);
    this.actif = row.actif === undefined ? undefined : Boolean(row.actif);
  }

  toPublicJson() {
    return {
      format_consommation_id: this.format_consommation_id,
      libelle: this.libelle,
      prix: this.prix,
    };
  }

  toJson() {
    return {
      ...this.toPublicJson(),
      consommation_id: this.consommation_id,
      actif: this.actif,
    };
  }
}

module.exports = FormatConsommation;
