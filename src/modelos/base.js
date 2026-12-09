// UPDATE dinámico para PATCH (con lista blanca) y manejo de transacciones.

const pool = require('../config/db');

// UPDATE dinámico para PATCH. Los nombres de columna salen SIEMPRE de la lista blanca
// escrita en el código, nunca del cuerpo de la petición. Los valores viajan con ?.
async function actualizarCampos(tabla, id, datos, listaBlanca, ejecutor = pool) {
  const columnas = Object.keys(datos).filter((columna) => listaBlanca.includes(columna));
  if (columnas.length === 0) return;

  const asignaciones = columnas.map((columna) => columna + ' = ?').join(', ');
  const valores = columnas.map((columna) => datos[columna]);

  await ejecutor.query(
    'UPDATE ' + tabla + ' SET ' + asignaciones + ' WHERE id = ?',
    [...valores, id]
  );
}

// Ejecuta "trabajo" dentro de una transacción con una misma conexión
async function conTransaccion(trabajo) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const resultado = await trabajo(conexion);
    await conexion.commit();
    return resultado;
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

module.exports = { actualizarCampos, conTransaccion };