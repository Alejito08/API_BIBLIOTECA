// validaciones y filtros de libros.

const modelo = require('../modelos/libros');
const { enviarJson, enviarSinContenido } = require('../utils/respuestas');
const { leerCuerpo } = require('../utils/cuerpo');
const {
  OBL, OPC, validar, enteroDeConsulta, booleanoDeConsulta
} = require('../utils/validaciones');
const { ErrorHttp } = require('../utils/errores');

// ejemplares_disponibles NO está en el esquema: si llega en el cuerpo -> 400 (RN02)
const esquema = {
  isbn: {
    tipo: 'texto', patron: /^[0-9-]{10,20}$/,
    mensaje: 'El isbn solo admite dígitos y guiones (entre 10 y 20 caracteres)', metodos: OBL
  },
  titulo: { tipo: 'texto', max: 150, metodos: OBL },
  anio_publicacion: { tipo: 'entero', min: 1450, max: 2100, nulo: true, metodos: OPC },
  ejemplares_total: { tipo: 'entero', min: 1, max: 1000000, metodos: OBL },
  categoria_id: { tipo: 'entero', min: 1, metodos: OBL },
  autor_id: { tipo: 'entero', min: 1, metodos: OBL }
};

async function buscarOError404(id) {
  const libro = await modelo.obtener(id);
  if (!libro) throw new ErrorHttp(404, 'No existe un libro con id ' + id);
  return libro;
}

// RF06: ?categoria= ?autor= ?disponibles= ?buscar=
async function listar({ res, consulta }) {
  const filtros = {
    categoria: enteroDeConsulta(consulta, 'categoria'),
    autor: enteroDeConsulta(consulta, 'autor'),
    disponibles: booleanoDeConsulta(consulta, 'disponibles'),
    buscar: consulta.buscar === undefined ? undefined : consulta.buscar.trim()
  };
  enviarJson(res, 200, await modelo.listar(filtros));
}

async function obtener({ res, params }) {
  enviarJson(res, 200, await buscarOError404(params.id));
}

async function crear({ req, res }) {
  const datos = validar(await leerCuerpo(req), esquema, 'POST');
  const id = await modelo.crear({ anio_publicacion: null, ...datos });
  enviarJson(res, 201, await modelo.obtener(id));
}

async function reemplazar({ req, res, params }) {
  const cuerpo = await leerCuerpo(req);
  await buscarOError404(params.id);
  const datos = validar(cuerpo, esquema, 'PUT');
  const existe = await modelo.modificar(params.id, { anio_publicacion: null, ...datos });
  if (!existe) throw new ErrorHttp(404, 'No existe un libro con id ' + params.id);
  enviarJson(res, 200, await modelo.obtener(params.id));
}

async function actualizar({ req, res, params }) {
  const cuerpo = await leerCuerpo(req);
  await buscarOError404(params.id);
  const datos = validar(cuerpo, esquema, 'PATCH');
  const existe = await modelo.modificar(params.id, datos);
  if (!existe) throw new ErrorHttp(404, 'No existe un libro con id ' + params.id);
  enviarJson(res, 200, await modelo.obtener(params.id));
}

// Si el libro tiene préstamos, la FK RESTRICT lanza un error que se traduce a 409
async function eliminar({ res, params }) {
  const filas = await modelo.eliminar(params.id);
  if (filas === 0) throw new ErrorHttp(404, 'No existe un libro con id ' + params.id);
  enviarSinContenido(res);
}

module.exports = { listar, obtener, crear, reemplazar, actualizar, eliminar };