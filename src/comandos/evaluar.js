import path from 'node:path';
import { leerAire } from '../aire/almacen.js';
import { generarHuella } from '../aire/huella.js';
import { unirHuellas } from '../aire/lineaDeTiempo.js';
import { leerCatalogo } from '../casos/catalogo.js';
import { evaluarCaso } from '../casos/evaluacion.js';
import { mapearConLimite } from '../comun/concurrencia.js';
import { RUTAS } from '../comun/configuracion.js';
import { ErrorOperativo } from '../comun/errores.js';
import { aMilisegundos } from '../comun/horas.js';
import { cargarPiezas } from './cargarPiezas.js';

export const opciones = /** @type {const} */ ({
  caso: { type: 'string' },
  programas: { type: 'boolean', default: false },
  controles: { type: 'boolean', default: false },
});

/** @typedef {import('../casos/catalogo.js').Caso} Caso */
/** @typedef {import('../principal.js').Contexto} Contexto */

/**
 * Compara lo que detecta el programa con lo anotado en cada caso.
 * @param {Contexto} contexto
 * @param {{ caso?: string, programas: boolean, controles: boolean }} valores
 */
export async function ejecutar({ configuracion, registro }, valores) {
  const catalogo = await leerCatalogo(RUTAS);
  const elegidos = catalogo.casos.filter((caso) => (!valores.caso || caso.id === valores.caso) && (valores.programas || caso.fragmento));
  if (elegidos.length === 0) {
    throw new ErrorOperativo('SIN_CASOS', valores.caso ? `No hay un caso con fragmento llamado ${valores.caso}` : 'No hay casos para evaluar');
  }
  const cargadas = await cargarPiezas(configuracion, catalogo.piezas);
  const leer = valores.programas ? leerPrograma : (/** @type {Caso} */ caso) => leerFragmento(configuracion.FFMPEG, caso);

  /** @type {string[]} */
  const omitidos = [];
  const evaluados = await mapearConLimite(elegidos, valores.programas ? 1 : configuracion.VIDEOS_A_LA_VEZ, async (caso) => {
    try {
      const resultado = evaluarCaso({ caso, aire: await leer(caso), piezas: catalogo.piezas, cargadas, conControles: valores.controles });
      registro.debug(resultado, 'Caso evaluado');
      return resultado;
    } catch (error) {
      if (valores.programas && error instanceof ErrorOperativo && error.codigo === 'AIRE_INCOMPLETO') {
        registro.debug({ caso: caso.id, motivo: error.message }, 'Caso omitido: no está la huella del programa');
        omitidos.push(caso.id);
        return null;
      }
      throw error;
    }
  });
  const resultados = evaluados.filter((resultado) => resultado !== null);
  const correctos = resultados.filter(({ correcto }) => correcto).length;
  return {
    correcto: resultados.length > 0 && correctos === resultados.length,
    resumen: { evaluados: resultados.length, correctos, omitidos },
    resultados,
  };
}

/** @param {Caso} caso */
function leerPrograma({ idEmpresa, idSenal, ventana }) {
  return leerAire(RUTAS.huellas, { idEmpresa, idSenal }, { desde: aMilisegundos(ventana.desde), hasta: aMilisegundos(ventana.hasta) });
}

/**
 * @param {string} ffmpeg
 * @param {Caso} caso
 */
async function leerFragmento(ffmpeg, { idEmpresa, idSenal, fragmento }) {
  const { archivo, inicio } = /** @type {NonNullable<Caso['fragmento']>} */ (fragmento);
  return unirHuellas([await generarHuella({ ffmpeg, archivo: path.join(RUTAS.streaming, archivo), idEmpresa, idSenal, inicio })]);
}
