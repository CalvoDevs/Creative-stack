# Arte y diagramas de Creative Stack

Las ilustraciones se generaron con IA en Google Flow. La tabla conserva el
inventario de la primera edición; sus siete ilustraciones tienen 1600 píxeles
de ancho. El [manifiesto de las nueve ilustraciones nuevas](ilustraciones.md)
registra sus prompts, trabajos y copias WebP de 1200 píxeles de ancho. Las
copias no traen metadatos de origen. Las capturas de las demos, en cambio,
muestran un render o una página real.

| Archivo | Qué muestra |
| --- | --- |
| [Portada animada](portada.gif) · [portada fija](portada.webp) | Un rostro de perfil del que saltan recortes de herramientas. |
| [Hoja de fotogramas de portada](portada-storyboard.webp) | Nueve poses del [render de Motion Canvas][poses], en una copia WebP de 1360 píxeles de ancho. |
| [Estudio](estudio.webp) | Un pulpo violeta sostiene herramientas de un estudio creativo. |
| [Imagen](imagen.webp) | Seis bananas con anteojos, cada una ilustrada con una técnica distinta. |
| [Edición](edicion.webp) | Unas tijeras dentadas cortan una tira de película. |
| [3D](3d.webp) | Un cierre en un busto deja a la vista la malla del rostro. |
| [Web](web.webp) | Edificios hechos de ventanas y paneles de navegador. |
| [Animación](animacion.webp) | Gallos de varios colores corren con botas. |
| [Límites](limites.webp) | Un bulldog con chaleco de púas junto a una barrera cerrada. |

## Portada del README

La portada conserva el collage y el bucle de cinco segundos. El título, el
subtítulo y el [logo provisto por CalvoDev](../docs/brand/calvodev-logo.png)
quedan fijos. El logo y el cartel de Comunidad son arte de marca de CalvoDev,
separado de la licencia MIT del código.

La copia fija de 1600 × 900 se compone con el [collage de origen][collage] y
el [título en SVG][titulo]. El GIF de 768 × 432 usa los 40 fotogramas del
[render original de Motion Canvas][render]: el lado izquierdo se recompone
con el collage y el título fijos; el lado derecho conserva el movimiento del
render. El logo se coloca sobre el papel amarillo debajo del subtítulo, fuera
del recorrido de los recortes. No cambiaron el proyecto de Motion Canvas ni
su hoja de fotogramas. El prompt original de la portada no está disponible.

Para reconstruir las dos copias de este README desde la raíz, usá FFmpeg
7.1.6 con `librsvg` y `libwebp`. Revisá que `free -m` muestre al menos 2500
MiB disponibles. Las salidas quedan en el directorio temporal para revisar
antes de reemplazar las del README:

```sh
scratch=$(mktemp -d -p /var/tmp) && export TMPDIR="$scratch"
logo=docs/brand/calvodev-logo.png
render=demos/portada/output/portada.gif

ffmpeg -nostdin -v error -i demos/portada/explosion-pop.jpg \
  -i demos/portada/titulo.svg -filter_complex_threads 2 -filter_complex \
  '[0:v]scale=1600:900:flags=lanczos[base];
   [1:v]scale=652:422:flags=lanczos,format=rgba[titulo];
   [base][titulo]overlay=42:214:format=auto[v]' \
  -map '[v]' -frames:v 1 -update 1 "$scratch/pose.png"
ffmpeg -nostdin -v error -i "$scratch/pose.png" -i "$logo" \
  -filter_complex_threads 2 -filter_complex \
  '[1:v]scale=296:296:flags=lanczos,format=rgba[marca];
   [0:v][marca]overlay=456:602:format=auto[v]' \
  -map '[v]' -map_metadata -1 -frames:v 1 -c:v libwebp -preset picture \
  -quality 85 -threads 2 -update 1 "$scratch/portada.webp"
ffmpeg -nostdin -v error -i "$scratch/pose.png" -filter_threads 2 \
  -vf 'scale=768:432:flags=lanczos,crop=340:432:0:0' \
  -frames:v 1 -update 1 "$scratch/titulo-fijo.png"
filtro='[0:v]scale=768:432:flags=lanczos[base];[base][1:v]overlay=0:0:format=auto[fijo];[2:v]scale=142:142:flags=lanczos,format=rgba[marca];[fijo][marca]overlay=219:289:format=auto'
ffmpeg -nostdin -v error -i "$render" -i "$scratch/titulo-fijo.png" \
  -i "$logo" -filter_complex_threads 2 -filter_complex \
  "$filtro,palettegen=max_colors=128:stats_mode=full[pal]" \
  -map '[pal]' -frames:v 1 -update 1 "$scratch/paleta.png"
ffmpeg -nostdin -v error -i "$render" -i "$scratch/titulo-fijo.png" \
  -i "$logo" -i "$scratch/paleta.png" -filter_complex_threads 2 \
  -filter_complex "$filtro[compuesto];
    [compuesto][3:v]paletteuse=dither=none:diff_mode=rectangle[v]" \
  -map '[v]' -map_metadata -1 -fps_mode passthrough -an -loop 0 "$scratch/portada.gif"
```

