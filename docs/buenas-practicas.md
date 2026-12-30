# Buenas prácticas aplicadas

Contra [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices). Este proyecto es un programa de consola: no tiene servidor, base de datos, usuarios ni contenedores.

## Estructura

| Práctica | Cómo |
|---|---|
| 1.1 Estructurar por componentes | `deteccion`, `aire`, `casos` y `video`, no por tipo de archivo |
| 1.2 Separar en capas | `comandos` recibe el pedido, `deteccion` no conoce archivos ni ffmpeg salvo para cargar la pieza |
| 1.4 Configuración validada y jerárquica | `comun/configuracion.js`: entorno, `.env` y valores por defecto, con `zod` |
| 1.6 TypeScript con moderación | JavaScript con tipos en JSDoc, verificados por `npm run tipos` |

## Errores

| Práctica | Cómo |
|---|---|
| 2.1, 2.12 `async/await` y esperar antes de devolver | En todo el código |
| 2.2 Extender `Error` | `ErrorOperativo`, con código y causa |
| 2.3 Distinguir errores previstos de fallas | Los previstos muestran el mensaje; las fallas, la traza |
| 2.4, 2.6, 2.10 Un solo lugar, salida ordenada y promesas sin atender | `informarError` en `principal.js` |
| 2.7 Registro maduro | `pino` |
| 2.8 Probar los errores | Cada código de error tiene su prueba |
| 2.11 Validar y fallar temprano | Entorno, opciones, casos y encabezado de las huellas |
| 2.13 Atender el evento `error` | En los procesos de ffmpeg |

## Estilo

| Práctica | Cómo |
|---|---|
| 3.1, 3.2 ESLint y sus extensiones | `eslint-plugin-n` y `eslint-plugin-security` |
| 3.3 a 3.12 Llaves, nombres, `const`, `===`, funciones flecha | Reglas de ESLint |
| 3.13 Sin efectos fuera de las funciones | Solo `principal.js` ejecuta algo al cargarse |

## Pruebas

| Práctica | Cómo |
|---|---|
| 4.1 Probar por componentes | `test/integracion` corre el programa completo |
| 4.2, 4.3 Nombres con contexto y resultado; preparar, actuar y verificar | En todas |
| 4.4 Versión de Node unificada | `.nvmrc`, `engines` y `engine-strict` |
| 4.5 Datos por prueba | `test/apoyo/fabrica.js` y carpetas temporales |
| 4.7 Cobertura | `npm run test:cobertura` falla por debajo de 80 % |

## Operación y seguridad

| Práctica | Cómo |
|---|---|
| 5.4, 5.17, 5.19 Fijar dependencias, LTS y `npm ci` | `package-lock.json`, versiones exactas y Node 26 |
| 5.6, 7.1 Aprovechar los núcleos sin trabar | Varios ffmpeg a la vez, con límite |
| 5.10 Cuidar la memoria | Los videos se leen por cuadro y las huellas tienen un tamaño máximo |
| 6.1, 6.7, 6.26 Reglas de seguridad y dependencias vulnerables | ESLint y `npm audit` en `npm run verificar` |
| 6.3 Nada sensible en el código | No hay claves ni rutas de otras máquinas; `.env` no se versiona |
| 6.10 Validar el JSON de entrada | `casos/catalogo.js` |
| 6.16 Expresiones regulares seguras | Cortas, ancladas y sin repeticiones anidadas |
| 6.19 Procesos externos | `spawn` sin intérprete de comandos y con argumentos separados |
| 6.27 Prefijo `node:` | Obligatorio por ESLint |

## Con diferencias

| Práctica | Qué se hace y por qué |
|---|---|
| 5.18 Registrar en la salida estándar | Los registros van a la salida de errores: la estándar queda solo para el JSON con el resultado |
| 6.17 No cargar módulos con una variable | Se cumple: los comandos están en una lista fija |

## No corresponden

| Prácticas | Motivo |
|---|---|
| 1.3, 1.5 | No se publica un paquete ni se usa un framework |
| 2.5, 4.10 a 4.13, 5.3, 5.7, 5.11, 5.12, 5.14, 6.2, 6.6, 6.9, 6.14, 6.20, 6.22, 6.24 | No hay servidor web ni servicios HTTP |
| 2.9, 5.1, 5.2, 5.5, 5.8, 5.15, 5.16 | No es un proceso que quede corriendo en producción |
| 6.4, 6.8, 6.11, 6.12 | No hay base de datos, contraseñas ni sesiones |
| 6.21, 6.25 | No se publica en npm: `private` está en `true` |
| 8.1 a 8.15 | No usa Docker |
