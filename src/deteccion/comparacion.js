import { PUNTOS_DEL_DESCARTE } from './pieza.js';

/** Diferencia por canal, de 0 a 255, hasta la cual dos puntos se consideran iguales: absorbe las dos compresiones del video */
const TOLERANCIA = 45;

/** @typedef {import('./pieza.js').CuadroDePieza} CuadroDePieza */

/**
 * Parecido entre un cuadro de la pieza y uno del aire, de 0 a 1: proporción de puntos del mismo color por correlación.
 * El color solo confunde piezas con el mismo fondo liso; la correlación exige que además coincida el dibujo.
 * @param {Uint8Array} aire
 * @param {number} inicio Byte donde empieza el cuadro dentro de `aire`
 * @param {CuadroDePieza} cuadro
 */
export function compararCuadro(aire, inicio, { posiciones, colores, suma, sumaDeCuadrados }) {
  const puntos = posiciones.length;
  let iguales = 0;
  let sumaAire = 0;
  let cuadradosAire = 0;
  let productos = 0;
  for (let i = 0, c = 0; i < puntos; i++, c += 3) {
    const p = inicio + posiciones[i];
    const r = aire[p];
    const g = aire[p + 1];
    const b = aire[p + 2];
    const pr = colores[c];
    const pg = colores[c + 1];
    const pb = colores[c + 2];
    if (Math.abs(r - pr) < TOLERANCIA && Math.abs(g - pg) < TOLERANCIA && Math.abs(b - pb) < TOLERANCIA) {
      iguales++;
    }
    sumaAire += r + g + b;
    cuadradosAire += r * r + g * g + b * b;
    productos += r * pr + g * pg + b * pb;
  }
  const n = puntos * 3;
  const varianzaAire = cuadradosAire - sumaAire * sumaAire / n;
  const varianzaPieza = sumaDeCuadrados - suma * suma / n;
  if (varianzaAire < 1 || varianzaPieza < 1) {
    return 0;
  }
  const correlacion = (productos - sumaAire * suma / n) / Math.sqrt(varianzaAire * varianzaPieza);
  return correlacion > 0 ? iguales / puntos * correlacion : 0;
}

/**
 * Proporción de puntos iguales mirando solo unos pocos: descarta casi todo el aire sin hacer la comparación completa.
 * @param {Uint8Array} aire
 * @param {number} inicio
 * @param {CuadroDePieza} cuadro
 */
export function compararRapido(aire, inicio, { posiciones, colores }) {
  const puntos = Math.min(PUNTOS_DEL_DESCARTE, posiciones.length);
  let iguales = 0;
  for (let i = 0, c = 0; i < puntos; i++, c += 3) {
    const p = inicio + posiciones[i];
    if (Math.abs(aire[p] - colores[c]) < TOLERANCIA && Math.abs(aire[p + 1] - colores[c + 1]) < TOLERANCIA &&
      Math.abs(aire[p + 2] - colores[c + 2]) < TOLERANCIA) {
      iguales++;
    }
  }
  return iguales / puntos;
}
