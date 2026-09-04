const express = require('express');

function createCategoriesConsommationRouter(
  categorieConsommationController,
  personnel = [],
) {
  const router = express.Router();

  router.get('/', categorieConsommationController.listActives);
  router.get('/gestion', ...personnel, categorieConsommationController.listAll);
  router.post('/', ...personnel, categorieConsommationController.create);
  router.patch('/:id', ...personnel, categorieConsommationController.update);

  return router;
}

module.exports = createCategoriesConsommationRouter;
