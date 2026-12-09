// reportes de libros más prestados y préstamos vencidos.

const modeloReportes = require('../modelos/reportes');
const modeloPrestamos = require('../modelos/prestamos');
const { enviarJson } = require('../utils/respuestas');
const { enteroDeConsulta } = require('../utils/validaciones');
const { ErrorHttp } = require('../utils/errores');

// RF10: ?limite= (por defecto 5, máximo 50)
async function librosMasPrestados({ res, consulta }) {
  let limite = 5;
  const pedido = enteroDeConsulta(consulta, 'limite');
  if (pedido !== undefined) {
    if (pedido < 1) throw new ErrorHttp(400, 'El límite debe ser un entero mayor o igual a 1');
    limite = Math.min(pedido, 50);
  }
  enviarJson(res, 200, await modeloReportes.librosMasPrestados(limite));
}

// RF11: activos con fecha límite pasada
async function prestamosVencidos({ res }) {
  enviarJson(res, 200, await modeloPrestamos.listar({ estado: 'vencido' }));
}

module.exports = { librosMasPrestados, prestamosVencidos };