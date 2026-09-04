const AppError = require('../errors/AppError');
const { parseDate } = require('../utils/parseParams');
const { moneyJson, moneyToCents, centsToMoney } = require('../utils/money');
const {
  addDays,
  parseLocalDateTime,
  toDateString,
  durationMinutes,
  buildAvailableOpeningIntervals,
  clipOccupationToAvailable,
} = require('../utils/statistiqueOccupation');

class StatistiqueService {
  constructor(statistiqueRepository, snapshotRepository, clock) {
    this.statistiqueRepository = statistiqueRepository;
    this.snapshotRepository = snapshotRepository;
    this.clock = clock;
  }

  async getStatistiques(payload) {
    const period = this.#parsePeriod(payload);
    const [revenus, parCategorie, reservations, occupations, horaires, fermetures, tables] =
      await Promise.all([
        this.statistiqueRepository.sumChiffreAffaires(
          period.periodStart,
          period.periodEnd,
        ),
        this.statistiqueRepository.chiffreAffairesParCategorie(
          period.periodStart,
          period.periodEnd,
        ),
        this.statistiqueRepository.countReservationsByStatut(
          period.dateDebut,
          period.dateFin,
        ),
        this.statistiqueRepository.findOccupationsIntersecting(
          period.periodStart,
          period.periodEnd,
        ),
        this.statistiqueRepository.findHoraires(),
        this.statistiqueRepository.findFermetures(),
        this.statistiqueRepository.findTables(),
      ]);

    const chiffreAffaires = moneyJson(revenus.chiffre_affaires);
    const nombreCommandes = Number(revenus.nombre_commandes) || 0;
    const nombreReservations = reservations.reduce(
      (total, row) => total + Number(row.nombre),
      0,
    );
    const parStatut = Object.fromEntries(
      reservations.map((row) => [row.statut, Number(row.nombre)]),
    );

    return {
      periode: {
        date_debut: period.dateDebut,
        date_fin: period.dateFin,
      },
      chiffre_affaires: chiffreAffaires,
      chiffre_affaires_par_categorie: parCategorie.map((row) => ({
        categorie_id: Number(row.categorie_id),
        libelle: row.libelle,
        chiffre_affaires: moneyJson(row.chiffre_affaires),
      })),
      nombre_reservations: nombreReservations,
      taux_occupation: this.#tauxOccupation(
        period,
        occupations,
        horaires,
        fermetures,
        tables,
      ),
      taux_annulation: formatPercent(parStatut.ANNULEE || 0, nombreReservations),
      taux_no_show: formatPercent(parStatut.NON_HONOREE || 0, nombreReservations),
      panier_moyen:
        nombreCommandes === 0
          ? '0.00'
          : centsToMoney(
              Math.round(moneyToCents(chiffreAffaires) / nombreCommandes),
            ),
    };
  }

  async createSnapshot(payload) {
    const statistiques = await this.getStatistiques(payload);
    const document = await this.snapshotRepository.insert({
      dateDebut: statistiques.periode.date_debut,
      dateFin: statistiques.periode.date_fin,
      generatedAt: this.clock.now(),
      chiffreAffaires: statistiques.chiffre_affaires,
      chiffreAffairesParCategorie: statistiques.chiffre_affaires_par_categorie.map(
        (ligne) => ({
          categorieId: ligne.categorie_id,
          libelle: ligne.libelle,
          chiffreAffaires: ligne.chiffre_affaires,
        }),
      ),
      nombreReservations: statistiques.nombre_reservations,
      tauxOccupation: statistiques.taux_occupation,
      tauxAnnulation: statistiques.taux_annulation,
      tauxNoShow: statistiques.taux_no_show,
      panierMoyen: statistiques.panier_moyen,
    });
    return mapSnapshot(document);
  }

  async listSnapshots() {
    const documents = await this.snapshotRepository.findAll();
    return documents.map(mapSnapshot);
  }

  async getSnapshot(snapshotId) {
    const document = await this.snapshotRepository.findById(snapshotId);
    return mapSnapshot(document);
  }

  #parsePeriod(payload) {
    const source = payload || {};
    const dateDebut = parseDate(source.dateDebut ?? source.date_debut, 'dateDebut');
    const dateFin = parseDate(source.dateFin ?? source.date_fin, 'dateFin');
    if (dateDebut > dateFin) {
      throw new AppError(
        'dateDebut doit être antérieure ou égale à dateFin',
        400,
      );
    }
    return {
      dateDebut,
      dateFin,
      periodStart: `${dateDebut} 00:00:00`,
      periodEnd: `${addDays(dateFin, 1)} 00:00:00`,
    };
  }

  #tauxOccupation(period, occupations, horaires, fermetures, tables) {
    const available = buildAvailableOpeningIntervals(
      period.dateDebut,
      period.dateFin,
      horaires,
      fermetures.map((row) => toDateString(row.date_fermeture)),
    );
    const capacite = tables.reduce(
      (total, table) => total + (Number(table.actif) ? Number(table.capacite) : 0),
      0,
    );
    const denominateur = available.reduce(
      (total, interval) => total + capacite * durationMinutes(interval.start, interval.end),
      0,
    );
    if (denominateur <= 0) {
      return '0.00';
    }

    const now = this.clock.now();
    const periodEndDate = parseLocalDateTime(period.periodEnd);
    const openBound = now < periodEndDate ? now : periodEndDate;

    let numerateur = 0;
    for (const occupation of occupations) {
      const arrivee = parseLocalDateTime(occupation.date_heure_arrivee);
      const actualEnd = occupation.date_heure_depart
        ? parseLocalDateTime(occupation.date_heure_depart)
        : openBound;
      if (actualEnd <= arrivee) {
        continue;
      }
      const slices = clipOccupationToAvailable(arrivee, actualEnd, available);
      const personnes = Number(occupation.nombre_personnes);
      for (const slice of slices) {
        numerateur += personnes * durationMinutes(slice.start, slice.end);
      }
    }

    return formatPercent(numerateur, denominateur);
  }
}

function formatPercent(numerator, denominator) {
  if (!denominator) {
    return '0.00';
  }
  const scaled = Math.round((numerator * 10000) / denominator);
  const whole = Math.trunc(scaled / 100);
  const decimals = String(Math.abs(scaled % 100)).padStart(2, '0');
  return `${whole}.${decimals}`;
}

function mapSnapshot(document) {
  return {
    snapshot_id: String(document._id),
    generated_at: document.generatedAt,
    periode: {
      date_debut: document.dateDebut,
      date_fin: document.dateFin,
    },
    chiffre_affaires: document.chiffreAffaires,
    chiffre_affaires_par_categorie: (document.chiffreAffairesParCategorie || []).map(
      (ligne) => ({
        categorie_id: ligne.categorieId,
        libelle: ligne.libelle,
        chiffre_affaires: ligne.chiffreAffaires,
      }),
    ),
    nombre_reservations: document.nombreReservations,
    taux_occupation: document.tauxOccupation,
    taux_annulation: document.tauxAnnulation,
    taux_no_show: document.tauxNoShow,
    panier_moyen: document.panierMoyen,
  };
}

module.exports = StatistiqueService;
