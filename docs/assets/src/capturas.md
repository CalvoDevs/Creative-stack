# Capturas de las demos del 29 de diciembre de 2026

Los ejemplos usan dibujos propios y datos ficticios. No se recortó ni tapó
información privada. Las copias WebP no llevan metadatos de origen ni audio.

| WebP | Tamaño | Fuente |
| --- | --- | --- |
| [Stickman](../../../assets/capturas/stickman-contacto.webp) | 948 × 2196 | Hoja de 12 fotogramas extraídos de «Dejá una pista» con Motion Canvas 3.17.2. Conserva los subtítulos del montaje de prueba; no se distribuye el MP4 de referencia porque los derechos de la voz no se confirmaron. |
| [Banco de interfaces](../../../assets/capturas/banco-ui.webp) | 1440 × 1540 | `app-1440.png` del control de navegador del banco, con Chrome 159.0.8154.112 y perfil temporal. Se conserva el cuadro inicial completo, sin editar el resultado de la tarjeta fallida. |
| [HyperFrames](../../../assets/capturas/hyperframes.webp) | 540 × 960 | Fotograma a 4,8 s de `preview.mp4`, generado a partir de `index.html` con HyperFrames 0.10.81, con Inter en el render. |

Las instrucciones para reproducir los orígenes están en los README de
[Stickman](../../../demos/stickman/README.md#renderizar),
[UI](../../../demos/ui-kit/README.md#verificación) y
[HyperFrames](../../../demos/hyperframes/README.md#render-de-la-escena).
No hace falta reproducir el montaje con voz para probar Stickman: usá la
vista previa muda y el storyboard.

Desde la raíz, en un scratch bajo `/var/tmp`, apuntá `hoja`, `banco` y
`piloto` a los archivos de origen. Con FFmpeg 7.1.6, comprobá dentro del lock
que `free -m` muestre al menos 2500 MiB disponibles antes de convertir:

```sh
ffmpeg -nostdin -v error -i "$hoja" -map 0:v:0 -map_metadata -1 -an \
  -frames:v 1 -threads 2 -c:v libwebp -preset picture -quality 89 \
  -update 1 "$TMPDIR/stickman-contacto.webp"
ffmpeg -nostdin -v error -i "$banco" -map 0:v:0 -map_metadata -1 -an \
  -frames:v 1 -threads 2 -c:v libwebp -lossless 1 -update 1 "$TMPDIR/banco-ui.webp"
ffmpeg -nostdin -v error -ss 4.8 -i "$piloto" -map 0:v:0 -map_metadata -1 -an \
  -frames:v 1 -vf scale=540:960:flags=lanczos -threads 2 -c:v libwebp \
  -preset picture -quality 89 -update 1 "$TMPDIR/hyperframes.webp"
```
