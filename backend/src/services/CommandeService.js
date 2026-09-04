const AppError = require('../errors/AppError');
const Commande = require('../models/Commande');
const LigneCommande = require('../models/LigneCommande');
const Reglement = require('../models/Reglement');
const { moneyCompare } = require('../utils/money');
const {
  formatDateTime,
  parseMontantPositif,
  parseOptionalDate,
  parseOptionalInteger,
  parseOptionalString,
} = require('../utils/parseParams');

const STATUTS = ['OUVERTE', 'CLOTUREE', 'ANNULEE'];

class CommandeService {
  constructor(
    commandeRepository,
    ligneCommandeRepository,
    reglementRepository,
    occupationTableRepository,
    formatConsommationRepository,
    modePaiementRepository,
    clock,
  ) {
    this.commandeRepository = commandeRepository;
    this.ligneCommandeRepository = ligneCommandeRepository;
    this.reglementRepository = reglementRepository;
    this.occupationTableRepository = occupationTableRepository;
    this.formatConsommationRepository = formatConsommationRepository;
    this.modePaiementRepository = modePaiementRepository;
    this.clock = clock;
  }

  async list(query) {
    const filters = this.#parseListFilters(query);
    const rows = await this.commandeRepository.findAll(filters);
    return rows.map((row) => new Commande(row).toListJson());
  }

  async getById(commandeId) {
    const row = await this.commandeRepository.findById(commandeId);
    if (!row) {
      throw new AppError('Commande introuvable', 404);
    }
    return this.#toDetail(row);
  }

  async create(payload) {
    const occupationId = this.#parseRequiredPositiveId(
      payload.occupation_table_id,
      'occupation_table_id',
    );

