export const VEREDICTOS = Object.freeze({
  DETECTADA: 'DETECTADA',
  OTRA_PIEZA: 'OTRA PIEZA',
  DUDOSA: 'DUDOSA',
  NO_ENCONTRADA: 'NO ENCONTRADA',
  NO_COMPROBABLE: 'NO COMPROBABLE',
});

/** Los dos cortes salen de medir los 30 programas: ver docs/resultados.md */
export const MINIMO_DETECTADA = 0.5;
export const MINIMO_DUDOSA = 0.35;

/** @typedef {{ pieza: string, inicio: number, coincidencia: number }} Hallazgo */

/**
 * Busca primero la pieza pautada y solo si no aparece prueba las otras del anunciante.
 * @param {string | null} pautada `null` si no se tiene el video
 * @param {readonly string[]} opciones
 * @param {(pieza: string) => { inicio: number, coincidencia: number } | undefined} buscarMejor
 * @returns {{ veredicto: string, hallazgo: Hallazgo | null }}
 */
export function decidir(pautada, opciones, buscarMejor) {
  /** @type {Hallazgo | null} */
  let mejor = null;
  for (const pieza of pautada ? [pautada, ...opciones] : opciones) {
    const aparicion = buscarMejor(pieza);
    if (!aparicion) {
      continue;
    }
    const hallazgo = { pieza, ...aparicion };
    if (hallazgo.coincidencia >= MINIMO_DETECTADA) {
      return { veredicto: pieza === pautada ? VEREDICTOS.DETECTADA : VEREDICTOS.OTRA_PIEZA, hallazgo };
    }
    if (!mejor || hallazgo.coincidencia > mejor.coincidencia) {
      mejor = hallazgo;
    }
  }
  if (mejor && mejor.coincidencia >= MINIMO_DUDOSA) {
    return { veredicto: VEREDICTOS.DUDOSA, hallazgo: mejor };
  }
  return { veredicto: pautada ? VEREDICTOS.NO_ENCONTRADA : VEREDICTOS.NO_COMPROBABLE, hallazgo: null };
}
