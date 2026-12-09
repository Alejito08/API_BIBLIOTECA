// consultas SQL de cada tabla.

const pool = require('../config/db');
const { actualizarCampos } = require('./base');

async function listar() {
  const [filas] = await pool.query(
    'SELECT id, nombres, apellidos, nacionalidad FROM autores ORDER BY id'
  );
  return filas;
}

async function obtener(id) {
  const [filas] = await pool.query(
    'SELECT id, nombres, apellidos, nacionalidad FROM autores WHERE id = ?',
    [id]
  );
  return filas[0] || null;
}

async function crear({ nombres, apellidos, nacionalidad }) {
  const [resultado] = await pool.query(
    'INSERT INTO autores (nombres, apellidos, nacionalidad) VALUES (?, ?, ?)',
    [nombres, apellidos, nacionalidad]
  );
  return resultado.insertId;
}

async function reemplazar(id, { nombres, apellidos, nacionalidad }) {
  await pool.query(
    'UPDATE autores SET nombres = ?, apellidos = ?, nacionalidad = ? WHERE id = ?',
    [nombres, apellidos, nacionalidad, id]
  );
}

async function actualizar(id, datos) {
  await actualizarCampos('autores', id, datos, ['nombres', 'apellidos', 'nacionalidad']);
}

async function eliminar(id) {
  const [resultado] = await pool.query('DELETE FROM autores WHERE id = ?', [id]);
  return resultado.affectedRows;
}

module.exports = { listar, obtener, crear, reemplazar, actualizar, eliminar };