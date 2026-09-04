const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const createRouter = require('./routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const { createRateLimiters } = require('./middleware/rateLimit');

function createApp(options = {}) {
  const app = express();
  const rateLimiters = createRateLimiters(options.rateLimit);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(
    cors({
      origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
    }),
  );
  app.use(express.json());
  app.use(createRouter({ ...options, rateLimiters }));
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
