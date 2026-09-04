const UtilisateurRepository = require('../../src/repositories/UtilisateurRepository');
const UtilisateurService = require('../../src/services/UtilisateurService');
const { request } = require('./http');

const TEST_PASSWORD = 'TestPass12';

const TEST_ADMIN = {
  nom: 'Testadmin',
  prenom: 'Suite',
  email: 'test.admin@example.test',
};

const TEST_EMPLOYE = {
  nom: 'Testemploye',
  prenom: 'Suite',
  email: 'test.employe@example.test',
};

async function createTestPersonnel(pool) {
  const service = new UtilisateurService(new UtilisateurRepository(pool));
  const admin = await service.createAdministrateur({
    ...TEST_ADMIN,
    password: TEST_PASSWORD,
  });
  const employe = await service.create({
    ...TEST_EMPLOYE,
    password: TEST_PASSWORD,
  });
  return { admin, employe };
}

async function login(baseUrl, email) {
  const { status, data } = await request(baseUrl, 'POST', '/api/auth/login', {
    body: { email, password: TEST_PASSWORD },
  });
  if (status !== 200 || !data || typeof data.token !== 'string' || !data.token) {
    const error = new Error('Connexion de test refusée');
    error.status = status;
    throw error;
  }
  return data;
}

function authHeader(token) {
  return { token };
}

module.exports = {
  TEST_PASSWORD,
  TEST_ADMIN,
  TEST_EMPLOYE,
  createTestPersonnel,
  login,
  authHeader,
};
