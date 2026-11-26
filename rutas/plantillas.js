const express = require('express');
const { requiereSesion, requiereRol, ah } = require('../middleware/sesion');
const { TIPOS, obtenerPlantilla, validarDefinicionCampos } = require('../utils/formularios');

function crearRutas(pool) {
  const router = express.Router();
  router.use(requiereSesion);

  function validarTipo(req, res, next) {
    if (!TIPOS.includes(req.params.tipo)) {
      return res.status(400).json({ error: `El tipo debe ser: ${TIPOS.join(' o ')}` });
    }
    next();
  }

  router.get('/:tipo', validarTipo, ah(async (req, res) => {
    const campos = await obtenerPlantilla(pool, req.params.tipo);
    res.json({ tipo: req.params.tipo, campos });
  }));

  router.put('/:tipo', requiereRol('administrador'), validarTipo, ah(async (req, res) => {
    const { tipo } = req.params;
    const { campos } = req.body;

    const errores = validarDefinicionCampos(tipo, campos);
    if (errores.length) return res.status(400).json({ error: 'Formulario no válido', detalles: errores });

    const limpios = campos.map((c) => ({
      nombre: c.nombre,
      etiqueta: c.etiqueta.trim(),
      tipo: c.tipo,
      requerido: c.requerido === true
    }));

    await pool.query(
      `INSERT INTO plantilla_formulario (tipo, campos, administrador_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (tipo) DO UPDATE
       SET campos = EXCLUDED.campos,
           administrador_id = EXCLUDED.administrador_id,
           fecha_actualizacion = CURRENT_TIMESTAMP`,
      [tipo, JSON.stringify(limpios), req.session.usuario.id]
    );
    res.json({ mensaje: 'El formulario se guardó correctamente', tipo, campos: limpios });
  }));

  return router;
}

module.exports = { crearRutas };

