const AppError = require('../errors/AppError');
const Utilisateur = require('../models/Utilisateur');
const {
  hashPassword,
  parsePassword,
  parsePersonnelEmail,
} = require('./AuthService');
const {
  parseOptionalBoolean,
  parseOptionalString,
} = require('../utils/parseParams');

class UtilisateurService {
  constructor(utilisateurRepository) {
    this.utilisateurRepository = utilisateurRepository;
  }

  async list() {
    const rows = await this.utilisateurRepository.findAll();
    return rows.map((row) => new Utilisateur(row).toJson());
  }

  async getById(utilisateurId) {
    const row = await this.utilisateurRepository.findById(utilisateurId);
    if (!row) {
      throw new AppError('Utilisateur introuvable', 404);
    }
    return new Utilisateur(row).toJson();
  }

  async create(payload) {
    if (Object.prototype.hasOwnProperty.call(payload, 'role')) {
      throw new AppError('Le rôle ne peut pas être défini via cette API', 400);
    }
    if (Object.prototype.hasOwnProperty.call(payload, 'actif')) {
      throw new AppError('Le statut actif ne peut pas être défini à la création', 400);
    }

    const nom = this.#parseNom(payload.nom, 'nom');
    const prenom = this.#parseNom(payload.prenom, 'prenom');
    const email = parsePersonnelEmail(payload.email);
    const password = parsePassword(payload.password);
    const password_hash = await hashPassword(password);

    const row = await this.utilisateurRepository.insert({
      nom,
      prenom,
      email,
      password_hash,
    });
    return new Utilisateur(row).toJson();
  }

  async createAdministrateur(payload) {
    if (Object.prototype.hasOwnProperty.call(payload, 'role')) {
      throw new AppError('Le rôle ne peut pas être défini via cette API', 400);
    }
    if (Object.prototype.hasOwnProperty.call(payload, 'actif')) {
      throw new AppError('Le statut actif ne peut pas être défini à la création', 400);
    }

    const nom = this.#parseNom(payload.nom, 'nom');
    const prenom = this.#parseNom(payload.prenom, 'prenom');
    const email = parsePersonnelEmail(payload.email);
    const password = parsePassword(payload.password);

    const existing = await this.utilisateurRepository.findByEmailForAuth(email);
    if (existing) {
      throw new AppError('Cet email est déjà utilisé', 409);
    }

    const password_hash = await hashPassword(password);
    const row = await this.utilisateurRepository.insertAdministrateur({
      nom,
      prenom,
      email,
      password_hash,
    });
    return new Utilisateur(row).toJson();
  }

  async update(utilisateurId, payload) {
    await this.getById(utilisateurId);

    if (Object.prototype.hasOwnProperty.call(payload, 'role')) {
      throw new AppError('Le rôle ne peut pas être modifié', 400);
    }

    const fields = {};
    if (Object.prototype.hasOwnProperty.call(payload, 'nom')) {
      fields.nom = this.#parseNom(payload.nom, 'nom');
    }
    if (Object.prototype.hasOwnProperty.call(payload, 'prenom')) {
      fields.prenom = this.#parseNom(payload.prenom, 'prenom');
    }
    if (Object.prototype.hasOwnProperty.call(payload, 'email')) {
      fields.email = parsePersonnelEmail(payload.email);
    }
    if (Object.prototype.hasOwnProperty.call(payload, 'actif')) {
      const actif = parseOptionalBoolean(payload.actif, 'actif');
      if (actif === undefined) {
        throw new AppError('actif invalide', 400);
      }
      fields.actif = actif;
    }
    if (Object.prototype.hasOwnProperty.call(payload, 'password')) {
      fields.password_hash = await hashPassword(parsePassword(payload.password));
    }

    const row = await this.utilisateurRepository.update(utilisateurId, fields);
    return new Utilisateur(row).toJson();
  }

  #parseNom(value, label) {
    const nom = parseOptionalString(value);
    if (!nom) {
      throw new AppError(`Le ${label} est obligatoire`, 400);
    }
    if (nom.length > 100) {
      throw new AppError(`Le ${label} est trop long`, 400);
    }
    return nom;
  }
}

module.exports = UtilisateurService;
