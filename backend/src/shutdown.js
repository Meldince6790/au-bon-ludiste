const SHUTDOWN_TIMEOUT_MS = 10_000;

function createShutdownHandler({
  server,
  closeMariaDb,
  closeMongo,
  exit = (code) => process.exit(code),
  logger = console,
  timeoutMs = SHUTDOWN_TIMEOUT_MS,
} = {}) {
  let closing = false;

  return function shutdown(signal) {
    if (closing) {
      return Promise.resolve();
    }
    closing = true;

    logger.error(`Arrêt demandé (${signal})`);

    const timeout = setTimeout(() => {
      logger.error('Arrêt forcé : délai dépassé');
      exit(1);
    }, timeoutMs);
    if (typeof timeout.unref === 'function') {
      timeout.unref();
    }

    return (async () => {
      let failed = false;

      if (server && typeof server.close === 'function') {
        try {
          await new Promise((resolve, reject) => {
            server.close((error) => (error ? reject(error) : resolve()));
          });
        } catch {
          failed = true;
          logger.error('Fermeture HTTP impossible');
        }
      }

      if (typeof closeMariaDb === 'function') {
        try {
          await closeMariaDb();
        } catch {
          failed = true;
          logger.error('Fermeture MariaDB impossible');
        }
      }

      if (typeof closeMongo === 'function') {
        try {
          await closeMongo();
        } catch {
          failed = true;
          logger.error('Fermeture MongoDB impossible');
        }
      }

      clearTimeout(timeout);
      exit(failed ? 1 : 0);
    })();
  };
}

module.exports = {
  SHUTDOWN_TIMEOUT_MS,
  createShutdownHandler,
};
