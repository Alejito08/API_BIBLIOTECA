// consulta de los libros más prestados.

const pool = require('../config/db');

// RF10: LEFT JOIN para incluir libros con 0 préstamos
async function librosMasPrestados(limite) {
  const [filas] = await pool.query(
    `SELECT l.id, l.titulo,
            CONCAT(a.nombres, ' ', a.apellidos) AS autor,
            COUNT(p.id) AS total_prestamos
     FROM libros l
     INNER JOIN autores a ON a.id = l.autor_id
     LEFT JOIN prestamos p ON p.libro_id = l.id
     GROUP BY l.id, l.titulo, a.nombres, a.apellidos
     ORDER BY total_prestamos DESC, l.id ASC
     LIMIT ?`,
    [limite]
  );
  return filas;
}

module.exports = { librosMasPrestados };