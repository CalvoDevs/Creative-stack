# Prueba de Blender y Bob en Linux

[`install-and-smoke.sh`](install-and-smoke.sh) descarga [Blender 5.2.6 LTS para Linux x86-64](https://download.blender.org/release/Blender5.2/blender-5.2.6-linux-x64.tar.xz) y [Bob 1.2.1 CPU](https://github.com/bndrwe/bob/releases/download/v1.2.1/bob-linux-x86_64). Verifica sus sumas SHA-256 antes de usarlos. Los binarios no se distribuyen aquí. La instalación queda en `tools/` dentro del directorio de salida, sin cambiar el PATH, los controladores ni el Python del sistema.

Se necesita Linux x86-64, Bash, curl, tar con soporte xz y Bubblewrap con espacios de nombres disponibles. CUDA necesita una GPU NVIDIA y un controlador compatibles; EEVEE necesita un contexto OpenGL por hardware. Revisá esos requisitos antes de descargar. Ejecutá un trabajo a la vez con al menos 2500 MiB disponibles y elegí un directorio nuevo para no mezclar pruebas:

```sh
bash recipes/3d/install-and-smoke.sh ./prueba-3d
```

El script renderiza dos imágenes de 320 × 240 con la escena inicial de Blender, exporta el cubo a GLB y ejecuta `bob version` sin red. Guardá los registros junto con los resultados: un PNG presente no prueba por sí solo que se usó la GPU esperada. Abrí el GLB en el visor de destino y revisá escala, materiales y texturas. Bob sirve para objetos sencillos y previsualizaciones; Blender permite terminar materiales, cámaras y animación.

[`check-cuda.py`](check-cuda.py) es una prueba aparte: selecciona dispositivos CUDA y mide su uso con `nvidia-smi`. Hace un render de 1280 × 720 a 512 muestras, más pesado que la prueba rápida. No lo ejecutes al mismo tiempo que otro render:

```sh
./prueba-3d/tools/blender-5.2.6/blender -b --factory-startup -Y --python-exit-code 1 \
  -P recipes/3d/check-cuda.py -- ./prueba-3d/cuda-comprobacion.png
```

## Modelo y texturas CC0 para web

Si necesitás reutilizar un modelo en un sitio, seguí la
[receta de web-asset](../../tools/web-asset/README.md). Descarga un glTF de
Poly Haven, permite aplicar un material de ambientCG en Blender y usa
glTF Transform sobre una copia del GLB. Validá esa copia y abrila en el
visor que la va a usar; conservá el `.blend` y las texturas originales.

## Alcance de la prueba de Blender y Bob

En la máquina usada para la prueba original se observaron las dos imágenes y la exportación a GLB. Eso no garantiza el rendimiento de una escena más grande ni sustituye una prueba en tu equipo. Consultá el [manual de CUDA de Blender](https://docs.blender.org/manual/en/5.2/render/cycles/gpu_rendering.html#cuda-nvidia) y las [publicaciones de Bob](https://github.com/bndrwe/bob/releases/tag/v1.2.1) para comprobar compatibilidad.
