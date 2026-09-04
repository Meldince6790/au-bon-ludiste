const AppError = require('../errors/AppError');

function rethrowMysql(error) {
  if (error instanceof AppError) {
    throw error;
  }

  if (error.code === 'ER_DUP_ENTRY') {
    throw new AppError('Cette ressource existe déjà', 409);
  }

  if (
    error.code === 'ER_NO_REFERENCED_ROW_2' ||
    error.code === 'ER_NO_REFERENCED_ROW'
  ) {
    throw new AppError('Référence invalide', 400);
  }

  if (error.errno === 4025 || error.errno === 3819) {
    throw new AppError('Données incohérentes avec les contraintes', 400);
  }

  throw error;
}

module.exports = { rethrowMysql };
