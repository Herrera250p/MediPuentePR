Nombres del equipo 
Anguiano Morales Karla Adriana
Cruz Garfias Fatima
Franco Martinez Francisco Guadalupe
Herrera Martinez Erick






API REST y página web de **MediPuente – Enlace de medicamentos**. Tres roles: **usuario**, **clínica** y **administrador**.

Usa PostgreSQL de Supabase para datos y sesiones (`express-session` + `connect-pg-simple`).

## 1. Requisitos
- Node.js 18 o superior
- Un proyecto Supabase con PostgreSQL

## 2. Puesta en marcha
1. Abre la carpeta `medipuente` en VS Code y, en la terminal:
   ```bash
   npm install
   ```
2. Copia `.env.example` como `.env` y configura:
   - `DATABASE_URL`: cadena **Transaction pooler** de Supabase, desde **Connect**.
   - `SESSION_SECRET`: cadena aleatoria larga.
   - `ADMIN_INITIAL_NAME`, `ADMIN_INITIAL_ID` y `ADMIN_INITIAL_PASSWORD`: credenciales para crear el primer administrador.
3. Aplica el esquema PostgreSQL. Elige **una** forma:
   - Pega `bd/medipuente.sql` en **Supabase → SQL Editor** y ejecútalo.
   - Con la conexión configurada, ejecuta `npm run bd`.
4. Inicia el servidor:
   ```bash
   npm start          # o: npm run dev
   ```
   ```text
   MediPuente en http://localhost:3000
   Base de datos conectada
   Las sesiones se guardan en: PostgreSQL (tabla user_sessions)
   ```
5. Abre http://localhost:3000

## 3. Administrador inicial
El primer administrador se crea al iniciar el servidor si configuraste las tres variables `ADMIN_INITIAL_NAME`, `ADMIN_INITIAL_ID` y `ADMIN_INITIAL_PASSWORD`. La contraseña debe tener entre 8 y 12 caracteres y guardarse como variable de entorno, nunca en el código. Para agregar más administradores: `POST /api/admin/administradores`.

## 4. Logotipo
El logotipo está en `public/img/logo.png` (se usa en la página de inicio, en el inicio de sesión y en la barra superior) y el ícono de la pestaña en `public/img/favicon.png`. Para cambiarlo, reemplaza esos archivos.

## 5. Cómo funciona la sesión
- Al iniciar sesión el servidor guarda quién eres (`id`, `rol`, `nombre`) en la tabla `user_sessions` y manda al navegador solo una cookie firmada `connect.sid` (`HttpOnly`, `SameSite=Lax`). **Ya no hay token en el navegador.**
- `requiereSesion` responde **401** si no hay sesión o ya venció; `requiereRol('clinica')` responde **403** si la persona no tiene ese rol.
- Al iniciar sesión se cambia el id de la sesión (`regenerarAlEntrar`), contra la fijación de sesión; al cerrar sesión (`POST /api/auth/logout`) se destruye en el servidor, así una cookie copiada deja de servir.
- Las opciones (duración, `rolling`, `httpOnly`, `sameSite`, `secure`, dónde se guarda) están en `config.js`. En un servidor con HTTPS usa `NODE_ENV=production` para que la cookie viaje solo por HTTPS.

## 6. Endpoints

### Autenticación (públicos)
| Método | Ruta | Body |
|---|---|---|
| POST | `/api/auth/registro/usuario` | `nombre_usuario`, `contrasena`, `contacto` (opcional) |
| POST | `/api/auth/registro/clinica` | `nombre_clinica`, `direccion`, `clues` (11 caracteres), `contrasena` |
| POST | `/api/auth/login` | `identificador`, `contrasena` (detecta el rol automáticamente) |
| GET | `/api/auth/sesion` | quién tiene la sesión abierta (requiere sesión) |
| POST | `/api/auth/logout` | cierra la sesión |

Las demás rutas (plantillas, usuario, clínica y administrador) funcionan igual que antes, pero ahora se autentican con la cookie de sesión en lugar del encabezado `Authorization`.

