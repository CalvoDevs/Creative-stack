# Kokoro y Pocket TTS en CPU

Con los modelos cargados, Kokoro sintetizó más rápido que Pocket TTS en esta
toma. Desde un proceso nuevo hasta el WAV, Pocket tardó menos y usó menos
memoria. La diferencia de reconocimiento no alcanza para elegir una voz.
TeHablo sigue como ruta habitual; Kokoro queda como opción local.

## Resultados de la prueba original

| Voz | WAV (s) | Síntesis (s) | RTF | Proceso (s) | Pico RSS (MiB) | WER |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Kokoro `ef_dora` | 29,65 | 11,24 | 0,379 | 23,24 | 1.450 | 2/97 (2,06 %) |
| Kokoro `em_alex` | 29,55 | 10,60 | 0,359 | 22,18 | 1.493 | 2/97 (2,06 %) |
| Pocket TTS `lola` | 31,52 | 17,03 | 0,540 | 21,51 | 1.016 | 3/97 (3,09 %) |

Una toma por voz, semilla 42, cuatro hilos de CPU para PyTorch y un proceso
nuevo por WAV. El tiempo de síntesis incluye convertir el texto y generar
audio, después de cargar el modelo y la voz. RTF = segundos de síntesis
divididos por duración del WAV. «Proceso» incluye imports, carga y escritura.
WER conserva tildes e ignora mayúsculas y puntuación: `guión` por `guion` contó
en las tres tomas. `ef_dora` y Lola también dieron `vídeo`; `em_alex` dio `Lena`
y Lola dio `Martin` una vez. Son resultados de WhisperX, no de una escucha.

Kokoro descargó **328.269.042 bytes** en archivos del modelo y las voces,
incluida la ficha. El entorno de 91 ruedas ocupó 1,1 GiB instalado; uv informó
175,4 MiB para Torch, pero no un total de transferencia de todas las ruedas.
El lote de Pocket ya estaba en caché: **0 bytes descargados** en la prueba,
224.733.526 bytes en pesos, tokenizador y voz. Los tres WAV quedaron en −24,00
LUFS integrados; picos reales de −1,94, −3,86 y −5,26 dBTP, respectivamente.
No se reprodujo audio.

## Repetir en local

Desde `recipes/kokoro`, en Linux con Bubblewrap y `flock`. El lock incluye
una rueda CPU de Torch para Linux x86-64, glibc 2.28 o posterior y
CPython 3.12. Se probó con uv 0.14.0, FFmpeg 7.1.6,
Pocket TTS 4.0.1 en el entorno de TeHablo y WhisperX 3.8.6. Indicá en tu
terminal las rutas a esos entornos y a sus cachés preparadas. La receta no
clona voces ni llama al servicio de TeHablo.