    return this.commandeRepository.withTransaction(async (connection) => {
      const occupation = await this.occupationTableRepository.findByIdForUpdate(
        occupationId,
        connection,
      );
      if (!occupation) {
        throw new AppError('Occupation introuvable', 404);
      }
      if (occupation.date_heure_depart) {
        throw new AppError(
          'Impossible d’ouvrir une commande sur une occupation fermée',
          400,
        );
      }

      const existing = await this.commandeRepository.findByOccupationId(
        occupationId,
        connection,
      );
      if (existing) {
        throw new AppError('Cette occupation a déjà une commande', 409);
      }

      const created = await this.commandeRepository.insert(
        {
          occupation_table_id: occupationId,
          date_heure_creation: formatDateTime(this.clock.now()),
        },
        connection,
      );
      return new Commande(created).toDetailJson();
    });
  }

  async update(commandeId, payload) {
    if (Object.prototype.hasOwnProperty.call(payload, 'montant_total')) {
      throw new AppError('Le montant total ne peut pas être modifié directement', 400);
    }
    if (Object.prototype.hasOwnProperty.call(payload, 'statut')) {
      throw new AppError('Le statut ne peut pas être modifié directement', 400);
    }

    const action = parseOptionalString(payload.action);
    if (action === 'CLOTURER') {
      return this.#cloturer(commandeId);
    }
    if (action === 'ANNULER') {
      return this.#annuler(commandeId);
    }
    throw new AppError('Opération non supportée', 400);
  }

  async addLigne(commandeId, payload) {
    if (Object.prototype.hasOwnProperty.call(payload, 'prix_unitaire')) {
      throw new AppError('Le prix unitaire est défini par le serveur', 400);
    }

    const formatId = this.#parseRequiredPositiveId(
      payload.format_consommation_id,
      'format_consommation_id',
    );
    const quantite = this.#parseQuantite(payload.quantite);

    return this.commandeRepository.withTransaction(async (connection) => {
      await this.#requireOuverte(commandeId, connection);
      await this.#assertFormatVendable(formatId, connection);

      const existing = await this.ligneCommandeRepository.findByCommandeAndFormat(
        commandeId,
        formatId,
        connection,
      );
      if (existing) {
        await this.ligneCommandeRepository.incrementQuantite(
          existing.ligne_commande_id,
          quantite,
          connection,
        );
      } else {
        await this.ligneCommandeRepository.insertFromFormat(
          commandeId,
          formatId,
          quantite,
          connection,
        );
      }

      await this.#recalcAndAssertCouverture(commandeId, connection);
      return this.#loadDetail(commandeId, connection);
    });
  }

  async updateLigne(commandeId, ligneId, payload) {
    if (
      Object.prototype.hasOwnProperty.call(payload, 'prix_unitaire') ||
      Object.prototype.hasOwnProperty.call(payload, 'format_consommation_id') ||
      Object.prototype.hasOwnProperty.call(payload, 'commande_id')
    ) {
      throw new AppError(
        'Seule la quantité d’une ligne peut être modifiée',
        400,
      );
    }

    const quantite = this.#parseQuantite(payload.quantite);

    return this.commandeRepository.withTransaction(async (connection) => {
      await this.#requireOuverte(commandeId, connection);
      const ligne = await this.#requireLigneOfCommande(
        commandeId,
        ligneId,
        connection,
      );
      await this.ligneCommandeRepository.updateQuantite(
        ligne.ligne_commande_id,
        quantite,
        connection,
      );
      await this.#recalcAndAssertCouverture(commandeId, connection);
      return this.#loadDetail(commandeId, connection);
    });
  }

  async deleteLigne(commandeId, ligneId) {
    return this.commandeRepository.withTransaction(async (connection) => {
      await this.#requireOuverte(commandeId, connection);
      const ligne = await this.#requireLigneOfCommande(
        commandeId,
        ligneId,
        connection,
      );
      await this.ligneCommandeRepository.delete(ligne.ligne_commande_id, connection);
      await this.#recalcAndAssertCouverture(commandeId, connection);
    });
  }

  async addReglement(commandeId, payload) {
    const modeId = this.#parseRequiredPositiveId(
      payload.mode_paiement_id,
      'mode_paiement_id',
    );
    const montant = parseMontantPositif(payload.montant, 'montant');

    return this.commandeRepository.withTransaction(async (connection) => {
      await this.#requireOuverte(commandeId, connection);

      const mode = await this.modePaiementRepository.findById(modeId, connection);
      if (!mode) {
        throw new AppError('Mode de paiement introuvable', 404);
      }
      if (!Number(mode.actif)) {
        throw new AppError('Ce mode de paiement n’est pas actif', 400);
      }

      const soldes = await this.commandeRepository.getSoldes(commandeId, connection);
      if (moneyCompare(soldes.montant_total, '0.00') <= 0) {
        throw new AppError('Impossible d’encaisser une commande à 0,00 €', 400);
      }
      if (moneyCompare(montant, soldes.reste_a_payer) > 0) {
        throw new AppError('Le règlement dépasse le reste à payer', 409);
      }

      await this.reglementRepository.insert(
        {
          commande_id: commandeId,
          mode_paiement_id: modeId,
          montant,
        },
        connection,
      );
      return this.#loadDetail(commandeId, connection);
    });
  }

  async #cloturer(commandeId) {
    return this.commandeRepository.withTransaction(async (connection) => {
      await this.#requireOuverte(commandeId, connection);
      const soldes = await this.commandeRepository.getSoldes(commandeId, connection);
      if (moneyCompare(soldes.montant_total, '0.00') <= 0) {
        throw new AppError('Impossible de clôturer une commande à 0,00 €', 400);
      }
      if (moneyCompare(soldes.reste_a_payer, '0.00') > 0) {
        throw new AppError('La commande n’est pas entièrement payée', 409);
      }
      if (moneyCompare(soldes.reste_a_payer, '0.00') < 0) {
        throw new AppError('La commande est surpayée', 409);
      }
      await this.commandeRepository.updateStatut(commandeId, 'CLOTUREE', connection);
      return this.#loadDetail(commandeId, connection);
    });
  }

  async #annuler(commandeId) {
    return this.commandeRepository.withTransaction(async (connection) => {
      await this.#requireOuverte(commandeId, connection);
      const nbReglements = await this.reglementRepository.countByCommandeId(
        commandeId,
        connection,
      );
      if (nbReglements > 0) {
        throw new AppError(
          'Impossible d’annuler une commande déjà partiellement encaissée',
          409,
        );
      }
      await this.commandeRepository.updateStatut(commandeId, 'ANNULEE', connection);
      return this.#loadDetail(commandeId, connection);
    });
  }

  async #requireOuverte(commandeId, connection) {
    const commande = await this.commandeRepository.findByIdForUpdate(
      commandeId,
      connection,
    );
    if (!commande) {
      throw new AppError('Commande introuvable', 404);
    }
    if (commande.statut !== 'OUVERTE') {
      throw new AppError('Cette commande ne peut plus être modifiée', 400);
    }
    return commande;
  }

  async #requireLigneOfCommande(commandeId, ligneId, connection) {
    const ligne = await this.ligneCommandeRepository.findById(ligneId, connection);
    if (!ligne || Number(ligne.commande_id) !== Number(commandeId)) {
      throw new AppError('Ligne de commande introuvable', 404);
    }
    return ligne;
  }

  async #assertFormatVendable(formatId, connection) {
    const format = await this.formatConsommationRepository.findWithDisponibilite(
      formatId,
      connection,
    );
    if (!format) {
      throw new AppError('Format introuvable', 404);
    }
    if (!Number(format.actif)) {
      throw new AppError('Ce format n’est pas vendable', 400);
    }
    if (!Number(format.consommation_disponible)) {
      throw new AppError('Cette consommation n’est pas disponible', 400);
    }
    if (!Number(format.categorie_actif)) {
      throw new AppError('La catégorie de cette consommation n’est pas active', 400);
    }
  }

  async #recalcAndAssertCouverture(commandeId, connection) {
    await this.commandeRepository.recalcMontantTotal(commandeId, connection);
    const soldes = await this.commandeRepository.getSoldes(commandeId, connection);
    if (moneyCompare(soldes.montant_total, soldes.total_paye) < 0) {
      throw new AppError(
        'Le montant de la commande ne peut pas descendre sous le total déjà réglé',
        409,
      );
    }
  }

  async #loadDetail(commandeId, executor) {
    const row = await this.commandeRepository.findById(commandeId, executor);
    return this.#toDetail(row, executor);
  }

  async #toDetail(row, executor = this.commandeRepository.database) {
    const lignes = await this.ligneCommandeRepository.findAllByCommandeId(
      row.commande_id,
      executor,
    );
    const reglements = await this.reglementRepository.findAllByCommandeId(
      row.commande_id,
      executor,
    );
    return new Commande(row, {
      lignes: lignes.map((ligne) => new LigneCommande(ligne).toJson()),
      reglements: reglements.map((reglement) => new Reglement(reglement).toJson()),
    }).toDetailJson();
  }

  #parseListFilters(query) {
    const filters = {
      statut: null,
      occupationId: this.#parseOptionalPositiveId(query.occupationId, 'occupationId'),
      date: parseOptionalDate(query.date, 'date'),
      dateDebut: parseOptionalDate(query.dateDebut, 'dateDebut'),
      dateFin: parseOptionalDate(query.dateFin, 'dateFin'),
    };

    if (query.statut !== undefined && query.statut !== null && query.statut !== '') {
      const statut = parseOptionalString(query.statut);
      if (!STATUTS.includes(statut)) {
        throw new AppError('statut invalide', 400);
      }
      filters.statut = statut;
    }

    if (filters.dateDebut && filters.dateFin && filters.dateDebut > filters.dateFin) {
      throw new AppError('dateDebut ne peut pas être postérieure à dateFin', 400);
    }

    return filters;
  }

  #parseRequiredPositiveId(value, label) {
    const parsed = this.#parseOptionalPositiveId(value, label);
    if (parsed === null) {
      throw new AppError(`${label} est obligatoire`, 400);
    }
    return parsed;
  }

  #parseOptionalPositiveId(value, label) {
    const parsed = parseOptionalInteger(value, label);
    if (parsed === null) {
      return null;
    }
    if (parsed < 1) {
      throw new AppError(`${label} invalide`, 400);
    }
    return parsed;
  }

  #parseQuantite(value) {
    const parsed = parseOptionalInteger(value, 'quantite');
    if (parsed === null) {
      throw new AppError('quantite est obligatoire', 400);
    }
    if (parsed < 1) {
      throw new AppError('quantite doit être supérieure ou égale à 1', 400);
    }
    return parsed;
  }
}

module.exports = CommandeService;
