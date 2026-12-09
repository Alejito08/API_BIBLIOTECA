// tabla de las 33 rutas; decide qué función atiende cada URL y responde 404 o 405.

const { enviarJson } = require('./utils/respuestas');
const { ErrorHttp } = require('./utils/errores');

const categorias = require('./controladores/categorias');
const autores = require('./controladores/autores');
const libros = require('./controladores/libros');
const aprendices = require('./controladores/aprendices');
const prestamos = require('./controladores/prestamos');
const reportes = require('./controladores/reportes');

// Las 6 rutas CRUD de cada recurso
function crud(base, controlador) {
  return [
    ['GET', base, controlador.listar],
    ['GET', base + '/:id', controlador.obtener],
    ['POST', base, controlador.crear],
    ['PUT', base + '/:id', controlador.reemplazar],
    ['PATCH', base + '/:id', controlador.actualizar],
    ['DELETE', base + '/:id', controlador.eliminar]
  ];
}

async function raiz({ res }) {
  enviarJson(res, 200, {
    api: 'API REST de la biblioteca - SENA',
    recursos: [
      '/api/categorias', '/api/autores', '/api/libros', '/api/aprendices',
      '/api/prestamos', '/api/reportes/libros-mas-prestados', '/api/reportes/prestamos-vencidos'
    ]
  });
}

// Tabla de rutas: [método, ruta, manejador]
const definiciones = [
  ['GET', '/', raiz],
  ...crud('/api/categorias', categorias),
  ...crud('/api/autores', autores),
  ...crud('/api/libros', libros),
  ...crud('/api/aprendices', aprendices),
  ...crud('/api/prestamos', prestamos),
  ['GET', '/api/aprendices/:id/prestamos', aprendices.historial],
  ['GET', '/api/reportes/libros-mas-prestados', reportes.librosMasPrestados],
  ['GET', '/api/reportes/libros-masprestados', reportes.librosMasPrestados], // alias, ver notas
  ['GET', '/api/reportes/prestamos-vencidos', reportes.prestamosVencidos]
];

// Convierte '/api/libros/:id' en una expresión regular (los :param solo aceptan dígitos)
const rutas = definiciones.map(([metodo, patron, manejador]) => {
  const nombres = [];
  const fuente = patron.replace(/:([a-z]+)/g, (_, nombre) => {
    nombres.push(nombre);
    return '(\\d+)';
  });
  return { metodo, regex: new RegExp('^' + fuente + '$'), nombres, manejador };
});

async function manejarPeticion(req, res) {
  const url = new URL(req.url, 'http://localhost');
  let camino = url.pathname;
  if (camino.length > 1 && camino.endsWith('/')) camino = camino.slice(0, -1);

  // ¿Alguna ruta coincide con el camino?
  const coinciden = rutas.filter((ruta) => ruta.regex.test(camino));
  if (coinciden.length === 0) {
    throw new ErrorHttp(404, 'La ruta ' + camino + ' no existe');
  }

  // ¿Alguna admite este método? Si no -> 405
  const ruta = coinciden.find((r) => r.metodo === req.method);
  if (!ruta) {
    res.setHeader('Allow', coinciden.map((r) => r.metodo).join(', '));
    throw new ErrorHttp(405, 'El método ' + req.method + ' no está permitido en ' + camino);
  }

  const resultado = ruta.regex.exec(camino);
  const params = {};
  ruta.nombres.forEach((nombre, i) => {
    params[nombre] = Number(resultado[i + 1]);
  });
  const consulta = Object.fromEntries(url.searchParams);

  await ruta.manejador({ req, res, params, consulta });
}

module.exports = { manejarPeticion };