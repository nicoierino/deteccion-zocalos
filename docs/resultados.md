# Resultados

30 zócalos pautados en América TV entre el 3 de noviembre y el 28 de diciembre de 2026, de 4 anunciantes, buscados en su **programa completo**. Medido el 30 de diciembre de 2026.

- **30 de 30** con el veredicto esperado: 21 `DETECTADA`, 6 `OTRA PIEZA`, 2 `NO ENCONTRADA` y 1 `NO COMPROBABLE`.
- Los 27 hallazgos se confirmaron comparando a la vista el aire con la pieza.
- **Ninguna falsa alarma** en 626 búsquedas de piezas de otros anunciantes.
- La emisión real más floja dio 0,685 y la pieza ajena más parecida, 0,325. De ahí salen los cortes: 0,50 para darla por encontrada y 0,35 para mandarla a revisar.

## Tiempos

En una notebook con un i5-10210U de 4 núcleos:

| Paso | Tiempo |
|---|---|
| Huella de los 30 programas: 467 archivos leídos por Wi-Fi, de a 4 | 29 minutos, 3,7 s por archivo |
| Huella de un archivo de 5 minutos ya copiado, con la PC libre | 2,2 s |
| Abrir las huellas de un programa | 0,1 a 0,4 s |
| Buscar la pautada cuando aparece | 22 ms de mediana, 51 ms la más lenta |

Las huellas de los 30 programas pesan 250 MB.

## Caso por caso

La hora de MediaInbox es la que informó ese sistema para la misma emisión. Los milisegundos incluyen la búsqueda de las otras piezas cuando la pautada no aparece.

| Caso | Veredicto | Hora | MediaInbox | Coincidencia | ms |
|---|---|---|---|---|---|
| 2026-11-03-cronista | NO COMPROBABLE | — | — | — | 110 |
| 2026-12-01-aeropuertos | DETECTADA | 16:43:15 | 16:43:17 | 0,93 | 51 |
| 2026-12-01-cronista | DETECTADA | 18:59:42 | 18:59:44 | 0,84 | 26 |
| 2026-12-01-rafting | DETECTADA | 23:49:42 | — | 0,84 | 22 |
| 2026-12-02-cronista | NO ENCONTRADA | — | — | — | 98 |
| 2026-12-02-rafting | DETECTADA | 23:52:29 | — | 0,85 | 15 |
| 2026-12-03-sportclub | DETECTADA | 17:02:34 | 17:02:36 | 0,69 | 30 |
| 2026-12-03-cronista | DETECTADA | 18:29:05 | 18:29:07 | 0,90 | 39 |
| 2026-12-04-rafting | DETECTADA | 17:23:14 | — | 0,85 | 34 |
| 2026-12-04-cronista | DETECTADA | 18:30:15 | 18:30:17 | 0,84 | 22 |
| 2026-12-07-cronista | DETECTADA | 18:37:54 | 18:37:57 | 0,91 | 27 |
| 2026-12-08-sportclub | OTRA PIEZA | 17:20:57 | 17:20:59 | 0,84 | 52 |
| 2026-12-08-cronista | DETECTADA | 18:51:53 | 18:51:55 | 0,85 | 25 |
| 2026-12-09-cronista | DETECTADA | 18:53:50 | 18:53:53 | 0,89 | 24 |
| 2026-12-10-cronista | DETECTADA | 18:39:07 | 18:39:10 | 0,84 | 21 |
| 2026-12-11-cronista | DETECTADA | 18:47:17 | — | 0,85 | 19 |
| 2026-12-14-cronista | DETECTADA | 18:53:20 | 18:53:26 | 0,86 | 19 |
| 2026-12-15-sportclub | DETECTADA | 17:01:33 | 17:01:35 | 0,80 | 22 |
| 2026-12-15-cronista | DETECTADA | 18:51:22 | 18:51:24 | 0,84 | 21 |
| 2026-12-16-cronista | DETECTADA | 18:56:03 | 18:56:06 | 0,85 | 20 |
| 2026-12-17-cronista | DETECTADA | 18:59:06 | 18:59:09 | 0,84 | 21 |
| 2026-12-18-sportclub | DETECTADA | 17:16:02 | 17:16:04 | 0,80 | 35 |
| 2026-12-18-cronista | OTRA PIEZA | 18:59:22 | 18:59:24 | 0,81 | 39 |
| 2026-12-21-cronista | NO ENCONTRADA | — | — | — | 71 |
| 2026-12-22-sportclub | DETECTADA | 17:23:58 | 17:24:00 | 0,83 | 23 |
| 2026-12-22-cronista | DETECTADA | 18:58:58 | 18:58:54 | 0,75 | 21 |
| 2026-12-23-cronista | OTRA PIEZA | 18:31:11 | 18:31:13 | 0,94 | 40 |
| 2026-12-24-cronista | OTRA PIEZA | 18:58:11 | 18:58:13 | 0,94 | 34 |
| 2026-12-25-cronista | OTRA PIEZA | 18:49:49 | 18:49:51 | 0,93 | 37 |
| 2026-12-28-cronista | OTRA PIEZA | 18:58:18 | 18:58:20 | 0,94 | 35 |

## Qué no demuestran

- Son 4 anunciantes y 6 piezas emitidas. Una pieza muy distinta puede necesitar otros cortes.
- Los cortes se eligieron con estos mismos casos; falta probarlos con emisiones nuevas.
- Solo hay casos de América TV.

## Repetirlo

El repositorio trae un minuto de aire de los 27 hallazgos y la huella completa de 6 programas:

```sh
node src/principal.js evaluar --controles
node src/principal.js evaluar --programas --controles
```
