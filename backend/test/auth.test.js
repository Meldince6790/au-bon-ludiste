const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { resetTestDatabase, closeTestResources } = require('./helpers/db');
const { startTestServer, request } = require('./helpers/http');
const {
  TEST_ADMIN,
  TEST_EMPLOYE,
  TEST_PASSWORD,
  createTestPersonnel,
  login,
} = require('./helpers/auth');

describe('authentification et autorisation', { concurrency: false }, () => {
  let pool;
  let server;
  let admin;
  let employe;

  before(async () => {
    pool = await resetTestDatabase();
    ({ admin, employe } = await createTestPersonnel(pool));
    server = await startTestServer({ pool });
  });

  after(async () => {
    await closeTestResources(server);
  });

  it('accepte un login valide et renvoie le rôle réel', async () => {
    const { status, data } = await request(server.baseUrl, 'POST', '/api/auth/login', {
      body: { email: TEST_ADMIN.email, password: TEST_PASSWORD },
    });

    assert.equal(status, 200);
    assert.equal(typeof data.token, 'string');
    assert.ok(data.token.length > 0);
    assert.equal(data.utilisateur.email, TEST_ADMIN.email);
    assert.equal(data.utilisateur.role, 'ADMINISTRATEUR');
    assert.equal(data.utilisateur.utilisateur_id, admin.utilisateur_id);
    assert.equal(data.utilisateur.nom, TEST_ADMIN.nom);
  });

  it('refuse un mauvais mot de passe', async () => {
    const { status, data } = await request(server.baseUrl, 'POST', '/api/auth/login', {
      body: { email: TEST_ADMIN.email, password: 'WrongPass99' },
    });

    assert.equal(status, 401);
    assert.equal(data.message, 'Identifiants invalides');
    assert.equal(data.token, undefined);
  });

  it('refuse une route protégée sans JWT', async () => {
    const { status, data } = await request(
      server.baseUrl,
      'GET',
      '/api/utilisateurs',
    );

    assert.equal(status, 401);
    assert.equal(data.message, 'Authentification requise');
  });

  it('refuse EMPLOYE sur GET /api/utilisateurs', async () => {
    const session = await login(server.baseUrl, TEST_EMPLOYE.email);
    assert.equal(session.utilisateur.role, 'EMPLOYE');

    const { status, data } = await request(
      server.baseUrl,
      'GET',
      '/api/utilisateurs',
      { token: session.token },
    );

    assert.equal(status, 403);
    assert.equal(data.message, 'Accès refusé');
  });

  it('autorise ADMINISTRATEUR sur GET /api/utilisateurs', async () => {
    const session = await login(server.baseUrl, TEST_ADMIN.email);
    assert.equal(session.utilisateur.role, 'ADMINISTRATEUR');

    const { status, data } = await request(
      server.baseUrl,
      'GET',
      '/api/utilisateurs',
      { token: session.token },
    );

    assert.equal(status, 200);
    assert.ok(Array.isArray(data));
    const emails = data.map((row) => row.email).sort();
    assert.deepEqual(emails, [TEST_ADMIN.email, TEST_EMPLOYE.email].sort());
    const adminRow = data.find((row) => row.email === TEST_ADMIN.email);
    const employeRow = data.find((row) => row.email === TEST_EMPLOYE.email);
    assert.equal(adminRow.role, 'ADMINISTRATEUR');
    assert.equal(employeRow.role, 'EMPLOYE');
    assert.equal(adminRow.actif, true);
    assert.equal(employeRow.actif, true);
  });

  it('refuse l’ancien JWT après désactivation du compte', async () => {
    const employeSession = await login(server.baseUrl, TEST_EMPLOYE.email);
    const adminSession = await login(server.baseUrl, TEST_ADMIN.email);

    const before = await request(server.baseUrl, 'GET', '/api/auth/me', {
      token: employeSession.token,
    });
    assert.equal(before.status, 200);
    assert.equal(before.data.role, 'EMPLOYE');
    assert.equal(before.data.actif, true);

    const deactivated = await request(
      server.baseUrl,
      'PATCH',
      `/api/utilisateurs/${employe.utilisateur_id}`,
      {
        token: adminSession.token,
        body: { actif: false },
      },
    );
    assert.equal(deactivated.status, 200);
    assert.equal(deactivated.data.actif, false);
    assert.equal(deactivated.data.role, 'EMPLOYE');

    const after = await request(server.baseUrl, 'GET', '/api/auth/me', {
      token: employeSession.token,
    });
    assert.equal(after.status, 401);
    assert.equal(after.data.message, 'Authentification requise');
  });
});
