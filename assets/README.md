# Arte y diagramas de Creative Stack

Las ilustraciones se generaron con IA en Google Flow. Sus copias WebP tienen
1600 píxeles de ancho y se exportaron sin los metadatos de los originales.
Las capturas de las demos, en cambio, muestran un render o una página real.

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

La portada animada dura cinco segundos y se repite en bucle. El título y el
subtítulo están completos desde el primer fotograma. El
[proyecto de Motion Canvas](../demos/portada/README.md) contiene la ilustración
de origen, las máscaras de corte y los pasos para renderizar el GIF y el WebP.

Las [capturas de Pulso](../demos/pulso-barberia/README.md#qué-muestran-las-capturas)
se hicieron al abrir la demo en un navegador; el
[storyboard](../demos/explicador-edicion/output/storyboard.png) reúne seis
fotogramas del explicador renderizado. Sus respectivos README describen el
alcance de cada ejemplo.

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
  -vf 'scale=1600:-2:flags=lanczos' -c:v libwebp -preset picture \
  -quality 83 -update 1 imagen.webp
```

Si la copia supera los 450 KB, bajá `-quality` y revisala a tamaño de lectura.
Antes de incorporarla, mirá la imagen y comprobá origen, permisos y metadatos.

[archify]: https://github.com/tt-a1i/archify/tree/d6b0f71f25a3337ed2fcd09c973cacf67be7baba
[post]: https://github.com/CalvoDevs/post-github
[poses]: ../demos/portada/output/storyboard.png
