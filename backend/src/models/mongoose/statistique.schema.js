const mongoose = require('mongoose');

/**
 * Historique d'un calcul statistique demandé par un administrateur.
 * Les valeurs sont calculées en temps réel depuis MariaDB puis copiées ici.
 * MongoDB n'est pas la source de vérité des réservations, commandes ou règlements.
 */
const chiffreAffairesCategorieSchema = new mongoose.Schema(
  {
    categorieConsommationId: { type: Number, required: true },
    libelle: { type: String, required: true, trim: true },
    montant: { type: Number, required: true },
  },
  { _id: false },
);

const statistiqueSchema = new mongoose.Schema(
  {
    dateGeneration: { type: Date, required: true, default: Date.now },
    periode: {
      debut: { type: Date, required: true },
      fin: { type: Date, required: true },
    },
    chiffreAffairesTotal: { type: Number, required: true },
    chiffreAffairesParCategorie: {
      type: [chiffreAffairesCategorieSchema],
      default: [],
    },
    nombreReservations: { type: Number, required: true },
    tauxRemplissage: { type: Number, default: null },
    tauxAnnulation: { type: Number, required: true },
    tauxNonPresentation: { type: Number, required: true },
    panierMoyen: { type: Number, required: true },
  },
  {
    collection: 'statistiques',
    versionKey: false,
  },
);

const Statistique =
  mongoose.models.Statistique || mongoose.model('Statistique', statistiqueSchema);

module.exports = {
  statistiqueSchema,
  Statistique,
};
