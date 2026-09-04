class OccupationTable {
  constructor(row) {
    this.occupation_table_id = Number(row.occupation_table_id);
    this.table_bar_id = Number(row.table_bar_id);
    this.reservation_id =
      row.reservation_id === null || row.reservation_id === undefined
        ? null
        : Number(row.reservation_id);
    this.date_heure_arrivee = row.date_heure_arrivee;
    this.date_heure_depart = row.date_heure_depart || null;
    this.nombre_personnes = Number(row.nombre_personnes);
    this.table_numero = row.table_numero || null;
    this.table_capacite =
      row.table_capacite === undefined || row.table_capacite === null
        ? null
        : Number(row.table_capacite);
    this.reservation_nom = row.reservation_nom || null;
    this.reservation_statut = row.reservation_statut || null;
  }

  toJson() {
    return {
      occupation_table_id: this.occupation_table_id,
      table_bar_id: this.table_bar_id,
      reservation_id: this.reservation_id,
      date_heure_arrivee: this.date_heure_arrivee,
      date_heure_depart: this.date_heure_depart,
      nombre_personnes: this.nombre_personnes,
      table: {
        table_bar_id: this.table_bar_id,
        numero: this.table_numero,
        capacite: this.table_capacite,
      },
      reservation: this.reservation_id
        ? {
            reservation_id: this.reservation_id,
            nom: this.reservation_nom,
            statut: this.reservation_statut,
          }
        : null,
    };
  }
}

module.exports = OccupationTable;
