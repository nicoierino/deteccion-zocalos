import { aMilisegundos } from '../comun/horas.js';
import { BYTES_POR_CUADRO, CUADROS_POR_SEGUNDO_DEL_AIRE } from '../deteccion/grilla.js';

const MS_ENTRE_CUADROS = 1000 / CUADROS_POR_SEGUNDO_DEL_AIRE;

/** @typedef {import('./huella.js').Huella} Huella */
/**
 * @typedef {object} Aire Cuadros seguidos del aire, cada uno con su hora
 * @property {Uint8Array} cuadros
 * @property {Float64Array} tiempos Milisegundos locales, en orden
 */

/**
 * Une las huellas de archivos consecutivos en una sola línea de tiempo y la recorta al rango pedido. Un zócalo que empieza en un
 * archivo y termina en el siguiente queda entero.
 * @param {readonly Huella[]} huellas
 * @param {{ desde?: number, hasta?: number }} [rango] Milisegundos locales
 * @returns {Aire}
 */
export function unirHuellas(huellas, { desde = -Infinity, hasta = Infinity } = {}) {
  const ordenadas = huellas.map((huella) => ({ ...huella, comienzo: aMilisegundos(huella.inicio) })).sort((a, b) => a.comienzo - b.comienzo);
  /** @type {Uint8Array[]} */
  const partes = [];
  /** @type {number[]} */
  const tiempos = [];
  let ultimo = -Infinity;
  for (const { comienzo, cantidad, cuadros } of ordenadas) {
    const primero = Math.max(0, Math.ceil((Math.max(desde, ultimo + 1) - comienzo) / MS_ENTRE_CUADROS));
    const fin = Math.min(cantidad, Math.ceil((hasta - comienzo) / MS_ENTRE_CUADROS));
    if (fin <= primero) {
      continue;
    }
    partes.push(cuadros.subarray(primero * BYTES_POR_CUADRO, fin * BYTES_POR_CUADRO));
    for (let i = primero; i < fin; i++) {
      tiempos.push(comienzo + i * MS_ENTRE_CUADROS);
    }
    ultimo = tiempos[tiempos.length - 1];
  }
  return { cuadros: Buffer.concat(partes), tiempos: Float64Array.from(tiempos) };
}
