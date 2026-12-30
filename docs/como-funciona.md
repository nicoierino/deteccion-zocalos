# Cómo funciona la detección

## El problema

Un zócalo se entrega como un video de 5 a 15 segundos: la franja publicitaria sobre un fondo de color liso (chroma), sin sonido. Al emitirlo, el fondo se vuelve transparente y la franja queda sobre el programa. Hay que decir si **esa** pieza salió en un programa y a qué hora.

Tres hechos lo hacen posible:

1. **El fondo se puede descartar.** Es el color más repetido de la pieza, sea verde, magenta o negro.
2. **La franja no se mueve.** Sale al aire en la misma posición que tiene en la pieza.
3. **Pieza y grabación tienen la misma resolución**, 640x360 en baja, así que se comparan punto contra punto.

## El recorrido

```mermaid
flowchart LR
  G[Grabación<br/>5 min por archivo] -->|una sola vez| H[Huella<br/>40x23 puntos, 2 por segundo]
  H --> L[Línea de tiempo<br/>archivos unidos por hora real]
  P[Video de la pieza] --> R[Puntos de la franja<br/>sin el fondo, 8 por segundo]
  L --> B{Búsqueda}
  R --> B
  B --> V[Veredicto, hora<br/>y coincidencia]
```

### 1. Huella del aire · `src/aire/huella.js`

Abrir el video es casi todo el costo, así que se hace una vez. De cada cuadro se guardan 920 puntos, uno cada 16 píxeles, a 2 cuadros por segundo. Se guardan 5 bits por canal y la diferencia con el cuadro anterior, comprimidos con Brotli: unos 0,6 MB por cada 5 minutos.

### 2. Línea de tiempo · `src/aire/lineaDeTiempo.js`

La hora del nombre de cada grabación es aproximada: los archivos se cortan en el siguiente cuadro clave, hasta 10 segundos después. La hora real sale de cuándo se terminó de escribir el archivo menos su duración, y viene anotada en cada huella y en cada fragmento.

Cada cuadro lleva su hora y las huellas se unen en una sola línea. **Un zócalo cortado entre dos archivos queda entero**, aunque los cuadros de uno y otro lado estén corridos entre sí. Si en el rango pedido falta aire, el programa falla en lugar de responder "no encontrada".

### 3. Puntos de la pieza · `src/deteccion/pieza.js`

Se busca el color principal y de cada cuadro quedan los puntos que no son fondo ni lo tocan: en el borde, la compresión mezcla los colores. Un video con menos de 70 % de fondo liso se rechaza, porque no es un zócalo.

### 4. Búsqueda · `src/deteccion/busqueda.js`

Se prueba cada momento posible de inicio, en pasos de un octavo de segundo. Para cada uno:

1. **Descarte rápido:** 24 puntos en tres momentos de la pieza. Elimina casi todo el aire.
2. **Comparación completa:** cada cuadro del aire contra el cuadro de la pieza que le toca según la hora. Así se sigue la animación de la franja.

La coincidencia de un cuadro multiplica dos medidas:

- **Color:** proporción de puntos iguales, con tolerancia para la compresión.
- **Dibujo:** correlación entre los puntos de la pieza y los del aire.

Hacen falta las dos. Solo con el color, dos piezas de SportClub con el mismo fondo negro se confundían; ver [decisiones](decisiones.md#color-por-dibujo).

### 5. Veredicto · `src/deteccion/veredicto.js`

| Veredicto | Cuándo |
|---|---|
| `DETECTADA` | La pieza pautada llega a 0,50 |
| `OTRA PIEZA` | La pautada no, pero sí otra del mismo anunciante |
| `DUDOSA` | Ninguna llega, y la más parecida está entre 0,35 y 0,50: hay que mirarla |
| `NO ENCONTRADA` | Nada llega a 0,35 |
| `NO COMPROBABLE` | No se tiene el video de la pieza pautada y tampoco apareció otra |

Las otras piezas se buscan **solo si la pautada no aparece**. Son hasta tres, las más nuevas del anunciante dadas de alta hasta ese día. El anunciante se agrupa por nombre, porque el maestro de spots carga la misma marca en clientes distintos (`src/casos/opciones.js`).

## Para llevarlo a otro lenguaje

- El orden de trabajo es: `grilla.js` (constantes y filtro de ffmpeg), `pieza.js`, `comparacion.js`, `busqueda.js`, `veredicto.js`. No dependen de Node más que para llamar a ffmpeg.
- `casos/` y `recursos/` sirven como prueba de paridad: la otra versión tiene que dar los mismos veredictos, con horas a menos de un segundo.
- La grabación se tiene que leer antes de que alguien copie o toque los archivos: la hora real depende de su fecha de modificación.

## Límites conocidos

- Solo zócalos con video propio y fondo liso. Los que genera la gráfica del canal no tienen con qué compararse.
- Una franja que se emita movida o en otro tamaño no se encuentra.
- Tiene que verse al menos el 60 % de la pieza.
- Una franja muy chica tiene pocos puntos para comparar. El mínimo es de 16.
- Solo se probó con América TV.
