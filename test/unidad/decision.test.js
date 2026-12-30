import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { elegirOpciones } from '../../src/casos/opciones.js';
import { decidir, VEREDICTOS } from '../../src/deteccion/veredicto.js';

/** @param {Record<string, number>} coincidencias */
const buscadorCon = (coincidencias) => (/** @type {string} */ pieza) =>
  pieza in coincidencias ? { inicio: 0, coincidencia: coincidencias[pieza] } : undefined;

describe('decidir', () => {
  it('da DETECTADA sin buscar las opciones cuando aparece la pautada', () => {
    /** @type {string[]} */
    const buscadas = [];
    const { veredicto } = decidir('pautada', ['otra'], (pieza) => {
      buscadas.push(pieza);
      return { inicio: 0, coincidencia: 0.9 };
    });

    assert.equal(veredicto, VEREDICTOS.DETECTADA);
    assert.deepEqual(buscadas, ['pautada']);
  });

  for (const { titulo, pautada, coincidencias, veredicto, pieza } of [
    { titulo: 'OTRA PIEZA cuando salió una opción', pautada: 'a', coincidencias: { a: 0.1, b: 0.9 }, veredicto: VEREDICTOS.OTRA_PIEZA, pieza: 'b' },
    { titulo: 'DUDOSA con la más parecida cuando ninguna alcanza', pautada: 'a', coincidencias: { a: 0.36, b: 0.4 }, veredicto: VEREDICTOS.DUDOSA, pieza: 'b' },
    { titulo: 'NO ENCONTRADA cuando nada se parece', pautada: 'a', coincidencias: { a: 0.2 }, veredicto: VEREDICTOS.NO_ENCONTRADA, pieza: undefined },
    { titulo: 'NO COMPROBABLE cuando falta el video de la pautada', pautada: null, coincidencias: {}, veredicto: VEREDICTOS.NO_COMPROBABLE, pieza: undefined },
  ]) {
    it(`da ${titulo}`, () => {
      const resultado = decidir(pautada, ['b'], buscadorCon(coincidencias));

      assert.equal(resultado.veredicto, veredicto);
      assert.equal(resultado.hallazgo?.pieza, pieza);
    });
  }
});

describe('elegirOpciones', () => {
  const ficha = (/** @type {string} */ id, /** @type {string} */ alta, cambios = {}) =>
    ({ id, alta, anunciante: 'cronista', descripcion: id, tieneVideo: true, ...cambios });

  it('elige las tres más nuevas del mismo anunciante dadas de alta hasta ese día', () => {
    const pautada = ficha('pautada', '2026-11-17');
    const piezas = [
      pautada, ficha('vieja', '2025-01-01'), ficha('marzo', '2026-03-01'), ficha('julio', '2026-07-01'), ficha('noviembre', '2026-11-20'),
      ficha('futura', '2026-12-29'), ficha('ajena', '2026-12-01', { anunciante: 'rafting' }), ficha('sin video', '2026-12-01', { tieneVideo: false }),
    ];

    const elegidas = elegirOpciones(piezas, pautada, '2026-12-28');

    assert.deepEqual(elegidas.map(({ id }) => id), ['noviembre', 'julio', 'marzo']);
  });
});
