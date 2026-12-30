import pino from 'pino';

/**
 * Los registros van a la salida de errores: la salida estándar queda solo para el JSON con los resultados.
 * @param {string} nivel
 */
export function crearRegistro(nivel) {
  return pino({ level: nivel, base: undefined, timestamp: pino.stdTimeFunctions.isoTime }, pino.destination({ dest: 2, sync: true }));
}
