# Stickman para Motion Canvas

**Un personaje articulado para explicar una idea en video vertical.**

«Dejá una pista» dura 33,1 s. Parte de un TODO ambiguo y muestra cómo convertir una búsqueda que falla en una prueba. La [hoja de fotogramas](../../assets/capturas/stickman-contacto.webp) salió del render original, no del storyboard. El audio no se distribuye. El render final local guarda su propia hoja en `output/contacto.png`.

[Escribir escenas](#escribir-escenas) · [Instalación local](#instalación-local) · [Renderizar](#renderizar) · [Verificar](#verificar) · [Límites y derechos](#límites-y-derechos)

## Escribir escenas

Copiá el directorio sin `node_modules` ni `output`. Editá [`scenes.json`](scenes.json); cada objeto tiene una escena. Este es un ejemplo corto:

```json
{
  "pose": "point",
  "position": [-275, 0],
  "title": ["Lo que", "debería salir"],
  "label": "ENTRADA → RESULTADO",
  "screen": [["ENTRADA", "Café"], ["ESPERABA", "cafe"], ["OBTUVE", "nada"]],
  "narration": "Al lado, escribí el resultado esperado.",
  "estimate": 2.5
}
```

- `pose`: `idle`, `walk`, `point`, `wave`, `think` o `celebrate`. El montaje interpola los ángulos al cambiar de escena. La caminata da dos pasos y vuelve a reposo.
- `position`: coordenadas `[x, y]` desde el centro del cuadro, en píxeles; con `y = 0` los pies pisan la línea del panel. Mantené la figura a la izquierda de la tarjeta. Los brazos pueden sobresalir del panel si movés la figura sin revisar el cuadro.
- `title` y `screen`: hasta dos líneas de título y tres filas en la tarjeta. Una fila puede ser una cadena o un par `[etiqueta, valor]` con columnas separadas. Revisá los textos largos en un fotograma vertical.
- `narration`: texto literal de ese tramo; es también el texto de los subtítulos. `estimate` está en segundos y solo se usa para los fotogramas de diseño y la vista previa muda. En el MP4 final los cortes salen de la duración de los WAV preparados.

En otra escena 2D de Motion Canvas, importá `stickman` de `stickman.ts` y pasale una función que devuelva `poseAt('wave', segundos)`. Las opciones son `color`, `scale` y `ground` (piso en unidades locales, antes de aplicar la escala). `blendPose` interpola las poses sin cambiar la longitud de los segmentos. El cuerpo está separado de los datos y del montaje.

## Instalación local

En Linux: Node 26, npm, Bubblewrap, Chrome del sistema, DejaVu Sans, Python 3, FFmpeg con `libx264` y `ffprobe`. Para la voz y los subtítulos, usá los entornos ya instalados de TeHablo/Pocket TTS y WhisperX. No se levanta un servidor. `heavy.sh` toma el lock por comando (por defecto `/var/tmp/recursos-x-heavy.lock`), verifica 2500 MiB disponibles y usa scratch bajo `/var/tmp`. Indicá `CREATIVE_STACK_HEAVY_LOCK` para compartir otro lock; `CHROME_PATH` elige un Chrome o Chromium instalado, en lugar de buscarlo en `PATH`. Usá un paquete de navegador compatible con el sandbox de Bubblewrap, con sus recursos junto al binario.

```sh
cd demos/stickman
bash heavy.sh npm ci --ignore-scripts --no-audit --no-fund
node --test pose.test.mjs prerequisites.test.mjs
```

El lockfile es el del piloto: Motion Canvas 3.17.2, Vite 5.4.21 y TypeScript 5.9.3. Vite tiene un aviso crítico conocido; no abras el editor ni expongas un servidor con esta copia. El render estático corre en Chrome aislado, sin red. npm accede al registro solo durante la instalación.

## Renderizar

Prepará el storyboard y sacá un cuadro con `bash heavy.sh node render.mjs --still 390` (ajustá el número al plano). Para un video nuevo, mostrá ambos y pedí aprobación antes de renderizar la vista previa muda. Esta muestra se completó de una vez por indicación del usuario; **no hubo aprobación previa del storyboard ni del fotograma**. Ese permiso no cambia el flujo para el próximo video.

```sh
bash heavy.sh node render.mjs --preview 305 335
```

El intervalo usa fotogramas absolutos a 30 fps: inicio incluido y fin excluido. Genera `output/preview.mp4` sin pista de audio.

Para reemplazar la voz, ejecutá el primer comando con otro `--voice` de catálogo o con la ruta a un estado `.safetensors` local compatible con el modelo `spanish`. Repetí los pasos siguientes para recalcular cortes y subtítulos. Los WAV por escena también se pueden reemplazar en `output/voice/` antes de preparar el montaje.

```sh
export TEHABLO_PYTHON=/ruta/a/tehablo/.venv-pocket/bin/python
export WHISPERX_BIN=/ruta/a/whisperx/bin/whisperx
export WHISPERX_PYTHON=/ruta/a/whisperx/bin/python
bash heavy.sh narrate --voice lola
bash heavy.sh python3 timing.py prepare
bash heavy.sh transcribe output/clips/*.wav --model small --model_cache_only True \
  --language es --device cpu --compute_type int8 --threads 4 --batch_size 2 \
  --no_align --vad_method silero --output_format json --output_dir output/asr --verbose False
```

Si `whisperx` está en `PATH`, podés omitir `WHISPERX_BIN`. Los otros dos valores apuntan al Python de cada entorno; no se instalan modelos ni intérpretes desde esta demo.

El WAV de montaje queda en `output/narration.wav`. `prepare` ajusta el tempo a 1,12× sin cambiar el tono; podés cambiarlo con `--tempo`. Compará `output/asr/*.json` con el guion para detectar omisiones o palabras añadidas. Corregí la grabación si la diferencia se oye; no la tapes con subtítulos. Para esta muestra se conservaron las tildes y el voseo del guion, en lugar de copiar la puntuación y las formas que devolvió la transcripción automática.

```sh
bash heavy.sh align
python3 timing.py captions
bash heavy.sh node render.mjs
```

WhisperX alinea el texto revisado palabra por palabra contra el audio preparado. Si no están los datos de español, el entorno instalado baja el checkpoint oficial VoxPopuli de torchaudio (360 MiB) y los datos Punkt de NLTK a scratch; la pista no se sube a ningún servicio. El paso de transcripción usa el modelo `small` y Silero ya en caché. `heavy.sh` imprime la ruta de cualquier scratch que quede para limpieza.

`output/muestra.mp4` (H.264/AAC, 1080 × 1920, 30 fps) incorpora los mismos subtítulos que `output/muestra.srt`. `output/contacto.png` cubre cada plano y pose. `output/` y `node_modules/` están excluidos de Git.

## Verificar

```sh
node --test pose.test.mjs
python3 timing.py check
ffprobe -v error -show_entries stream=codec_name,codec_type,width,height,pix_fmt,r_frame_rate,nb_frames,channels,sample_rate,duration:format=duration,size -of json output/muestra.mp4
bash heavy.sh ffmpeg -hide_banner -nostdin -nostats -i output/muestra.mp4 \
  -vf 'blackdetect=d=0.10:pix_th=0.10:pic_th=0.98' \
  -af 'silencedetect=n=-40dB:d=0.25,volumedetect' -f null -
```

Para probar una copia sin dependencias ni renders previos, desde este directorio:

```sh
work=$(mktemp -d -p /var/tmp)
printf 'Copia temporal: %s\n' "$work"
tar --exclude='./node_modules' --exclude='./output' -cf - . | tar -xf - -C "$work"
(
  cd "$work" &&
  bash heavy.sh npm ci --ignore-scripts --no-audit --no-fund &&
  node --test pose.test.mjs prerequisites.test.mjs &&
  bash heavy.sh node render.mjs --preview 305 335 &&
  ffprobe -v error -show_entries stream=codec_name,codec_type,width,height,r_frame_rate,nb_frames:format=duration -of json output/preview.mp4
)
```

El resultado esperado es un segundo, 30 fotogramas y ninguna pista de audio. Esta prueba no vuelve a sintetizar voz ni descarga el modelo de alineación.

## Límites y derechos

**El audio de la muestra es solo para uso local.** Usa la voz de catálogo `lola`. Las notas locales de TeHablo registran procedencia de Common Voice, pero no verifican la licencia de esa referencia concreta. No publiques el MP4 con esa pista hasta reemplazarla por una voz autorizada. El código de Pocket TTS es MIT; las condiciones de los pesos y de cada voz son independientes. No hay música.

La boca expresa ánimo; no sincroniza fonemas. El apoyo de los pies corrige altura, no fija la posición horizontal de la pisada, de modo que la caminata frontal todavía puede parecer que patina. La mayor parte de la acción ocurre en los cambios de pose; los planos de pensar y señalar sostienen la figura para leer la tarjeta. La inspección usó fotogramas del archivo codificado y medidas de audio; faltan una escucha humana y una prueba con la interfaz real de la plataforma de destino.

Para retirar la demo, guardá tu material y quitá sus dependencias, `output/`
y el scratch que siga pendiente. Motion Canvas conserva su
[aviso MIT](MOTION-CANVAS-MIT.txt). No se incluyen voces ni pesos.
