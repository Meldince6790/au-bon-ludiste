const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { resetTestDatabase, closeTestResources } = require('./helpers/db');
const { startTestServer, request } = require('./helpers/http');
const { FakeClock, atLocal } = require('./helpers/clock');

const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function reservationPayload(overrides = {}) {
  return {
    nom: 'Testresa',
    email: 'test.resa@example.test',
    telephone: '0000000007',
    date_reservation: '2026-09-04',
    heure_arrivee: '18:00',
    nombre_personnes: 2,
    ...overrides,
  };
}

describe('réservations', { concurrency: false }, () => {
  let pool;
  let server;
  let clock;

  before(async () => {
    pool = await resetTestDatabase();
    clock = new FakeClock(atLocal(2026, 9, 4, 12, 0, 0));
    server = await startTestServer({ pool, clock });
  });

  after(async () => {
    await closeTestResources(server);
  });

  it('accepte une réservation sur créneau ouvert, EN_ATTENTE, avec token d’annulation', async () => {
    const { status, data } = await request(
      server.baseUrl,
      'POST',
      '/api/reservations',
      { body: reservationPayload({ email: 'test.resa.open@example.test' }) },
    );

    assert.equal(status, 201);
    assert.equal(data.statut, 'EN_ATTENTE');
    assert.equal(data.date_reservation, '2026-09-04');
    assert.equal(String(data.heure_arrivee).slice(0, 5), '18:00');
    assert.equal(data.nombre_personnes, 2);
    assert.equal(typeof data.token_annulation, 'string');
    assert.ok(data.token_annulation.length > 0);
    assert.equal(data.annulee_par, null);
  });

  it('refuse une réservation un jour fermé', async () => {
    const { status, data } = await request(
      server.baseUrl,
      'POST',
      '/api/reservations',
      {
        body: reservationPayload({
          email: 'test.resa.closed@example.test',
          date_reservation: '2026-09-07',
          heure_arrivee: '18:00',
        }),
      },
    );

    assert.equal(status, 400);
    assert.equal(data.message, 'Le bar est fermé ce jour-là');
  });

  it('refuse une réservation sur fermeture exceptionnelle', async () => {
    const { status, data } = await request(
      server.baseUrl,
      'POST',
      '/api/reservations',
      {
        body: reservationPayload({
          email: 'test.resa.xmas@example.test',
          date_reservation: '2026-12-25',
          heure_arrivee: '18:00',
        }),
      },
    );

    assert.equal(status, 400);
    assert.equal(data.message, 'Une fermeture exceptionnelle s’applique à cette date');
  });

  it('accepte une heure après minuit sur l’horaire overnight du samedi', async () => {
    const { status, data } = await request(
      server.baseUrl,
      'POST',
      '/api/reservations',
      {
        body: reservationPayload({
          email: 'test.resa.overnight@example.test',
          date_reservation: '2026-09-06',
          heure_arrivee: '01:00',
        }),
      },
    );

    assert.equal(status, 201);
    assert.equal(data.statut, 'EN_ATTENTE');
    assert.equal(data.date_reservation, '2026-09-06');
    assert.equal(String(data.heure_arrivee).slice(0, 5), '01:00');
  });

  it('annule avec un token valide, refuse un token invalide, refuse la réutilisation', async () => {
    const created = await request(server.baseUrl, 'POST', '/api/reservations', {
      body: reservationPayload({
        email: 'test.resa.cancel@example.test',
        date_reservation: '2026-09-05',
        heure_arrivee: '19:00',
      }),
    });
    assert.equal(created.status, 201);
    const token = created.data.token_annulation;
    assert.equal(typeof token, 'string');

    const cancelled = await request(
      server.baseUrl,
      'POST',
      '/api/reservations/annulation',
      { body: { token } },
    );
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.data.statut, 'ANNULEE');
    assert.equal(cancelled.data.annulee_par, 'CLIENT');
    assert.equal(cancelled.data.reservation_id, created.data.reservation_id);

    const invalid = await request(
      server.baseUrl,
      'POST',
      '/api/reservations/annulation',
      { body: { token: 'token-invalide-inexistant' } },
    );
    assert.equal(invalid.status, 404);
    assert.equal(invalid.data.message, 'Token d’annulation introuvable');

    const reused = await request(
      server.baseUrl,
      'POST',
      '/api/reservations/annulation',
      { body: { token } },
    );
    assert.equal(reused.status, 400);
    assert.equal(reused.data.message, 'Cette réservation ne peut plus être annulée');
  });

  it('refuse un token d’annulation expiré via FakeClock', async () => {
    clock.set(atLocal(2026, 9, 5, 18, 0, 0));
    const created = await request(server.baseUrl, 'POST', '/api/reservations', {
      body: reservationPayload({
        email: 'test.resa.expire@example.test',
        date_reservation: '2026-09-05',
        heure_arrivee: '19:30',
      }),
    });
    assert.equal(created.status, 201);
    const token = created.data.token_annulation;

    clock.advanceMs(TOKEN_TTL_MS + 1000);

    const expired = await request(
      server.baseUrl,
      'POST',
      '/api/reservations/annulation',
      { body: { token } },
    );
    assert.equal(expired.status, 410);
    assert.equal(expired.data.message, 'Le lien d’annulation a expiré');
  });
});
