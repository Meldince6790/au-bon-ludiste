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

function parsePrix(value, label = 'prix') {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  if (typeof value !== 'number' && typeof value !== 'string') {
    throw new AppError(`${label} doit être numérique`, 400);
  }

  const raw = typeof value === 'number' ? String(value) : value.trim();

  if (raw === '' || Number.isNaN(Number(raw))) {
    throw new AppError(`${label} doit être numérique`, 400);
  }

  if (Number(raw) < 0 || raw.startsWith('-')) {
    throw new AppError(`${label} ne peut pas être négatif`, 400);
  }

  if (!/^(?:0|[1-9]\d{0,5})(?:\.\d{1,2})?$/.test(raw)) {
    throw new AppError(`${label} invalide`, 400);
  }

  return Number(raw).toFixed(2);
}

function parseDate(value, label = 'date') {
  if (value === undefined || value === null || value === '') {
    throw new AppError(`${label} est obligatoire`, 400);
  }

  const raw = String(value).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    throw new AppError(`${label} invalide`, 400);
  }

  const [year, month, day] = raw.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    throw new AppError(`${label} invalide`, 400);
  }

  return raw;
}

function parseOptionalDate(value, label = 'date') {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  return parseDate(value, label);
}

function parseTime(value, label = 'heure') {
  if (value === undefined || value === null || value === '') {
    throw new AppError(`${label} est obligatoire`, 400);
  }

  const raw = String(value).trim();
  const match = raw.match(/^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/);
  if (!match) {
    throw new AppError(`${label} invalide`, 400);
  }

  return `${match[1]}:${match[2]}:${match[3] || '00'}`;
}

function parseOptionalTime(value, label = 'heure') {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  return parseTime(value, label);
}

function parseEmail(value) {
  const email = parseOptionalString(value);
  if (!email) {
    throw new AppError('L’email est obligatoire', 400);
  }
  if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError('email invalide', 400);
  }
  return email;
}

function parseOptionalDateTime(value, label = 'date_heure') {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  const raw = String(value).trim().replace('T', ' ');
  const match = raw.match(
    /^(\d{4}-\d{2}-\d{2})[ ]([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/,
  );
  if (!match) {
    throw new AppError(`${label} invalide`, 400);
  }

  parseDate(match[1], label);
  const seconds = match[4] || '00';
  return `${match[1]} ${match[2]}:${match[3]}:${seconds}`;
}

function formatDateTime(date) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function parseMontantPositif(value, label = 'montant') {
  if (value === undefined || value === null || value === '') {
    throw new AppError(`${label} est obligatoire`, 400);
  }

  const raw = typeof value === 'number' ? String(value) : String(value).trim();
  if (!/^(?:0|[1-9]\d{0,5})(?:\.\d{1,2})?$/.test(raw)) {
    throw new AppError(`${label} invalide`, 400);
  }

  const [euros, decimals = ''] = raw.split('.');
  const normalized = `${euros}.${decimals.padEnd(2, '0')}`;
  if (normalized === '0.00') {
    throw new AppError(`${label} doit être supérieur à 0`, 400);
  }

  return normalized;
}

function parseTelephone(value) {
  const telephone = parseOptionalString(value);
  if (!telephone) {
    throw new AppError('Le téléphone est obligatoire', 400);
  }
  if (telephone.length > 30) {
    throw new AppError('téléphone invalide', 400);
  }
  const digits = telephone.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15 || !/^\+?[0-9 .\-]+$/.test(telephone)) {
    throw new AppError('téléphone invalide', 400);
  }
  return telephone;
}

module.exports = {
  parseRequiredId,
  parseOptionalInteger,
  parseOptionalBoolean,
  parseOptionalString,
  parsePrix,
  parseDate,
  parseOptionalDate,
  parseTime,
  parseOptionalTime,
  parseEmail,
  parseTelephone,
  parseOptionalDateTime,
  formatDateTime,
  parseMontantPositif,
};
