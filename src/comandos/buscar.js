import { z } from 'zod';
import { leerAire } from '../aire/almacen.js';
import { leerCatalogo } from '../casos/catalogo.js';
import { RUTAS } from '../comun/configuracion.js';
import { ErrorOperativo } from '../comun/errores.js';
import { aMilisegundos, aTexto } from '../comun/horas.js';
import { validar } from '../comun/validacion.js';
import { buscarPieza } from '../deteccion/busqueda.js';
import { MINIMO_DUDOSA } from '../deteccion/veredicto.js';
import { cargarPiezas } from './cargarPiezas.js';

export const opciones = /** @type {const} */ ({
  pieza: { type: 'string' },
  desde: { type: 'string' },
  hasta: { type: 'string' },
});

const esquema = z.object({ pieza: z.string().min(1), desde: z.iso.datetime({ local: true }), hasta: z.iso.datetime({ local: true }) })
  .refine(({ desde, hasta }) => desde < hasta, 'El rango termina antes de empezar');

/**
 * Todas las apariciones de una pieza en un rango del que ya se tiene la huella.
 * @param {import('../principal.js').Contexto} contexto
 * @param {unknown} valores
 */
export async function ejecutar({ configuracion }, valores) {
  const { pieza: id, desde, hasta } = validar(esquema, valores, 'Opciones de buscar');
  const { porId } = await leerCatalogo(RUTAS);
  const ficha = porId.get(id);
  if (!ficha?.tieneVideo) {
    throw new ErrorOperativo('PIEZA_DESCONOCIDA', `No está el video de la pieza ${id}`);
  }
  const [aire, cargadas] = await Promise.all([
    leerAire(RUTAS.huellas, { desde: aMilisegundos(desde), hasta: aMilisegundos(hasta) }),
    cargarPiezas(configuracion, [ficha]),
  ]);
  const comienzo = performance.now();
  const apariciones = buscarPieza(aire, /** @type {import('../deteccion/pieza.js').Pieza} */ (cargadas.get(id)));
  return {
    correcto: true,
    pieza: ficha,
    milisegundos: Math.round(performance.now() - comienzo),
    apariciones: apariciones.filter(({ coincidencia }) => coincidencia >= MINIMO_DUDOSA)
      .map(({ inicio, coincidencia }) => ({ hora: aTexto(inicio), coincidencia: Math.round(coincidencia * 1000) / 1000 }))
      .sort((a, b) => a.hora.localeCompare(b.hora)),
  };
}
