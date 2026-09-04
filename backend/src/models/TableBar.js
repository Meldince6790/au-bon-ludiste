class TableBar {
  constructor(row) {
    this.table_bar_id = Number(row.table_bar_id);
    this.numero = row.numero;
    this.capacite = Number(row.capacite);
    this.actif = Boolean(row.actif);
  }

  toJson() {
    return {
      table_bar_id: this.table_bar_id,
      numero: this.numero,
      capacite: this.capacite,
      actif: this.actif,
    };
  }
}

module.exports = TableBar;
