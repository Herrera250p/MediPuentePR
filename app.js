const path = require('path');
const express = require('express');
const cors = require('cors');
const session = require('express-session');
const PgSession = require('connect-pg-simple')(session);

const NOMBRE_COOKIE = 'connect.sid';

function crearApp(config, pool) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));

  const almacen = config.almacen === 'memoria'
    ? new session.MemoryStore()
    : new PgSession({
      pool,
      tableName: 'user_sessions',
      createTableIfMissing: false,
      pruneSessionInterval: 15 * 60
    });
  app.locals.almacen = almacen;

  const maxAgeMs = config.maxAgeMs || 1000 * 60 * 60 * 8;
  const httpOnly = config.httpOnly ?? true;
  const sameSite = config.sameSite || 'lax';
  const secure = config.secure || false;

  app.locals.config = { ...config, maxAgeMs, rolling: config.rolling ?? false };
  app.locals.borrarCookie = (res) => res.clearCookie(NOMBRE_COOKIE, { httpOnly, sameSite, secure });

  if (secure) app.set('trust proxy', 1);

  const sessionSecret = process.env.SESSION_SECRET;
  if ((!sessionSecret || sessionSecret.length < 32) && process.env.NODE_ENV === 'production') {
    throw new Error('Configura SESSION_SECRET con al menos 32 caracteres en producción.');
  }

  app.use(session({
    name: NOMBRE_COOKIE,
    store: almacen,
    secret: sessionSecret || 'solo-desarrollo-cambiar-en-produccion',
    resave: false,
    saveUninitialized: false,
    rolling: config.rolling ?? false,
    cookie: { maxAge: maxAgeMs, httpOnly, sameSite, secure }
  }));

  app.get('/api/health', async (req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ estado: 'ok', baseDeDatos: 'conectada' });
    } catch {
      res.status(500).json({ estado: 'error', baseDeDatos: 'sin conexión' });
    }
  });

  app.use('/api/auth', require('./rutas/auth').crearRutas(pool));
  app.get('/api/catalogo-padecimientos', async (req, res, next) => {
    try {
      const { rows: filas } = await pool.query(
        'SELECT nombre FROM catalogo_padecimiento ORDER BY nombre ASC'
      );
      res.json({ padecimientos: filas.map((fila) => fila.nombre) });
    } catch (error) {
      next(error);
    }
  });
  app.use('/api/plantillas', require('./rutas/plantillas').crearRutas(pool));
  app.use('/api/usuario', require('./rutas/usuario').crearRutas(pool));
  app.use('/api/clinica', require('./rutas/clinica').crearRutas(pool));
  app.use('/api/admin', require('./rutas/admin').crearRutas(pool));

  app.use(express.static(path.join(__dirname, 'public')));

  app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido' });
    }
    console.error(err);
    res.status(500).json({ error: 'Error interno del servidor' });
  });

  return app;
}

module.exports = { crearApp, NOMBRE_COOKIE };
