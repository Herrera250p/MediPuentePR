
const { Pool, types } = require('pg');
require('dotenv').config();

types.setTypeParser(1082, (value) => value);
types.setTypeParser(1114, (value) => value);

function crearPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('Falta DATABASE_URL; configura la conexión PostgreSQL de Supabase.');
  }
  return new Pool({
    connectionString,
    max: Number(process.env.DB_POOL_SIZE || 5),
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 10000
  });
}

module.exports = { crearPool };
