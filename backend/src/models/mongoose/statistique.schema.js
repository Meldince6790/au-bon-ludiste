const mongoose = require('mongoose');

/**
 * Snapshot d’un calcul statistique demandé par un administrateur.
 * Les valeurs sont calculées en temps réel depuis MariaDB puis copiées ici.
 * MongoDB n’est pas la source de vérité.
 * Montants et taux : chaînes à 2 décimales, cohérentes avec l’API Commandes.
 */
const chiffreAffairesCategorieSchema = new mongoose.Schema(
  {
    categorieId: { type: Number, required: true },
    libelle: { type: String, required: true, trim: true },
    chiffreAffaires: { type: String, required: true },
  },
  { _id: false },
);

const statistiqueSchema = new mongoose.Schema(
  {
    dateDebut: { type: String, required: true },
    dateFin: { type: String, required: true },
    generatedAt: { type: Date, required: true, default: Date.now },
    chiffreAffaires: { type: String, required: true },
    chiffreAffairesParCategorie: {
      type: [chiffreAffairesCategorieSchema],
      default: [],
    },
    nombreReservations: { type: Number, required: true },
    tauxOccupation: { type: String, required: true },
    tauxAnnulation: { type: String, required: true },
    tauxNoShow: { type: String, required: true },
    panierMoyen: { type: String, required: true },
  },
  {
    collection: 'statistiques',
    versionKey: false,
  },
);

delete mongoose.models.Statistique;
const Statistique = mongoose.model('Statistique', statistiqueSchema);

module.exports = {
  statistiqueSchema,
  Statistique,
};
