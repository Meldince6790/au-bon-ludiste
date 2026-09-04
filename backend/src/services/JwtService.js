const jwt = require('jsonwebtoken');

class JwtService {
  constructor(secret, expiresIn) {
    if (!secret || !String(secret).trim()) {
      throw new Error(
        'JWT_SECRET est obligatoire. Définissez-le dans les variables d’environnement.',
      );
    }
    this.secret = secret;
    this.expiresIn = expiresIn || '8h';
  }

  sign(payload) {
    return jwt.sign(payload, this.secret, { expiresIn: this.expiresIn });
  }

  verify(token) {
    return jwt.verify(token, this.secret);
  }
}

module.exports = JwtService;
