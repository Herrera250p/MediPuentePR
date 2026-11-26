const express = require('express');
const { requiereSesion, requiereRol, ah } = require('../middleware/sesion');
const { procesarFormulario, formatear } = require('../utils/formularios');

function crearRutas(pool) {
  const router = express.Router();
  router.use(requiereSesion, requiereRol('usuario'));

  const jsonOExtra = (extra) => (Object.keys(extra).length ? JSON.stringify(extra) : null);

  router.post('/solicitudes', ah(async (req, res) => {
    const { errores, columnas, extra } = await procesarFormulario(pool, 'solicitud', req.body);
    if (errores.length) return res.status(400).json({ error: 'Solicitud no válida', detalles: errores });

    const { rows } = await pool.query(
      `INSERT INTO solicitud_medicamento (usuario_id, medicamento, padecimiento, datos_extra)
       VALUES ($1, $2, $3, $4)
       RETURNING id_solicitud`,
      [req.session.usuario.id, columnas.medicamento, columnas.padecimiento ?? null, jsonOExtra(extra)]
    );
    res.status(201).json({ mensaje: 'Solicitud exitosa', id_solicitud: rows[0].id_solicitud });
  }));

  router.get('/solicitudes', ah(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT id_solicitud, medicamento, estado, fecha_solicitud
         FROM solicitud_medicamento
        WHERE usuario_id = $1
        ORDER BY fecha_solicitud DESC, id_solicitud DESC`,
      [req.session.usuario.id]
    );
    res.json(rows);
  }));

  router.get('/solicitudes/:id', ah(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT id_solicitud, medicamento, padecimiento, datos_extra, estado,
              fecha_solicitud, fecha_actualizacion
         FROM solicitud_medicamento
        WHERE id_solicitud = $1 AND usuario_id = $2`,
      [req.params.id, req.session.usuario.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Solicitud no encontrada' });
    res.json(formatear(rows[0]));
  }));

  router.post('/donaciones', ah(async (req, res) => {
    const { errores, columnas, extra } = await procesarFormulario(pool, 'donacion', req.body);
    if (errores.length) return res.status(400).json({ error: 'Donación no válida', detalles: errores });

    const { rows } = await pool.query(
      `INSERT INTO donacion_medicamento
         (usuario_id, medicamento, fecha_caducidad, cantidad, datos_extra)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id_donacion`,
      [req.session.usuario.id, columnas.medicamento, columnas.fecha_caducidad, columnas.cantidad ?? 1, jsonOExtra(extra)]
    );
    res.status(201).json({ mensaje: 'Solicitud de donación exitosa', id_donacion: rows[0].id_donacion });
  }));

  router.get('/donaciones', ah(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT id_donacion, medicamento, fecha_caducidad, cantidad, estado, fecha_donacion
         FROM donacion_medicamento
        WHERE usuario_id = $1
        ORDER BY fecha_donacion DESC, id_donacion DESC`,
      [req.session.usuario.id]
    );
    res.json(rows);
  }));

  router.get('/donaciones/:id', ah(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT id_donacion, medicamento, fecha_caducidad, cantidad, datos_extra, estado,
              fecha_donacion, fecha_actualizacion
         FROM donacion_medicamento
        WHERE id_donacion = $1 AND usuario_id = $2`,
      [req.params.id, req.session.usuario.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Donación no encontrada' });
    res.json(formatear(rows[0]));
  }));

  return router;
}

module.exports = { crearRutas };

