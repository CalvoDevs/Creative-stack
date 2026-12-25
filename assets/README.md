# Imágenes de Creative Stack

Las ilustraciones se generaron con IA en Google Flow. Las copias WebP tienen 1600 píxeles de ancho y se exportaron sin los metadatos de los originales.

| Archivo | Qué muestra |
| --- | --- |
| [Portada animada](portada.gif) · [portada fija](portada.webp) | Un rostro de perfil del que saltan una cámara, una tira de película, tijeras, un cubo, un pincel, un casete y una ventana de navegador. A la izquierda se lee «Creative Stack». |
| [Estudio](estudio.webp) | Un pulpo sostiene herramientas de un estudio creativo. |
| [Imagen](imagen.webp) | Una cuadrícula de bananas ilustradas en colores contrastantes. |
| [Edición](edicion.webp) | Unas tijeras cortan una tira de película. |
| [3D](3d.webp) | Una estatua sobre un fondo de collage pop. |
| [Web](web.webp) | Una ciudad construida con ventanas y paneles de navegador. |
| [Animación](animacion.webp) | Un gallo ilustrado en varias poses consecutivas. |
| [Límites](limites.webp) | Un bulldog en un collage de colores. |

La portada animada dura 5 segundos y se repite en bucle. El título y el subtítulo están completos en el primer fotograma. El [proyecto de Motion Canvas](../demos/portada/) contiene la ilustración de origen, las máscaras de corte y los pasos para renderizar las dos versiones.

Para convertir otra ilustración original a WebP con FFmpeg:

```sh
ffmpeg -i original.jpg -map_metadata -1 -frames:v 1 \
  -vf 'scale=1600:-2:flags=lanczos' -c:v libwebp -preset picture \
  -quality 83 -update 1 imagen.webp
```

Si la copia supera los 450 KB, bajá `-quality` y revisá el resultado a tamaño de lectura.
