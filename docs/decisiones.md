# Decisiones

Qué se eligió, qué se descartó y con qué dato.

## Grabación propia en lugar de miniaturas

Un primer intento usó miniaturas de 256x144, un cuadro por segundo. La franja medía unos 20 píxeles de alto: había emisiones reales con 0,45 y piezas ajenas con 0,67, sin corte posible. En la grabación propia, de 640x360, la franja mide 66.

## Huella y búsqueda separadas

Decodificar 5 minutos de video lleva entre 2 y 4 segundos, y ningún ajuste lo baja de ahí. La aceleración por hardware de la PC de pruebas fue más lenta que el procesador. Se decodifica una sola vez y se busca sobre la huella.

## Color por dibujo

Con el color solo, SportClub del 8/12 daba 0,79 contra una pieza que **no** fue la emitida: las dos tienen fondo negro. Multiplicado por la correlación baja a menos de 0,15, y la pieza que sí salió aparece con claridad.

## Ocho cuadros por segundo de la pieza

La franja está animada. Comparar contra el cuadro que corresponde a la hora exacta, y no contra el más cercano de dos por segundo, sube la coincidencia de las piezas reales. El aire se deja en dos por segundo, que es lo que define el costo.

## Descartado: mirar solo los cuadros clave

Leer solo los cuadros clave tarda 0,14 segundos en lugar de 2,5, pero hay uno cada 10 segundos y un zócalo dura entre 5 y 15: se perderían emisiones.

## Descartado: detectar cualquier zócalo y leer la marca

Dice la marca, no la pieza. En 6 de las 30 emisiones salió una pieza distinta de la pautada, y así no se distinguirían.

## Las huellas de los 30 programas no se versionan

Pesan 250 MB. Se versionan las de seis programas, con los casos más difíciles, y el resultado de los 30 en [resultados](resultados.md).

## La huella dice todo sobre sí misma

Lleva la señal, el archivo de origen y la duración real del video. Con la duración se sabe con exactitud si falta aire entre dos archivos; el último cuadro solo permite estimarlo con medio segundo de error.

## Este laboratorio queda como referencia

Los cambios siguientes a la detección se hacen en la versión en C#, que se compara contra estos resultados.

## Dependencias

Solo `zod` para validar los datos y `pino` para los registros. La detección no usa ninguna: ffmpeg se llama como programa externo.
