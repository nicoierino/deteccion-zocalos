import { compararCuadro, compararRapido } from './comparacion.js';
import { BYTES_POR_CUADRO, CUADROS_POR_SEGUNDO_DE_LA_PIEZA, CUADROS_POR_SEGUNDO_DEL_AIRE } from './grilla.js';

const MS_ENTRE_CUADROS_DEL_AIRE = 1000 / CUADROS_POR_SEGUNDO_DEL_AIRE;
const MS_ENTRE_CUADROS_DE_LA_PIEZA = 1000 / CUADROS_POR_SEGUNDO_DE_LA_PIEZA;
const FASES = CUADROS_POR_SEGUNDO_DE_LA_PIEZA / CUADROS_POR_SEGUNDO_DEL_AIRE;
/** Momentos de la pieza que se miran para descartar rápido, como proporción de su duración */
const MOMENTOS_DEL_DESCARTE = [0.5, 0.25, 0.75];
const MINIMO_DEL_DESCARTE = 0.55;
/** Parte de la pieza que tiene que verse dentro del rango: si empieza o termina afuera, igual se encuentra */
const MINIMO_A_LA_VISTA = 0.6;
/** Por debajo de esto no se informa la aparición */
const MINIMO_INFORMADO = 0.1;

/** @typedef {import('../aire/lineaDeTiempo.js').Aire} Aire */
/** @typedef {import('./pieza.js').Pieza} Pieza */
/** @typedef {{ inicio: number, coincidencia: number }} Aparicion Milisegundos locales y parecido de 0 a 1 */

/**
 * Busca una pieza en el aire y devuelve sus apariciones, de la más a la menos parecida.
 *
 * Prueba cada momento posible de inicio, en pasos de un octavo de segundo, y compara cada cuadro del aire con el cuadro de la
 * pieza que le toca según su hora. Trabajar con horas y no con posiciones hace que un corte entre archivos no se note.
 * @param {Aire} aire
 * @param {Pieza} pieza
 * @returns {Aparicion[]}
 */
export function buscarPieza(aire, pieza) {
  const cuadrosEsperados = pieza.cuadros.filter(Boolean).length / FASES;
  const duracion = pieza.duracion * 1000;
  /** @type {Aparicion[]} */
  const candidatas = [];
  const probar = (/** @type {number} */ inicio, /** @type {number} */ primerCuadro) => {
    if (!pasaElDescarte(aire, pieza, inicio, primerCuadro)) {
      return;
    }
    const coincidencia = compararDesde(aire, pieza, inicio, primerCuadro, cuadrosEsperados);
    if (coincidencia >= MINIMO_INFORMADO) {
      candidatas.push({ inicio, coincidencia });
    }
  };
  for (let atras = duracion * (1 - MINIMO_A_LA_VISTA); atras >= MS_ENTRE_CUADROS_DEL_AIRE; atras -= MS_ENTRE_CUADROS_DE_LA_PIEZA) {
    probar(aire.tiempos[0] - atras, 0);
  }
  for (let i = 0; i < aire.tiempos.length; i++) {
    for (let fase = 0; fase < FASES; fase++) {
      probar(aire.tiempos[i] - fase * MS_ENTRE_CUADROS_DE_LA_PIEZA, i);
    }
  }
  return quedarseConLasMejores(candidatas, duracion);
}

/**
 * @param {Aire} aire
 * @param {Pieza} pieza
 * @param {number} inicio
 * @param {number} primerCuadro
 */
function pasaElDescarte({ cuadros, tiempos }, pieza, inicio, primerCuadro) {
  let suma = 0;
  let mirados = 0;
  for (const momento of MOMENTOS_DEL_DESCARTE) {
    const instante = inicio + momento * pieza.duracion * 1000;
    const i = Math.max(0, primerCuadro + Math.round((instante - tiempos[primerCuadro]) / MS_ENTRE_CUADROS_DEL_AIRE));
    const cuadro = i < tiempos.length ? pieza.cuadros[Math.round((tiempos[i] - inicio) / MS_ENTRE_CUADROS_DE_LA_PIEZA)] : null;
    if (!cuadro) {
      continue;
    }
    suma += compararRapido(cuadros, i * BYTES_POR_CUADRO, cuadro);
    mirados++;
    if (suma + MOMENTOS_DEL_DESCARTE.length - mirados < MINIMO_DEL_DESCARTE * MOMENTOS_DEL_DESCARTE.length) {
      return false;
    }
  }
  return mirados > 0 && suma / mirados >= MINIMO_DEL_DESCARTE;
}

/**
 * @param {Aire} aire
 * @param {Pieza} pieza
 * @param {number} inicio
 * @param {number} primerCuadro
 * @param {number} cuadrosEsperados
 */
function compararDesde({ cuadros, tiempos }, pieza, inicio, primerCuadro, cuadrosEsperados) {
  let suma = 0;
  let comparados = 0;
  for (let i = primerCuadro; i < tiempos.length; i++) {
    const indice = Math.round((tiempos[i] - inicio) / MS_ENTRE_CUADROS_DE_LA_PIEZA);
    if (indice >= pieza.cuadros.length) {
      break;
    }
    const cuadro = pieza.cuadros[indice];
    if (cuadro) {
      suma += compararCuadro(cuadros, i * BYTES_POR_CUADRO, cuadro);
      comparados++;
    }
  }
  return comparados < cuadrosEsperados * MINIMO_A_LA_VISTA ? 0 : suma / comparados;
}

/**
 * Los momentos vecinos a una aparición también se parecen: de cada grupo queda el mejor.
 * @param {Aparicion[]} candidatas
 * @param {number} duracion
 */
function quedarseConLasMejores(candidatas, duracion) {
  /** @type {Aparicion[]} */
  const elegidas = [];
  for (const candidata of candidatas.sort((a, b) => b.coincidencia - a.coincidencia)) {
    if (elegidas.every(({ inicio }) => Math.abs(inicio - candidata.inicio) >= duracion)) {
      elegidas.push(candidata);
    }
  }
  return elegidas;
}
