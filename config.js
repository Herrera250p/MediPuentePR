const adminInitial = {
  nombre: (process.env.ADMIN_INITIAL_NAME || '').trim(),
  identificador: (process.env.ADMIN_INITIAL_ID || '').trim(),
  contrasena: process.env.ADMIN_INITIAL_PASSWORD || ''
};
const adminInitialValues = Object.values(adminInitial);

if (adminInitialValues.some(Boolean) && adminInitialValues.some((value) => !value)) {
  throw new Error('Configura ADMIN_INITIAL_NAME, ADMIN_INITIAL_ID y ADMIN_INITIAL_PASSWORD juntos.');
}
if (adminInitial.nombre.length > 100 || adminInitial.identificador.length > 20 ||
    (adminInitial.contrasena && (adminInitial.contrasena.length < 8 || adminInitial.contrasena.length > 12))) {
  throw new Error('Las credenciales iniciales deben cumplir los límites de nombre, identificador y contraseña.');
}

module.exports = {
  almacen: 'postgres',

  maxAgeMs: 8 * 60 * 60 * 1000,

  rolling: false,

  httpOnly: true,

  sameSite: 'lax',

  secure: process.env.NODE_ENV === 'production',

  regenerarAlEntrar: true,

  adminInicial: adminInitialValues.every(Boolean) ? adminInitial : null
};
