class Reservation {
  constructor(row) {
    this.reservation_id = Number(row.reservation_id);
    this.nom = row.nom;
    this.email = row.email;
    this.telephone = row.telephone;
    this.date_reservation = row.date_reservation;
    this.heure_arrivee = row.heure_arrivee;
    this.nombre_personnes = Number(row.nombre_personnes);
    this.statut = row.statut;
    this.motif_refus = row.motif_refus;
    this.motif_annulation = row.motif_annulation;
    this.annulee_par = row.annulee_par;
    this.table_bar_id = row.table_bar_id === null ? null : Number(row.table_bar_id);
    this.date_creation = row.date_creation;
  }

  toJson() {
    return {
      reservation_id: this.reservation_id,
      nom: this.nom,
      email: this.email,
      telephone: this.telephone,
      date_reservation: this.date_reservation,
      heure_arrivee: this.heure_arrivee,
      nombre_personnes: this.nombre_personnes,
      statut: this.statut,
      motif_refus: this.motif_refus,
      motif_annulation: this.motif_annulation,
      annulee_par: this.annulee_par,
      table_bar_id: this.table_bar_id,
      date_creation: this.date_creation,
    };
  }
}

module.exports = Reservation;
