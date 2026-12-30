import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { unirHuellas } from '../../src/aire/lineaDeTiempo.js';
import { aMilisegundos } from '../../src/comun/horas.js';
import { BYTES_POR_CUADRO } from '../../src/deteccion/grilla.js';
import { crearHuella } from '../apoyo/fabrica.js';

const INICIO = aMilisegundos('2026-12-28T18:55:00');

describe('unirHuellas', () => {
  it('deja las horas en orden y sin repetir cuando dos archivos se pisan', () => {
    const huellas = [crearHuella({ inicio: INICIO + 9000, segundos: 10 }), crearHuella({ inicio: INICIO, segundos: 10 })];

    const { tiempos, cuadros } = unirHuellas(huellas);

    assert.ok(tiempos.every((tiempo, i) => i === 0 || tiempo > tiempos[i - 1]));
    assert.equal(cuadros.length, tiempos.length * BYTES_POR_CUADRO);
    assert.equal(tiempos[tiempos.length - 1], INICIO + 18_500);
  });

  it('recorta al rango pedido', () => {
    const { tiempos } = unirHuellas([crearHuella({ inicio: INICIO, segundos: 60 })], { desde: INICIO + 10_000, hasta: INICIO + 20_000 });

    assert.equal(tiempos[0], INICIO + 10_000);
    assert.equal(tiempos.length, 20);
  });
});
