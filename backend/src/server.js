const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const { validateEnv } = require('./config/env');

try {
  validateEnv(process.env);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const createApp = require('./app');
const { connectMongo, disconnectMongo } = require('./config/mongodb');
const { closePool } = require('./config/mariadb');
const { createShutdownHandler } = require('./shutdown');

const app = createApp();

const PORT = Number(process.env.PORT) || 3000;

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`API Au Bon Ludiste sur le port ${PORT}`);
});

async function start() {
  try {
    await connectMongo();
  } catch {
    console.error('Connexion MongoDB impossible au démarrage. L\'API démarre malgré tout.');
  }
}

const shutdown = createShutdownHandler({
  server,
  closeMariaDb: closePool,
  closeMongo: disconnectMongo,
});

process.on('SIGTERM', () => {
  shutdown('SIGTERM');
});
process.on('SIGINT', () => {
  shutdown('SIGINT');
});

start();
