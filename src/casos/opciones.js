export const MAXIMO_DE_OPCIONES = 3;

/** @typedef {import('./catalogo.js').FichaDePieza} FichaDePieza */

/**
 * Las otras piezas del anunciante que pudieron salir en lugar de la pautada: las más nuevas ya dadas de alta ese día.
 * Se agrupa por nombre de anunciante porque el maestro de spots carga la misma marca en clientes distintos.
 * @param {readonly FichaDePieza[]} piezas
 * @param {FichaDePieza} pautada
 * @param {string} fecha Día de la emisión, `2026-12-28`
 * @returns {FichaDePieza[]}
 */
export function elegirOpciones(piezas, pautada, fecha) {
  return piezas
    .filter((pieza) => pieza.tieneVideo && pieza.id !== pautada.id && pieza.anunciante === pautada.anunciante && pieza.alta <= fecha)
    .sort((a, b) => b.alta.localeCompare(a.alta) || b.id.localeCompare(a.id))
    .slice(0, MAXIMO_DE_OPCIONES);
}
