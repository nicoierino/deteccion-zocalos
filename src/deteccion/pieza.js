import { ErrorOperativo } from '../comun/errores.js';
import { decodificarCuadros } from '../video/ffmpeg.js';
import { ALTO_DE_CUADRO, ANCHO_DE_CUADRO, COLUMNAS, CUADROS_POR_SEGUNDO_DE_LA_PIEZA, FILAS, PASO } from './grilla.js';

/** Distancia por canal desde la cual un píxel ya no se considera fondo */
const DISTANCIA_AL_FONDO = 60;
/** Se mira uno de cada tantos píxeles para saber cuál es el fondo: alcanza y es más rápido */
const SALTO = 7 * 3;
/** Margen al fondo, en píxeles: en el borde la compresión mezcla el color del fondo con el de la pieza */
const MARGEN = 3;
const MINIMO_DE_PUNTOS = 16;
/** Cuántos puntos mira el descarte rápido de la búsqueda */
export const PUNTOS_DEL_DESCARTE = 24;
/** Para repartir los puntos sin seguir el orden de la imagen */
const PRIMO = 7919;
/** Los zócalos reales tienen 77 % o más de fondo; un video a pantalla completa, 58 % o menos */
const MINIMO_DE_FONDO = 0.7;

/**
 * @typedef {object} CuadroDePieza
 * @property {Uint16Array} posiciones Byte donde empieza cada punto dentro de un cuadro de la grilla
 * @property {Uint8Array} colores RGB de cada punto, en el mismo orden
 * @property {number} suma Suma de `colores`
 * @property {number} sumaDeCuadrados Suma de los cuadrados de `colores`
 */
/**
 * @typedef {object} Pieza
 * @property {[number, number, number]} fondo Color de chroma
 * @property {number} proporcionDeFondo
 * @property {(CuadroDePieza | null)[]} cuadros `null` cuando todavía no hay zócalo a la vista
 * @property {number} duracion En segundos
 */

/**
 * @param {string} ffmpeg
 * @param {string} archivo
 * @returns {Promise<Pieza>}
 */
export async function cargarPieza(ffmpeg, archivo) {
  /** @type {Buffer[]} */
  const imagenes = [];
  await decodificarCuadros({
    ffmpeg,
    archivo,
    filtro: `fps=${CUADROS_POR_SEGUNDO_DE_LA_PIEZA}:start_time=0,scale=${ANCHO_DE_CUADRO}:${ALTO_DE_CUADRO}`,
    bytesPorCuadro: ANCHO_DE_CUADRO * ALTO_DE_CUADRO * 3,
  }, (cuadro) => imagenes.push(Buffer.from(cuadro)));
  return armarPieza(imagenes, archivo);
}

/**
 * @param {readonly Uint8Array[]} imagenes Cuadros RGB completos
 * @param {string} origen Para el mensaje de error
 * @returns {Pieza}
 */
export function armarPieza(imagenes, origen) {
  const { color, proporcion } = colorPrincipal(imagenes);
  const cuadros = imagenes.map((imagen) => recortarFondo(imagen, color));
  if (proporcion < MINIMO_DE_FONDO || !cuadros.some(Boolean)) {
    throw new ErrorOperativo('PIEZA_SIN_FONDO', `No parece un zócalo sobre fondo liso (fondo: ${Math.round(proporcion * 100)} %): ${origen}`);
  }
  return { fondo: color, proporcionDeFondo: proporcion, cuadros, duracion: cuadros.length / CUADROS_POR_SEGUNDO_DE_LA_PIEZA };
}

/**
 * El color más repetido de toda la pieza es el del chroma, sea verde, magenta o negro.
 * @param {readonly Uint8Array[]} imagenes
 * @returns {{ color: [number, number, number], proporcion: number }}
 */
function colorPrincipal(imagenes) {
  const cantidades = new Uint32Array(4096);
  const sumas = new Float64Array(4096 * 3);
  for (const imagen of imagenes) {
    for (let i = 0; i + 2 < imagen.length; i += SALTO) {
      const grupo = (imagen[i] >> 4 << 8) | (imagen[i + 1] >> 4 << 4) | (imagen[i + 2] >> 4);
      cantidades[grupo]++;
      sumas[grupo * 3] += imagen[i];
      sumas[grupo * 3 + 1] += imagen[i + 1];
      sumas[grupo * 3 + 2] += imagen[i + 2];
    }
  }
  let mayor = 0;
  for (let grupo = 1; grupo < cantidades.length; grupo++) {
    if (cantidades[grupo] > cantidades[mayor]) {
      mayor = grupo;
    }
  }
  const promedio = (/** @type {number} */ canal) => Math.round(sumas[mayor * 3 + canal] / cantidades[mayor]);
  /** @type {[number, number, number]} */
  const color = [promedio(0), promedio(1), promedio(2)];
  return { color, proporcion: proporcionDelColor(imagenes, color) };
}

