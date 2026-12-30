import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { describe, it } from 'node:test';
import { RAIZ } from '../../src/comun/configuracion.js';

/**
 * @param {string[]} argumentos
 * @param {NodeJS.ProcessEnv} [entorno]
 * @returns {Promise<{ codigo: number | null, salida: string, errores: string }>}
 */
function correr(argumentos, entorno = {}) {
  return new Promise((resolver, rechazar) => {
    const proceso = spawn(process.execPath, [path.join(RAIZ, 'src', 'principal.js'), ...argumentos], { env: { ...process.env, ...entorno } });
    let salida = '';
    let errores = '';
    proceso.stdout.on('data', (bloque) => {
      salida += bloque;
    });
    proceso.stderr.on('data', (bloque) => {
      errores += bloque;
    });
    proceso.on('error', rechazar);
    proceso.on('close', (codigo) => resolver({ codigo, salida, errores }));
  });
}

describe('línea de comandos', () => {
  it('evalúa todos los fragmentos del repositorio y todos dan lo esperado', async () => {
    const { codigo, salida, errores } = await correr(['evaluar', '--controles']);

    assert.equal(codigo, 0, errores || salida);
    const { resumen, resultados } = JSON.parse(salida);
    assert.equal(resumen.evaluados, 27);
    assert.ok(resultados.every((/** @type {any} */ { controles }) => controles.buscadas > 0 && controles.alarmas.length === 0));
  });

  for (const { titulo, argumentos, entorno, codigoDeError } of [
    { titulo: 'un comando que no existe', argumentos: ['nada'], codigoDeError: 'COMANDO_DESCONOCIDO' },
    { titulo: 'una opción que no existe', argumentos: ['evaluar', '--nada'], codigoDeError: 'OPCION_INVALIDA' },
    { titulo: 'un caso que no existe', argumentos: ['evaluar', '--caso', 'nada'], codigoDeError: 'SIN_CASOS' },
    { titulo: 'un rango al revés', argumentos: ['buscar', '--pieza', 'x', '--desde', '2026-12-28T19:00:00', '--hasta', '2026-12-28T18:00:00'], codigoDeError: 'DATOS_INVALIDOS' },
    { titulo: 'una configuración inválida', argumentos: ['evaluar'], entorno: { VIDEOS_A_LA_VEZ: '0' }, codigoDeError: 'DATOS_INVALIDOS' },
  ]) {
    it(`sale con 2 y sin nada en la salida estándar ante ${titulo}`, async () => {
      const { codigo, salida, errores } = await correr(argumentos, entorno);

      assert.equal(codigo, 2);
      assert.equal(salida, '');
      assert.equal(JSON.parse(errores).codigo, codigoDeError);
    });
  }

  it('muestra la ayuda cuando no se pide nada', async () => {
    const { codigo, salida } = await correr([]);

    assert.equal(codigo, 0);
    assert.match(salida, /evaluar/);
  });
});
