const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { resetTestDatabase, closeTestResources } = require('./helpers/db');
const { startTestServer, request } = require('./helpers/http');
const { FakeClock, atLocal } = require('./helpers/clock');
const { TEST_EMPLOYE, createTestPersonnel, login } = require('./helpers/auth');

const FORMAT_BLONDE_25CL = 1;
const PRIX_BLONDE_25CL = '3.50';
const MODE_CARTE = 1;
const TABLE_LIBRE = 1;

describe('commandes et règlements', { concurrency: false }, () => {
  let pool;
  let server;
  let clock;
  let token;
  let occupationId;
  let commandeId;
  let ligneId;

  before(async () => {
    pool = await resetTestDatabase();
    await createTestPersonnel(pool);
    clock = new FakeClock(atLocal(2026, 9, 5, 20, 0, 0));
    server = await startTestServer({ pool, clock });
    const session = await login(server.baseUrl, TEST_EMPLOYE.email);
    token = session.token;
  });

  after(async () => {
    await closeTestResources(server);
  });

  it('crée une commande sur une occupation ouverte', async () => {
    const occupation = await request(server.baseUrl, 'POST', '/api/occupations', {
      token,
      body: {
        table_bar_id: TABLE_LIBRE,
        nombre_personnes: 2,
      },
    });
    assert.equal(occupation.status, 201);
    assert.equal(occupation.data.table_bar_id, TABLE_LIBRE);
    assert.equal(occupation.data.date_heure_depart, null);
    occupationId = occupation.data.occupation_table_id;

    const commande = await request(server.baseUrl, 'POST', '/api/commandes', {
      token,
      body: { occupation_table_id: occupationId },
    });
    assert.equal(commande.status, 201);
    assert.equal(commande.data.statut, 'OUVERTE');
    assert.equal(commande.data.occupation_table_id, occupationId);
    assert.equal(commande.data.montant_total, '0.00');
    assert.equal(commande.data.total_paye, '0.00');
    assert.equal(commande.data.reste_a_payer, '0.00');
    commandeId = commande.data.commande_id;
  });

  it('ajoute une ligne sans prix client et historise le tarif du format', async () => {
    const { status, data } = await request(
      server.baseUrl,
      'POST',
      `/api/commandes/${commandeId}/lignes`,
      {
        token,
        body: {
          format_consommation_id: FORMAT_BLONDE_25CL,
          quantite: 2,
        },
      },
    );

    assert.equal(status, 201);
    assert.equal(data.lignes.length, 1);
    const ligne = data.lignes[0];
    ligneId = ligne.ligne_commande_id;
    assert.equal(ligne.format_consommation_id, FORMAT_BLONDE_25CL);
    assert.equal(ligne.quantite, 2);
    assert.equal(ligne.prix_unitaire, PRIX_BLONDE_25CL);
    assert.equal(ligne.sous_total, '7.00');
    assert.equal(data.montant_total, '7.00');
    assert.equal(data.reste_a_payer, '7.00');
    assert.equal(data.statut, 'OUVERTE');
  });

  it('refuse le surpaiement', async () => {
    const { status, data } = await request(
      server.baseUrl,
      'POST',
      `/api/commandes/${commandeId}/reglements`,
      {
        token,
        body: {
          mode_paiement_id: MODE_CARTE,
          montant: '8.00',
        },
      },
    );

    assert.equal(status, 409);
    assert.equal(data.message, 'Le règlement dépasse le reste à payer');
  });

  it('refuse la clôture tant que le paiement est incomplet', async () => {
    const { status, data } = await request(
      server.baseUrl,
      'PATCH',
      `/api/commandes/${commandeId}`,
      {
        token,
        body: { action: 'CLOTURER' },
      },
    );

    assert.equal(status, 409);
    assert.equal(data.message, 'La commande n’est pas entièrement payée');
  });

  it('accepte un paiement exact puis la clôture', async () => {
    const paid = await request(
      server.baseUrl,
      'POST',
      `/api/commandes/${commandeId}/reglements`,
      {
        token,
        body: {
          mode_paiement_id: MODE_CARTE,
          montant: '7.00',
        },
      },
    );
    assert.equal(paid.status, 201);
    assert.equal(paid.data.total_paye, '7.00');
    assert.equal(paid.data.reste_a_payer, '0.00');
    assert.equal(paid.data.montant_total, '7.00');
    assert.equal(paid.data.statut, 'OUVERTE');
    assert.equal(paid.data.reglements.length, 1);
    assert.equal(paid.data.reglements[0].montant, '7.00');

    const closed = await request(
      server.baseUrl,
      'PATCH',
      `/api/commandes/${commandeId}`,
      {
        token,
        body: { action: 'CLOTURER' },
      },
    );
    assert.equal(closed.status, 200);
    assert.equal(closed.data.statut, 'CLOTUREE');
    assert.equal(closed.data.montant_total, '7.00');
    assert.equal(closed.data.reste_a_payer, '0.00');
  });

  it('refuse la modification d’une ligne après clôture', async () => {
    const { status, data } = await request(
      server.baseUrl,
      'PATCH',
      `/api/commandes/${commandeId}/lignes/${ligneId}`,
      {
        token,
        body: { quantite: 1 },
      },
    );

    assert.equal(status, 400);
    assert.equal(data.message, 'Cette commande ne peut plus être modifiée');
  });
});
