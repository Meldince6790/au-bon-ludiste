const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { resetTestDatabase, closeTestResources } = require('./helpers/db');
const { startTestServer, request } = require('./helpers/http');
const { FakeClock, atLocal } = require('./helpers/clock');
const {
  TEST_ADMIN,
  TEST_EMPLOYE,
  createTestPersonnel,
  login,
} = require('./helpers/auth');
const { closeSeedOpenOccupation } = require('./helpers/fixtures');

describe('statistiques live', { concurrency: false }, () => {
  let pool;
  let server;
  let clock;
  let adminToken;
  let employeToken;

  before(async () => {
    pool = await resetTestDatabase();
    await closeSeedOpenOccupation(pool);
    await createTestPersonnel(pool);
    clock = new FakeClock(atLocal(2026, 9, 5, 18, 30, 0));
    server = await startTestServer({ pool, clock });
    const adminSession = await login(server.baseUrl, TEST_ADMIN.email);
    const employeSession = await login(server.baseUrl, TEST_EMPLOYE.email);
    adminToken = adminSession.token;
    employeToken = employeSession.token;
  });

  after(async () => {
    await closeTestResources(server);
  });

  it('agrège CA, panier, réservations, taux et occupation overnight de façon déterministe', async () => {
    const overnight = await request(server.baseUrl, 'POST', '/api/occupations', {
      token: employeToken,
      body: { table_bar_id: 4, nombre_personnes: 2 },
    });
    assert.equal(overnight.status, 201);
    assert.equal(overnight.data.date_heure_depart, null);

    const caOccupation = await request(server.baseUrl, 'POST', '/api/occupations', {
      token: employeToken,
      body: { table_bar_id: 1, nombre_personnes: 2 },
    });
    assert.equal(caOccupation.status, 201);

    const closedOrder = await request(server.baseUrl, 'POST', '/api/commandes', {
      token: employeToken,
      body: { occupation_table_id: caOccupation.data.occupation_table_id },
    });
    assert.equal(closedOrder.status, 201);

    const withLine = await request(
      server.baseUrl,
      'POST',
      `/api/commandes/${closedOrder.data.commande_id}/lignes`,
      {
        token: employeToken,
        body: { format_consommation_id: 1, quantite: 1 },
      },
    );
    assert.equal(withLine.status, 201);
    assert.equal(withLine.data.montant_total, '3.50');
    assert.equal(withLine.data.lignes[0].prix_unitaire, '3.50');

    const paid = await request(
      server.baseUrl,
      'POST',
      `/api/commandes/${closedOrder.data.commande_id}/reglements`,
      {
        token: employeToken,
        body: { mode_paiement_id: 1, montant: '3.50' },
      },
    );
    assert.equal(paid.status, 201);

    const cloturee = await request(
      server.baseUrl,
      'PATCH',
      `/api/commandes/${closedOrder.data.commande_id}`,
      {
        token: employeToken,
        body: { action: 'CLOTURER' },
      },
    );
    assert.equal(cloturee.status, 200);
    assert.equal(cloturee.data.statut, 'CLOTUREE');
    assert.equal(cloturee.data.reste_a_payer, '0.00');

    const closedOccupation = await request(
      server.baseUrl,
      'PATCH',
      `/api/occupations/${caOccupation.data.occupation_table_id}`,
      {
        token: employeToken,
        body: { action: 'FERMER' },
      },
    );
    assert.equal(closedOccupation.status, 200);

    const cancelled = await request(server.baseUrl, 'POST', '/api/reservations', {
      body: {
        nom: 'Testkpi-annulee',
        email: 'test.kpi.annulee@example.test',
        telephone: '0000000009',
        date_reservation: '2026-09-05',
        heure_arrivee: '19:00',
        nombre_personnes: 2,
      },
    });
    assert.equal(cancelled.status, 201);
    const cancelResult = await request(
      server.baseUrl,
      'POST',
      '/api/reservations/annulation',
      { body: { token: cancelled.data.token_annulation } },
    );
    assert.equal(cancelResult.status, 200);
    assert.equal(cancelResult.data.statut, 'ANNULEE');

    const noShow = await request(server.baseUrl, 'POST', '/api/reservations', {
      body: {
        nom: 'Testkpi-noshow',
        email: 'test.kpi.noshow@example.test',
        telephone: '0000000010',
        date_reservation: '2026-09-05',
        heure_arrivee: '20:00',
        nombre_personnes: 2,
      },
    });
    assert.equal(noShow.status, 201);

    const waiting = await request(server.baseUrl, 'POST', '/api/reservations', {
      body: {
        nom: 'Testkpi-attente',
        email: 'test.kpi.attente@example.test',
        telephone: '0000000011',
        date_reservation: '2026-09-05',
        heure_arrivee: '21:00',
        nombre_personnes: 2,
      },
    });
    assert.equal(waiting.status, 201);
    assert.equal(waiting.data.statut, 'EN_ATTENTE');

    const sunday = await request(server.baseUrl, 'POST', '/api/reservations', {
      body: {
        nom: 'Testkpi-dimanche',
        email: 'test.kpi.dimanche@example.test',
        telephone: '0000000012',
        date_reservation: '2026-09-06',
        heure_arrivee: '16:00',
        nombre_personnes: 3,
      },
    });
    assert.equal(sunday.status, 201);

    clock.set(atLocal(2026, 9, 6, 1, 30, 0));

    const markedNoShow = await request(
      server.baseUrl,
      'PATCH',
      `/api/reservations/${noShow.data.reservation_id}`,
      {
        token: employeToken,
        body: { statut: 'NON_HONOREE' },
      },
    );
    assert.equal(markedNoShow.status, 200);
    assert.equal(markedNoShow.data.statut, 'NON_HONOREE');

    const openOccupation = await request(server.baseUrl, 'POST', '/api/occupations', {
      token: employeToken,
      body: { table_bar_id: 5, nombre_personnes: 1 },
    });
    assert.equal(openOccupation.status, 201);

    const openOrder = await request(server.baseUrl, 'POST', '/api/commandes', {
      token: employeToken,
      body: { occupation_table_id: openOccupation.data.occupation_table_id },
    });
    assert.equal(openOrder.status, 201);

    const openLine = await request(
      server.baseUrl,
      'POST',
      `/api/commandes/${openOrder.data.commande_id}/lignes`,
      {
        token: employeToken,
        body: { format_consommation_id: 2, quantite: 1 },
      },
    );
    assert.equal(openLine.status, 201);
    assert.equal(openLine.data.statut, 'OUVERTE');
    assert.equal(openLine.data.montant_total, '6.00');

    const stats = await request(
      server.baseUrl,
      'GET',
      '/api/statistiques?dateDebut=2026-09-05&dateFin=2026-09-06',
      { token: adminToken },
    );

    assert.equal(stats.status, 200);
    assert.equal(stats.data.periode.date_debut, '2026-09-05');
    assert.equal(stats.data.periode.date_fin, '2026-09-06');
    assert.equal(stats.data.chiffre_affaires, '3.50');
    assert.equal(stats.data.panier_moyen, '3.50');
    assert.equal(stats.data.nombre_reservations, 4);
    assert.equal(stats.data.taux_annulation, '25.00');
    assert.equal(stats.data.taux_no_show, '25.00');
    assert.equal(stats.data.taux_occupation, '3.33');

    const bieres = stats.data.chiffre_affaires_par_categorie.find(
      (row) => row.libelle === 'Bières',
    );
    assert.ok(bieres);
    assert.equal(bieres.chiffre_affaires, '3.50');
  });
});
