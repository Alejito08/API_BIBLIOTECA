// reglas de negocio de préstamos.

const modelo = require('../modelos/prestamos');
const { enviarJson, enviarSinContenido } = require('../utils/respuestas');
const { leerCuerpo } = require('../utils/cuerpo');
const { OPC, validar, enteroDeConsulta } = require('../utils/validaciones');
const { ErrorHttp } = require('../utils/errores');

const ESTADOS_FILTRO = ['activo', 'devuelto', 'vencido'];

// libro_id y aprendiz_id solo en POST; estado solo en PATCH y solo "devuelto" (RN05, RN07)
const esquema = {
  libro_id: { tipo: 'entero', min: 1, metodos: { POST: 'obl' } },
  aprendiz_id: { tipo: 'entero', min: 1, metodos: { POST: 'obl' } },
  fecha_limite: { tipo: 'fecha', metodos: { POST: 'opc', PUT: 'obl', PATCH: 'opc' } },
  observaciones: { tipo: 'texto', max: 255, nulo: true, metodos: OPC },
  estado: { tipo: 'texto', valores: ['devuelto'], metodos: { PATCH: 'opc' } }
};

async function buscarOError404(id) {
  const prestamo = await modelo.obtener(id);
  if (!prestamo) throw new ErrorHttp(404, 'No existe un préstamo con id ' + id);
  return prestamo;
}

// RF08: ?estado= ?aprendiz= ?libro=
async function listar({ res, consulta }) {
  const estado = consulta.estado;
  if (estado !== undefined && !ESTADOS_FILTRO.includes(estado)) {
    throw new ErrorHttp(400, 'El filtro estado solo admite: ' + ESTADOS_FILTRO.join(', '));
  }
  const filtros = {
    estado,
    aprendiz: enteroDeConsulta(consulta, 'aprendiz'),
    libro: enteroDeConsulta(consulta, 'libro')
  };
  enviarJson(res, 200, await modelo.listar(filtros));
}

async function obtener({ res, params }) {
  enviarJson(res, 200, await buscarOError404(params.id));
}

async function crear({ req, res }) {
  const datos = validar(await leerCuerpo(req), esquema, 'POST');
  const id = await modelo.crear({ fecha_limite: null, observaciones: null, ...datos });
  enviarJson(res, 201, await modelo.obtener(id));
}

async function reemplazar({ req, res, params }) {
  const cuerpo = await leerCuerpo(req);
  const existente = await buscarOError404(params.id);
  const datos = validar(cuerpo, esquema, 'PUT');
  if (existente.estado === 'devuelto') {
    throw new ErrorHttp(409, 'No se puede modificar un préstamo ya devuelto');
  }
  await modelo.reemplazar(params.id, { observaciones: null, ...datos });
  enviarJson(res, 200, await modelo.obtener(params.id));
}

async function actualizar({ req, res, params }) {
  const cuerpo = await leerCuerpo(req);
  const existente = await buscarOError404(params.id);
  const datos = validar(cuerpo, esquema, 'PATCH');

  if (datos.fecha_limite !== undefined && existente.estado === 'devuelto') {
    throw new ErrorHttp(409, 'No se puede cambiar la fecha límite de un préstamo devuelto');
  }

  if (datos.estado === 'devuelto') {
    const { estado, ...extras } = datos; // observaciones (y fecha_limite) viajan en la misma transacción
    await modelo.devolver(params.id, extras);
  } else {
    await modelo.actualizarDatos(params.id, datos);
  }
  enviarJson(res, 200, await modelo.obtener(params.id));
}

// RN06: solo se eliminan préstamos devueltos
async function eliminar({ res, params }) {
  const existente = await buscarOError404(params.id);
  if (existente.estado === 'activo') {
    throw new ErrorHttp(409, 'Solo se pueden eliminar préstamos devueltos');
  }
  await modelo.eliminar(params.id);
  enviarSinContenido(res);
}

module.exports = { listar, obtener, crear, reemplazar, actualizar, eliminar };