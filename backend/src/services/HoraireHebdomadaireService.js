const AppError = require('../errors/AppError');
const HoraireHebdomadaire = require('../models/HoraireHebdomadaire');
const {
  parseOptionalBoolean,
  parseOptionalTime,
} = require('../utils/parseParams');

class HoraireHebdomadaireService {
  constructor(horaireHebdomadaireRepository) {
    this.horaireHebdomadaireRepository = horaireHebdomadaireRepository;
  }

  async list() {
    const rows = await this.horaireHebdomadaireRepository.findAll();
    return rows.map((row) => new HoraireHebdomadaire(row).toJson());
  }

  async getById(horaireId) {
    const row = await this.horaireHebdomadaireRepository.findById(horaireId);
    if (!row) {
      throw new AppError('Horaire introuvable', 404);
    }
    return new HoraireHebdomadaire(row);
  }

  async update(horaireId, payload) {
    const existing = await this.getById(horaireId);
    const fields = this.#parseUpdate(payload, existing);
    const row = await this.horaireHebdomadaireRepository.update(
      horaireId,
      fields,
    );
    return new HoraireHebdomadaire(row).toJson();
  }

  #parseUpdate(payload, existing) {
    let ferme = existing.ferme;

    if (Object.prototype.hasOwnProperty.call(payload, 'ferme')) {
      const parsed = parseOptionalBoolean(payload.ferme, 'ferme');
      if (parsed === undefined) {
        throw new AppError('ferme invalide', 400);
      }
      ferme = parsed;
    }

    if (ferme) {
      const hasHeureOuverture = this.#hasTimeValue(payload.heure_ouverture);
      const hasHeureFermeture = this.#hasTimeValue(payload.heure_fermeture);
      if (hasHeureOuverture || hasHeureFermeture) {
        throw new AppError(
          'Un jour fermé ne doit pas avoir d’heures d’ouverture ou de fermeture',
          400,
        );
      }
      return {
        ferme: true,
        heure_ouverture: null,
        heure_fermeture: null,
      };
    }

    const heure_ouverture = Object.prototype.hasOwnProperty.call(
      payload,
      'heure_ouverture',
    )
      ? parseOptionalTime(payload.heure_ouverture, 'heure_ouverture')
      : existing.heure_ouverture;
    const heure_fermeture = Object.prototype.hasOwnProperty.call(
      payload,
      'heure_fermeture',
    )
      ? parseOptionalTime(payload.heure_fermeture, 'heure_fermeture')
      : existing.heure_fermeture;

    if (!heure_ouverture || !heure_fermeture) {
      throw new AppError(
        'Un jour ouvert doit avoir une heure d’ouverture et une heure de fermeture',
        400,
      );
    }

    return {
      ferme: false,
      heure_ouverture,
      heure_fermeture,
    };
  }

  #hasTimeValue(value) {
    return value !== undefined && value !== null && value !== '';
  }
}

module.exports = HoraireHebdomadaireService;