| Quién | Rutas |
|---|---|
| Cualquiera con sesión | `GET /api/plantillas/solicitud` · `/donacion` |
| Administrador | `PUT /api/plantillas/:tipo`, `/api/admin/solicitudes`, `/api/admin/donaciones` (+ `/:id`, `PATCH /:id/estado`), `POST /api/admin/administradores` |
| Usuario | `/api/usuario/solicitudes`, `/api/usuario/donaciones` |
| Clínica | `/api/clinica/solicitudes` (+ `PATCH /:id/estado`), `/api/clinica/usuarios` |

Estados: `pendiente` → `aceptada` / `rechazada`.

## 7. Estructura
```
server.js                 Arranque: comprueba PostgreSQL y crea al administrador inicial
app.js                    crearApp(config, pool): sesión, rutas y errores
config.js                 Opciones de sesión y credenciales iniciales por entorno
db.js                     Pool de conexiones PostgreSQL (.env)
modelos/                  Consultas: usuarios, clinicas, administradores
middleware/sesion.js      requiereSesion (401) y requiereRol (403)
rutas/                    auth, usuario, clinica, admin, plantillas, revision
utils/formularios.js      Validación de formularios dinámicos
bd/medipuente.sql         Esquema PostgreSQL, sesiones y datos iniciales
bd/crear-bd.js            Aplica el esquema de forma idempotente (npm run bd)
pruebas/probar.js         npm run probar (usa la base medipuente_pruebas)
public/                   La página web (HTML, CSS y JavaScript)
```

## 8. Despliegue en Vercel
### Supabase
1. Crea un proyecto nuevo en Supabase.
2. En Supabase abre **Connect**, usa **Transaction pooler** y copia el URI PostgreSQL con la contraseña real.
3. Ejecuta el contenido de `bd/medipuente.sql` en **SQL Editor** para crear las tablas.

### GitHub y Vercel
1. Guarda el proyecto en un repositorio público o privado de GitHub; `.env` no debe subirse (ya está excluido por `.gitignore`).
2. En Vercel selecciona **Add New → Project** y importa el repositorio.
3. Configura **Root Directory** como la carpeta `medipuente` si el repositorio contiene más proyectos.
4. En **Environment Variables** agrega:
   - `DATABASE_URL`: URI del Transaction pooler de Supabase.
   - `SESSION_SECRET`: una cadena aleatoria de al menos 32 caracteres.
   - `NODE_ENV`: `production`.
   - `ADMIN_INITIAL_NAME`, `ADMIN_INITIAL_ID` y `ADMIN_INITIAL_PASSWORD`: opcionales, pero deben configurarse juntos la primera vez.
5. Despliega con **Deploy**.
6. Comprueba `https://TU-DOMINIO.vercel.app/api/health`.

El proyecto incluye `api/index.js` y `vercel.json` para ejecutar Express como función serverless. Vercel no necesita el puerto ni el comando `npm start`; usa las variables anteriores en cada entorno (Production, Preview y Development).

## 9. Seguridad incluida
- Contraseñas cifradas con bcrypt (nunca se guardan ni se devuelven en texto plano).
- Cookie de sesión `HttpOnly` + `SameSite`, expiración decidida por el servidor y regeneración del id al entrar.
- Control de acceso por rol (401/403): cada persona solo ve lo suyo y solo el administrador define formularios.
- Consultas con parámetros (protección contra inyección SQL).


## Clínicas precargadas para registro (CDMX)
El registro de clínicas permite elegir únicamente entre 5 unidades IMSS y 5 ISSSTE con CLUES del catálogo de establecimientos de salud. La unidad seleccionada rellena automáticamente nombre, CLUES y dirección. El registro no acepta claves inventadas.

## Formularios de MediPuente
Se mantienen únicamente solicitud y donación. Se añadieron preguntas breves sobre presentación/concentración, cantidad y urgencia o condiciones del empaque/almacenamiento.
