class AuthController {
  constructor(authService) {
    this.authService = authService;
  }

  login = async (req, res, next) => {
    try {
      const result = await this.authService.login(req.body || {});
      res.json(result);
    } catch (error) {
      next(error);
    }
  };

  me = async (req, res, next) => {
    try {
      const utilisateur = await this.authService.me(req.user.utilisateur_id);
      res.json(utilisateur);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = AuthController;
