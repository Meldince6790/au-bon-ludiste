const express = require('express');
const cors = require('cors');
const createRouter = require('./routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

function createApp(options = {}) {
  const app = express();

  app.use(
    cors({
      origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
    }),
  );
  app.use(express.json());
  app.use(createRouter(options));
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
