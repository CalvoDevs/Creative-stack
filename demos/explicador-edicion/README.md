# Cómo editás un video

Piloto 2D de 12 segundos, sin audio. El servidor conserva el original; la laptop transcribe, propone un corte y exporta después de que lo aprobás. La tira de fotogramas mantiene visible qué cambia y qué queda.

## Volver a renderizar

Desde la raíz del repositorio:

```sh
cd demos/explicador-edicion
```

Si falta `node_modules`, corré primero este bloque desde el directorio del piloto. Solo la instalación contacta al registro de npm. No usa tu perfil de npm ni ejecuta scripts de instalación.

```sh
(
  scratch=$(mktemp -d -p /var/tmp) || exit
  trap 'rm -r -- "$scratch"' EXIT
  env -i PATH="$PATH" HOME="$scratch" TMPDIR="$scratch" \
    npm_config_cache="$scratch/npm" npm_config_userconfig="$scratch/user.npmrc" \
    npm_config_globalconfig="$scratch/global.npmrc" npm_config_update_notifier=false \
    npm ci --ignore-scripts --no-audit --no-fund
)
```

Ejecutá `node render.mjs` en ese directorio. Se usaron Node 26, Google Chrome del sistema, FFmpeg/ffprobe, Bubblewrap (`bwrap`) y la fuente local DejaVu Sans. El render requiere 2500 MB libres según la columna `available` de `free -m`. El script compila una página estática, abre Chrome headless con un perfil descartable y usa `Renderer` de Motion Canvas con un exportador PNG propio. El PNG integrado en Motion Canvas 3.17.2 envía los fotogramas al servidor de Vite por HMR; acá el exportador entrega el PNG por la tubería de depuración de Chrome. No se abre el editor ni se levanta un servidor. FFmpeg codifica después de que Chrome se cierra. Todo el render corre sin red y limpia sus temporales bajo `/var/tmp`.

- [Video MP4](output/video.mp4): H.264, 1920×1080, 30 fps, 360 fotogramas, sin pista de audio.
- [Guion visual](output/storyboard.png): seis fotogramas del MP4, en orden de lectura.
- [Empalmes](output/empalmes.png): antes, durante y después de cada cambio. El [cierre](output/cierre.png) muestra el rótulo a resolución completa.

En esta versión la cámara tiene un objetivo lateral y el servidor tiene bandejas rectangulares. El nombre del archivo queda dentro del margen inferior del reproductor. El video representa el proceso con dibujos; no verifica la edición de una grabación real ni una línea de tiempo en Kdenlive.

El lockfile fija Motion Canvas 3.17.2, Vite 5.4.21 y TypeScript 5.9.3. La auditoría original de `npm audit` informó tres avisos, incluido uno crítico que afecta al servidor de Vite (`vite dev`). Usá Vite solo para compilar la página estática sin red. No ejecutes ni expongas `vite dev`. No se necesitó habilitar el script de esbuild: funcionó el binario de plataforma instalado por `npm ci`.

## Empezar otro video o deshacer el piloto

Copiá el directorio sin `node_modules` ni `output`. Editá `edition.ts`: `copy` contiene los textos, `boundaries` marca el inicio de cada plano y los dibujos se animan según el número de fotograma. Si cambiás la duración, ajustá el rango en `render-page.ts`, el recuento y la validación en `render.mjs`, y los fotogramas de las hojas. Conservá `package-lock.json` para instalar las mismas versiones.

El repositorio incluye `output/` para consultar el ejemplo sin renderizarlo. `node_modules/` queda fuera.
