import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { mapearConLimite } from '../comun/concurrencia.js';
import { ErrorOperativo } from '../comun/errores.js';
import { aMilisegundos } from '../comun/horas.js';
import { leerHuella } from './huella.js';
import { unirHuellas } from './lineaDeTiempo.js';

const EXTENSION = '.huella';
/** Ninguna grabación dura más que esto; sirve para elegir archivos por su nombre sin abrirlos */
const DURACION_MAXIMA = 6 * 60 * 1000;
/** Aire que puede faltar en las puntas del rango o entre dos archivos sin considerarlo un hueco */
const HUECO_TOLERADO = 1500;
const LECTURAS_A_LA_VEZ = 8;

/** @param {string} inicio */
export function nombreDeHuella(inicio) {
  return inicio.replace('T', '__').replaceAll(':', '-') + EXTENSION;
}

/** @param {string} nombre */
function inicioDelNombre(nombre) {
  const [fecha, hora] = nombre.slice(0, -EXTENSION.length).split('__');
  return aMilisegundos(`${fecha}T${(hora ?? '').replaceAll('-', ':')}`);
}

/**
 * Lee el aire de un rango. Falla si falta una parte: buscar en un rango incompleto daría un "no encontrada" falso.
 * @param {string} carpeta
 * @param {{ desde: number, hasta: number }} rango Milisegundos locales
 */
export async function leerAire(carpeta, rango) {
  const nombres = (await listar(carpeta)).filter((nombre) => {
    const inicio = inicioDelNombre(nombre);
    return inicio < rango.hasta && inicio + DURACION_MAXIMA > rango.desde;
  });
  const huellas = await mapearConLimite(nombres, LECTURAS_A_LA_VEZ, (nombre) => leerHuella(path.join(carpeta, nombre)));
  const aire = unirHuellas(huellas, rango);
  verificarQueEsteCompleto(aire.tiempos, rango);
  return aire;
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
 * @param {Float64Array} tiempos
 * @param {{ desde: number, hasta: number }} rango
 */
function verificarQueEsteCompleto(tiempos, { desde, hasta }) {
  let anterior = desde;
  for (const tiempo of [...tiempos, hasta]) {
    if (tiempo - anterior > HUECO_TOLERADO) {
      throw new ErrorOperativo('AIRE_INCOMPLETO', `Faltan ${((tiempo - anterior) / 1000).toFixed(1)} s de aire desde ${new Date(anterior).toISOString().slice(0, 19)}`);
    }
    anterior = tiempo;
  }
}
