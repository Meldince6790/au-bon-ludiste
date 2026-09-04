const express = require('express');

function createHorairesRouter(horaireHebdomadaireController, personnel = []) {
  const router = express.Router();

  router.get('/', horaireHebdomadaireController.list);
  router.patch('/:id', ...personnel, horaireHebdomadaireController.update);

  return router;
}

module.exports = createHorairesRouter;
