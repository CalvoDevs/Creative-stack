# Kinfield: una lámpara en tres momentos

Demo ficticia con una escena original de Blender. Al bajar, la pantalla de la
lámpara y el difusor se separan del pie; al final vuelven a su lugar. El
movimiento es mudo y responde al desplazamiento en ambos sentidos.

Abrí `index.html` directamente para ver el póster y leer los tres capítulos.
Para probar el movimiento, serví la raíz del clon en tu equipo:

```sh
python3 -m http.server --bind localhost 8000
```

Abrí <http://localhost:8000/demos/kinfield/> en Chrome. La página trae dos
MP4, dos WebP y el módulo local de la
[referencia MotionSites](../../skills/cinematic-landing/references/motionsites/SOURCE.md).
No carga un CDN. En un navegador sin WebCodecs, con movimiento reducido o
cuando Chrome informa ahorro de datos, queda disponible el recorrido estático.
Para cerrar la demo, detené el servidor con `Ctrl+C`.

## Verificación local

Con Node.js 22+ y Chrome instalado, ejecutá desde la raíz del clon:

```sh
node --test demos/kinfield/scrub.test.mjs
free -m  # Continuá con al menos 2500 MiB disponibles.
export TMPDIR="$(mktemp -d -p /var/tmp)"
node demos/kinfield/browser-check.mjs "$TMPDIR"
```

La segunda prueba sirve solo los archivos de la demo con un servidor
transitorio y guarda las capturas en `TMPDIR`. Prueba escritorio a 1440 × 900
y móvil emulado a 390 × 844, ida y vuelta, saltos, cambio de tamaño, ahorro de
datos simulado, movimiento reducido, un clip ausente o dañado y cancelación de
la carga. `CHROME_PATH` permite elegir otro ejecutable de Chrome. La emulación
no sustituye probar un teléfono ni Safari. Retirá solo la carpeta de prueba
cuando hayas revisado las capturas.

## Escena editable

[`shot.py`](shot.py) contiene los materiales, luces y fotogramas clave. Con
Blender y la misma carpeta temporal, podés volver a renderizar el primer cuadro:

```sh
blender -b --factory-startup -Y --python-exit-code 1 \
  -P demos/kinfield/shot.py -- "$TMPDIR/frame-"
```

Agregá `--animate` después del prefijo para renderizar los 47 cuadros a 24 fps.
Los cortes se unen en el cuadro 24; el último cuadro es el 47. Para una nueva
escena, revisá el guion y el primer cuadro antes de gastar tiempo en la secuencia.
