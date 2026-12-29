# video-cut

Prepara un borrador de una grabación con subtítulos y cortes sugeridos para pausas, muletillas y frases repetidas. El equipo local conserva una copia de solo lectura y comprueba su SHA-256. Un segundo equipo (el worker) transcribe con WhisperX y puede renderizar. El resultado final contiene MP4, SRT y una línea de tiempo OpenTimelineIO (OTIO). La herramienta no publica el vídeo ni usa servicios de edición en la nube.

## Requisitos e instalación

- En el equipo local: Linux, Python 3.13, OpenSSH, rsync y FFmpeg con ffprobe, libx264 y el filtro de subtítulos (libass).
- En el worker: Linux, un servidor SSH, Python 3.12 o posterior, rsync, FFmpeg, ffprobe y WhisperX con los modelos de transcripción y alineación ya instalados. WhisperX se ejecuta sin acceso al repositorio de modelos; prepara la caché en el worker antes de usarlo.
- Deja al menos 2500 MiB de memoria disponible en el equipo que procese el vídeo.

Desde este directorio, crea un entorno virtual e instala las dependencias fijadas:

```sh
python3.13 -m venv .venv
. .venv/bin/activate
python -m pip install --only-binary=:all: --require-hashes -r requirements.txt
./video-cut --help
```

Puedes usar también un entorno virtual fuera del repositorio. Actívalo antes de ejecutar el comando.

## Configuración

Copia [`config.example.json`](config.example.json) a un archivo privado fuera del repositorio. Usa `--config ARCHIVO` antes del subcomando; las claves de tu archivo prevalecen sobre los valores genéricos de `config.json`.

- `job_root` y `worker_job_root`: directorios de trabajo. Usa una ruta absoluta local; la ruta remota puede ser absoluta o relativa al directorio personal del worker. No uses `~` ni enlaces simbólicos.
- `worker_hostname`: salida exacta de `hostname` en el worker. Se verifica antes de transferir y dentro de cada operación remota.
- `worker_ssh`: comando SSH y opciones, sin destino. Configura de antemano la clave de host, exige su verificación y usa autenticación no interactiva.
- `worker_ssh_host`: único destino de los comandos remotos y de rsync (alias o `usuario@host`, sin puerto ni ruta). Las transferencias usan las mismas opciones SSH y conservan los nombres de archivo literales. Si una ruta remota combina una barra invertida (`\`) con algún comodín (`*`, `?` o `[`), cambia el nombre del archivo o cópialo primero al equipo local.
- `vm_ffmpeg`, `vm_ffprobe`, `worker_ffmpeg` y `worker_ffprobe`: comandos de FFmpeg y ffprobe en cada equipo.
- `worker_whisperx`: comando de WhisperX en el worker; usa la ruta absoluta de su ejecutable. `worker_whisperx_flags` admite argumentos adicionales, sin desactivar la alineación ni usar servicios externos.
- `vm_encoder` y `worker_encoder`: `libx264` o `h264_nvenc`. Si NVENC falla en el equipo local, se vuelve a intentar con libx264.
- `join_gap_seconds`: silencio que queda en una pausa recortada, de 0 a 3 segundos (0,4 por defecto).

Sustituye todos los `null` de la plantilla antes de ejecutar un subcomando. Escribe los comandos como listas de argumentos JSON. No guardes claves, rutas privadas, grabaciones ni transcripciones en el repositorio.

## Uso

```sh
cut_video() { ./video-cut --config "$HOME/video-cut.json" "$@"; }
cut_video ingest mi-toma '/ruta/a/mi grabación.mp4'
cut_video transcribe mi-toma --language es
cut_video propose mi-toma
cut_video preview mi-toma v1
```

Si el archivo está en el worker, añade `--from-worker` a `ingest`. Usa la ruta remota sin prefijo; una ruta relativa parte del directorio personal del worker. Se conserva `--from-dell` como alias de ese argumento. Para inglés, usa `--language en`. Añade `--json` antes del subcomando para recibir una salida JSON.

Mira la vista previa y lee `cortes.txt`; una pausa puede contener una demostración que quieras conservar. Usa `restore mi-toma 3` para recuperar el corte 3 de la última revisión, o edita `work/cuts.json` y ejecuta `propose mi-toma --apply`. Cada cambio crea una revisión que se debe previsualizar y aprobar por separado. `propose --refresh` vuelve a detectar cortes sin borrar las revisiones anteriores.

Solo después de que la persona haya aprobado explícitamente esa revisión (por ejemplo, `Approve v1`), ejecuta:

```sh
cut_video approve mi-toma v1
cut_video render mi-toma v1
```

Los archivos quedan en `<job_root>/mi-toma/deliverables/v1/`. El OTIO apunta a la copia verificada del original. Si el worker no está disponible, el comando de transcripción termina con error. Vuelve a ejecutarlo cuando el worker esté disponible. Con una transcripción ya guardada puedes previsualizar y renderizar en el equipo local. Un error de identidad o autenticación SSH bloquea la operación; no activa el respaldo local.

## Shorts, Reels y TikTok

Después de `ingest` y `transcribe --language es`, crea una revisión para el intervalo que quieras publicar. Si usas `yt-shorts` para elegirlo, pasa los segundos del **original**, no los del montaje horizontal.

```sh
cut_video clip mi-toma 12.4 38 --framing crop --position 65
cut_video preview mi-toma v2
# Después de que la persona haya visto y aprobado v2:
cut_video approve mi-toma v2
cut_video render mi-toma v2
```

Usa la revisión que imprime `clip` en lugar de `v2`. `crop` llena el cuadro para una persona a cámara: `--position` va de 0 (izquierda) a 100 (derecha), con 50 por defecto; el recorte vertical queda centrado. `fit` es el valor por defecto y conserva toda la imagen con márgenes negros: úsalo para código, diapositivas o varias caras. El inicio es inclusivo, el fin es exclusivo y ambos se ajustan al fotograma más cercano. El comando imprime `duration_s` con la duración resultante, sin imponer un máximo de plataforma.

La vista previa se genera en el equipo local y es el mismo MP4 que se entrega después de aprobar: 1080×1920, H.264 (`yuv420p`) y AAC si el original tiene audio. Los subtítulos se incrustan después del encuadre, con hasta dos líneas apartadas de los controles inferiores y derechos. El OTIO conserva el rango del original; no incluye el reencuadre ni los subtítulos incrustados. El SRT separado usa el mismo texto y el reloj del clip, que empieza en cero. Si el intervalo no contiene palabras alineadas, el SRT queda vacío. Un original sin pista de audio no necesita `transcribe` y se exporta sin audio ni subtítulos.

La aprobación vincula el original, la revisión, la transcripción y los archivos de la vista previa. Para cambiar el intervalo o el encuadre, crea otra revisión con `clip`, muéstrala y pide aprobación de nuevo. No se sobrescribe una salida previa, ni se modifica `cuts.json` al crear un clip. `restore` sigue actuando sobre la última propuesta horizontal.

## Límites y pruebas

Admite vídeo SDR de 8 bits con frecuencia de fotogramas constante (CFR), sin rotación, con una pista de vídeo y hasta una de audio. Se probó de principio a fin con voz sintética en español; aún no se ha probado con una grabación real. Se comprobó la lectura del OTIO con OpenTimelineIO, pero abrir y reproducir la línea de tiempo en Kdenlive sigue sin probarse. No se genera un archivo `.kdenlive`.

Consulta [TEST.md](TEST.md) para correr la suite local. El código se distribuye con [licencia MIT](LICENSE).
