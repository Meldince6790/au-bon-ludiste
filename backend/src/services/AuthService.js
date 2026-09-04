const bcrypt = require('bcrypt');
const AppError = require('../errors/AppError');
const Utilisateur = require('../models/Utilisateur');
const { parseEmail, parseOptionalString } = require('../utils/parseParams');

const BCRYPT_ROUNDS = 12;
const LOGIN_ERROR = 'Identifiants invalides';

class AuthService {
  constructor(utilisateurRepository, jwtService) {
    this.utilisateurRepository = utilisateurRepository;
    this.jwtService = jwtService;
  }

  async login(payload) {
    const email = parsePersonnelEmail(payload.email);
    const password = parseOptionalString(payload.password);
    if (!password) {
      throw new AppError('Le mot de passe est obligatoire', 400);
    }

    const row = await this.utilisateurRepository.findByEmailForAuth(email);
    if (!row) {
      throw new AppError(LOGIN_ERROR, 401);
    }

    const valid = await bcrypt.compare(password, row.password_hash);
    if (!valid || !Number(row.actif)) {
      throw new AppError(LOGIN_ERROR, 401);
    }

    const utilisateur = new Utilisateur(row);
    const token = this.jwtService.sign({
      sub: String(utilisateur.utilisateur_id),
      role: utilisateur.role,
    });

    return {
      token,
      utilisateur: utilisateur.toPublicSessionJson(),
    };
  }

  async me(utilisateurId) {
    const row = await this.utilisateurRepository.findById(utilisateurId);
    if (!row || !Number(row.actif)) {
      throw new AppError('Authentification requise', 401);
    }
    return new Utilisateur(row).toJson();
  }
}

function parsePersonnelEmail(value) {
  return parseEmail(value).toLowerCase();
}

function parsePassword(value) {
  const password = parseOptionalString(value);
  if (!password) {
    throw new AppError('Le mot de passe est obligatoire', 400);
  }
  if (password.length < 8) {
    throw new AppError('Le mot de passe doit contenir au moins 8 caractères', 400);
  }
  return password;
}

async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

module.exports = AuthService;
module.exports.parsePersonnelEmail = parsePersonnelEmail;
module.exports.parsePassword = parsePassword;
module.exports.hashPassword = hashPassword;
module.exports.BCRYPT_ROUNDS = BCRYPT_ROUNDS;
