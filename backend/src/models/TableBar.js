class TableBar {
  constructor(row) {
    this.table_bar_id = Number(row.table_bar_id);
    this.numero = row.numero;
    this.capacite = Number(row.capacite);
    this.actif = Boolean(row.actif);
    this.occupation_table_id =
      row.occupation_table_id === undefined || row.occupation_table_id === null
        ? null
        : Number(row.occupation_table_id);
    this.occupee =
      row.occupee === undefined
        ? this.occupation_table_id !== null
        : Boolean(row.occupee);
  }

  toJson() {
    return {
      table_bar_id: this.table_bar_id,
      numero: this.numero,
      capacite: this.capacite,
      actif: this.actif,
      occupee: this.occupee,
      occupation_table_id: this.occupation_table_id,
    };
  }
}

module.exports = TableBar;
