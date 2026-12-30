import { spawn } from 'node:child_process';
import { ErrorOperativo } from '../comun/errores.js';

const MAXIMO_DE_ERROR = 2000;

/**
 * Corre ffmpeg sin intérprete de comandos y entrega la salida a medida que llega.
 * @param {string} programa
 * @param {readonly string[]} argumentos
 * @param {(bloque: Buffer) => void} alRecibir
 * @returns {Promise<void>}
 */
export function ejecutar(programa, argumentos, alRecibir) {
  return new Promise((resolver, rechazar) => {
    const proceso = spawn(programa, argumentos, { shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let detalle = '';
    proceso.stdout.on('data', (bloque) => {
      try {
        alRecibir(bloque);
      } catch (error) {
        proceso.kill();
        rechazar(error);
      }
    });
    proceso.stderr.on('data', (bloque) => {
      detalle = (detalle + bloque).slice(-MAXIMO_DE_ERROR);
    });
    proceso.on('error', (causa) => {
      rechazar(new ErrorOperativo('FFMPEG_NO_DISPONIBLE', `No se pudo ejecutar "${programa}". ¿Está instalado y en el PATH?`, { cause: causa }));
    });
    proceso.on('close', (codigo) => {
      if (codigo === 0) {
        resolver();
      } else {
        rechazar(new ErrorOperativo('VIDEO_ILEGIBLE', `${programa} terminó con código ${codigo}: ${detalle.trim()}`));
      }
    });
  });
}

/**
 * Decodifica un video y entrega sus cuadros RGB de a uno. El búfer se reutiliza: quien lo necesite después tiene que copiarlo.
 * @param {{ ffmpeg: string, archivo: string, filtro: string, bytesPorCuadro: number, desdeSegundo?: number, hilos?: number }} pedido
 * @param {(cuadro: Buffer, indice: number) => void} alRecibirCuadro
 * @returns {Promise<number>} Cantidad de cuadros
 */
export async function decodificarCuadros({ ffmpeg, archivo, filtro, bytesPorCuadro, desdeSegundo = 0, hilos = 2 }, alRecibirCuadro) {
  const cuadro = Buffer.allocUnsafe(bytesPorCuadro);
  let ocupado = 0;
  let cantidad = 0;
  // Sin el filtro de bordes de H.264 decodifica un 30 % más rápido y la diferencia de imagen queda muy por debajo de la tolerancia.
  const argumentos = [
    '-v', 'error', '-threads', String(hilos), '-skip_loop_filter', 'all', '-flags2', 'fast',
    ...(desdeSegundo > 0 ? ['-ss', String(desdeSegundo)] : []),
    '-i', archivo, '-an', '-sn', '-vf', filtro, '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1',
  ];
  await ejecutar(ffmpeg, argumentos, (bloque) => {
    let leido = 0;
    while (leido < bloque.length) {
      const copiados = bloque.copy(cuadro, ocupado, leido, leido + bytesPorCuadro - ocupado);
      leido += copiados;
      ocupado += copiados;
      if (ocupado === bytesPorCuadro) {
        alRecibirCuadro(cuadro, cantidad++);
        ocupado = 0;
      }
    }
  });
  if (cantidad === 0) {
    throw new ErrorOperativo('VIDEO_ILEGIBLE', `El video no tiene cuadros: ${archivo}`);
  }
  return cantidad;
}
