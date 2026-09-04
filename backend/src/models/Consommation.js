const CategorieConsommation = require('./CategorieConsommation');
const FormatConsommation = require('./FormatConsommation');

class Consommation {
  constructor(row, formats = []) {
    this.consommation_id = Number(row.consommation_id);
    this.nom = row.nom;
    this.description = row.description;
    this.disponible = Boolean(row.disponible);
    this.categorie = new CategorieConsommation({
      categorie_consommation_id: row.categorie_consommation_id,
      libelle: row.categorie_libelle ?? row.libelle,
      actif: row.categorie_actif,
    });
    this.formats = formats.map((format) =>
      format instanceof FormatConsommation
        ? format
        : new FormatConsommation(format),
    );
  }

  toPublicJson() {
    return {
      consommation_id: this.consommation_id,
      nom: this.nom,
      description: this.description,
      categorie: this.categorie.toPublicJson(),
      formats: this.formats
        .filter((format) => format.actif !== false)
        .map((format) => format.toPublicJson()),
    };
  }

  toJson() {
    return {
      consommation_id: this.consommation_id,
      nom: this.nom,
      description: this.description,
      disponible: this.disponible,
      categorie: this.categorie.toJson(),
      formats: this.formats.map((format) => format.toJson()),
    };
  }
}

module.exports = Consommation;
