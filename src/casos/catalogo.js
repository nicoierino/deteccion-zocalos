import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { ErrorOperativo } from '../comun/errores.js';
import { validar } from '../comun/validacion.js';
import { VEREDICTOS } from '../deteccion/veredicto.js';

const id = z.string().regex(/^\d{19}$/, 'Un id del MAM tiene 19 dígitos');
const fechaYHora = z.iso.datetime({ local: true });
const nombreDeVideo = z.string().regex(/^[\w-]+\.mp4$/);

const esquemaDePieza = z.strictObject({
  id,
  anunciante: z.string().min(1),
  descripcion: z.string().min(1),
  alta: z.iso.date(),
  tieneVideo: z.boolean(),
});

const esquemaDeCaso = z.strictObject({
  id: z.string().regex(/^[\w-]+$/),
  idEmpresa: z.int().min(1),
  idSenal: z.int().min(1),
  ventana: z.strictObject({ desde: fechaYHora, hasta: fechaYHora }).refine(({ desde, hasta }) => desde < hasta, 'La ventana termina antes de empezar'),
  pieza: id,
  fragmento: z.strictObject({ archivo: nombreDeVideo, inicio: fechaYHora }).nullable(),
  esperado: z.strictObject({ veredicto: z.enum(Object.values(VEREDICTOS)), pieza: id.nullable(), hora: fechaYHora.nullable() }),
  horaSegunMediaInbox: fechaYHora.nullable(),
  nota: z.string().optional(),
});

/** @typedef {z.infer<typeof esquemaDePieza>} FichaDePieza */
/** @typedef {z.infer<typeof esquemaDeCaso>} Caso */

/** @param {{ casos: string, piezas: string }} rutas */
export async function leerCatalogo(rutas) {
  const [casos, piezas] = await Promise.all([
    leerJson(rutas.casos, z.array(esquemaDeCaso).min(1)),
    leerJson(rutas.piezas, z.array(esquemaDePieza).min(1)),
  ]);
  sinRepetidos(casos, rutas.casos);
  sinRepetidos(piezas, rutas.piezas);
  const porId = new Map(piezas.map((pieza) => [pieza.id, pieza]));
  for (const caso of casos) {
    for (const idDePieza of [caso.pieza, caso.esperado.pieza]) {
      if (idDePieza && !porId.has(idDePieza)) {
        throw new ErrorOperativo('DATOS_INVALIDOS', `El caso ${caso.id} usa una pieza que no está en el catálogo: ${idDePieza}`);
      }
    }
  }
  return { casos, piezas, porId };
}

/**
 * @template {z.ZodType} T
 * @param {string} archivo
 * @param {T} esquema
 */
async function leerJson(archivo, esquema) {
  let datos;
  try {
    datos = JSON.parse(await readFile(archivo, 'utf8'));
  } catch (causa) {
    throw new ErrorOperativo('DATOS_INVALIDOS', `No se pudo leer ${archivo}`, { cause: causa });
  }
  return validar(esquema, datos, archivo);
}

/**
 * @param {readonly { id: string }[]} elementos
 * @param {string} archivo
 */
function sinRepetidos(elementos, archivo) {
  if (new Set(elementos.map((elemento) => elemento.id)).size !== elementos.length) {
    throw new ErrorOperativo('DATOS_INVALIDOS', `Hay ids repetidos en ${archivo}`);
  }
}
