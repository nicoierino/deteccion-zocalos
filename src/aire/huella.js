import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import zlib from 'node:zlib';
import { z } from 'zod';
import { ErrorOperativo } from '../comun/errores.js';
import { validar } from '../comun/validacion.js';
import { BYTES_POR_CUADRO, COLUMNAS, CUADROS_POR_SEGUNDO_DEL_AIRE, FILAS, filtroDeGrilla } from '../deteccion/grilla.js';
import { decodificarCuadros } from '../video/ffmpeg.js';

const comprimir = promisify(zlib.brotliCompress);
const descomprimir = promisify(zlib.brotliDecompress);
const CALIDAD_DE_COMPRESION = 5;
const VERSION = 2;
/** Se guardan 5 bits por canal: el error máximo, 4, no pesa frente a la tolerancia de la comparación */
const BITS_DESCARTADOS = 3;
const CENTRO = 1 << (BITS_DESCARTADOS - 1);
const LARGO_DEL_ENCABEZADO = 4;
/** Una hora de aire por archivo: evita reservar memoria de más si el encabezado está dañado */
const MAXIMO_DE_CUADROS = 3600 * CUADROS_POR_SEGUNDO_DEL_AIRE;

const esquemaDelEncabezado = z.object({
  version: z.literal(VERSION),
  idEmpresa: z.int().min(1),
  idSenal: z.int().min(1),
  archivoOrigen: z.string().min(1),
  inicio: z.iso.datetime({ local: true }),
  duracion: z.number().positive(),
  columnas: z.literal(COLUMNAS),
  filas: z.literal(FILAS),
  cuadrosPorSegundo: z.literal(CUADROS_POR_SEGUNDO_DEL_AIRE),
  cantidad: z.int().min(1).max(MAXIMO_DE_CUADROS),
});

/**
 * @typedef {object} Huella Los puntos de la grilla de cada cuadro de un video del aire
 * @property {number} idEmpresa
 * @property {number} idSenal
 * @property {string} archivoOrigen Nombre del video, sin la carpeta
 * @property {string} inicio Hora local del primer cuadro
 * @property {number} duracion En segundos. Es la del video: el último cuadro puede quedar hasta medio segundo antes
 * @property {number} cantidad
 * @property {Uint8Array} cuadros RGB, un cuadro a continuación del otro
 */

/**
 * @param {{ ffmpeg: string, archivo: string, idEmpresa: number, idSenal: number, inicio: string, desdeSegundo?: number }} pedido
 * @returns {Promise<Huella>}
 */
export async function generarHuella({ ffmpeg, archivo, idEmpresa, idSenal, inicio, desdeSegundo }) {
  /** @type {Buffer[]} */
  const partes = [];
  const cantidad = await decodificarCuadros(
    { ffmpeg, archivo, desdeSegundo, filtro: filtroDeGrilla(CUADROS_POR_SEGUNDO_DEL_AIRE), bytesPorCuadro: BYTES_POR_CUADRO },
    (cuadro) => partes.push(Buffer.from(cuadro)),
  );
  return {
    idEmpresa, idSenal, archivoOrigen: path.basename(archivo), inicio, duracion: cantidad / CUADROS_POR_SEGUNDO_DEL_AIRE, cantidad, cuadros: Buffer.concat(partes),
  };
}

/**
 * Escribe en un archivo temporal y lo renombra: nunca queda una huella a medias.
 * @param {string} destino
 * @param {Huella} huella
 */
export async function guardarHuella(destino, { cuadros, ...datos }) {
  const encabezado = Buffer.from(JSON.stringify({
    version: VERSION, ...datos, columnas: COLUMNAS, filas: FILAS, cuadrosPorSegundo: CUADROS_POR_SEGUNDO_DEL_AIRE,
  }));
  const largo = Buffer.alloc(LARGO_DEL_ENCABEZADO);
  largo.writeUInt32LE(encabezado.length);
  const cuerpo = await comprimir(codificar(cuadros), {
    params: { [zlib.constants.BROTLI_PARAM_QUALITY]: CALIDAD_DE_COMPRESION, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: cuadros.length },
  });
  await mkdir(path.dirname(destino), { recursive: true });
  const temporal = `${destino}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporal, Buffer.concat([largo, encabezado, cuerpo]));
    await rename(temporal, destino);
  } catch (error) {
    await rm(temporal, { force: true });
    throw error;
  }
}

/**
 * @param {string} archivo
 * @returns {Promise<Huella>}
 */
export async function leerHuella(archivo) {
  const contenido = await readFile(archivo);
  try {
    const finDelEncabezado = LARGO_DEL_ENCABEZADO + contenido.readUInt32LE();
    const encabezado = JSON.parse(contenido.toString('utf8', LARGO_DEL_ENCABEZADO, finDelEncabezado));
    const { idEmpresa, idSenal, archivoOrigen, inicio, duracion, cantidad } = validar(esquemaDelEncabezado, encabezado, 'Encabezado');
    const bytes = cantidad * BYTES_POR_CUADRO;
    const cuerpo = await descomprimir(contenido.subarray(finDelEncabezado), { maxOutputLength: bytes });
    if (cuerpo.length !== bytes) {
      throw new RangeError(`Se esperaban ${bytes} bytes y hay ${cuerpo.length}`);
    }
    return { idEmpresa, idSenal, archivoOrigen, inicio, duracion, cantidad, cuadros: decodificar(cuerpo) };
  } catch (causa) {
    throw new ErrorOperativo('HUELLA_INVALIDA', `La huella está dañada o es de otra versión: ${archivo}`, { cause: causa });
  }
}

/**
 * Guarda la diferencia con el cuadro anterior: el aire cambia poco entre cuadros y así comprime mejor.
 * @param {Uint8Array} cuadros
 */
function codificar(cuadros) {
  const salida = Buffer.allocUnsafe(cuadros.length);
  for (let i = 0; i < cuadros.length; i++) {
    const anterior = i < BYTES_POR_CUADRO ? 0 : cuadros[i - BYTES_POR_CUADRO] >> BITS_DESCARTADOS;
    salida[i] = (cuadros[i] >> BITS_DESCARTADOS) - anterior;
  }
  return salida;
}

/** @param {Uint8Array} diferencias Se reemplaza en el lugar */
function decodificar(diferencias) {
  for (let i = BYTES_POR_CUADRO; i < diferencias.length; i++) {
    diferencias[i] += diferencias[i - BYTES_POR_CUADRO];
  }
  for (let i = 0; i < diferencias.length; i++) {
    diferencias[i] = diferencias[i] << BITS_DESCARTADOS | CENTRO;
  }
  return diferencias;
}
