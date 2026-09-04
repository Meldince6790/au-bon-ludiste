const { assertConnectedToTestDatabase, TEST_DB_NAME, assertTestDatabaseName } = require('./db');

async function closeSeedOpenOccupation(pool) {
  assertTestDatabaseName(TEST_DB_NAME);
  const connection = await pool.getConnection();
  try {
    await assertConnectedToTestDatabase(connection);
    await connection.query(
      `UPDATE occupation_table
       SET date_heure_depart = '2026-09-03 22:00:00'
       WHERE occupation_table_id = 2
         AND date_heure_depart IS NULL`,
    );
  } finally {
    connection.release();
  }
}

module.exports = {
  closeSeedOpenOccupation,
};
