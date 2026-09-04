const AppError = require('../errors/AppError');

function parseRequiredId(value, label = 'Identifiant') {
  const parsed = Number.parseInt(value, 10);

  if (!Number.isInteger(parsed) || parsed < 1 || String(parsed) !== String(value).trim()) {
    throw new AppError(`${label} invalide`, 400);
  }

  return parsed;
}

function parseOptionalInteger(value, label) {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  const parsed = Number.parseInt(value, 10);

  if (!Number.isInteger(parsed) || String(parsed) !== String(value).trim()) {
    throw new AppError(`${label} invalide`, 400);
  }

  return parsed;
}

function parseOptionalBoolean(value, label) {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  if (value === true || value === 1 || value === '1' || value === 'true') {
    return true;
  }

  if (value === false || value === 0 || value === '0' || value === 'false') {
    return false;
  }

  throw new AppError(`${label} invalide`, 400);
}

function parseOptionalString(value) {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== 'string') {
    throw new AppError('Texte invalide', 400);
  }

  return value.trim();
}

module.exports = {
  parseRequiredId,
  parseOptionalInteger,
  parseOptionalBoolean,
  parseOptionalString,
};
