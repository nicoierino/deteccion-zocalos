# Casos y recursos

Todo lo necesario para evaluar está en el repositorio, en baja y con rutas relativas.

| Carpeta | Qué hay |
|---|---|
| `casos/casos.json` | Las emisiones pautadas y qué se espera de cada una |
| `casos/piezas.json` | Las piezas, agrupadas por anunciante |
| `recursos/piezas/` | El video de cada pieza: `<id del MAM>.mp4`, 640x360 |
| `recursos/streaming/` | El minuto de aire que rodea a cada zócalo, copiado de la grabación sin recomprimir y sin sonido |
| `recursos/huellas/` | La huella de algunos programas completos |

## Un caso

```json
{
  "id": "2026-12-28-cronista",
  "idEmpresa": 1,
  "idSenal": 1,
  "ventana": { "desde": "2026-12-28T17:45:00", "hasta": "2026-12-28T19:05:00" },
  "pieza": "2102611170324737221",
  "fragmento": { "archivo": "2026-12-28-cronista.mp4", "inicio": "2026-12-28T18:57:56.039" },
  "esperado": { "veredicto": "OTRA PIEZA", "pieza": "2102612170326966421", "hora": "2026-12-28T18:58:18" },
  "horaSegunMediaInbox": "2026-12-28T18:58:20"
}
```

- **`ventana`**: el horario real del programa.
- **`pieza`**: la pautada.
- **`fragmento`**: `null` si el zócalo no apareció. Esos casos solo se evalúan con `--programas`.
- **`esperado`**: lo confirmado mirando la imagen. La hora es la del primer cuadro de la pieza, con un segundo de tolerancia.
- **`horaSegunMediaInbox`**: lo que informó otro sistema para la misma emisión. Es un control independiente; no participa del resultado.

Todas las horas son locales, sin huso. América TV es la empresa 1, señal 1.

## Una huella

Un archivo por cada video de la grabación, en `{idEmpresa}/{idSenal}/{aaaa}/{mm}/{dd}/`. El nombre es la hora de inicio. Contiene, en este orden:

1. El largo del encabezado: 4 bytes, entero sin signo, *little endian*.
2. El encabezado, en JSON:

   | Campo | Qué es |
   |---|---|
   | `version` | 2. Otra versión se rechaza |
   | `idEmpresa`, `idSenal` | De qué señal es |
   | `archivoOrigen` | Nombre del video, sin la carpeta |
   | `inicio` | Hora real del primer cuadro |
   | `duracion` | Segundos que dura el video |
   | `columnas`, `filas`, `cuadrosPorSegundo` | 40, 23 y 2 |
   | `cantidad` | Cuántos cuadros hay |

3. Los cuadros comprimidos con Brotli: 920 puntos RGB cada uno, de izquierda a derecha y de arriba abajo. Cada canal se reduce a 5 bits y se guarda la resta con el mismo canal del cuadro anterior, en un byte que da la vuelta. El primer cuadro va sin restar.

Entre un archivo y el siguiente puede faltar hasta un segundo; más que eso se informa como aire incompleto. En las 444 uniones medidas, la diferencia nunca pasó de 0,17 segundos.

## Agregar un caso

1. Copiar el video de la pieza en `recursos/piezas/` y agregar su ficha en `casos/piezas.json`.
2. Copiar en `recursos/streaming/` alrededor de un minuto de aire en baja con el zócalo completo.
3. Agregar el caso en `casos/casos.json`. En `fragmento.inicio` va la hora real del primer cuadro del video.
4. Correr `node src/principal.js evaluar --caso <id>` y **mirar el fragmento a la hora que informa** para confirmar que es la pieza. Sin este paso el caso solo repetiría lo que el programa ya cree.
5. Anotar la hora en `esperado` y correr `npm test`.
