const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const createApp = require('./app');
const { connectMongo } = require('./config/mongodb');

const app = createApp();

const PORT = Number(process.env.PORT) || 3000;

async function start() {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`API Au Bon Ludiste sur le port ${PORT}`);
  });

  try {
    await connectMongo();
  } catch {
    console.error('Connexion MongoDB impossible au démarrage. L\'API démarre malgré tout.');
  }
}

start();
