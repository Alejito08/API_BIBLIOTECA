// consultas de préstamos, con la transacción de préstamo y devolución.

const pool = require('../config/db');
const { actualizarCampos } = require('./base');
const { ErrorHttp } = require('../utils/errores');

// estado_actual se calcula con CASE: no se guarda en la tabla
const SELECT_PRESTAMO = `
  SELECT p.id, p.libro_id, l.titulo AS libro,
         p.aprendiz_id, CONCAT(a.nombres, ' ', a.apellidos) AS aprendiz, a.ficha,
         p.fecha_prestamo, p.fecha_limite, p.fecha_devolucion, p.estado,
         CASE WHEN p.estado = 'activo' AND p.fecha_limite < CURRENT_DATE
              THEN 'vencido' ELSE p.estado END AS estado_actual,
         p.observaciones
  FROM prestamos p
  INNER JOIN libros l ON l.id = p.libro_id
  INNER JOIN aprendices a ON a.id = p.aprendiz_id`;

async function listar({ estado, aprendiz, libro } = {}) {
  const condiciones = [];
  const valores = [];

  if (estado === 'vencido') {
    condiciones.push("p.estado = 'activo' AND p.fecha_limite < CURRENT_DATE");
  } else if (estado !== undefined) {
    condiciones.push('p.estado = ?');
    valores.push(estado);
  }
  if (aprendiz !== undefined) {
    condiciones.push('p.aprendiz_id = ?');
    valores.push(aprendiz);
  }
  if (libro !== undefined) {
    condiciones.push('p.libro_id = ?');
    valores.push(libro);
  }

  const donde = condiciones.length > 0 ? ' WHERE ' + condiciones.join(' AND ') : '';
  const [filas] = await pool.query(SELECT_PRESTAMO + donde + ' ORDER BY p.id', valores);
  return filas;
}

async function listarPorAprendiz(aprendizId) {
  const [filas] = await pool.query(
    SELECT_PRESTAMO + ' WHERE p.aprendiz_id = ? ORDER BY p.fecha_prestamo DESC, p.id DESC',
    [aprendizId]
  );
  return filas;
}

async function obtener(id) {
  const [filas] = await pool.query(SELECT_PRESTAMO + ' WHERE p.id = ?', [id]);
  return filas[0] || null;
}

// RN04 + RN09: crear préstamo dentro de una transacción
async function crear({ libro_id, aprendiz_id, fecha_limite, observaciones }) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();

    // 3 y 4. El aprendiz debe existir y estar activo
    const [aprendices] = await conexion.query(
      'SELECT id, activo FROM aprendices WHERE id = ?',
      [aprendiz_id]
    );
    if (aprendices.length === 0) throw new ErrorHttp(404, 'El aprendiz no existe');
    if (!aprendices[0].activo) throw new ErrorHttp(409, 'El aprendiz está inactivo');

    // 5. Máximo 3 préstamos activos
    const [conteo] = await conexion.query(
      "SELECT COUNT(*) AS total FROM prestamos WHERE aprendiz_id = ? AND estado = 'activo'",
      [aprendiz_id]
    );
    if (conteo[0].total >= 3) {
      throw new ErrorHttp(409, 'El aprendiz ya tiene 2 préstamos activos');
    }

    // 6 y 7. Se bloquea la fila del libro para evitar que dos peticiones presten el último ejemplar
    const [libros] = await conexion.query(
      'SELECT id, ejemplares_disponibles FROM libros WHERE id = ? FOR UPDATE',
      [libro_id]
    );
    if (libros.length === 0) throw new ErrorHttp(404, 'El libro no existe');
    if (libros[0].ejemplares_disponibles === 0) {
      throw new ErrorHttp(409, 'No hay ejemplares disponibles de este libro');
    }

    // 8. Insertar el préstamo (si no hay fecha_limite: hoy + 8 días)
    let resultado;
    if (fecha_limite) {
      [resultado] = await conexion.query(
        'INSERT INTO prestamos (libro_id, aprendiz_id, fecha_limite, observaciones) VALUES (?, ?, ?, ?)',
        [libro_id, aprendiz_id, fecha_limite, observaciones]
      );
    } else {
      [resultado] = await conexion.query(
        'INSERT INTO prestamos (libro_id, aprendiz_id, fecha_limite, observaciones) VALUES (?, ?, DATE_ADD(CURRENT_DATE, INTERVAL 3 DAY), ?)',
        [libro_id, aprendiz_id, observaciones]
      );
    }

    // 9. Restar un ejemplar disponible
    await conexion.query(
      'UPDATE libros SET ejemplares_disponibles = ejemplares_disponibles - 1 WHERE id = ?',
      [libro_id]
    );

    // 10. Confirmar
    await conexion.commit();
    return resultado.insertId;
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    // 11. Siempre devolver la conexión al pool
    conexion.release();
  }
}

// RN05 + RN09: registrar la devolución dentro de una transacción
async function devolver(id, extras = {}) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();

    const [filas] = await conexion.query(
      'SELECT id, libro_id, estado FROM prestamos WHERE id = ? FOR UPDATE',
      [id]
    );
    if (filas.length === 0) throw new ErrorHttp(404, 'El préstamo no existe');
    if (filas[0].estado === 'devuelto') throw new ErrorHttp(409, 'El préstamo ya fue devuelto');

    await conexion.query(
      "UPDATE prestamos SET estado = 'devuelto', fecha_devolucion = CURRENT_DATE WHERE id = ?",
      [id]
    );
    // observaciones (y fecha_limite) que lleguen en la misma petición
    await actualizarCampos('prestamos', id, extras, ['fecha_limite', 'observaciones'], conexion);

    await conexion.query(
      'UPDATE libros SET ejemplares_disponibles = ejemplares_disponibles + 1 WHERE id = ?',
      [filas[0].libro_id]
    );

    await conexion.commit();
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

// RN07: PUT solo modifica fecha_limite y observaciones
async function reemplazar(id, { fecha_limite, observaciones }) {
  await pool.query(
    'UPDATE prestamos SET fecha_limite = ?, observaciones = ? WHERE id = ?',
    [fecha_limite, observaciones, id]
  );
}

async function actualizarDatos(id, datos) {
  await actualizarCampos('prestamos', id, datos, ['fecha_limite', 'observaciones']);
}

async function eliminar(id) {
  const [resultado] = await pool.query('DELETE FROM prestamos WHERE id = ?', [id]);
  return resultado.affectedRows;
}

module.exports = {
  listar, listarPorAprendiz, obtener, crear, devolver, reemplazar, actualizarDatos, eliminar
};