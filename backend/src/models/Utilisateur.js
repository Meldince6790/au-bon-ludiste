class Utilisateur {
  constructor(row) {
    this.utilisateur_id = Number(row.utilisateur_id);
    this.nom = row.nom;
    this.prenom = row.prenom;
    this.email = row.email;
    this.role = row.role;
    this.actif = Boolean(row.actif);
  }

  toJson() {
    return {
      utilisateur_id: this.utilisateur_id,
      nom: this.nom,
      prenom: this.prenom,
      email: this.email,
      role: this.role,
      actif: this.actif,
    };
  }

  toPublicSessionJson() {
    return {
      utilisateur_id: this.utilisateur_id,
      nom: this.nom,
      prenom: this.prenom,
      email: this.email,
      role: this.role,
    };
  }
}

module.exports = Utilisateur;
