// envía las respuestas en JSON (200, 201, 204 y errores).

function enviarJson(res, status, datos) {
  const cuerpo = JSON.stringify(datos);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(cuerpo)
  });
  res.end(cuerpo);
}

function enviarSinContenido(res) {
  res.writeHead(204);
  res.end();
}

function enviarError(res, status, mensaje) {
  enviarJson(res, status, { error: mensaje });
}

module.exports = { enviarJson, enviarSinContenido, enviarError };