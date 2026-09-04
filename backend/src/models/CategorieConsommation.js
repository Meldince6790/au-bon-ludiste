class CategorieConsommation {
  constructor(row) {
    this.categorie_consommation_id = Number(row.categorie_consommation_id);
    this.libelle = row.libelle;
    this.actif = row.actif === undefined ? undefined : Boolean(row.actif);
  }

  toPublicJson() {
    return {
      categorie_consommation_id: this.categorie_consommation_id,
      libelle: this.libelle,
    };
  }

  toJson() {
    const json = this.toPublicJson();
    if (this.actif !== undefined) {
      json.actif = this.actif;
    }
    return json;
  }
}

module.exports = CategorieConsommation;
