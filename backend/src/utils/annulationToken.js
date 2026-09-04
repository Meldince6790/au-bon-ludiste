const crypto = require('crypto');

function generateAnnulationToken() {
  return crypto.randomBytes(32).toString('hex');
}

function hashAnnulationToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

module.exports = {
  generateAnnulationToken,
  hashAnnulationToken,
};
