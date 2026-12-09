// valida campos, tipos y filtros de la URL

const { ErrorHttp } = require('./errores');

// Qué se exige a cada campo según el método
const OBL = { POST: 'obl', PUT: 'obl', PATCH: 'opc' }; // obligatorio en POST y PUT
const OPC = { POST: 'opc', PUT: 'opc', PATCH: 'opc' }; // siempre opcional

const REGEX_FECHA = /^\d{4}-\d{2}-\d{2}$/;

function esFechaValida(texto) {
  if (!REGEX_FECHA.test(texto)) return false;
  const fecha = new Date(texto + 'T00:00:00Z');
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === texto;
}

function validarValor(campo, valor, def) {
  if (valor === null) {
    if (def.nulo) return null;
    throw new ErrorHttp(400, `El campo ${campo} no puede ser nulo`);
  }

  switch (def.tipo) {
    case 'texto': {
      if (typeof valor !== 'string') {
        throw new ErrorHttp(400, `El campo ${campo} debe ser texto`);
      }
      const texto = valor.trim();
      if (texto === '' && !def.nulo) {
        throw new ErrorHttp(400, `El campo ${campo} no puede estar vacío`);
      }
      if (def.max && texto.length > def.max) {
        throw new ErrorHttp(400, `El campo ${campo} admite máximo ${def.max} caracteres`);
      }
      if (def.patron && !def.patron.test(texto)) {
        throw new ErrorHttp(400, def.mensaje || `El campo ${campo} tiene un formato inválido`);
      }
      if (def.valores && !def.valores.includes(texto)) {
        throw new ErrorHttp(400, `El campo ${campo} solo admite: ${def.valores.join(', ')}`);
      }
      return texto;
    }
    case 'entero': {
      if (typeof valor !== 'number' || !Number.isInteger(valor)) {
        throw new ErrorHttp(400, `El campo ${campo} debe ser un número entero (no texto)`);
      }
      const min = def.min ?? -2147483648;
      const max = def.max ?? 2147483647;
      if (valor < min || valor > max) {
        throw new ErrorHttp(400, `El campo ${campo} debe estar entre ${min} y ${max}`);
      }
      return valor;
    }
    case 'booleano': {
      if (typeof valor !== 'boolean') {
        throw new ErrorHttp(400, `El campo ${campo} debe ser true o false`);
      }
      return valor;
    }
    case 'fecha': {
      if (typeof valor !== 'string' || !esFechaValida(valor.trim())) {
        throw new ErrorHttp(400, `El campo ${campo} debe ser una fecha válida AAAA-MM-DD`);
      }
      return valor.trim();
    }
    default:
      throw new Error('Tipo de campo desconocido: ' + def.tipo);
  }
}

// Valida el cuerpo contra el esquema del recurso. Devuelve solo los campos limpios.
function validar(cuerpo, esquema, metodo) {
  // Campos no permitidos -> 400
  for (const campo of Object.keys(cuerpo)) {
    const def = Object.prototype.hasOwnProperty.call(esquema, campo) ? esquema[campo] : null;
    if (!def || !def.metodos[metodo]) {
      throw new ErrorHttp(400, `Campo no permitido: ${campo}`);
    }
  }

  if (metodo === 'PATCH' && Object.keys(cuerpo).length === 0) {
    throw new ErrorHttp(400, 'El cuerpo no puede estar vacío en un PATCH');
  }

  const limpio = {};
  for (const [campo, def] of Object.entries(esquema)) {
    const regla = def.metodos[metodo];
    if (!regla) continue;

    if (cuerpo[campo] === undefined) {
      if (regla === 'obl') {
        throw new ErrorHttp(400, `El campo ${campo} es obligatorio`);
      }
      continue;
    }
    limpio[campo] = validarValor(campo, cuerpo[campo], def);
  }
  return limpio;
}

// ----- Filtros que llegan por la URL (?nombre=valor) -----

function enteroDeConsulta(consulta, nombre) {
  const valor = consulta[nombre];
  if (valor === undefined) return undefined;
  if (!/^\d+$/.test(valor)) {
    throw new ErrorHttp(400, `El filtro ${nombre} debe ser un número entero`);
  }
  return Number(valor);
}

function booleanoDeConsulta(consulta, nombre) {
  const valor = consulta[nombre];
  if (valor === undefined) return undefined;
  if (valor !== 'true' && valor !== 'false') {
    throw new ErrorHttp(400, `El filtro ${nombre} debe ser true o false`);
  }
  return valor === 'true';
}

module.exports = { OBL, OPC, validar, enteroDeConsulta, booleanoDeConsulta };