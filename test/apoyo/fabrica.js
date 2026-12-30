import { aTexto } from '../../src/comun/horas.js';
import {
  ALTO_DE_CUADRO, ANCHO_DE_CUADRO, BYTES_POR_CUADRO, CUADROS_POR_SEGUNDO_DE_LA_PIEZA, CUADROS_POR_SEGUNDO_DEL_AIRE,
} from '../../src/deteccion/grilla.js';
import { armarPieza } from '../../src/deteccion/pieza.js';

/** @typedef {import('../../src/deteccion/pieza.js').Pieza} Pieza */

/**
 * Números al azar que se repiten en cada corrida.
 * @param {number} semilla
 */
export function azar(semilla) {
  let estado = semilla >>> 0;
  return () => {
    estado = (Math.imul(estado, 1664525) + 1013904223) >>> 0;
    return estado / 2 ** 32;
  };
}

/**
 * Un zócalo sobre fondo magenta, con bloques de colores que cambian una vez por segundo.
 * @param {{ semilla?: number, segundos?: number }} [opciones]
 * @returns {Pieza}
 */
export function crearPieza({ semilla = 1, segundos = 6 } = {}) {
  const BLOQUE = 32;
  const sortear = azar(semilla);
  const porSegundo = Array.from({ length: segundos }, () => {
    const imagen = Buffer.alloc(ANCHO_DE_CUADRO * ALTO_DE_CUADRO * 3, Buffer.from([234, 0, 245]));
    for (let y = 256; y < 336; y += BLOQUE) {
      for (let x = 0; x < ANCHO_DE_CUADRO; x += BLOQUE) {
        const color = [sortear() * 200, 80 + sortear() * 175, sortear() * 170].map(Math.floor);
        for (let fila = y; fila < Math.min(y + BLOQUE, 336); fila++) {
          for (let columna = x; columna < x + BLOQUE; columna++) {
            imagen.set(color, (fila * ANCHO_DE_CUADRO + columna) * 3);
          }
        }
      }
    }
    return imagen;
  });
  return armarPieza(porSegundo.flatMap((imagen) => Array(CUADROS_POR_SEGUNDO_DE_LA_PIEZA).fill(imagen)), 'pieza de prueba');
}

/**
 * Una huella con imagen al azar y, si se pide, piezas emitidas encima.
 * @param {{ inicio: number, segundos: number, semilla?: number, emisiones?: { pieza: Pieza, inicio: number }[] }} opciones
 * @returns {import('../../src/aire/huella.js').Huella}
 */
export function crearHuella({ inicio, segundos, semilla = 99, emisiones = [] }) {
  const sortear = azar(semilla);
  const cantidad = Math.floor(segundos * CUADROS_POR_SEGUNDO_DEL_AIRE);
  const cuadros = Buffer.from(Array.from({ length: cantidad * BYTES_POR_CUADRO }, () => sortear() * 256));
  for (const { pieza, inicio: emitida } of emisiones) {
    for (let i = 0; i < cantidad; i++) {
      const segundo = (inicio + i * 1000 / CUADROS_POR_SEGUNDO_DEL_AIRE - emitida) / 1000;
      const cuadro = pieza.cuadros[Math.floor(segundo * CUADROS_POR_SEGUNDO_DE_LA_PIEZA)];
      cuadro?.posiciones.forEach((posicion, punto) => {
        cuadros.set(cuadro.colores.subarray(punto * 3, punto * 3 + 3), i * BYTES_POR_CUADRO + posicion);
      });
    }
  }
  return { idEmpresa: 1, idSenal: 1, archivoOrigen: 'prueba.mp4', inicio: aTexto(inicio), duracion: segundos, cantidad, cuadros };
}
