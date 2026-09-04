const rateLimit = require('express-rate-limit');

const GENERIC_429 = 'Trop de requêtes, réessayez plus tard.';

const DEFAULT_WINDOWS = {
  login: { windowMs: 15 * 60 * 1000, limit: 10 },
  reservations: { windowMs: 15 * 60 * 1000, limit: 10 },
  annulation: { windowMs: 15 * 60 * 1000, limit: 20 },
};

function createLimiter(options) {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: true,
    legacyHeaders: false,
    validate: {
      xForwardedForHeader: false,
    },
    handler: (_req, res) => {
      res.status(429).json({ message: GENERIC_429 });
    },
  });
}

function createRateLimiters(overrides = {}) {
  return {
    login: createLimiter({ ...DEFAULT_WINDOWS.login, ...overrides.login }),
    reservations: createLimiter({
      ...DEFAULT_WINDOWS.reservations,
      ...overrides.reservations,
    }),
    annulation: createLimiter({
      ...DEFAULT_WINDOWS.annulation,
      ...overrides.annulation,
    }),
  };
}

module.exports = {
  GENERIC_429,
  DEFAULT_WINDOWS,
  createRateLimiters,
};
