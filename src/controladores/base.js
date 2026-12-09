// genera las 6 operaciones CRUD que comparten categorías, autores y aprendices.

const { enviarJson, enviarSinContenido } = require('../utils/respuestas');
const { leerCuerpo } = require('../utils/cuerpo');
const { validar } = require('../utils/validaciones');
const { ErrorHttp } = require('../utils/errores');

function crearControlador({ entidad, modelo, esquema, valoresPorDefecto = {} }) {
  async function buscarOError404(id) {
    const registro = await modelo.obtener(id);
    if (!registro) {
      throw new ErrorHttp(404, 'No existe ' + entidad + ' con id ' + id);
    }
    return registro;
  }

  async function listar({ res }) {
    enviarJson(res, 200, await modelo.listar());
  }

  async function obtener({ res, params }) {
    enviarJson(res, 200, await buscarOError404(params.id));
  }

  async function crear({ req, res }) {
    const datos = validar(await leerCuerpo(req), esquema, 'POST');
    const id = await modelo.crear({ ...valoresPorDefecto, ...datos });
    enviarJson(res, 201, await modelo.obtener(id));
  }

  // PUT: reemplaza todo; los opcionales no enviados quedan en NULL
  async function reemplazar({ req, res, params }) {
    const cuerpo = await leerCuerpo(req);
    await buscarOError404(params.id);
    const datos = validar(cuerpo, esquema, 'PUT');
    await modelo.reemplazar(params.id, { ...valoresPorDefecto, ...datos });
    enviarJson(res, 200, await modelo.obtener(params.id));
  }

  // PATCH: solo cambia los campos enviados
  async function actualizar({ req, res, params }) {
    const cuerpo = await leerCuerpo(req);
    await buscarOError404(params.id);
    const datos = validar(cuerpo, esquema, 'PATCH');
    await modelo.actualizar(params.id, datos);
    enviarJson(res, 200, await modelo.obtener(params.id));
  }

  // Si tiene dependencias, MySQL lanza ER_ROW_IS_REFERENCED_2 y se traduce a 409
  async function eliminar({ res, params }) {
    const filas = await modelo.eliminar(params.id);
    if (filas === 0) {
      throw new ErrorHttp(404, 'No existe ' + entidad + ' con id ' + params.id);
    }
    enviarSinContenido(res);
  }

  return { buscarOError404, listar, obtener, crear, reemplazar, actualizar, eliminar };
}

module.exports = { crearControlador };