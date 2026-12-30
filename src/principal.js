#!/usr/bin/env node
import path from 'node:path';
import { parseArgs } from 'node:util';
import * as buscar from './comandos/buscar.js';
import * as evaluar from './comandos/evaluar.js';
import { leerConfiguracion, RAIZ } from './comun/configuracion.js';
import { ErrorOperativo } from './comun/errores.js';
import { crearRegistro } from './comun/registro.js';

/** @typedef {{ configuracion: ReturnType<typeof leerConfiguracion>, registro: import('pino').Logger }} Contexto */

const AYUDA = `Uso: node src/principal.js <comando> [opciones]

  evaluar   Compara lo detectado con lo anotado en cada caso
            --caso <id>    Solo ese caso
            --programas    Sobre el programa completo, en lugar del fragmento
            --controles    Busca además las piezas de los otros anunciantes
  buscar    Todas las apariciones de una pieza en un rango
            --pieza <id> --desde <fecha y hora> --hasta <fecha y hora>
            --empresa <id> --senal <id>    América TV (1 y 1) si no se indican

El resultado sale en JSON por la salida estándar. Códigos de salida: 0 bien, 1 algún caso no dio lo esperado, 2 error.
`;

const COMANDOS = new Map(Object.entries({ evaluar, buscar }));

/** @param {string[]} argumentos */
async function correr([nombre, ...resto]) {
  if (!nombre || nombre === '--ayuda' || nombre === '--help') {
    process.stdout.write(AYUDA);
    return 0;
  }
  const comando = COMANDOS.get(nombre);
  if (!comando) {
    throw new ErrorOperativo('COMANDO_DESCONOCIDO', `No existe el comando "${nombre}".\n\n${AYUDA}`);
  }
  const { values } = leerOpciones(resto, comando.opciones);
  const configuracion = leerConfiguracion();
  const salida = await comando.ejecutar({ configuracion, registro: crearRegistro(configuracion.NIVEL_DE_REGISTRO) }, /** @type {any} */ (values));
  process.stdout.write(`${JSON.stringify(salida, null, 2)}\n`);
  return salida.correcto ? 0 : 1;
}

/**
 * @param {string[]} argumentos
 * @param {import('node:util').ParseArgsOptionsConfig} opciones
 */
function leerOpciones(argumentos, opciones) {
  try {
    return parseArgs({ args: argumentos, options: opciones, strict: true, allowPositionals: false });
  } catch (causa) {
    throw new ErrorOperativo('OPCION_INVALIDA', /** @type {Error} */ (causa).message, { cause: causa });
  }
}

/**
 * Único lugar donde se informan los errores. Los previstos muestran solo el mensaje; los demás, la traza completa.
 * @param {unknown} error
 */
function informarError(error) {
  const registro = crearRegistro('error');
  if (error instanceof ErrorOperativo) {
    registro.error({ codigo: error.codigo }, error.message);
  } else {
    registro.fatal({ err: error }, 'Falla inesperada');
  }
  process.exitCode = 2;
}

process.on('uncaughtException', informarError);
process.on('unhandledRejection', informarError);

try {
  process.loadEnvFile(path.join(RAIZ, '.env'));
} catch (error) {
  if (/** @type {NodeJS.ErrnoException} */ (error).code !== 'ENOENT') {
    throw error;
  }
}
try {
  process.exitCode = await correr(process.argv.slice(2));
} catch (error) {
  informarError(error);
}
