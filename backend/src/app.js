const express = require('express');
const cors = require('cors');
const router = require('./routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  }),
);
app.use(express.json());
app.use(router);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
