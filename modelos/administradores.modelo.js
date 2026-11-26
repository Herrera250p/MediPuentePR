const bcrypt = require('bcryptjs');

function crearModeloAdministradores(pool) {
 
  async function verificar(nombre, identificador, contrasena) {
    if (typeof nombre !== 'string' || typeof identificador !== 'string' || typeof contrasena !== 'string') return null;
    const { rows: filas } = await pool.query(
      'SELECT id_admin, nombre, contrasena FROM administrador WHERE lower(identificador) = lower($1) AND lower(nombre) = lower($2) LIMIT 1',
      [identificador, nombre]
    );
    const fila = filas[0];
    if (!fila || !(await bcrypt.compare(contrasena, fila.contrasena))) return null;
    return { id: fila.id_admin, rol: 'administrador', nombre: fila.nombre };
  }

  async function verificarPorIdentificador(identificador, contrasena) {
    if (typeof identificador !== 'string' || typeof contrasena !== 'string') return null;
    const { rows: filas } = await pool.query('SELECT id_admin, nombre, contrasena FROM administrador WHERE lower(identificador) = lower($1) LIMIT 1', [identificador]);
    const fila = filas[0];
    if (!fila || !(await bcrypt.compare(contrasena, fila.contrasena))) return null;
    return { id: fila.id_admin, rol: 'administrador', nombre: fila.nombre };
  }

  
  async function crear({ nombre, identificador, contrasena }) {
    const hash = await bcrypt.hash(contrasena, 10);
    const result = await pool.query(
      'INSERT INTO administrador (nombre, contrasena, identificador) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
      [nombre, hash, identificador]
    );
    return result.rowCount ? 'creado' : 'existe';
  }

  
  async function asegurarInicial(adminInicial) {
    if (!adminInicial) return 'sin-configurar';
    return crear(adminInicial);
  }

  return { verificar, verificarPorIdentificador, crear, asegurarInicial };
}

module.exports = { crearModeloAdministradores };