El [lock](requirements.txt) muestra la cadena spaCy → Weasel → `httpx2` →
`httpcore2`. Los dos paquetes HTTP son de
[pydantic/httpx2](https://github.com/pydantic/httpx2/tree/v2.12.0);
`uv pip sync --require-hashes` verifica el SHA-256 de cada rueda instalada.

```sh
export TMPDIR="$(mktemp -d -p /var/tmp)"
export TEHABLO_PYTHON=/ruta/a/tehablo/.venv-pocket/bin/python
export WHISPERX_BIN=/ruta/a/whisperx/bin/whisperx
export HF_HUB_CACHE=/ruta/a/cache/huggingface/hub
export SILERO_VAD_DIR=/ruta/a/cache/torch/hub/snakers4_silero-vad_master
([ -x "$TEHABLO_PYTHON" ] || { echo 'Indicá TEHABLO_PYTHON.' >&2; exit 1; }) &&
  ([ -x "$WHISPERX_BIN" ] || { echo 'Indicá WHISPERX_BIN.' >&2; exit 1; }) &&
  ([ -d "$HF_HUB_CACHE" ] || { echo 'Indicá HF_HUB_CACHE.' >&2; exit 1; }) &&
  ([ -d "$SILERO_VAD_DIR" ] || { echo 'Indicá SILERO_VAD_DIR.' >&2; exit 1; })
```

Usá Bash con `set -e` para los bloques siguientes. No sigas si alguna ruta
no existe. `CREATIVE_STACK_HEAVY_LOCK` permite compartir otro lock (por defecto
`/var/tmp/recursos-x-heavy.lock`). Cada trabajo se detiene si faltan 2500 MB de
RAM disponible. La instalación y la descarga de pesos usan red; la síntesis
y la transcripción no.

```sh
uv_local() {
  bash heavy env -i PATH="$PATH" HOME="$TMPDIR" TMPDIR="$TMPDIR" \
    UV_NO_CONFIG=1 UV_CACHE_DIR="$TMPDIR/uv" uv "$@"
}
uv_local venv --python 3.12 --no-python-downloads .venv
uv_local pip sync --require-hashes --python .venv/bin/python \
  --only-binary :all: --default-index https://pypi.org/simple requirements.txt
bash heavy env -i PATH="$PATH" HOME="$TMPDIR" TMPDIR="$TMPDIR" \
  HF_HOME="$TMPDIR/hf-kokoro" HF_HUB_DISABLE_TELEMETRY=1 \
  HF_HUB_DISABLE_IMPLICIT_TOKEN=1 HF_HUB_DISABLE_XET=1 \
  .venv/bin/hf download hexgrad/Kokoro-82M \
  --revision f3ff3571791e39611d31c381e3a41a3af07b4987 --local-dir models \
  config.json kokoro-v1_0.pth voices/ef_dora.pt voices/em_alex.pt VOICES.md

sin_red() {
  bash heavy bwrap --unshare-net --die-with-parent --ro-bind / / \
    --bind "$TMPDIR" "$TMPDIR" --bind "$PWD" "$PWD" --proc /proc --dev /dev \
    -- env -i PATH="$PATH" HOME="$TMPDIR" TMPDIR="$TMPDIR" \
    TORCH_HOME="$TMPDIR/torch" HF_HUB_OFFLINE=1 HF_HUB_CACHE="$HF_HUB_CACHE" \
    HF_HUB_DISABLE_TELEMETRY=1 PYTHONDONTWRITEBYTECODE=1 OMP_NUM_THREADS=4 \
    MKL_NUM_THREADS=4 OPENBLAS_NUM_THREADS=4 "$@"
}
sin_red .venv/bin/python -B narrar.py ef_dora
sin_red .venv/bin/python -B narrar.py em_alex
sin_red "$TEHABLO_PYTHON" -B narrar.py lola
```

El script guarda un WAV mono y un JSON con tiempos por voz en `output/`.
Para leer los pesos desde otra carpeta, pasá `--models DIRECTORIO` a Kokoro.
Pocket busca en `HF_HUB_CACHE` el modelo español sin clonación, su tokenizador
y la voz de catálogo. En la prueba esos archivos ya estaban en caché.

### Igualar volumen y calcular WER

El cálculo de ganancia usa loudness integrado y deja margen de pico, sin un
limitador distinto para cada voz. Se usó ganancia fija (`+2,81`, `+2,34` y
`+0,14` dB en esta muestra). WhisperX 3.8.6 (`faster-whisper` 1.2.1, `small`
`536b066`) se ejecuta sin red y sin alineación. Se copia solo la carpeta ya
instalada de Silero: sin ella, Torch Hub intenta buscarla en GitHub.

```bash
set -e
mkdir -p "$TMPDIR/torch/hub"
cp -a "$SILERO_VAD_DIR" "$TMPDIR/torch/hub/snakers4_silero-vad_master"
for voz in ef_dora em_alex lola; do
  bash heavy ffmpeg -hide_banner -nostdin -i "output/$voz-original.wav" \
    -af loudnorm=I=-24:TP=-1.5:LRA=11:print_format=json -f null - \
    > "$TMPDIR/$voz-level.log" 2>&1
  gain=$(.venv/bin/python -B - "$TMPDIR/$voz-level.log" <<'PY'
import json
from pathlib import Path
import sys
s = Path(sys.argv[1]).read_text()
levels, _ = json.JSONDecoder().raw_decode(s[s.rindex('{'):])
gain = -24 - float(levels['input_i'])
if float(levels['input_tp']) + gain > -1.5:
    raise SystemExit('Bajá el objetivo común antes de normalizar estas tomas.')
print(f'{gain:.2f}')
PY
  )
  bash heavy ffmpeg -v error -nostdin -n -i "output/$voz-original.wav" \
    -af "volume=${gain}dB" -c:a pcm_s24le "output/$voz.wav"
  bash heavy ffmpeg -hide_banner -nostdin -i "output/$voz.wav" \
    -af loudnorm=I=-24:TP=-1.5:LRA=11:print_format=json -f null -
  campos=codec_name,sample_rate,channels,duration
  ffprobe -v error -show_entries "stream=$campos" -of csv=p=0 "output/$voz.wav"
  sin_red "$WHISPERX_BIN" "output/$voz.wav" --model small --device cpu \
    --compute_type int8 --batch_size 8 --threads 4 --language es \
    --vad_method silero --no_align \
    --output_format json --output_dir output --task transcribe
done
.venv/bin/python -B wer.py guion.txt output/{ef_dora,em_alex,lola}.json
```

### Verificar sin modelos y retirar la receta

```sh
python3 -B -m unittest test_portability
```

Las tres pruebas revisan los hashes del lock, el aviso de pesos ausentes y
el WER de una transcripción ficticia. Esto no mide la calidad de las voces.
Para retirar la receta, guardá tus resultados y quitá `.venv/`, `models/`,
`output/` y el scratch propio; no borres las cachés ni el lock que compartís
con otros proyectos.

## Derechos

No se incluyen pesos, grabaciones de referencia ni muestras de audio o video
con las voces `lola`, `ef_dora` o `em_alex`: no se confirmaron sus derechos de
publicación. Revisá por separado el permiso de la voz para el uso previsto.
Los términos de Kokoro y Pocket TTS figuran en [THIRD-PARTY](../../THIRD-PARTY.md).
