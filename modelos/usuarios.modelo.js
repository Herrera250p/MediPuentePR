
const bcrypt = require('bcryptjs');

function crearModeloUsuarios(pool) {
  async function verificar(nombreUsuario, contrasena) {
    if (typeof nombreUsuario !== 'string' || typeof contrasena !== 'string') return null;
    const { rows: filas } = await pool.query(
      'SELECT id_usuario, nombre_usuario, contrasena FROM usuario WHERE lower(nombre_usuario) = lower($1) LIMIT 1',
      [nombreUsuario]
    );
    const fila = filas[0];
    if (!fila || !(await bcrypt.compare(contrasena, fila.contrasena))) return null;
    return { id: fila.id_usuario, rol: 'usuario', nombre: fila.nombre_usuario };
  }


  async function registrar({ nombre, contacto, contrasena }) {
    const { rows: existe } = await pool.query('SELECT 1 FROM usuario WHERE lower(nombre_usuario) = lower($1)', [nombre]);
    if (existe.length) return 'existe';
    const hash = await bcrypt.hash(contrasena, 10);
    await pool.query(
      'INSERT INTO usuario (nombre_usuario, contrasena, contacto) VALUES ($1, $2, $3)',
      [nombre, hash, contacto]
    );
    return 'creado';
  }

  return { verificar, registrar };
}

module.exports = { crearModeloUsuarios };
