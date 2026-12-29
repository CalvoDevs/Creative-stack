# Modelo CC0 a GLB para web

`web_asset.py` descarga el glTF de 1K de un modelo de Poly Haven. Comprueba el
MD5 de cada archivo contra el manifiesto de la API antes de crear la carpeta
de salida. Esa comparación detecta descargas dañadas; la API sigue siendo la
fuente de confianza. Consultá sus [condiciones de uso](https://polyhaven.com/our-api)
antes de automatizar descargas. Los modelos y materiales no se incluyen en el
repo.

## Descargar y preparar el modelo

Necesitás Python 3.10+ para la descarga, Blender para editar el modelo y Node.js
22+ para la versión fijada de glTF Transform. Con permiso para descargar,
ubicáte en la raíz del clon y elegí un directorio de trabajo nuevo:

```sh
free -m  # Continuá con al menos 2500 MiB disponibles.
export TMPDIR="$(mktemp -d -p /var/tmp)"
python3 tools/web-asset/web_asset.py wooden_crate_01 "$TMPDIR/modelo"
npm install --prefix "$TMPDIR" --ignore-scripts @gltf-transform/cli@4.5.1
```

Abrí `wooden_crate_01.gltf` en Blender, guardá el `.blend` editable y exportá
`source.glb` a `TMPDIR`. Para probar un material de [ambientCG](https://ambientcg.com/),
usá el color base en sRGB y el mapa de rugosidad y el normal OpenGL como datos
sin corrección de color. Con el GLB exportado:

```sh
GLTF="$TMPDIR/node_modules/.bin/gltf-transform"
"$GLTF" optimize "$TMPDIR/source.glb" "$TMPDIR/web.glb" --compress false \
  --texture-size 512 --simplify false --flatten false --join false
"$GLTF" validate "$TMPDIR/web.glb"
"$GLTF" inspect "$TMPDIR/web.glb"
```

Conservá el original y abrí `web.glb` en el visor de destino. Revisá materiales,
texturas, pivotes y escala: un resultado válido no garantiza que se vea bien.
Esta receta no agrega un decodificador de compresión al visor.

## Pruebas

La suite usa un servidor local y una captura simulada, sin descargar modelos:

```sh
cd tools/web-asset
export TMPDIR="$(mktemp -d -p /var/tmp)"
python3 -B -m unittest -v test_web_asset.py
```

La prueba integral opcional usa Blender 5.2.6, Chrome instalado, Node.js 22+,
una GPU NVIDIA con CUDA y `nvidia-smi`, además de glTF Transform 4.5.1 instalado
como arriba. Desde la raíz del clon y con ese `TMPDIR`, ejecutá un solo trabajo:

```sh
free -m  # Continuá con al menos 2500 MiB disponibles.
python3 tools/web-asset/web_asset.py --prove
```

`--prove` consulta Poly Haven, descarga Wood049 de ambientCG y copia el
GLTFLoader r149 desde jsDelivr a la carpeta de prueba. Genera un GLB, lo
valida, abre el resultado en Chrome con perfil descartable y renderiza un
cuadro en Cycles CUDA. Revisá `chrome.png`, `cycles-cuda.png` y los registros en
el directorio que imprime. `CHROME_PATH` permite indicar otro ejecutable. La
suite local no sustituye esa prueba integral ni verifica la GPU o el visor de
un proyecto.

En la prueba original de esta receta (Blender 5.2.6, glTF Transform 4.5.1 y
Chrome 159 en Linux), el GLB pasó de 3.805.136 a 498.908 bytes. El validador
no dio errores; señaló tres primitivas que requieren tangentes generadas en
el visor. La madera se vio en el visor y en el render. Esa prueba no cubre
otros visores ni otros modelos.

Para revertir, retirá solo la carpeta de trabajo que creaste. No se instala
nada en el sistema ni se sobrescribe el modelo de origen.
