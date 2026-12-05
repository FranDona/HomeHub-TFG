function isAuthenticated(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }

  return res.status(401).json({
    ok: false,
    message: 'No autenticado. Debes iniciar sesión para acceder.'
  });
}

module.exports = { isAuthenticated };