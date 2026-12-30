import { z } from 'zod';
import { ErrorOperativo } from './errores.js';

/**
 * @template {z.ZodType} T
 * @param {T} esquema
 * @param {unknown} datos
 * @param {string} origen Qué se está validando, para el mensaje de error
 * @returns {z.infer<T>}
 */
export function validar(esquema, datos, origen) {
  const resultado = esquema.safeParse(datos);
  if (!resultado.success) {
    throw new ErrorOperativo('DATOS_INVALIDOS', `${origen}:\n${z.prettifyError(resultado.error)}`);
  }
  return resultado.data;
}
