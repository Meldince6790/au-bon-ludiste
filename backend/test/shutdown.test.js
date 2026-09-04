const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createShutdownHandler } = require('../src/shutdown');

describe('arrêt propre', { concurrency: false }, () => {
  it('ferme HTTP, MariaDB et Mongo une seule fois', async () => {
    const calls = [];
    const logs = [];
    let exitCode;

    const server = {
      close(callback) {
        calls.push('http');
        callback();
      },
    };

    const shutdown = createShutdownHandler({
      server,
      closeMariaDb: async () => {
        calls.push('mariadb');
      },
      closeMongo: async () => {
        calls.push('mongo');
      },
      exit: (code) => {
        exitCode = code;
      },
      logger: {
        error: (message) => logs.push(message),
      },
    });

    await shutdown('SIGTERM');
    await shutdown('SIGINT');

    assert.deepEqual(calls, ['http', 'mariadb', 'mongo']);
    assert.equal(exitCode, 0);
    assert.match(logs[0], /SIGTERM/);
  });

  it('termine en erreur sans rester bloqué si une fermeture échoue', async () => {
    const logs = [];
    let exitCode;

    const shutdown = createShutdownHandler({
      server: {
        close(callback) {
          callback(new Error('http fail'));
        },
      },
      closeMariaDb: async () => {},
      closeMongo: async () => {},
      exit: (code) => {
        exitCode = code;
      },
      logger: {
        error: (message) => logs.push(message),
      },
    });

    await shutdown('SIGTERM');

    assert.equal(exitCode, 1);
    assert.equal(logs.some((line) => line.includes('Fermeture HTTP impossible')), true);
    assert.equal(logs.join(' ').includes('http fail'), false);
  });
});
