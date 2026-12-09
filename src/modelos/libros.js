// consultas SQL de cada tabla.

const pool = require('../config/db');
const { actualizarCampos, conTransaccion } = require('./base');
const { ErrorHttp } = require('../utils/errores');

const SELECT_LIBRO = `
  SELECT l.id, l.isbn, l.titulo, l.anio_publicacion,
         l.ejemplares_total, l.ejemplares_disponibles,
         l.categoria_id, c.nombre AS categoria,
         l.autor_id, CONCAT(a.nombres, ' ', a.apellidos) AS autor
  FROM libros l
  INNER JOIN categorias c ON c.id = l.categoria_id
  INNER JOIN autores a ON a.id = l.autor_id`;

const COLUMNAS_EDITABLES = [
  'isbn', 'titulo', 'anio_publicacion', 'ejemplares_total',
  'ejemplares_disponibles', 'categoria_id', 'autor_id'
];

async function listar({ categoria, autor, disponibles, buscar } = {}) {
  const condiciones = [];
  const valores = [];

  if (categoria !== undefined) {
    condiciones.push('l.categoria_id = ?');
    valores.push(categoria);
  }
  if (autor !== undefined) {
    condiciones.push('l.autor_id = ?');
    valores.push(autor);
  }
  if (disponibles === true) {
    condiciones.push('l.ejemplares_disponibles > 0');
  }
  if (buscar !== undefined) {
    condiciones.push('(l.titulo LIKE ? OR l.isbn LIKE ?)');
    const patron = '%' + buscar + '%'; // el comodín se arma en JS y viaja como parámetro
    valores.push(patron, patron);
  }

  const donde = condiciones.length > 0 ? ' WHERE ' + condiciones.join(' AND ') : '';
  const [filas] = await pool.query(SELECT_LIBRO + donde + ' ORDER BY l.id', valores);
  return filas;
}

async function obtener(id) {
  const [filas] = await pool.query(SELECT_LIBRO + ' WHERE l.id = ?', [id]);
  return filas[0] || null;
}

// RN02: al crear, los disponibles son iguales al total
async function crear({ isbn, titulo, anio_publicacion, ejemplares_total, categoria_id, autor_id }) {
  const [resultado] = await pool.query(
    `INSERT INTO libros
       (isbn, titulo, anio_publicacion, ejemplares_total, ejemplares_disponibles, categoria_id, autor_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [isbn, titulo, anio_publicacion, ejemplares_total, ejemplares_total, categoria_id, autor_id]
  );
  return resultado.insertId;
}

// Sirve para PUT y PATCH. Aplica RN08 dentro de una transacción con FOR UPDATE.
async function modificar(id, datos) {
  return conTransaccion(async (conexion) => {
    const [filas] = await conexion.query(
      'SELECT ejemplares_total, ejemplares_disponibles FROM libros WHERE id = ? FOR UPDATE',
      [id]
    );
    if (filas.length === 0) return false;

    const campos = { ...datos };
    if (campos.ejemplares_total !== undefined) {
      const prestados = filas[0].ejemplares_total - filas[0].ejemplares_disponibles;
      if (campos.ejemplares_total < prestados) {
        throw new ErrorHttp(
          409,
          'El total no puede ser menor a los ejemplares prestados (' + prestados + ')'
        );
      }
      campos.ejemplares_disponibles = campos.ejemplares_total - prestados;
    }

    await actualizarCampos('libros', id, campos, COLUMNAS_EDITABLES, conexion);
    return true;
  });
}

async function eliminar(id) {
  const [resultado] = await pool.query('DELETE FROM libros WHERE id = ?', [id]);
  return resultado.affectedRows;
}

module.exports = { listar, obtener, crear, modificar, eliminar };