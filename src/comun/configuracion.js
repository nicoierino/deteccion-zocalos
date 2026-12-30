import path from 'node:path';
import { availableParallelism } from 'node:os';
import { z } from 'zod';
import { validar } from './validacion.js';

export const RAIZ = path.resolve(import.meta.dirname, '../..');

export const RUTAS = Object.freeze({
  casos: path.join(RAIZ, 'casos', 'casos.json'),
  piezas: path.join(RAIZ, 'casos', 'piezas.json'),
  videosDePiezas: path.join(RAIZ, 'recursos', 'piezas'),
  streaming: path.join(RAIZ, 'recursos', 'streaming'),
  huellas: path.join(RAIZ, 'recursos', 'huellas'),
});

const esquema = z.object({
  FFMPEG: z.string().min(1).default('ffmpeg'),
  NIVEL_DE_REGISTRO: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'silent']).default('info'),
  VIDEOS_A_LA_VEZ: z.coerce.number().int().min(1).max(32).default(Math.max(1, Math.floor(availableParallelism() / 2))),
});

/** @param {NodeJS.ProcessEnv} [entorno] */
export function leerConfiguracion(entorno = process.env) {
  return Object.freeze(validar(esquema, entorno, 'Variables de entorno'));
}
