const express = require('express');

function createHorairesRouter(horaireHebdomadaireController) {
  const router = express.Router();

  router.get('/', horaireHebdomadaireController.list);
  router.patch('/:id', horaireHebdomadaireController.update);

  return router;
}

module.exports = createHorairesRouter;
