// reglas y campos de cada recurso (aprendices también tiene filtros e historial).

const modelo = require('../modelos/autores');
const { OBL, OPC } = require('../utils/validaciones');
const { crearControlador } = require('./base');

module.exports = crearControlador({
  entidad: 'el autor',
  modelo,
  esquema: {
    nombres: { tipo: 'texto', max: 80, metodos: OBL },
    apellidos: { tipo: 'texto', max: 80, metodos: OBL },
    nacionalidad: { tipo: 'texto', max: 60, nulo: true, metodos: OPC }
  },
  valoresPorDefecto: { nacionalidad: null }
});