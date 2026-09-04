const path = require('path');
const fs = require('fs');

require('dotenv').config({ path: path.join(__dirname, '../../../.env') });

const TEST_DB_NAME = 'au_bon_ludiste_test';
const TEST_JWT_SECRET = 'au-bon-ludiste-test-jwt-secret-not-for-production';

process.env.DB_NAME = TEST_DB_NAME;
process.env.JWT_SECRET = TEST_JWT_SECRET;

const mysql = require('mysql2/promise');

const SQL_DIR = path.join(__dirname, '../../../database/mariadb');

let pool;
let schemaApplied = false;

function assertTestDatabaseName(name) {
  if (name !== TEST_DB_NAME) {
    throw new Error(
      `Refus d’une opération destructive : base attendue « ${TEST_DB_NAME} », reçue « ${name || '(aucune)'} ». ` +
        'La base de développement ne doit jamais être nettoyée ni modifiée par les tests.',
    );
  }
}

function requireEnv(name) {
  const value = process.env[name];
  if (value === undefined || String(value).trim() === '') {
    throw new Error(`Variable d’environnement manquante pour les tests : ${name}`);
  }
  return value;
}

function isSafeMysqlIdent(value) {
  return /^[A-Za-z0-9_]+$/.test(value);
}

function resolveDbHost() {
  const host = requireEnv('DB_HOST');
  if (process.env.TEST_DB_HOST) {
    return process.env.TEST_DB_HOST;
  }
  if (host === 'mariadb' && !fs.existsSync('/.dockerenv')) {
    return '127.0.0.1';
  }
  return host;
}

function dbConnectionConfig(database) {
  return {
    host: resolveDbHost(),
    port: Number(process.env.DB_PORT) || 3306,
    user: requireEnv('DB_USER'),
    password: process.env.DB_PASSWORD ?? '',
    ...(database ? { database } : {}),
    waitForConnections: true,
    connectionLimit: 5,
    connectTimeout: 5000,
    namedPlaceholders: true,
    dateStrings: true,
    multipleStatements: true,
  };
}

async function currentDatabaseName(executor) {
  const [rows] = await executor.query('SELECT DATABASE() AS name');
  return rows[0] && rows[0].name;
}

async function assertConnectedToTestDatabase(executor) {
  const name = await currentDatabaseName(executor);
  assertTestDatabaseName(name);
}

async function assertCanOpenTestDatabase() {
  const connection = await mysql.createConnection(dbConnectionConfig(TEST_DB_NAME));
  try {
    await assertConnectedToTestDatabase(connection);
  } finally {
    await connection.end();
  }
}

async function ensureTestDatabase() {
  assertTestDatabaseName(TEST_DB_NAME);

  const host = resolveDbHost();
  const port = Number(process.env.DB_PORT) || 3306;
  const appUser = requireEnv('DB_USER');
  const appPassword = process.env.DB_PASSWORD ?? '';
  const rootPassword = process.env.MARIADB_ROOT_PASSWORD;

  const adminConfig = {
    host,
    port,
    multipleStatements: true,
  };

  if (rootPassword) {
    adminConfig.user = 'root';
    adminConfig.password = rootPassword;
  } else {
    adminConfig.user = appUser;
    adminConfig.password = appPassword;
  }

  let admin;
  try {
    admin = await mysql.createConnection(adminConfig);
  } catch {
    throw new Error(
      `Impossible de se connecter à MariaDB pour préparer ${TEST_DB_NAME}. ` +
        'Vérifiez DB_HOST, DB_PORT et les identifiants. Les tests n’utilisent jamais la base de développement.',
    );
  }

  try {
    await admin.query(
      `CREATE DATABASE IF NOT EXISTS \`${TEST_DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
    if (rootPassword && isSafeMysqlIdent(appUser)) {
      try {
        await admin.query(
          `GRANT ALL PRIVILEGES ON \`${TEST_DB_NAME}\`.* TO '${appUser}'@'%'`,
        );
        await admin.query('FLUSH PRIVILEGES');
      } catch {
        // L’hôte de l’utilisateur Docker peut différer ; la connexion applicative tranchera.
      }
    }
  } catch {
    await admin.end();
    admin = null;
    try {
      await assertCanOpenTestDatabase();
      return;
    } catch {
      throw new Error(
        `La base ${TEST_DB_NAME} est absente et n’a pas pu être créée. ` +
          'Définissez MARIADB_ROOT_PASSWORD ou créez la base manuellement. ' +
          'Les tests n’utilisent jamais la base de développement.',
      );
    }
  } finally {
    if (admin) {
      await admin.end();
    }
  }

  await assertCanOpenTestDatabase();
}

async function applySqlFile(executor, filename) {
  await assertConnectedToTestDatabase(executor);
  const sqlPath = path.join(SQL_DIR, filename);
  const sql = fs.readFileSync(sqlPath, 'utf8');
  await executor.query({ sql, namedPlaceholders: false });
  await assertConnectedToTestDatabase(executor);
}

async function getTestPool() {
  assertTestDatabaseName(TEST_DB_NAME);
  if (!pool) {
    await ensureTestDatabase();
    pool = mysql.createPool(dbConnectionConfig(TEST_DB_NAME));
    const connection = await pool.getConnection();
    try {
      await assertConnectedToTestDatabase(connection);
    } finally {
      connection.release();
    }
  }
  return pool;
}

async function resetTestDatabase() {
  const testPool = await getTestPool();
  const connection = await testPool.getConnection();
  try {
    await assertConnectedToTestDatabase(connection);
    if (!schemaApplied) {
      await applySqlFile(connection, 'schema.sql');
      schemaApplied = true;
    }
    await applySqlFile(connection, 'seed.sql');
    await assertConnectedToTestDatabase(connection);
  } finally {
    connection.release();
  }
  return testPool;
}

async function closeTestPool() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

async function closeTestResources(server) {
  try {
    if (server) {
      await server.close();
    }
  } finally {
    try {
      await resetTestDatabase();
    } finally {
      await closeTestPool();
    }
  }
}

module.exports = {
  TEST_DB_NAME,
  TEST_JWT_SECRET,
  assertTestDatabaseName,
  assertConnectedToTestDatabase,
  getTestPool,
  resetTestDatabase,
  closeTestPool,
  closeTestResources,
};
