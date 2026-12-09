// reglas y campos de cada recurso (aprendices también tiene filtros e historial).

const modelo = require('../modelos/aprendices');
const modeloPrestamos = require('../modelos/prestamos');
const { enviarJson } = require('../utils/respuestas');
const { OBL, booleanoDeConsulta } = require('../utils/validaciones');
const { crearControlador } = require('./base');

const base = crearControlador({
  entidad: 'el aprendiz',
  modelo,
  esquema: {
    documento: {
      tipo: 'texto', patron: /^\d{6,15}$/,
      mensaje: 'El documento solo admite dígitos (entre 6 y 15)', metodos: OBL
    },
    nombres: { tipo: 'texto', max: 80, metodos: OBL },
    apellidos: { tipo: 'texto', max: 80, metodos: OBL },
    email: {
      tipo: 'texto', max: 120, patron: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      mensaje: 'El email no tiene un formato válido', metodos: OBL
    },
    ficha: {
      tipo: 'texto', patron: /^\d{1,10}$/,
      mensaje: 'La ficha solo admite dígitos (máximo 10)', metodos: OBL
    },
    // opcional en POST (por defecto true), obligatorio en PUT
    activo: { tipo: 'booleano', metodos: { POST: 'opc', PUT: 'obl', PATCH: 'opc' } }
  },
  valoresPorDefecto: { activo: true }
});

// RF07: filtros ?ficha= y ?activo=
async function listar({ res, consulta }) {
  const filtros = {
    ficha: consulta.ficha,
    activo: booleanoDeConsulta(consulta, 'activo')
  };
  enviarJson(res, 200, await modelo.listar(filtros));
}

// RF09: historial de préstamos del aprendiz
async function historial({ res, params }) {
  await base.buscarOError404(params.id);
  enviarJson(res, 200, await modeloPrestamos.listarPorAprendiz(params.id));
}

module.exports = { ...base, listar, historial };