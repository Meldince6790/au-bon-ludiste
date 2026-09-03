function errorHandler(err, _req, res, _next) {
  const statusCode = Number(err.statusCode) || 500;
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction) {
    console.error('Erreur serveur');
  } else {
    console.error(err.message);
  }

  res.status(statusCode).json({
    message:
      isProduction && statusCode >= 500
        ? 'Erreur interne du serveur'
        : err.message || 'Erreur interne du serveur',
  });
}

module.exports = errorHandler;
