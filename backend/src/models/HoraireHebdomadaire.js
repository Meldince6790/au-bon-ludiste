class HoraireHebdomadaire {
  constructor(row) {
    this.horaire_hebdomadaire_id = Number(row.horaire_hebdomadaire_id);
    this.jour_semaine = Number(row.jour_semaine);
    this.heure_ouverture = row.heure_ouverture || null;
    this.heure_fermeture = row.heure_fermeture || null;
    this.ferme = Boolean(row.ferme);
  }

  toJson() {
    return {
      horaire_hebdomadaire_id: this.horaire_hebdomadaire_id,
      jour_semaine: this.jour_semaine,
      heure_ouverture: this.heure_ouverture,
      heure_fermeture: this.heure_fermeture,
      ferme: this.ferme,
    };
  }
}

module.exports = HoraireHebdomadaire;
