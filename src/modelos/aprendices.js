// consultas SQL de cada tabla.

const pool = require('../config/db');
const { actualizarCampos } = require('./base');

const SELECT_APRENDIZ =
  'SELECT id, documento, nombres, apellidos, email, ficha, activo FROM aprendices';

// MySQL guarda BOOLEAN como 0/1; la API debe devolver true/false
const aFormato = (fila) => ({ ...fila, activo: Boolean(fila.activo) });

async function listar({ ficha, activo } = {}) {
  const condiciones = [];
  const valores = [];

  if (ficha !== undefined) {
    condiciones.push('ficha = ?');
    valores.push(ficha);
  }
  if (activo !== undefined) {
    condiciones.push('activo = ?');
    valores.push(activo);
  }

  const donde = condiciones.length > 0 ? ' WHERE ' + condiciones.join(' AND ') : '';
  const [filas] = await pool.query(SELECT_APRENDIZ + donde + ' ORDER BY id', valores);
  return filas.map(aFormato);
}

async function obtener(id) {
  const [filas] = await pool.query(SELECT_APRENDIZ + ' WHERE id = ?', [id]);
  return filas[0] ? aFormato(filas[0]) : null;
}

async function crear({ documento, nombres, apellidos, email, ficha, activo }) {
  const [resultado] = await pool.query(
    'INSERT INTO aprendices (documento, nombres, apellidos, email, ficha, activo) VALUES (?, ?, ?, ?, ?, ?)',
    [documento, nombres, apellidos, email, ficha, activo]
  );
  return resultado.insertId;
}

async function reemplazar(id, { documento, nombres, apellidos, email, ficha, activo }) {
  await pool.query(
    'UPDATE aprendices SET documento = ?, nombres = ?, apellidos = ?, email = ?, ficha = ?, activo = ? WHERE id = ?',
    [documento, nombres, apellidos, email, ficha, activo, id]
  );
}

async function actualizar(id, datos) {
  await actualizarCampos('aprendices', id, datos, [
    'documento', 'nombres', 'apellidos', 'email', 'ficha', 'activo'
  ]);
}

async function eliminar(id) {
  const [resultado] = await pool.query('DELETE FROM aprendices WHERE id = ?', [id]);
  return resultado.affectedRows;
}

module.exports = { listar, obtener, crear, reemplazar, actualizar, eliminar };