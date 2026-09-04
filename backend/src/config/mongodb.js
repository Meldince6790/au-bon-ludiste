const mongoose = require('mongoose');

async function connectMongo() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('MONGODB_URI is not defined');
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });
}

async function checkConnection() {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    throw new Error('MongoDB disconnected');
  }

  await mongoose.connection.db.admin().command({ ping: 1 });
}

async function disconnectMongo() {
  if (mongoose.connection.readyState === 0) {
    return;
  }
  await mongoose.disconnect();
}

module.exports = {
  mongoose,
  connectMongo,
  checkConnection,
  disconnectMongo,
};
