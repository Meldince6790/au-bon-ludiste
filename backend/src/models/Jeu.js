const TypeJeu = require('./TypeJeu');

class Jeu {
  constructor(row, types = []) {
    this.jeu_id = Number(row.jeu_id);
    this.nom = row.nom;
    this.description = row.description;
    this.age_minimum = Number(row.age_minimum);
    this.joueurs_min = Number(row.joueurs_min);
    this.joueurs_max = Number(row.joueurs_max);
    this.duree_moyenne = Number(row.duree_moyenne);
    this.disponible = Boolean(row.disponible);
    this.types = types.map((type) =>
      type instanceof TypeJeu ? type : new TypeJeu(type),
    );
  }

  toPublicJson() {
    return {
      jeu_id: this.jeu_id,
      nom: this.nom,
      description: this.description,
      age_minimum: this.age_minimum,
      joueurs_min: this.joueurs_min,
      joueurs_max: this.joueurs_max,
      duree_moyenne: this.duree_moyenne,
      types: this.types.map((type) => type.toPublicJson()),
    };
  }

  toJson() {
    return {
      ...this.toPublicJson(),
      disponible: this.disponible,
    };
  }
}

module.exports = Jeu;
