const { parseRequiredId } = require('../utils/parseParams');

class HoraireHebdomadaireController {
  constructor(horaireHebdomadaireService) {
    this.horaireHebdomadaireService = horaireHebdomadaireService;
  }

  list = async (_req, res, next) => {
    try {
      const horaires = await this.horaireHebdomadaireService.list();
      res.json(horaires);
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const horaireId = parseRequiredId(
        req.params.id,
        'Identifiant de l’horaire',
      );
      const horaire = await this.horaireHebdomadaireService.update(
        horaireId,
        req.body || {},
      );
      res.json(horaire);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = HoraireHebdomadaireController;
