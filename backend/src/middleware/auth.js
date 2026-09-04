const AppError = require('../errors/AppError');
const jwt = require('jsonwebtoken');
const Utilisateur = require('../models/Utilisateur');

function createAuthenticate(utilisateurRepository, jwtService) {
  return async function authenticate(req, _res, next) {
    try {
      const header = req.headers.authorization;
      if (!header) {
        throw new AppError('Authentification requise', 401);
      }

      const [scheme, token] = header.split(' ');
      if (scheme !== 'Bearer' || !token) {
        throw new AppError('Authentification requise', 401);
      }

      let payload;
      try {
        payload = jwtService.verify(token);
      } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
          throw new AppError('Token expiré', 401);
        }
        throw new AppError('Token invalide', 401);
      }

      const utilisateurId = Number.parseInt(payload.sub, 10);
      if (!Number.isInteger(utilisateurId) || utilisateurId < 1) {
        throw new AppError('Token invalide', 401);
      }

      const row = await utilisateurRepository.findById(utilisateurId);
      if (!row || !Number(row.actif)) {
        throw new AppError('Authentification requise', 401);
      }

      req.user = new Utilisateur(row);
      next();
    } catch (error) {
      next(error);
    }
  };
}

function authorizeRoles(...roles) {
  return function authorize(req, _res, next) {
    if (!req.user) {
      next(new AppError('Authentification requise', 401));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new AppError('Accès refusé', 403));
      return;
    }
    next();
  };
}

module.exports = {
  createAuthenticate,
  authorizeRoles,
};
