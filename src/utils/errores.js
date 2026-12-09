// traduce los errores de MySQL a códigos HTTP (409, 400, 503...).

class ErrorHttp extends Error {
  constructor(status, mensaje) {
    super(mensaje);
    this.status = status;
  }
}

const CODIGOS_SIN_CONEXION = [
  'ECONNREFUSED',
  'ER_ACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
  'PROTOCOL_CONNECTION_LOST',
  'ETIMEDOUT'
];

// Convierte cualquier error en { status, mensaje } para responder JSON
function traducirError(err) {
  if (err instanceof ErrorHttp) {
    return { status: err.status, mensaje: err.message };
  }

  const codigos = [err.code, ...(err.errors || []).map((e) => e.code)];
  if (codigos.some((codigo) => CODIGOS_SIN_CONEXION.includes(codigo))) {
    return { status: 503, mensaje: 'La base de datos no está disponible' };
  }

  switch (err.code) {
    case 'ER_DUP_ENTRY':
      return { status: 409, mensaje: 'Ya existe un registro con ese valor único' };
    case 'ER_NO_REFERENCED_ROW_2':
      return { status: 400, mensaje: 'La categoría o el autor indicado no existe' };
    case 'ER_ROW_IS_REFERENCED_2':
      return { status: 409, mensaje: 'El registro tiene dependencias y no se puede eliminar' };
    case 'ER_CHECK_CONSTRAINT_VIOLATED':
    case 'ER_CONSTRAINT_FAILED': // nombre del mismo error en MariaDB
      return { status: 400, mensaje: 'Un valor incumple una restricción de la base de datos' };
    default:
      return { status: 500, mensaje: 'Error interno del servidor' };
  }
}

module.exports = { ErrorHttp, traducirError };