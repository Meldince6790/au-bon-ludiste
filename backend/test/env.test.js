const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { ConfigError, validateEnv } = require('../src/config/env');

function validEnv(overrides = {}) {
  return {
    JWT_SECRET: 'ci-only-not-a-real-secret',
    DB_HOST: '127.0.0.1',
    DB_PORT: '3306',
    DB_USER: 'ci_ludiste',
    DB_PASSWORD: 'unused-in-assertions',
    DB_NAME: 'au_bon_ludiste_test',
    MONGODB_URI: 'mongodb://127.0.0.1:27017/au_bon_ludiste',
    FRONTEND_ORIGIN: 'http://localhost:5173',
    NODE_ENV: 'test',
    ...overrides,
  };
}

describe('validation de configuration', { concurrency: false }, () => {
  it('accepte une configuration complète', () => {
    assert.doesNotThrow(() => validateEnv(validEnv()));
  });

  it('signale les noms manquants sans exposer de valeur', () => {
    const secret = 'super-secret-value-must-not-leak';
    assert.throws(
      () =>
        validateEnv(
          validEnv({
            JWT_SECRET: secret,
            DB_HOST: '',
            DB_USER: '   ',
          }),
        ),
      (error) => {
        assert.ok(error instanceof ConfigError);
        assert.match(error.message, /DB_HOST/);
        assert.match(error.message, /DB_USER/);
        assert.equal(error.message.includes(secret), false);
        assert.equal(error.message.includes('ci_ludiste'), false);
        return true;
      },
    );
  });

  it('refuse NODE_ENV et FRONTEND_ORIGIN manifestement invalides', () => {
    const origin = 'http://evil.example/secret-path';
    assert.throws(
      () =>
        validateEnv(
          validEnv({
            NODE_ENV: 'staging',
            FRONTEND_ORIGIN: 'not-an-origin',
          }),
        ),
      (error) => {
        assert.ok(error instanceof ConfigError);
        assert.match(error.message, /NODE_ENV/);
        assert.match(error.message, /FRONTEND_ORIGIN/);
        assert.equal(error.message.includes(origin), false);
        assert.equal(error.message.includes('not-an-origin'), false);
        return true;
      },
    );
  });

  it('accepte NODE_ENV absent et un mot de passe vide', () => {
    const env = validEnv();
    delete env.NODE_ENV;
    env.DB_PASSWORD = '';
    assert.doesNotThrow(() => validateEnv(env));
  });
});
