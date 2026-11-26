
const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);


function vencida(sesion, config) {
  const desde = config.rolling ? sesion.ultimoUso : sesion.creada;
  return !desde || Date.now() - desde > config.maxAgeMs;
}


function requiereSesion(req, res, next) {
  if (!req.session || !req.session.usuario) {
    return res.status(401).json({ error: 'Debes iniciar sesión' });
  }
  const { config, borrarCookie } = req.app.locals;
  if (vencida(req.session, config)) {
    return req.session.destroy((error) => {
      if (error) return next(error);
      borrarCookie(res);
      return res.status(401).json({ error: 'Tu sesión expiró; vuelve a iniciar sesión' });
    });
  }
  req.session.ultimoUso = Date.now();
  return next();
}


function requiereRol(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.session.usuario.rol)) {
      return res.status(403).json({ error: 'No tienes permiso para realizar esta acción' });
    }
    return next();
  };
}

module.exports = { ah, vencida, requiereSesion, requiereRol };
