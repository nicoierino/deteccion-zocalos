# Detección de zócalos

Laboratorio para saber si un zócalo publicitario salió al aire, a qué hora y si fue la pieza pautada. Compara el video de la pieza con la grabación del aire en baja, punto por punto, usando ffmpeg.

**Resultado:** 30 de 30 emisiones reales de América TV resueltas como se esperaba, sin falsas alarmas. Buscar una pieza en un programa de más de una hora lleva unos 25 ms una vez preparada la huella. Ver [resultados](docs/resultados.md).

## Empezar

Hace falta [Node.js](https://nodejs.org) 26.15.1 (`nvm use 26.15.1`) y [ffmpeg](https://ffmpeg.org) en el PATH. Los videos ya vienen en el repositorio.

```sh
npm ci
node src/principal.js evaluar
```

## Uso

| Comando | Qué hace |
|---|---|
| `node src/principal.js evaluar` | Busca cada zócalo en su minuto de aire y lo compara con lo esperado |
| `… evaluar --caso 2026-12-28-cronista` | Un solo caso |
| `… evaluar --programas` | Sobre el programa completo, en los seis que trae el repositorio |
| `… evaluar --controles` | Busca también las piezas de los otros anunciantes, para ver falsas alarmas |
| `… buscar --pieza <id> --desde <fecha y hora> --hasta <fecha y hora>` | Todas las apariciones de una pieza en un rango |

El resultado es JSON y sale por la consola. Para guardarlo:

```sh
mkdir resultados
node src/principal.js evaluar > resultados/evaluacion.json
```

```json
{
  "caso": "2026-12-28-cronista",
  "piezaPautada": "2102611170324737221",
  "veredicto": "OTRA PIEZA",
  "piezaEmitida": "2102612170326966421",
  "hora": "2026-12-28T18:58:18.414",
  "coincidencia": 0.925,
  "correcto": true
}
```

`correcto` indica si coincide con lo anotado en el caso, no si la emisión está bien. El programa termina con 0 si todo dio lo esperado, 1 si algún caso no, y 2 ante un error.

La configuración es opcional: ver [.env.example](.env.example).

## Desarrollo

```sh
npm test                 # unidad e integración
npm run test:cobertura   # falla por debajo de 80 %
npm run verificar        # estilo, tipos, pruebas y dependencias vulnerables
```

## Documentación

- [Cómo funciona](docs/como-funciona.md)
- [Resultados](docs/resultados.md)
- [Casos y recursos](docs/datos.md)
- [Decisiones](docs/decisiones.md)
- [Buenas prácticas aplicadas](docs/buenas-practicas.md)
