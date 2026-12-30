import path from 'node:path';
import { mapearConLimite } from '../comun/concurrencia.js';
import { RUTAS } from '../comun/configuracion.js';
import { cargarPieza } from '../deteccion/pieza.js';

/**
 * @param {{ FFMPEG: string, VIDEOS_A_LA_VEZ: number }} configuracion
 * @param {readonly import('../casos/catalogo.js').FichaDePieza[]} fichas
 * @returns {Promise<Map<string, import('../deteccion/pieza.js').Pieza>>}
 */
export async function cargarPiezas({ FFMPEG, VIDEOS_A_LA_VEZ }, fichas) {
  const conVideo = fichas.filter(({ tieneVideo }) => tieneVideo);
  const piezas = await mapearConLimite(conVideo, VIDEOS_A_LA_VEZ, ({ id }) => cargarPieza(FFMPEG, path.join(RUTAS.videosDePiezas, `${id}.mp4`)));
  return new Map(conVideo.map(({ id }, i) => [id, piezas[i]]));
}