[collage]: ../demos/portada/explosion-pop.jpg
[titulo]: ../demos/portada/titulo.svg
[render]: ../demos/portada/output/portada.gif

Las [capturas de Pulso](../demos/pulso-barberia/README.md#qué-muestran-las-capturas)
se hicieron al abrir la demo en un navegador; el
[storyboard](../demos/explicador-edicion/output/storyboard.png) reúne seis
fotogramas del explicador renderizado. Sus respectivos README describen el
alcance de cada ejemplo.

## Capturas y renders de las pruebas

| Archivo | Qué muestra |
| --- | --- |
| [Poses de Kinfield](capturas/kinfield-poses.webp) | Tres fotogramas de la [escena original de Blender](../demos/kinfield/shot.py), rotulados «Armada», «Separada» y «Rearmada». |
| [Movimiento de Kinfield](capturas/kinfield-movimiento.gif) | Bucle de 336 × 378 píxeles a 20 fps del mismo render de Blender, con la subida y bajada de la pantalla y el difusor. |
| [Baúl en el render y en la web](capturas/baul-render-y-web.webp) | Render de Cycles con CUDA y captura en Chrome del GLB de la [prueba de `web-asset`](../tools/web-asset/README.md). Modelo CC0 de Poly Haven y material Wood049 de ambientCG, también CC0. |
| [Página de Kinfield](capturas/kinfield-pagina.webp) | Vistas de escritorio y móvil emulado del capítulo «Separated» de la [demo Kinfield](../demos/kinfield/README.md), capturadas en Chrome. |
| [Vistas de UI Unslopper](capturas/ui-unslopper-vistas.webp) | Portada de [Pulso Barbería](../demos/pulso-barberia/README.md) en escritorio y móvil emulado, capturada con [UI Unslopper](../skills/ui-unslopper/README.md) y las opciones `--viewport both --theme light`. |
| [Clip vertical: crop y fit](capturas/shorts-crop-y-fit.webp) | Fotograma del segundo 8,6 del [explicador de edición](../demos/explicador-edicion/output/video.mp4) en los dos encuadres de `video-cut`. El texto pertenece al video mudo de origen; no hay SRT. |
| [Stickman](capturas/stickman-contacto.webp) | Doce fotogramas del render original de [Dejá una pista](../demos/stickman/README.md); la imagen no incluye el audio de referencia. |
| [Banco de interfaces](capturas/banco-ui.webp) | Captura Vite/Chrome a 1440 px del [banco](../demos/ui-kit/README.md), con datos ficticios. |
| [HyperFrames](capturas/hyperframes.webp) | Fotograma a 4,8 s de la [escena HTML](../demos/hyperframes/README.md), exportada sin audio. |

Las tres capturas tienen un [registro de origen y conversión](../docs/assets/src/capturas.md).

## Diagrama del flujo

El [archivo de trabajo](flujo.workflow.json) define los pasos y las flechas.
Se exporta con [Archify en la revisión fijada][archify] y los scripts de
[Post-GitHub][post]. El [estilo para el README](estilo-flujo.py) usa una
paleta de cómic, agranda los textos y conserva la geometría y los avisos de
Archify. Las dos exportaciones son SVG estáticos de 397 × 440 sin fuentes
embebidas ni conexiones externas. [Claro](flujo-light.svg) · [Oscuro](flujo-dark.svg).

Desde la raíz, con `skill_dir` apuntando a Post-GitHub y `archify_dir` a Archify:

```sh
scratch=$(mktemp -d -p /var/tmp)
TMPDIR="$scratch" python3 "$skill_dir/scripts/diagram.py" \
  assets/flujo.workflow.json "$scratch/flujo" --archify-dir "$archify_dir"
python3 assets/estilo-flujo.py "$scratch" assets
```

Abrí los dos SVG después de exportarlos. Si cambia la geometría, revisá
la posición de los rótulos y las flechas antes de actualizar el estilo.

## Preparar otra ilustración

Para convertir otra ilustración original a WebP con FFmpeg:

```sh
ffmpeg -i original.jpg -map_metadata -1 -frames:v 1 \
  -vf 'scale=1200:-2:flags=lanczos' -c:v libwebp -preset picture \
  -quality 83 -update 1 imagen.webp
```

Si la copia supera los 450 KB, bajá `-quality` y revisala a tamaño de lectura.
Antes de incorporarla, mirá la imagen y comprobá origen, permisos y metadatos.

[archify]: https://github.com/tt-a1i/archify/tree/d6b0f71f25a3337ed2fcd09c973cacf67be7baba
[post]: https://github.com/CalvoDevs/post-github
[poses]: ../demos/portada/output/storyboard.png
