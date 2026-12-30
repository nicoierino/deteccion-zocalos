import { aMilisegundos, aTexto } from '../comun/horas.js';
import { buscarPieza } from '../deteccion/busqueda.js';
import { decidir, MINIMO_DUDOSA } from '../deteccion/veredicto.js';
import { elegirOpciones } from './opciones.js';

/** Diferencia de hora que se acepta contra lo anotado en el caso */
const TOLERANCIA_DE_HORA = 1000;

/** @typedef {import('./catalogo.js').Caso} Caso */
/** @typedef {import('./catalogo.js').FichaDePieza} FichaDePieza */
/** @typedef {import('../aire/lineaDeTiempo.js').Aire} Aire */
/** @typedef {import('../deteccion/pieza.js').Pieza} Pieza */

/**
 * @param {{ caso: Caso, aire: Aire, piezas: readonly FichaDePieza[], cargadas: ReadonlyMap<string, Pieza>, conControles: boolean }} pedido
 */
export function evaluarCaso({ caso, aire, piezas, cargadas, conControles }) {
  const ficha = /** @type {FichaDePieza} */ (piezas.find((pieza) => pieza.id === caso.pieza));
  const opciones = elegirOpciones(piezas, ficha, caso.ventana.desde.slice(0, 10));
  const buscarMejor = (/** @type {string} */ id) => buscarPieza(aire, /** @type {Pieza} */ (cargadas.get(id)))[0];

  const comienzo = performance.now();
  const { veredicto, hallazgo } = decidir(ficha.tieneVideo ? ficha.id : null, opciones.map(({ id }) => id), buscarMejor);
  const milisegundos = performance.now() - comienzo;

  const resultado = {
    caso: caso.id,
    anunciante: ficha.anunciante,
    piezaPautada: ficha.id,
    veredicto,
    piezaEmitida: hallazgo?.pieza ?? null,
    hora: hallazgo ? aTexto(hallazgo.inicio) : null,
    coincidencia: hallazgo ? redondear(hallazgo.coincidencia) : null,
    milisegundos: redondear(milisegundos),
    segundosDeAire: Math.round(aire.tiempos.length / 2),
    correcto: esLoEsperado(caso, veredicto, hallazgo),
  };
  return conControles ? { ...resultado, controles: buscarControles(piezas, ficha.anunciante, buscarMejor) } : resultado;
}

/**
 * @param {Caso} caso
 * @param {string} veredicto
 * @param {{ pieza: string, inicio: number } | null} hallazgo
 */
function esLoEsperado({ esperado }, veredicto, hallazgo) {
  const mismaHora = esperado.hora === null || (hallazgo !== null && Math.abs(hallazgo.inicio - aMilisegundos(esperado.hora)) <= TOLERANCIA_DE_HORA);
  return veredicto === esperado.veredicto && (hallazgo?.pieza ?? null) === esperado.pieza && mismaHora;
}

/**
 * Busca las piezas de los demás anunciantes: lo que supere el mínimo es una falsa alarma o una emisión real para mirar.
 * @param {readonly FichaDePieza[]} piezas
 * @param {string} anunciante
 * @param {(id: string) => { inicio: number, coincidencia: number } | undefined} buscarMejor
 */
function buscarControles(piezas, anunciante, buscarMejor) {
  const ajenas = piezas.filter((pieza) => pieza.tieneVideo && pieza.anunciante !== anunciante);
  const hallazgos = ajenas.flatMap(({ id, descripcion }) => {
    const mejor = buscarMejor(id);
    return mejor ? [{ pieza: id, descripcion, hora: aTexto(mejor.inicio), coincidencia: redondear(mejor.coincidencia) }] : [];
  }).sort((a, b) => b.coincidencia - a.coincidencia);
  return {
    buscadas: ajenas.length,
    maximo: hallazgos[0] ?? null,
    alarmas: hallazgos.filter(({ coincidencia }) => coincidencia >= MINIMO_DUDOSA),
  };
}

/** @param {number} numero */
function redondear(numero) {
  return Math.round(numero * 1000) / 1000;
}
