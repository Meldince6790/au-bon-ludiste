class ConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ConfigError';
  }
}

const REQUIRED_NONEMPTY = [
  'JWT_SECRET',
  'DB_HOST',
  'DB_USER',
  'DB_NAME',
  'MONGODB_URI',
  'FRONTEND_ORIGIN',
];

const ALLOWED_NODE_ENV = new Set(['development', 'test', 'production']);

function isBlank(value) {
  return value === undefined || String(value).trim() === '';
}

function validateEnv(env = process.env) {
  const missing = [];
  const invalid = [];

  for (const name of REQUIRED_NONEMPTY) {
    if (isBlank(env[name])) {
      missing.push(name);
    }
  }

  if (env.DB_PASSWORD === undefined) {
    missing.push('DB_PASSWORD');
  }

  if (isBlank(env.DB_PORT)) {
    missing.push('DB_PORT');
  } else {
    const port = Number(env.DB_PORT);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      invalid.push('DB_PORT');
    }
  }

  if (env.NODE_ENV !== undefined && env.NODE_ENV !== '') {
    if (!ALLOWED_NODE_ENV.has(env.NODE_ENV)) {
      invalid.push('NODE_ENV');
    }
  }

  if (!isBlank(env.FRONTEND_ORIGIN) && !/^https?:\/\/.+/i.test(String(env.FRONTEND_ORIGIN).trim())) {
    invalid.push('FRONTEND_ORIGIN');
  }

  const parts = [];
  if (missing.length > 0) {
    parts.push(`variables manquantes : ${missing.join(', ')}`);
  }
  if (invalid.length > 0) {
    parts.push(`variables invalides : ${invalid.join(', ')}`);
  }

  if (parts.length > 0) {
    throw new ConfigError(`Configuration invalide (${parts.join(' ; ')})`);
  }
}

module.exports = {
  ConfigError,
  validateEnv,
  ALLOWED_NODE_ENV,
};
