// consultas SQL de cada tabla.

const pool = require('../config/db');
const { actualizarCampos } = require('./base');

async function listar() {
  const [filas] = await pool.query('SELECT id, nombre, descripcion FROM categorias ORDER BY id');
  return filas;
}

async function obtener(id) {
  const [filas] = await pool.query(
    'SELECT id, nombre, descripcion FROM categorias WHERE id = ?',
    [id]
  );
  return filas[0] || null;
}

async function crear({ nombre, descripcion }) {
  const [resultado] = await pool.query(
    'INSERT INTO categorias (nombre, descripcion) VALUES (?, ?)',
    [nombre, descripcion]
  );
  return resultado.insertId;
}

async function reemplazar(id, { nombre, descripcion }) {
  await pool.query(
    'UPDATE categorias SET nombre = ?, descripcion = ? WHERE id = ?',
    [nombre, descripcion, id]
  );
}

async function actualizar(id, datos) {
  await actualizarCampos('categorias', id, datos, ['nombre', 'descripcion']);
}

async function eliminar(id) {
  const [resultado] = await pool.query('DELETE FROM categorias WHERE id = ?', [id]);
  return resultado.affectedRows;
}

module.exports = { listar, obtener, crear, reemplazar, actualizar, eliminar };