/**
 * Como `Promise.all` sobre `elementos.map(tarea)`, con un máximo de tareas a la vez. El resultado conserva el orden.
 * @template T, R
 * @param {readonly T[]} elementos
 * @param {number} limite
 * @param {(elemento: T, indice: number) => Promise<R>} tarea
 * @returns {Promise<R[]>}
 */
export async function mapearConLimite(elementos, limite, tarea) {
  /** @type {R[]} */
  const resultados = new Array(elementos.length);
  let siguiente = 0;
  let huboError = false;
  const trabajar = async () => {
    while (siguiente < elementos.length && !huboError) {
      const indice = siguiente++;
      try {
        resultados[indice] = await tarea(elementos[indice], indice);
      } catch (error) {
        huboError = true;
        throw error;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limite, elementos.length) }, trabajar));
  return resultados;
}
