const fs = require('fs');
const path = require('path');
const { crearPool } = require('../db');

async function aplicarEsquema() {
  const pool = crearPool();
  try {
    const esquema = fs.readFileSync(path.join(__dirname, 'medipuente.sql'), 'utf8');
    await pool.query(esquema);
  } finally {
    await pool.end();
  }
  return 'Esquema PostgreSQL aplicado';
}

module.exports = { aplicarEsquema };

if (require.main === module) {
  aplicarEsquema()
    .then((mensaje) => console.log(mensaje))
    .catch((error) => {
      console.error('No se pudo aplicar el esquema:', error.message);
      console.error('Revisa DATABASE_URL y que el proyecto de Supabase permita la conexión.');
      process.exit(1);
    });
}
