const express = require('express');

function createAuthRouter(authController, authenticate, { loginLimiter } = {}) {
  const router = express.Router();
  const loginGuards = loginLimiter ? [loginLimiter] : [];

  router.post('/login', ...loginGuards, authController.login);
  router.get('/me', authenticate, authController.me);

  return router;
}

module.exports = createAuthRouter;
