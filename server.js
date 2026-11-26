const { crearApp } = require('./app');
const { crearPool } = require('./db');
const { crearModeloAdministradores } = require('./modelos/administradores.modelo');
const config = require('./config');

const PUERTO = Number(process.env.PORT || 3000);
const pool = crearPool();
const app = crearApp(config, pool);

async function iniciar() {
  try {
    await pool.query('SELECT 1');
    const r = await crearModeloAdministradores(pool).asegurarInicial(config.adminInicial);
    app.listen(PUERTO, () => {
      console.log(`MediPuente en http://localhost:${PUERTO}`);
      console.log('Base de datos conectada');
      if (r === 'creado') console.log(`Administrador inicial creado: ${config.adminInicial.nombre} (${config.adminInicial.identificador})`);
      console.log(`Las sesiones se guardan en: ${config.almacen === 'memoria' ? 'la MEMORIA del servidor' : 'PostgreSQL (tabla user_sessions)'}`);
    });
  } catch (error) {
    console.error('No me pude conectar a Supabase PostgreSQL:', error.message);
    console.error('Revisa DATABASE_URL, que Supabase esté disponible y que hayas aplicado bd/medipuente.sql.');
    process.exit(1);
  }
}

if (require.main === module) {
  iniciar();
}

module.exports = { app, pool, iniciar };
