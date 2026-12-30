import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { leerCatalogo } from '../../src/casos/catalogo.js';
import { mapearConLimite } from '../../src/comun/concurrencia.js';
import { leerConfiguracion, RUTAS } from '../../src/comun/configuracion.js';

describe('mapearConLimite', () => {
  it('respeta el límite y el orden', async () => {
    let activas = 0;
    let maximo = 0;
    const resultado = await mapearConLimite([30, 10, 20, 5], 2, async (demora) => {
      maximo = Math.max(maximo, ++activas);
      await new Promise((resolver) => setTimeout(resolver, demora));
      activas--;
      return demora * 2;
    });

    assert.deepEqual(resultado, [60, 20, 40, 10]);
    assert.equal(maximo, 2);
  });

  it('deja de tomar tareas cuando una falla', async () => {
    let iniciadas = 0;
    const promesa = mapearConLimite([1, 2, 3, 4], 1, async () => {
      iniciadas++;
      throw new Error('falla');
    });

    await assert.rejects(promesa, /falla/);
    assert.equal(iniciadas, 1);
  });
});

describe('leerConfiguracion', () => {
  it('rechaza valores inválidos diciendo cuál es', () => {
    assert.throws(() => leerConfiguracion({ VIDEOS_A_LA_VEZ: 'muchos' }), { codigo: 'DATOS_INVALIDOS', message: /VIDEOS_A_LA_VEZ/ });
  });
});

describe('leerCatalogo', () => {
  it('acepta los casos y las piezas del repositorio', async () => {
    const { casos, piezas } = await leerCatalogo(RUTAS);

    assert.equal(casos.length, 30);
    assert.ok(piezas.length > 20);
  });

  it('rechaza un caso cuya pieza no está en el catálogo', async (t) => {
    const carpeta = await mkdtemp(path.join(tmpdir(), 'zocalos-'));
    t.after(() => rm(carpeta, { recursive: true, force: true }));
    const { piezas } = await leerCatalogo(RUTAS);
    const rutas = { casos: RUTAS.casos, piezas: path.join(carpeta, 'piezas.json') };
    await writeFile(rutas.piezas, JSON.stringify(piezas.slice(0, 1)));

    await assert.rejects(leerCatalogo(rutas), { codigo: 'DATOS_INVALIDOS', message: /no está en el catálogo/ });
  });
});
