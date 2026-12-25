# Portada de Creative-stack

Una imagen generada con Google Flow ([`foto.jpg`](foto.jpg)), una toma fija y 7,2 segundos sin audio. La lámpara se enciende, aparecen los rótulos junto a sus objetos y la mesa vuelve a quedar en penumbra. El título permanece visible en todo el ciclo.

## Volver a renderizar

Se necesitan Node.js, Bubblewrap (`bwrap`), Google Chrome en `/opt/google/chrome`, FFmpeg y las fuentes DejaVu Sans y DejaVu Serif. El render comprueba que haya al menos 2500 MB disponibles.

Desde la raíz del repositorio:

```sh
cd demos/portada
```

Si falta `node_modules`, instalá las versiones del lockfile:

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

```sh
node render.mjs --storyboard
# Abrí output/storyboard.png antes de exportar.
node render.mjs
```

La primera orden guarda nueve fotogramas: 0,00; 0,80; 1,77; 2,47; 3,17; 3,87; 5,40; 6,33 y 7,17 s, en orden de lectura. De 0,24 a 1,46 s entra la luz de latón sobre el fondo verde petróleo. Entre 1,25 y 3,89 s aparecen «Video», «Edición», «3D» e «Imagen y web». Los cuatro rótulos se mantienen hasta 5,48 s; luego desaparecen y la luz baja antes del reinicio. `portada.ts` define estos tiempos y las guías.

La segunda orden genera `output/portada.mp4` (1920 × 1080, H.264, 30 fps) y `output/portada.gif` (800 × 450, 15 fps de media, bucle infinito y paleta de dos pasadas). Motion Canvas dibuja ambos en Chrome headless con un perfil descartable; FFmpeg codifica después de cerrar el navegador. El proceso no abre puertos ni usa la red y retira los temporales de `/var/tmp`. Vite 5.4.21 se conserva del piloto; usalo solo para la compilación estática, no para levantar un servidor.

Archivos publicados: [GIF](output/portada.gif), [MP4](output/portada.mp4) y [hoja de fotogramas](output/storyboard.png). Es una animación de una imagen fija, no una grabación.
