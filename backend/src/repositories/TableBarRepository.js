class TableBarRepository {
  constructor(database) {
    this.database = database;
  }

  async findById(tableBarId) {
    const [rows] = await this.database.query(
      `SELECT table_bar_id, numero, capacite, actif
       FROM table_bar
       WHERE table_bar_id = :tableBarId`,
      { tableBarId },
    );
    return rows[0] || null;
  }
}

module.exports = TableBarRepository;
