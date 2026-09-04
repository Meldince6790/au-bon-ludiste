const express = require('express');

function createCategoriesConsommationRouter(categorieConsommationController) {
  const router = express.Router();

  router.get('/', categorieConsommationController.listActives);
  router.post('/', categorieConsommationController.create);
  router.patch('/:id', categorieConsommationController.update);

  return router;
}

module.exports = createCategoriesConsommationRouter;
