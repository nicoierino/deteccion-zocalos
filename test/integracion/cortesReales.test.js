import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';
import { generarHuella } from '../../src/aire/huella.js';
import { unirHuellas } from '../../src/aire/lineaDeTiempo.js';
import { leerCatalogo } from '../../src/casos/catalogo.js';
import { leerConfiguracion, RUTAS } from '../../src/comun/configuracion.js';
import { aMilisegundos, aTexto } from '../../src/comun/horas.js';
import { buscarPieza } from '../../src/deteccion/busqueda.js';
import { CUADROS_POR_SEGUNDO_DEL_AIRE } from '../../src/deteccion/grilla.js';
import { cargarPieza } from '../../src/deteccion/pieza.js';
import { MINIMO_DETECTADA } from '../../src/deteccion/veredicto.js';

const { FFMPEG } = leerConfiguracion();
/** Uno por anunciante; SportClub es el de menor coincidencia de todos */
const CASOS = ['2026-12-28-cronista', '2026-12-04-rafting', '2026-12-01-aeropuertos', '2026-12-03-sportclub'];

describe('emisiones reales partidas a propósito en la mitad del zócalo', async () => {
  const { casos } = await leerCatalogo(RUTAS);
  for (const caso of casos.filter(({ id }) => CASOS.includes(id))) {
    it(`encuentra ${caso.id}`, async () => {
      const { fragmento, esperado, idEmpresa, idSenal } = caso;
      const senial = { idEmpresa, idSenal };
      assert.ok(fragmento && esperado.pieza && esperado.hora);
      const archivo = path.join(RUTAS.streaming, fragmento.archivo);
      const pieza = await cargarPieza(FFMPEG, path.join(RUTAS.videosDePiezas, `${esperado.pieza}.mp4`));
      const inicio = aMilisegundos(fragmento.inicio);
      const corte = (aMilisegundos(esperado.hora) - inicio) / 1000 + pieza.duracion / 2 + 0.17;
      const entera = await generarHuella({ ...senial, ffmpeg: FFMPEG, archivo, inicio: fragmento.inicio });
      const primera = { ...entera, cantidad: Math.ceil(corte * CUADROS_POR_SEGUNDO_DEL_AIRE) };
      const segunda = await generarHuella({ ...senial, ffmpeg: FFMPEG, archivo, inicio: aTexto(inicio + corte * 1000), desdeSegundo: corte });

      const [mejor] = buscarPieza(unirHuellas([primera, segunda]), pieza);

      assert.ok(mejor.coincidencia >= MINIMO_DETECTADA, `coincidencia ${mejor.coincidencia}`);
      assert.ok(Math.abs(mejor.inicio - aMilisegundos(esperado.hora)) <= 1000);
    });
  }
});
