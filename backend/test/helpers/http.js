const createApp = require('../../src/app');
const { TEST_JWT_SECRET } = require('./db');

const TEST_RATE_LIMIT = {
  login: { windowMs: 60_000, limit: 1000 },
  reservations: { windowMs: 60_000, limit: 1000 },
  annulation: { windowMs: 60_000, limit: 1000 },
};

async function startTestServer({
  pool,
  clock,
  jwtSecret = TEST_JWT_SECRET,
  rateLimit = TEST_RATE_LIMIT,
} = {}) {
  if (!pool) {
    throw new Error('startTestServer : un pool MariaDB de test est obligatoire');
  }

  const app = createApp({
    pool,
    clock,
    jwtSecret,
    jwtExpiresIn: '8h',
    checkMongoDb: async () => {},
    rateLimit,
  });

  const server = await new Promise((resolve, reject) => {
    const httpServer = app.listen(0, '127.0.0.1', () => resolve(httpServer));
    httpServer.on('error', reject);
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    server,
    baseUrl,
    async close() {
      if (typeof server.closeAllConnections === 'function') {
        server.closeAllConnections();
      }
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    },
  };
}

async function request(baseUrl, method, pathname, { token, body } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  return { status: response.status, data };
}

module.exports = {
  startTestServer,
  request,
};
