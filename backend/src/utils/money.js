function moneyJson(value) {
  if (value === null || value === undefined || value === '') {
    return '0.00';
  }

  const raw = String(value).trim();
  const negative = raw.startsWith('-');
  const unsigned = negative ? raw.slice(1) : raw;
  const [euros, decimals = ''] = unsigned.split('.');
  const normalized = `${euros || '0'}.${decimals.padEnd(2, '0').slice(0, 2)}`;
  return negative && normalized !== '0.00' ? `-${normalized}` : normalized;
}

function moneyToCents(value) {
  const normalized = moneyJson(value);
  const negative = normalized.startsWith('-');
  const unsigned = negative ? normalized.slice(1) : normalized;
  const [euros, decimals] = unsigned.split('.');
  const cents = Number.parseInt(euros, 10) * 100 + Number.parseInt(decimals, 10);
  return negative ? -cents : cents;
}

function moneyCompare(left, right) {
  return moneyToCents(left) - moneyToCents(right);
}

function centsToMoney(cents) {
  const negative = cents < 0;
  const absolute = Math.abs(cents);
  const euros = Math.trunc(absolute / 100);
  const decimals = String(absolute % 100).padStart(2, '0');
  return `${negative ? '-' : ''}${euros}.${decimals}`;
}

module.exports = {
  moneyJson,
  moneyToCents,
  moneyCompare,
  centsToMoney,
};
