# Mantenimiento

## Agregar o actualizar una pieza

1. Definí la tarea que cubre y qué la hace necesaria. Si ya hay una ruta en
   [creative-studio](../skills/creative-studio/SKILL.md), actualizá esa
   referencia en vez de sumar una segunda ruta.
2. Anotá la fuente pública, licencia y versión o revisión exacta. Compará con la
   versión anterior y leé las instrucciones de instalación, permisos, accesos a
   red y cambios de costo. Si no podés redistribuir el código o los recursos,
   enlazá la fuente y no los copies.
3. Ubicá el código en `tools/<nombre>/`, las instrucciones de una skill en
   `skills/<nombre>/SKILL.md`, una prueba reproducible en `recipes/` o una demo
   en `demos/`. Incluí requisitos, instalación, verificación y reversión en el
   README de la pieza. Conservá las versiones fijadas y los avisos; si cambia la
   licencia, actualizá [THIRD-PARTY.md](../THIRD-PARTY.md).
4. Probá con material propio o con una muestra que puedas publicar. Registrá qué
   probaste, con qué versión y qué quedó sin probar. Para una demo, abrí el
   archivo exportado y mirá sus capturas: revisá texto, legibilidad y datos del
   fondo, además de metadatos. Etiquetá una ilustración de IA o una muestra
   sintética como tal.
5. Actualizá [Qué incluye](../README.md#qué-incluye) en el README, el
   [catálogo](catalogo.md) y, si cambia lo que se puede pedir, la
   [guía](guia.md). Agregá una entrada con fecha al
   [changelog](../CHANGELOG.md) para los cambios visibles. No cambies un estado
   de «solo guía» a «probado» sin una prueba registrada.

## Comprobaciones antes de enviar cambios

Desde la raíz de la copia pública:

```sh
python3 scripts/check.py
python3 -m unittest scripts/test_check.py
markdownlint-cli2 README.md CHANGELOG.md THIRD-PARTY.md 'docs/*.md'
```

El verificador comprueba enlaces Markdown relativos, los campos mínimos de cada
skill, rutas personales, direcciones de correo y nombres de red privada en
texto UTF-8, además del límite de 10 MB por archivo (10.000.000 bytes).
Cada problema da archivo y línea y devuelve código 1. No consulta URLs externas
ni inspecciona metadatos de binarios: revisalos por separado. Para enlaces a
secciones usa encabezados Markdown y anclas HTML, y no lee enlaces de ejemplo
dentro de bloques de código. Ejecutalo desde la raíz y en una copia limpia:
excluye dependencias y cachés de desarrollo, no reemplaza la revisión de lo que
se va a publicar. Si cambiás el README, corré también `readme_lint.py` con
`--register calvodev` desde el kit de
[Post-GitHub](https://github.com/CalvoDevs/post-github). El README admite el
HTML acotado de la portada, las insignias y las figuras. La longitud de línea
se relaja ahí y en las tablas largas de avisos y catálogo; el resto de Markdown
se sigue comprobando.

Corré las pruebas de la pieza que cambió según su README. Si tocás el workflow,
comprobá que su YAML se pueda leer, que no pida secretos ni permisos de
escritura y que cada acción externa esté fijada a un SHA completo verificado
contra su repositorio. El
[workflow de comprobación](../.github/workflows/check.yml) ejecuta estos dos
scripts y las pruebas de configuración de `video-cut` con SSH, rsync y WhisperX
simulados. Desde `tools/video-cut`, con el entorno de su
[README](../tools/video-cut/README.md) ya preparado, podés repetir esa
selección:

```sh
.venv/bin/python -B -m pytest -p no:cacheprovider tests/test_video_cut.py -k test_config_
```

Probá cada orden nueva del README en una copia descartable. Para un cambio
visual, revisá las imágenes al ancho de lectura en claro, oscuro y a 390 px.
Comprobá los enlaces externos aparte: el verificador local no hace pedidos a
la red. Una vez autorizada la publicación, repetí la comprobación del índice
y de las imágenes en el README real de GitHub.

## Qué nunca subir

- Credenciales, claves, tokens, cookies, perfiles de navegador, datos de sesión
  ni archivos `.env`.
- Rutas personales, direcciones de correo, nombres de red privada, destinos SSH
  internos e identificadores reales de proyectos, recursos o trabajos de Flow.
  Usá valores de ejemplo y guardá la configuración real fuera del repo.
- Grabaciones privadas, transcripciones, subtítulos, fotogramas de material
  ajeno, auditorías crudas, historial interno, prompts y recursos de terceros
  sin permiso ni una licencia que cubra la publicación.
- Dependencias instaladas, entornos virtuales, cachés, carpetas de trabajos ni
  renderizados temporales. Conservá solo las exportaciones públicas revisadas,
  por debajo del límite de tamaño.

Usá una copia pública con solo los archivos revisados; no importes el historial
del espacio de trabajo. El [.gitignore](../.gitignore) evita inclusiones
accidentales, pero no retira archivos que Git ya sigue. Antes de cada entrega,
revisá los archivos nuevos y modificados, no solo que el verificador salga sin
errores.
