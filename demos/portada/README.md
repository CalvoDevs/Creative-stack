# Portada animada de Creative Stack

La [ilustración de origen](explosion-pop.jpg) se generó con IA en Google Flow. El título «Creative Stack» se dibujó letra por letra como un collage de papel. El subtítulo usa trazados de Noto Sans Condensed Bold, bajo la [licencia SIL OFL 1.1](OFL-Noto.txt). El render no descarga fuentes ni necesita que estén instaladas.

`recortes.ts` separa siete objetos con máscaras dibujadas sobre la imagen y retoca el papel y la trama que quedan detrás de ellos. `portada.ts` anima los recortes, el estallido, los rayos y el título. La cabeza queda fija como referencia.

| Tiempo | Acción |
| --- | --- |
| 0,00–0,50 s | La portada empieza completa, con el título y el subtítulo en la zona amarilla. |
| 0,50–1,75 s | Primer golpe: el estallido crece, las piezas saltan en turnos y el rótulo da un tirón. |
| 1,75–2,38 s | Los recortes se balancean antes del segundo golpe. |
| 2,38–3,75 s | Segundo golpe, más corto. Los rayos se desplazan detrás de los recortes. |
| 3,75–5,00 s | El collage vuelve a su pose inicial antes de repetir el ciclo. |

## Volver a renderizar

Se necesitan Node.js, Bubblewrap (`bwrap`), Google Chrome en `/opt/google/chrome` y FFmpeg con `libwebp`. El render exige al menos 2500 MB disponibles. Desde la raíz del repositorio:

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

La primera orden genera la [hoja de fotogramas](output/storyboard.png) con nueve poses, de izquierda a derecha y de arriba abajo. La segunda escribe el [GIF](output/portada.gif) (1120 × 630, 40 fotogramas a 8 fps, 5 segundos, bucle infinito) y copia la versión publicable a [`assets/portada.gif`](../../assets/portada.gif). También escribe el primer fotograma como [WebP de 1600 × 900](../../assets/portada.webp).

Motion Canvas compone los fotogramas en Chrome headless sin abrir puertos. FFmpeg crea el GIF con una paleta común y sin tramado añadido. Los PNG intermedios y el perfil de Chrome se borran al terminar. Vite 5.4.21 se usa solo para compilar la página local de render.