/**
 * @param {readonly Uint8Array[]} imagenes
 * @param {readonly number[]} color
 */
function proporcionDelColor(imagenes, color) {
  let iguales = 0;
  let total = 0;
  for (const imagen of imagenes) {
    for (let i = 0; i + 2 < imagen.length; i += SALTO) {
      total++;
      iguales += esFondo(imagen, i, color) ? 1 : 0;
    }
  }
  return iguales / total;
}

/**
 * @param {Uint8Array} imagen
 * @param {number} byte
 * @param {readonly number[]} fondo
 */
function esFondo(imagen, byte, fondo) {
  return Math.abs(imagen[byte] - fondo[0]) <= DISTANCIA_AL_FONDO &&
    Math.abs(imagen[byte + 1] - fondo[1]) <= DISTANCIA_AL_FONDO &&
    Math.abs(imagen[byte + 2] - fondo[2]) <= DISTANCIA_AL_FONDO;
}

/**
 * @param {Uint8Array} imagen
 * @param {readonly number[]} fondo
 * @returns {CuadroDePieza | null}
 */
function recortarFondo(imagen, fondo) {
  const posiciones = [];
  const colores = [];
  for (let fila = 0; fila < FILAS; fila++) {
    for (let columna = 0; columna < COLUMNAS; columna++) {
      const x = columna * PASO + PASO / 2;
      const y = fila * PASO + PASO / 2;
      if (y + MARGEN >= ALTO_DE_CUADRO || tocaElFondo(imagen, x, y, fondo)) {
        continue;
      }
      const byte = (y * ANCHO_DE_CUADRO + x) * 3;
      posiciones.push((fila * COLUMNAS + columna) * 3);
      colores.push(imagen[byte], imagen[byte + 1], imagen[byte + 2]);
    }
  }
  return posiciones.length < MINIMO_DE_PUNTOS ? null : ordenarPorContraste(posiciones, colores);
}

/**
 * @param {Uint8Array} imagen
 * @param {number} x
 * @param {number} y
 * @param {readonly number[]} fondo
 */
function tocaElFondo(imagen, x, y, fondo) {
  for (let dy = -MARGEN; dy <= MARGEN; dy += MARGEN) {
    for (let dx = -MARGEN; dx <= MARGEN; dx += MARGEN) {
      if (esFondo(imagen, ((y + dy) * ANCHO_DE_CUADRO + x + dx) * 3, fondo)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * El descarte rápido mira solo los primeros puntos. Quedan adelante la mitad de los más claros y la mitad de los más oscuros,
 * repartidos por toda la franja: así una zona pareja del aire no alcanza para confundirse con el fondo liso de un zócalo.
 * @param {number[]} posiciones
 * @param {number[]} colores
 * @returns {CuadroDePieza}
 */
function ordenarPorContraste(posiciones, colores) {
  const brillo = (/** @type {number} */ i) => colores[i * 3] + colores[i * 3 + 1] + colores[i * 3 + 2];
  const repartidos = (/** @type {number[]} */ indices) => indices.sort((a, b) => (a * PRIMO) % posiciones.length - (b * PRIMO) % posiciones.length);
  const porBrillo = posiciones.map((_, i) => i).sort((a, b) => brillo(a) - brillo(b));
  const extremo = Math.max(PUNTOS_DEL_DESCARTE / 2, Math.floor(posiciones.length / 8));
  const oscuros = repartidos(porBrillo.slice(0, extremo)).slice(0, PUNTOS_DEL_DESCARTE / 2);
  const claros = repartidos(porBrillo.slice(-extremo)).slice(0, PUNTOS_DEL_DESCARTE / 2);
  const orden = [...new Set([...oscuros, ...claros, ...porBrillo])];
  const coloresOrdenados = Uint8Array.from(orden.flatMap((i) => colores.slice(i * 3, i * 3 + 3)));
  return {
    posiciones: Uint16Array.from(orden, (i) => posiciones[i]),
    colores: coloresOrdenados,
    suma: coloresOrdenados.reduce((total, valor) => total + valor, 0),
    sumaDeCuadrados: coloresOrdenados.reduce((total, valor) => total + valor * valor, 0),
  };
}
