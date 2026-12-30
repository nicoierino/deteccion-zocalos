/**
 * Las horas son locales y sin huso, como las muestra la grabación: `2026-12-28T18:58:18.26`. Se operan como milisegundos.
 * @param {string} texto
 */
export function aMilisegundos(texto) {
  return Date.parse(`${texto}Z`);
}

/** @param {number} milisegundos */
export function aTexto(milisegundos) {
  return new Date(Math.round(milisegundos)).toISOString().slice(0, -1);
}
