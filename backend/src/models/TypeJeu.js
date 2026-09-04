class TypeJeu {
  constructor(row) {
    this.type_jeu_id = Number(row.type_jeu_id);
    this.libelle = row.libelle;
    this.actif = row.actif === undefined ? undefined : Boolean(row.actif);
  }

  toPublicJson() {
    return {
      type_jeu_id: this.type_jeu_id,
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

module.exports = TypeJeu;
