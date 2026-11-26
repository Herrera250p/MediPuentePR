const { crearApp } = require('../app');
const { crearPool } = require('../db');
const { crearModeloAdministradores } = require('../modelos/administradores.modelo');
const config = require('../config');

const pool = crearPool();
const app = crearApp(config, pool);

let inicializacion;

async function asegurarBaseDeDatos() {
  if (!inicializacion) {
    inicializacion = (async () => {
      await pool.query('SELECT 1');
      await crearModeloAdministradores(pool).asegurarInicial(config.adminInicial);
    })();
  }

  await inicializacion;
}

module.exports = async (req, res) => {
  await asegurarBaseDeDatos();
  return app(req, res);
};
