/**
 * Error previsto: el mensaje alcanza para que quien usa el programa sepa qué corregir.
 * Cualquier otro error es una falla de programación y se informa con su traza completa.
 */
export class ErrorOperativo extends Error {
  /**
   * @param {string} codigo Identificador estable, por ejemplo `VIDEO_ILEGIBLE`
   * @param {string} mensaje
   * @param {{ cause?: unknown }} [opciones]
   */
  constructor(codigo, mensaje, opciones) {
    super(mensaje, opciones);
    this.name = 'ErrorOperativo';
    this.codigo = codigo;
  }
}
