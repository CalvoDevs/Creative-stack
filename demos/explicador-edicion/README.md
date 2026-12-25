# Cómo editás un video

Este piloto 2D de doce segundos cuenta qué pasa entre la toma y la exportación.
Una cámara graba, un servidor guarda el original y una laptop representa la
transcripción y la propuesta de corte. El rótulo «Aprobado» aparece antes del
video final. Es un relato animado: en la herramienta real, el equipo remoto
transcribe con WhisperX y el render puede correr en el equipo local o remoto.
Para usarla, consultá [video-cut](../../tools/video-cut/README.md).

## Mirar los planos y sus empalmes

[![Seis cuadros con cámara, servidor, transcripción, corte, aprobación y video final.][cuadros]][cuadros]

*Seis fotogramas extraídos del MP4, de izquierda a derecha y de arriba abajo.*

- [MP4](output/video.mp4): H.264, 1920 × 1080, 30 fps, 360 cuadros, sin audio.
- [Empalmes](output/empalmes.png): los cuadros anterior, intermedio y posterior
  ayudan a ver qué se pierde o se mantiene al pasar de un plano al siguiente.
- [Cierre](output/cierre.png): el rótulo del archivo a resolución completa.
  En esta versión se separaron las siluetas de cámara y servidor, y se dejó
  margen debajo del nombre del MP4.

El video muestra el proceso con dibujos. No es evidencia de una grabación real
editada ni de una línea de tiempo abierta en Kdenlive.

## Volver a renderizar

Desde la raíz, entrá en `demos/explicador-edicion`. Se usaron Node 26, Google
Chrome del sistema, FFmpeg/ffprobe, Bubblewrap (`bwrap`) y DejaVu Sans. Antes
de renderizar, comprobá que la columna `available` de `free -m` marque 2500 MiB
o más y ejecutá un trabajo pesado por vez.

Si falta `node_modules`, este bloque instala lo fijado en el lockfile. Solo la
instalación contacta al registro de npm. Usa una configuración y una caché
separadas, sin scripts de instalación.

```sh
(
  scratch=$(mktemp -d -p /var/tmp) || exit
  trap 'rm -r -- "$scratch"' EXIT
  env -i PATH="$PATH" HOME="$scratch" TMPDIR="$scratch" \
    npm_config_cache="$scratch/npm" \
    npm_config_userconfig="$scratch/user.npmrc" \
    npm_config_globalconfig="$scratch/global.npmrc" \
    npm_config_update_notifier=false \
    npm ci --ignore-scripts --no-audit --no-fund
)
```

Corré `node render.mjs` desde el directorio del piloto. El script compila una
página estática y abre Chrome headless en un perfil descartable. El exportador
PNG propio entrega los fotogramas por la tubería de depuración de Chrome;
el PNG integrado de Motion Canvas 3.17.2 los enviaría a Vite por HMR. No se
abre el editor ni se levanta un servidor. FFmpeg codifica cuando Chrome ya
cerró. El render corre sin red y limpia sus temporales bajo `/var/tmp`.

El lockfile fija Motion Canvas 3.17.2, Vite 5.4.21 y TypeScript 5.9.3. La
auditoría original de npm informó tres avisos, incluido uno crítico que
alcanza al servidor de Vite. Usá Vite solo para compilar la página estática
sin red. No ejecutes ni expongas `vite dev`. Funcionó el binario de plataforma
de esbuild sin habilitar su script de instalación.

## Empezar otro explicador

Copiá el directorio sin `node_modules` ni `output`. En `edition.ts`, `copy`
contiene los textos y `boundaries` marca el comienzo de cada plano. Los dibujos
cambian según el número de fotograma. Si ajustás la duración, actualizá el
rango en `render-page.ts`, el recuento y la validación en `render.mjs` y los
cuadros que se extraen para las hojas. Conservá `package-lock.json` para poder
repetir la instalación.

[cuadros]: output/storyboard.png
