import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ALTO_DE_CUADRO, ANCHO_DE_CUADRO } from '../../src/deteccion/grilla.js';
import { armarPieza } from '../../src/deteccion/pieza.js';
import { azar, crearPieza } from '../apoyo/fabrica.js';

const BYTES = ANCHO_DE_CUADRO * ALTO_DE_CUADRO * 3;

describe('armarPieza', () => {
  it('toma como fondo el color más repetido, cualquiera sea', () => {
    for (const fondo of [[19, 255, 8], [234, 0, 245], [0, 0, 0]]) {
      const imagen = Buffer.alloc(BYTES, Buffer.from(fondo));
      imagen.fill(200, 280 * ANCHO_DE_CUADRO * 3, 340 * ANCHO_DE_CUADRO * 3);

      const pieza = armarPieza([imagen], 'prueba');

      assert.deepEqual(pieza.fondo, fondo);
      assert.ok(pieza.cuadros[0]?.colores.every((valor) => valor === 200));
    }
  });

  it('deja en null los cuadros donde todavía no apareció el zócalo', () => {
    const vacia = Buffer.alloc(BYTES, Buffer.from([19, 255, 8]));
    const conZocalo = Buffer.from(vacia).fill(200, 280 * ANCHO_DE_CUADRO * 3, 340 * ANCHO_DE_CUADRO * 3);

    const { cuadros } = armarPieza([vacia, conZocalo], 'prueba');

    assert.equal(cuadros[0], null);
    assert.notEqual(cuadros[1], null);
  });

  it('rechaza un video a pantalla completa', () => {
    const sortear = azar(3);
    const imagen = Buffer.from(Array.from({ length: BYTES }, () => sortear() * 256));

    assert.throws(() => armarPieza([imagen], 'spot.mp4'), { codigo: 'PIEZA_SIN_FONDO' });
  });

  it('no compara puntos del fondo', () => {
    const { cuadros } = crearPieza();
    const colores = cuadros[0]?.colores ?? [];

    for (let i = 0; i < colores.length; i += 3) {
      assert.ok(!(colores[i] === 234 && colores[i + 1] === 0 && colores[i + 2] === 245));
    }
  });
});
