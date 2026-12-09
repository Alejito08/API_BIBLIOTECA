// lee el JSON que llega en la petición; si está mal formado, responde 400.

const { ErrorHttp } = require('./errores');

const LIMITE_BYTES = 1_000_000;

// Lee el cuerpo de la petición y lo convierte en objeto. Si no es JSON válido -> 400
async function leerCuerpo(req) {
  const partes = [];
  let tamano = 0;

  for await (const parte of req) {
    tamano += parte.length;
    if (tamano > LIMITE_BYTES) {
      throw new ErrorHttp(400, 'El cuerpo de la petición es demasiado grande');
    }
    partes.push(parte);
  }

  const texto = Buffer.concat(partes).toString('utf8').trim();
  if (texto === '') return {};

  let datos;
  try {
    datos = JSON.parse(texto);
  } catch {
    throw new ErrorHttp(400, 'El cuerpo no es un JSON válido');
  }

  if (datos === null || typeof datos !== 'object' || Array.isArray(datos)) {
    throw new ErrorHttp(400, 'El cuerpo debe ser un objeto JSON');
  }
  return datos;
}

module.exports = { leerCuerpo };