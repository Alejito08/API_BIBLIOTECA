// arranca la API, prueba la conexión, registra cada petición

const http = require('node:http');
const path = require('node:path');

// 1. Cargar variables de entorno ANTES de crear el pool (Node 20.12+)
try {
  process.loadEnvFile(path.join(__dirname, '..', '.env'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  console.warn('No se encontró el archivo .env: se usarán valores por defecto.');
}

const pool = require('./config/db');
const { manejarPeticion } = require('./enrutador');
const { enviarError } = require('./utils/respuestas');
const { traducirError } = require('./utils/errores');

const PORT = Number(process.env.PORT) || 3000;

// S4 y S5: catch central; el detalle de los errores inesperados solo va a la consola
function manejarError(error, res) {
  const { status, mensaje } = traducirError(error);
  if (status === 500) console.error(error);
  if (res.headersSent) {
    res.end();
    return;
  }
  enviarError(res, status, mensaje);
}

const servidor = http.createServer(async (req, res) => {
  const inicio = Date.now();

  // S3: registro de cada petición
  res.on('finish', () => {
    const ruta = req.url.split('?')[0];
    console.log(`${req.method} ${ruta} -> ${res.statusCode} (${Date.now() - inicio} ms)`);
  });

  try {
    await manejarPeticion(req, res);
  } catch (error) {
    manejarError(error, res);
  }
});

servidor.on('error', (error) => {
  console.error('No se pudo iniciar el servidor:', error.message);
  process.exit(1);
});

// Ningún error puede tumbar el servidor
process.on('uncaughtException', (error) => console.error('Excepción no capturada:', error));
process.on('unhandledRejection', (motivo) => console.error('Promesa rechazada:', motivo));

// S6: apagado ordenado con Ctrl + C o SIGTERM
let cerrando = false;
function apagar(senal) {
  if (cerrando) return;
  cerrando = true;
  console.log(`\nSeñal ${senal} recibida. Cerrando servidor...`);
  servidor.close(async () => {
    await pool.end();
    console.log('Servidor y pool cerrados.');
    process.exit(0);
  });
  servidor.closeIdleConnections();
}
process.on('SIGINT', () => apagar('SIGINT'));
process.on('SIGTERM', () => apagar('SIGTERM'));

// S2: probar la conexión antes de escuchar peticiones
async function iniciar() {
  try {
    await pool.query('SELECT 1');
  } catch (error) {
    const detalle =
      error.code || (error.errors && error.errors[0] && error.errors[0].code) || error.message;
    console.error('No se pudo conectar a MySQL. Verifique que esté encendido y que los datos del .env sean correctos.');
    console.error('Detalle:', detalle);
    process.exit(1);
  }

  servidor.listen(PORT, () => {
    console.log(`API de la biblioteca escuchando en http://localhost:${PORT}`);
  });
}

iniciar();