const express = require('express');
const { ah } = require('../middleware/sesion');
const { formatear } = require('../utils/formularios');

const ESTADOS = ['pendiente', 'aceptada', 'rechazada'];

function crearRutasRevision(pool, { recurso, tabla, idCol, fechaCol, revisorCol }) {
  const router = express.Router();

  router.get(`/${recurso}`, ah(async (req, res) => {
    const { estado } = req.query;
    if (estado !== undefined && !ESTADOS.includes(estado)) {
      return res.status(400).json({ error: `El estado debe ser: ${ESTADOS.join(', ')}` });
    }
    const filtro = estado ? 'WHERE t.estado = $1' : '';
    const { rows } = await pool.query(
      `SELECT t.*, u.nombre_usuario
         FROM ${tabla} t
         JOIN usuario u ON u.id_usuario = t.usuario_id
         ${filtro}
        ORDER BY t.${fechaCol} DESC, t.${idCol} DESC
        LIMIT 200`,
      estado ? [estado] : []
    );
    res.json(rows.map(formatear));
  }));

  router.get(`/${recurso}/:id`, ah(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT t.*, u.nombre_usuario, u.contacto
         FROM ${tabla} t
         JOIN usuario u ON u.id_usuario = t.usuario_id
        WHERE t.${idCol} = $1`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'No encontrada' });
    res.json(formatear(rows[0]));
  }));

  router.patch(`/${recurso}/:id/estado`, ah(async (req, res) => {
    const { estado } = req.body;
    if (!['aceptada', 'rechazada'].includes(estado)) {
      return res.status(400).json({ error: 'El estado debe ser "aceptada" o "rechazada"' });
    }
    const result = await pool.query(
      `UPDATE ${tabla}
          SET estado = $1, ${revisorCol} = $2, fecha_actualizacion = CURRENT_TIMESTAMP
        WHERE ${idCol} = $3 AND estado = 'pendiente'`,
      [estado, req.session.usuario.id, req.params.id]
    );
    if (result.rowCount === 0) {
      const { rows: existe } = await pool.query(`SELECT estado FROM ${tabla} WHERE ${idCol} = $1`, [req.params.id]);
      if (!existe.length) return res.status(404).json({ error: 'No encontrada' });
      return res.status(409).json({ error: `Ya fue ${existe[0].estado}; solo se pueden revisar las pendientes` });
    }
    res.json({ mensaje: estado === 'aceptada' ? 'Solicitud aprobada' : 'Solicitud rechazada', estado });
  }));

  return router;
}

module.exports = { crearRutasRevision };
