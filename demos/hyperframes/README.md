# Del plano al video con HyperFrames

Escena vertical de diez segundos: un boceto, una línea de tiempo y la salida
final. Está hecha con HTML, CSS Grid y SVG propios, sin GSAP ni activos de
red. Motion Canvas sigue siendo la primera opción para ilustración 2D en
TypeScript; probá HyperFrames si las escenas ya están dibujadas en HTML.

![Línea de tiempo vertical con tres tomas: Río, Puente y Sol](../../assets/capturas/hyperframes.webp)

*Fotograma a 4,8 s del MP4 mudo; el cabezal marca la segunda toma.*

## Preparación

En Linux x86-64: Node.js 22.19 o posterior, npm, FFmpeg, Bubblewrap, Chrome o
Chromium y `flock`. Probado con Node 26.15.1, Chrome 159 y HyperFrames
`0.10.81`. Desde `demos/hyperframes`:

```sh
export TMPDIR="$(mktemp -d -p /var/tmp)"
bash heavy npm ci --ignore-scripts --no-audit --no-fund
node --test prerequisites.test.mjs
bash local lint --json
```

`lint` debe devolver `ok: true` y cero hallazgos. El envoltorio busca
`google-chrome` y luego `chromium` en `PATH`; indicá `CHROME_PATH` para otro
binario. `CREATIVE_STACK_HEAVY_LOCK` permite indicar un lock compartido; por
defecto usa `/var/tmp/recursos-x-heavy.lock`. El CLI corre con red aislada,
sin telemetría, actualizaciones automáticas ni instalación de skills. Los
comandos pesados se detienen si hay menos de 2500 MB de RAM disponible.

## Render de la escena

En un proyecto nuevo, aprobá primero el [storyboard](storyboard.svg) y un
fotograma de diseño. En este piloto no hubo esa aprobación previa; no cambia
el proceso para otros videos. Para repetirlo:

```sh
bash local render --workers 1 --no-browser-gpu --frames-cache-dir off \
  --strict --no-best-effort --output output/preview.mp4
campos=codec_type,width,height,r_frame_rate,nb_frames
ffprobe -v error -show_entries "stream=$campos:format=duration" \
  -of json output/preview.mp4
```

El resultado es H.264, 1080 × 1920, 30 fps, 300 fotogramas y sin pista de
audio. La copia limpia produjo el mismo MP4 que el piloto; no es una
promesa entre equipos. La primera versión cortaba textos durante el cambio
de tarjeta: la escena actual los cambia cuando un panel dorado los cubre.
Aunque el CSS declara `DejaVu Sans`, el CLI usa el WOFF2 de **Inter** que
trae su paquete. Para otra tipografía, declará `@font-face` con un archivo
local que puedas usar y pasá el mismo nombre a `font-family`.

Para retirar la demo, guardá tus exportaciones y quitá sus dependencias,
`output/` y el scratch. No borres el lock compartido con otros proyectos.
No se distribuye el MP4 ni los WOFF2: ver los
[avisos de HyperFrames e Inter](../../THIRD-PARTY.md).
