import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { generarHuella } from '../../src/aire/huella.js';
import { unirHuellas } from '../../src/aire/lineaDeTiempo.js';
import { leerConfiguracion } from '../../src/comun/configuracion.js';
import { aMilisegundos, aTexto } from '../../src/comun/horas.js';
import { buscarPieza } from '../../src/deteccion/busqueda.js';
import { cargarPieza } from '../../src/deteccion/pieza.js';
import { ejecutar } from '../../src/video/ffmpeg.js';

const { FFMPEG } = leerConfiguracion();
const AMERICA = { idEmpresa: 1, idSenal: 1 };
const INICIO = '2026-12-28T18:55:00.000';
const SEGUNDO_DE_EMISION = 12.4;
const CODIFICACION = ['-c:v', 'libx264', '-preset', 'ultrafast', '-b:v', '750k', '-pix_fmt', 'yuv420p', '-r', '25'];
const PIEZA = 'color=0xEA00F5:s=640x360:r=25:d=6[fondo];testsrc2=s=640x64:r=25:d=6[franja];[fondo][franja]overlay=0:272';

/** @param {string[]} argumentos */
const ffmpeg = (...argumentos) => ejecutar(FFMPEG, ['-v', 'error', '-y', ...argumentos], () => {});

describe('detección sobre videos comprimidos', () => {
  /** @type {string} */
  let carpeta;
  /** @type {string} */
  let pieza;
  /** @type {string} */
  let aire;

  before(async () => {
    carpeta = await mkdtemp(path.join(tmpdir(), 'zocalos-'));
    pieza = path.join(carpeta, 'pieza.mp4');
    aire = path.join(carpeta, 'aire.mp4');
    await ffmpeg('-filter_complex', PIEZA, ...CODIFICACION, pieza);
    await ffmpeg('-f', 'lavfi', '-i', 'testsrc=s=640x360:r=25:d=30', '-i', pieza, '-filter_complex',
      `[1:v]colorkey=0xEA00F5:0.3:0.05,setpts=PTS+${SEGUNDO_DE_EMISION}/TB[z];[0:v][z]overlay=eof_action=pass`, ...CODIFICACION, aire);
  });
  after(() => rm(carpeta, { recursive: true, force: true }));

  /** @param {import('../../src/aire/huella.js').Huella[]} huellas */
  const verificarHallazgo = async (huellas) => {
    const [mejor] = buscarPieza(unirHuellas(huellas), await cargarPieza(FFMPEG, pieza));
    assert.ok(mejor.coincidencia > 0.7, `coincidencia ${mejor.coincidencia}`);
    assert.ok(Math.abs(mejor.inicio - aMilisegundos(INICIO) - SEGUNDO_DE_EMISION * 1000) <= 500, aTexto(mejor.inicio));
  };

  it('encuentra el zócalo a su hora', async () => {
    await verificarHallazgo([await generarHuella({ ...AMERICA, ffmpeg: FFMPEG, archivo: aire, inicio: INICIO })]);
  });

  it('encuentra el zócalo partido en dos archivos', async () => {
    const corte = 15.24;
    const partes = [path.join(carpeta, 'a.mp4'), path.join(carpeta, 'b.mp4')];
    await ffmpeg('-i', aire, '-t', String(corte), ...CODIFICACION, partes[0]);
    await ffmpeg('-ss', String(corte), '-i', aire, ...CODIFICACION, partes[1]);

    await verificarHallazgo(await Promise.all([
      generarHuella({ ...AMERICA, ffmpeg: FFMPEG, archivo: partes[0], inicio: INICIO }),
      generarHuella({ ...AMERICA, ffmpeg: FFMPEG, archivo: partes[1], inicio: aTexto(aMilisegundos(INICIO) + corte * 1000) }),
    ]));
  });

  it('avisa cuando el archivo no es un video', async () => {
    await assert.rejects(cargarPieza(FFMPEG, import.meta.filename), { codigo: 'VIDEO_ILEGIBLE' });
  });

  it('avisa cuando no está ffmpeg', async () => {
    await assert.rejects(cargarPieza('ffmpeg-que-no-existe', pieza), { codigo: 'FFMPEG_NO_DISPONIBLE' });
  });
});
