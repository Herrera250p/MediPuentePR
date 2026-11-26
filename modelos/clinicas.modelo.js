const bcrypt = require('bcryptjs');

function crearModeloClinicas(pool) {
  async function verificar(nombreClinica, contrasena) {
    if (typeof nombreClinica !== 'string' || typeof contrasena !== 'string') return null;
    const { rows: filas } = await pool.query(
      'SELECT id_clinica, nombre_clinica, contrasena FROM clinica WHERE lower(nombre_clinica) = lower($1) LIMIT 1',
      [nombreClinica]
    );
    const fila = filas[0];
    if (!fila || !(await bcrypt.compare(contrasena, fila.contrasena))) return null;
    return { id: fila.id_clinica, rol: 'clinica', nombre: fila.nombre_clinica };
  }

  async function verificarPorIdentificador(identificador, contrasena) {
    if (typeof identificador !== 'string' || typeof contrasena !== 'string') return null;
    const { rows: filas } = await pool.query('SELECT id_clinica, nombre_clinica, contrasena FROM clinica WHERE lower(nombre_clinica) = lower($1) OR lower(clues) = lower($2) LIMIT 1', [identificador, identificador]);
    const fila = filas[0];
    if (!fila || !(await bcrypt.compare(contrasena, fila.contrasena))) return null;
    return { id: fila.id_clinica, rol: 'clinica', nombre: fila.nombre_clinica };
  }

  
  async function registrar({ nombre, direccion, clues, contrasena }) {
    const { rows: existe } = await pool.query(
      'SELECT 1 FROM clinica WHERE lower(nombre_clinica) = lower($1) OR lower(clues) = lower($2)', [nombre, clues]
    );
    if (existe.length) return 'existe';
    const hash = await bcrypt.hash(contrasena, 10);
    await pool.query(
      'INSERT INTO clinica (nombre_clinica, direccion, clues, contrasena) VALUES ($1, $2, $3, $4)',
      [nombre, direccion, clues, hash]
    );
    return 'creada';
  }

  return { verificar, verificarPorIdentificador, registrar };
}

module.exports = { crearModeloClinicas };
