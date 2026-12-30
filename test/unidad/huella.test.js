import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { leerAire, rutaDeHuella } from '../../src/aire/almacen.js';
import { guardarHuella, leerHuella } from '../../src/aire/huella.js';
import { aMilisegundos } from '../../src/comun/horas.js';
import { crearHuella } from '../apoyo/fabrica.js';

const AMERICA = { idEmpresa: 1, idSenal: 1 };
const INICIO = aMilisegundos('2026-12-28T18:55:07.760');

describe('huellas en disco', () => {
  /** @type {string} */
  let carpeta;
  beforeEach(async () => {
    carpeta = await mkdtemp(path.join(tmpdir(), 'zocalos-'));
  });
  afterEach(() => rm(carpeta, { recursive: true, force: true }));

  /** @param {import('../../src/aire/huella.js').Huella} huella */
  const guardar = async (huella) => {
    const archivo = path.join(carpeta, rutaDeHuella(huella));
    await guardarHuella(archivo, huella);
    return archivo;
  };

  it('se leen con la misma hora y casi los mismos colores con que se guardaron', async () => {
    const original = crearHuella({ inicio: INICIO, segundos: 5 });

    const leida = await leerHuella(await guardar(original));

    assert.equal(leida.inicio, '2026-12-28T18:55:07.760');
    assert.equal(leida.cantidad, original.cantidad);
    assert.ok(leida.cuadros.every((valor, i) => Math.abs(valor - original.cuadros[i]) <= 4));
    assert.equal(leida.duracion, 5);
    assert.equal(leida.archivoOrigen, 'prueba.mp4');
    assert.deepEqual(await readdir(path.join(carpeta, '1', '1', '2026', '12', '28')), ['2026-12-28__18-55-07.760.huella']);
  });

  it('avisan cuando el archivo está dañado', async () => {
    const archivo = await guardar(crearHuella({ inicio: INICIO, segundos: 5 }));
    await writeFile(archivo, (await readFile(archivo)).subarray(0, -500));

    await assert.rejects(leerHuella(archivo), { codigo: 'HUELLA_INVALIDA' });
  });

  it('se juntan las de un rango que abarca varios archivos', async () => {
    await guardar(crearHuella({ inicio: INICIO, segundos: 10 }));
    await guardar(crearHuella({ inicio: INICIO + 10_000, segundos: 10 }));

    const { tiempos } = await leerAire(carpeta, AMERICA, { desde: INICIO + 5000, hasta: INICIO + 15_000 });

    assert.equal(tiempos.length, 20);
  });

  it('avisan cuando falta un archivo del medio', async () => {
    await guardar(crearHuella({ inicio: INICIO, segundos: 10 }));
    await guardar(crearHuella({ inicio: INICIO + 20_000, segundos: 10 }));

    await assert.rejects(leerAire(carpeta, AMERICA, { desde: INICIO, hasta: INICIO + 30_000 }), { codigo: 'AIRE_INCOMPLETO' });
  });

  it('se leen aunque el rango cruce la medianoche', async () => {
    const medianoche = aMilisegundos('2026-12-29T00:00:00');
    await guardar(crearHuella({ inicio: medianoche - 10_000, segundos: 10 }));
    await guardar(crearHuella({ inicio: medianoche, segundos: 10 }));

    const { tiempos } = await leerAire(carpeta, AMERICA, { desde: medianoche - 5000, hasta: medianoche + 5000 });

    assert.equal(tiempos.length, 20);
  });

  it('avisan aunque falte apenas más de un segundo', async () => {
    await guardar(crearHuella({ inicio: INICIO, segundos: 9.6 }));
    await guardar(crearHuella({ inicio: INICIO + 10_700, segundos: 10 }));

    await assert.rejects(leerAire(carpeta, AMERICA, { desde: INICIO, hasta: INICIO + 20_000 }), { codigo: 'AIRE_INCOMPLETO', message: /1\.1 s/ });
  });

  it('avisan cuando no hay ninguna', async () => {
    await assert.rejects(leerAire(path.join(carpeta, 'no-existe'), AMERICA, { desde: INICIO, hasta: INICIO + 5000 }), { codigo: 'AIRE_INCOMPLETO' });
  });
});
