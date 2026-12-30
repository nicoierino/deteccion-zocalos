/**
 * Los puntos de la imagen que se comparan. Pieza y aire se emiten en la misma posición, así que alcanza con mirar los mismos
 * puntos en los dos: uno cada 16 píxeles de un cuadro de 640x360.
 */
export const ANCHO_DE_CUADRO = 640;
export const ALTO_DE_CUADRO = 360;
export const PASO = 16;
export const COLUMNAS = 40;
export const FILAS = 23;
export const PUNTOS = COLUMNAS * FILAS;
export const BYTES_POR_CUADRO = PUNTOS * 3;

export const CUADROS_POR_SEGUNDO_DEL_AIRE = 2;
export const CUADROS_POR_SEGUNDO_DE_LA_PIEZA = 8;

/**
 * El alto se completa a 368 (23 x 16) para que cada punto caiga en el centro de su celda.
 * @param {number} cuadrosPorSegundo
 */
export function filtroDeGrilla(cuadrosPorSegundo) {
  return `fps=${cuadrosPorSegundo}:start_time=0,scale=${ANCHO_DE_CUADRO}:${ALTO_DE_CUADRO},format=rgb24,` +
    `pad=${ANCHO_DE_CUADRO}:${FILAS * PASO},scale=${COLUMNAS}:${FILAS}:flags=neighbor`;
}
