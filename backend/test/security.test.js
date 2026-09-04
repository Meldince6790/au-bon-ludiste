const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { resetTestDatabase, closeTestResources } = require('./helpers/db');
const { startTestServer, request } = require('./helpers/http');
const { GENERIC_429 } = require('../src/middleware/rateLimit');

const TIGHT_LIMIT = {
  login: { windowMs: 60_000, limit: 2 },
  reservations: { windowMs: 60_000, limit: 2 },
  annulation: { windowMs: 60_000, limit: 2 },
};

describe('durcissement HTTP', { concurrency: false }, () => {
  let pool;
  let server;

  before(async () => {
    pool = await resetTestDatabase();
    server = await startTestServer({ pool, rateLimit: TIGHT_LIMIT });
  });

  after(async () => {
    await closeTestResources(server);
  });

  it('expose un header Helmet caractéristique', async () => {
    const response = await fetch(`${server.baseUrl}/health`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  });

  it('limite POST /api/auth/login', async () => {
    const first = await request(server.baseUrl, 'POST', '/api/auth/login', {
      body: { email: 'test.limit.login@example.test', password: 'whatever12' },
    });
    const second = await request(server.baseUrl, 'POST', '/api/auth/login', {
      body: { email: 'test.limit.login@example.test', password: 'whatever12' },
    });
    const third = await request(server.baseUrl, 'POST', '/api/auth/login', {
      body: { email: 'test.limit.login@example.test', password: 'whatever12' },
    });

    assert.equal(first.status, 401);
    assert.equal(second.status, 401);
    assert.equal(third.status, 429);
    assert.equal(third.data.message, GENERIC_429);
    assert.equal(third.data.token, undefined);
  });

  it('limite POST /api/reservations', async () => {
    const payload = {
      nom: 'Limit',
      email: 'test.limit.resa@example.test',
      telephone: '0000000008',
      date_reservation: '2026-09-07',
      heure_arrivee: '18:00',
      nombre_personnes: 2,
    };

    const first = await request(server.baseUrl, 'POST', '/api/reservations', {
      body: payload,
    });
    const second = await request(server.baseUrl, 'POST', '/api/reservations', {
      body: payload,
    });
    const third = await request(server.baseUrl, 'POST', '/api/reservations', {
      body: payload,
    });

    assert.notEqual(first.status, 429);
    assert.notEqual(second.status, 429);
    assert.equal(third.status, 429);
    assert.equal(third.data.message, GENERIC_429);
  });

  it('limite POST /api/reservations/annulation', async () => {
    const first = await request(server.baseUrl, 'POST', '/api/reservations/annulation', {
      body: { token: 'token-limit-1' },
    });
    const second = await request(server.baseUrl, 'POST', '/api/reservations/annulation', {
      body: { token: 'token-limit-2' },
    });
    const third = await request(server.baseUrl, 'POST', '/api/reservations/annulation', {
      body: { token: 'token-limit-3' },
    });

    assert.equal(first.status, 404);
    assert.equal(second.status, 404);
    assert.equal(third.status, 429);
    assert.equal(third.data.message, GENERIC_429);
  });
});
