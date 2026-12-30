import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { unirHuellas } from '../../src/aire/lineaDeTiempo.js';
import { aMilisegundos } from '../../src/comun/horas.js';
import { buscarPieza } from '../../src/deteccion/busqueda.js';
import { crearHuella, crearPieza } from '../apoyo/fabrica.js';

const INICIO = aMilisegundos('2026-12-28T18:55:00');
const PRECISION = 500;

describe('buscarPieza', () => {
  it('encuentra la pieza a la hora en que salió', () => {
    const pieza = crearPieza();
    const emitida = INICIO + 21_300;
    const aire = unirHuellas([crearHuella({ inicio: INICIO, segundos: 60, emisiones: [{ pieza, inicio: emitida }] })]);

    const [mejor] = buscarPieza(aire, pieza);

    assert.ok(mejor.coincidencia > 0.85, `coincidencia ${mejor.coincidencia}`);
    assert.ok(Math.abs(mejor.inicio - emitida) <= PRECISION, `diferencia ${mejor.inicio - emitida} ms`);
  });

  it('no confunde una pieza con otra que ocupa el mismo lugar', () => {
    const emitida = crearPieza({ semilla: 1 });
    const otra = crearPieza({ semilla: 2 });
    const aire = unirHuellas([crearHuella({ inicio: INICIO, segundos: 60, emisiones: [{ pieza: emitida, inicio: INICIO + 20_000 }] })]);

    const apariciones = buscarPieza(aire, otra);

    assert.ok((apariciones[0]?.coincidencia ?? 0) < 0.35);
  });

  it('informa cada salida una sola vez cuando la pieza se emite dos veces', () => {
    const pieza = crearPieza();
    const emisiones = [10_000, 40_000].map((demora) => ({ pieza, inicio: INICIO + demora }));
    const aire = unirHuellas([crearHuella({ inicio: INICIO, segundos: 60, emisiones })]);

    const seguras = buscarPieza(aire, pieza).filter(({ coincidencia }) => coincidencia > 0.5);

    assert.equal(seguras.length, 2);
  });

  // Los archivos no empiezan en un múltiplo de medio segundo: los cuadros de uno y otro lado del corte quedan corridos.
  for (const [parte, segundosAntes] of [['al principio', 1.2], ['en la mitad', 3.1], ['al final', 5.2]]) {
    it(`encuentra entero un zócalo cortado entre dos archivos ${parte}`, () => {
      const pieza = crearPieza();
      const corte = INICIO + 30_170;
      const emitida = corte - Number(segundosAntes) * 1000;
      const emisiones = [{ pieza, inicio: emitida }];
      const antes = crearHuella({ inicio: INICIO, segundos: 30.17, emisiones });
      const despues = crearHuella({ inicio: corte, segundos: 30, semilla: 7, emisiones });

      const [mejor] = buscarPieza(unirHuellas([despues, antes]), pieza);

      assert.ok(mejor.coincidencia > 0.85, `coincidencia ${mejor.coincidencia}`);
      assert.ok(Math.abs(mejor.inicio - emitida) <= PRECISION);
    });
  }

  it('encuentra un zócalo que ya había empezado cuando empieza el rango', () => {
    const pieza = crearPieza();
    const emitida = INICIO - 2000;
    const aire = unirHuellas([crearHuella({ inicio: INICIO, segundos: 30, emisiones: [{ pieza, inicio: emitida }] })]);

    const [mejor] = buscarPieza(aire, pieza);

    assert.ok(mejor.coincidencia > 0.85);
    assert.ok(Math.abs(mejor.inicio - emitida) <= PRECISION);
  });

  it('no devuelve nada cuando no hay aire', () => {
    assert.deepEqual(buscarPieza(unirHuellas([]), crearPieza()), []);
  });
});
