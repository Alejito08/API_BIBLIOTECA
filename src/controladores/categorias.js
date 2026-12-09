// reglas y campos de cada recurso (aprendices también tiene filtros e historial).

const modelo = require('../modelos/categorias');
const { OBL, OPC } = require('../utils/validaciones');
const { crearControlador } = require('./base');

module.exports = crearControlador({
  entidad: 'la categoría',
  modelo,
  esquema: {
    nombre: { tipo: 'texto', max: 60, metodos: OBL },
    descripcion: { tipo: 'texto', max: 255, nulo: true, metodos: OPC }
  },
  valoresPorDefecto: { descripcion: null }
});