import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { mapearConLimite } from '../comun/concurrencia.js';
import { ErrorOperativo } from '../comun/errores.js';
import { aMilisegundos, aTexto } from '../comun/horas.js';
import { leerHuella } from './huella.js';
import { unirHuellas } from './lineaDeTiempo.js';

const EXTENSION = '.huella';
/** Ninguna grabación dura más que esto; sirve para elegir archivos por su nombre sin abrirlos */
const DURACION_MAXIMA = 6 * 60 * 1000;
/** La hora de cierre de cada archivo tiene algo de imprecisión: hasta acá no se considera que falte aire */
const HUECO_TOLERADO = 1000;
const MS_POR_DIA = 24 * 60 * 60 * 1000;
const LECTURAS_A_LA_VEZ = 8;

/** @typedef {{ idEmpresa: number, idSenal: number }} Senial */

/**
 * Una carpeta por empresa, señal y día, con un archivo por cada uno de la grabación: `1/1/2026/12/28/2026-12-28__18-55-07.760.huella`.
 * @param {Senial & { inicio: string }} huella
 */
export function rutaDeHuella({ idEmpresa, idSenal, inicio }) {
  return path.join(carpetaDelDia({ idEmpresa, idSenal }, aMilisegundos(inicio)), inicio.replace('T', '__').replaceAll(':', '-') + EXTENSION);
}

/**
 * @param {Senial} senial
 * @param {number} instante
 */
function carpetaDelDia({ idEmpresa, idSenal }, instante) {
  return path.join(String(idEmpresa), String(idSenal), ...aTexto(instante).slice(0, 10).split('-'));
}

/** @param {string} nombre */
function inicioDelNombre(nombre) {
  const [fecha, hora] = nombre.slice(0, -EXTENSION.length).split('__');
  return aMilisegundos(`${fecha}T${(hora ?? '').replaceAll('-', ':')}`);
}

/**
 * Lee el aire de un rango. Falla si falta una parte: buscar en un rango incompleto daría un "no encontrada" falso.
 * @param {string} raiz
 * @param {Senial} senial
 * @param {{ desde: number, hasta: number }} rango Milisegundos locales
 */
export async function leerAire(raiz, senial, rango) {
  /** @type {string[]} */
  const archivos = [];
  const primero = rango.desde - DURACION_MAXIMA;
  for (let dia = primero - primero % MS_POR_DIA; dia < rango.hasta; dia += MS_POR_DIA) {
    const carpeta = path.join(raiz, carpetaDelDia(senial, dia));
    for (const nombre of await listar(carpeta)) {
      const inicio = inicioDelNombre(nombre);
      if (inicio < rango.hasta && inicio + DURACION_MAXIMA > rango.desde) {
        archivos.push(path.join(carpeta, nombre));
      }
    }
  }
  const huellas = await mapearConLimite(archivos, LECTURAS_A_LA_VEZ, leerHuella);
  verificarQueEsteCompleto(huellas, rango);
  return unirHuellas(huellas, rango);
}

/** @param {string} carpeta */
async function listar(carpeta) {
  try {
    return (await readdir(carpeta)).filter((nombre) => nombre.endsWith(EXTENSION));
  } catch (error) {
    if (/** @type {NodeJS.ErrnoException} */ (error).code === 'ENOENT') {
      return [];
    }
    throw error;
  }
}

/**
 * @param {readonly import('./huella.js').Huella[]} huellas
 * @param {{ desde: number, hasta: number }} rango
 */
function verificarQueEsteCompleto(huellas, { desde, hasta }) {
  const tramos = huellas.map(({ inicio, duracion }) => ({ comienzo: aMilisegundos(inicio), fin: aMilisegundos(inicio) + duracion * 1000 }))
    .sort((a, b) => a.comienzo - b.comienzo);
  let cubierto = desde;
  for (const { comienzo, fin } of [...tramos, { comienzo: hasta, fin: hasta }]) {
    if (comienzo - cubierto > HUECO_TOLERADO) {
      throw new ErrorOperativo('AIRE_INCOMPLETO', `Faltan ${((comienzo - cubierto) / 1000).toFixed(1)} s de aire desde ${aTexto(cubierto).slice(0, 19)}`);
    }
    cubierto = Math.max(cubierto, fin);
  }
}
