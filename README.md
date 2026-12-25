# Creative-stack

![Mesa con cámara, película y esfera 3D bajo una lámpara; aparecen rótulos.](assets/portada.gif)

*Animación muda de 7,2 segundos de una imagen generada con IA.*
[Ver el MP4](assets/portada.mp4).

**Guías para crear imágenes, editar videos, modelar en 3D y diseñar sitios.**

**Índice:** [Qué es](#qué-es) · [Qué podés pedir](#qué-podés-pedir) ·
[Piezas](#piezas) · [Imagen](#imagen) · [Video y edición](#video-y-edición) ·
[3D](#3d) · [Páginas web y diseño](#páginas-web-y-diseño) · [Demos](#demos) ·
[Instalación](#instalación) ·
[Repositorios relacionados](#repositorios-relacionados) ·
[Límites y riesgos](#límites-y-riesgos) · [Mantenimiento](#mantenimiento) ·
[Créditos](#créditos) · [Licencia](#licencia)

## Qué es

Creative-stack reúne instrucciones para asistentes de IA, herramientas que podés
instalar por separado y demos que podés abrir sin instalar nada. Si venís a
crear, seguí la [guía de pedidos](docs/guia.md). Si venís a integrar una pieza,
empezá por su carpeta y sus requisitos. No hay un instalador para todo el
repositorio.

## Qué podés pedir

Empezá por [**creative-studio**](skills/creative-studio/SKILL.md). Contale qué
querés obtener y qué material tenés. La skill elige la herramienta según el
resultado: una imagen fija va a Flow, un explicador 2D a Motion Canvas y una
grabación que ya existe a `video-cut`. Lee la guía de esa tarea, te dice qué va
a hacer y pide los datos o permisos que falten. Para diseñar un sitio o analizar
un video de referencia, conserva la ruta de diseño o de análisis, en vez de
imponer otra herramienta.

> Generá una portada horizontal con una taza azul y dejá espacio para el título.
>
> Editá mi grabación, recortá las repeticiones y mostrame el borrador con
> subtítulos antes de exportar.

La [guía](docs/guia.md) tiene más pedidos para copiar; el
[glosario](docs/glosario.md) explica los nombres y formatos.

## Piezas

<!-- markdownlint-disable MD013 -->

| Pieza | Para qué sirve | Carpeta | Estado |
| --- | --- | --- | --- |
| `creative-studio` | Elige una ruta y sus comprobaciones. | [skills/creative-studio](skills/creative-studio/) | Probado: elección de rutas; cada tarea tiene su propia evidencia. |
| `flow-images` | Genera y guarda una imagen por pedido en Flow. | [tools/flow-images](tools/flow-images/) | Probado: las cuatro imágenes del repositorio. |
| `video-cut` | Propone cortes, arma subtítulos y exporta la revisión aprobada. | [tools/video-cut](tools/video-cut/) | Probado con muestra sintética en español. |
| Demos de Motion Canvas | Animan una imagen fija o explican la edición en 2D. | [demos/portada](demos/portada/) y [demos/explicador-edicion](demos/explicador-edicion/) | Probado: hay dos exportaciones sin audio. |
| Blender y Bob | Pruebas de modelado, imagen y exportación GLB. | [recipes/3d](recipes/3d/) | Probado con modelos sencillos. |
| `cinematic-landing` y Pulso Barbería | Guía para páginas inmersivas y una página de ejemplo. | [skills/cinematic-landing](skills/cinematic-landing/) y [demos/pulso-barberia](demos/pulso-barberia/) | Probado en la demo, en un navegador de escritorio con dos anchos. |
| `video-watcher` | Explica cómo analizar material autorizado con Watch. | [skills/video-watcher](skills/video-watcher/) | Solo guía aquí; el motor se instala aparte. |
| Remotion y Three.js para video | Video de una interfaz React o ensayo de cámara 3D, respectivamente. | [Guía de animación](skills/creative-studio/references/animated-video.md) | Solo guía para video. |

<!-- markdownlint-enable MD013 -->

## Imagen

![Mesa con cámara, película, una esfera y papeles bajo una lámpara encendida.](assets/portada.webp)

Ilustración generada con IA. El
[conector `flow-images`](tools/flow-images/README.md) generó y guardó las cuatro
imágenes del repositorio sin volver a enviarlas. Pedí el tema, el encuadre y el
uso de la imagen; si el conector no está disponible, la skill te deja el texto
para pegarlo en Flow por tu cuenta.

## Video y edición

![Un carrete, una tira de película cortada y unas tijeras.](assets/video.webp)

Ilustración generada con IA. Para animar, primero aprobás un guion visual y una
imagen de prueba. Para editar una grabación,
[`video-cut`](tools/video-cut/README.md) conserva una copia del original y te
muestra cortes numerados con una vista previa subtitulada. Podés recuperar un
tramo y aprobar la revisión que quieras exportar. Si solo querés saber qué pasó
en un video, usá [video-watcher](skills/video-watcher/SKILL.md).

## 3D

![Un mismo jarrón en tres etapas: malla de latón, arcilla sin esmaltar y esmalte verde azulado brillante. Al lado, un cubo de terracota.](assets/3d.webp)

Ilustración generada con IA, no una captura de un modelo. La
[receta para Linux](recipes/3d/README.md) usa Blender para modelos terminados y
Bob en CPU para piezas simples. Si el objeto tiene que encajar con otro, indicá
las medidas y dónde pensás abrir el GLB.

## Páginas web y diseño

![Una laptop abierta con la pantalla en blanco, tarjetas de colores dispuestas como secciones de una página, una regla y un lápiz.](assets/web.webp)

Ilustración generada con IA. Para un sitio de empresa, la ruta es Taste; para
una página inmersiva con animación al hacer scroll,
[cinematic-landing](skills/cinematic-landing/SKILL.md). Impeccable revisa una
interfaz existente. Creative-studio agrega
[comprobaciones de uso tras un rediseño][rediseño] o
[una revisión de SEO de una página pública][seo], según tu pedido.

[rediseño]: skills/creative-studio/references/functional-check-after-redesign.md
[seo]: skills/creative-studio/references/public-page-seo.md

## Demos

### Portada animada

![Cuadrícula de nueve fotogramas de la mesa mientras cambia la iluminación y aparecen los rótulos.][cuadros-portada]

La [demo de portada](demos/portada/README.md) anima una imagen fija con Motion
Canvas. Podés ver el [GIF](assets/portada.gif), bajar el
[MP4](assets/portada.mp4) o abrir la [hoja de fotogramas][cuadros-portada]. Es
la prueba de la animación de una imagen, no de la edición de una grabación.

[cuadros-portada]: demos/portada/output/storyboard.png

### Cómo editás un video

![Seis fotogramas del explicador: una cámara, un servidor y una laptop con el borrador de edición.][cuadros-edición]

El [explicador](demos/explicador-edicion/README.md) representa en 12 segundos
cómo se guarda el original, se propone un corte y se aprueba una versión. Mirá
el [MP4](demos/explicador-edicion/output/video.mp4) y las
[capturas de los empalmes](demos/explicador-edicion/output/empalmes.png).

[cuadros-edición]: demos/explicador-edicion/output/storyboard.png

### Pulso Barbería

![Captura de la página ficticia Pulso Barbería en escritorio, con la máquina de corte en portada.][pulso-escritorio]

Abrí el [`index.html` de la demo](demos/pulso-barberia/index.html) en tu
navegador desde una copia local. Al bajar, la máquina de corte se desarma. La
calculadora sugiere una fecha y no toma reservas. Compará las capturas de
[escritorio][pulso-escritorio] y [móvil](demos/pulso-barberia/shots/hero-m.jpg)
y leé el [README de Pulso](demos/pulso-barberia/README.md).

[pulso-escritorio]: demos/pulso-barberia/shots/hero-d.jpg

## Instalación

### Una skill: creative-studio

Descargá o cloná [Creative-stack](https://github.com/CalvoDevs/Creative-stack) y
conservá la carpeta completa: las referencias apuntan a las herramientas, los
avisos y los ejemplos del mismo repositorio. En un asistente que carga skills
desde `~/.agents/skills`, enlazá la carpeta desde la raíz de tu copia local:

```sh
mkdir -p "$HOME/.agents/skills"
ln -sT "$PWD/skills/creative-studio" "$HOME/.agents/skills/creative-studio"
test -r "$HOME/.agents/skills/creative-studio/SKILL.md"
```

El ejemplo usa GNU `ln` en Linux. Si ya existe una skill con ese nombre, no la
reemplaces: revisá qué versión tenés. Abrí una sesión nueva y pedí uno de los
ejemplos de la [guía](docs/guia.md). Si tu asistente usa otro directorio,
consultá su manual. Activar la skill no instala las herramientas ni inicia
sesiones en servicios externos.

Si preferís que lo haga un asistente, pedile: «Desde esta copia, revisá los
pasos para instalar solo `creative-studio`. Antes de crear el enlace, confirmá
el destino y que no haya una instalación con el mismo nombre».

### Una herramienta: video-cut

En Linux, con Python 3.13, prepará un entorno para esta herramienta. El tercer
comando descarga las dependencias fijadas y el cuarto muestra la ayuda sin
conectarse al worker:

```sh
cd tools/video-cut
python3.13 -m venv .venv
.venv/bin/python -m pip install --only-binary=:all: --require-hashes -r requirements.txt
./video-cut --help
```

Para procesar una grabación también necesitás FFmpeg, SSH, rsync y un equipo con
WhisperX. El [README de video-cut](tools/video-cut/README.md) explica cómo
configurar ese equipo sin guardar sus datos en Git. Si solo necesitás imágenes,
seguí la [instalación de flow-images](tools/flow-images/README.md) en vez de
esta.

## Repositorios relacionados

- [agent-youtube](https://github.com/CalvoDevs/agent-youtube): análisis de
  contenido y metadatos para YouTube.
- [post-github](https://github.com/CalvoDevs/post-github): portadas,
  documentación y comprobaciones para GitHub.
- [Taste](https://github.com/Leonxlnx/taste-skill) e
  [Impeccable](https://github.com/pbakaus/impeccable): diseño de sitios y
  revisión de interfaces, respectivamente.
- [Watch](https://github.com/bradautomates/claude-video): fotogramas y
  transcripciones para analizar videos.
- [Archify](https://github.com/tt-a1i/archify): diagramas de flujos, datos y
  arquitectura.

## Límites y riesgos

- `flow-images` es un conector no oficial. Automatizar Flow puede infringir los
  términos de Google y poner en riesgo tu cuenta. El conector solo envía el
  pedido si la página muestra `0 credits`. Ese es el costo que indica la
  página: no se comparó el saldo antes y después del envío. Flow sigue teniendo
  límites de uso. Usalo solo si aceptás ese riesgo y leé las notas sobre el perfil
  dedicado y su puerto de depuración local en
  [flow-images](tools/flow-images/README.md).
- `video-cut` se probó con material sintético. Falta editar una grabación real y
  abrir y reproducir la línea de tiempo OTIO en Kdenlive. Aprobar el render no
  autoriza publicar, ni mandar la grabación o la transcripción a un tercero.
- Remotion y Three.js para producir videos son solo guías. El uso de Three.js en
  Pulso sí se probó como página web.
- Los dos proyectos de Motion Canvas fijan una versión de Vite para compilación
  estática. No uses su servidor de desarrollo. Cada [demo](#demos) explica cómo
  renderizar sin red después de instalar las dependencias.

## Mantenimiento

Cada cambio de herramienta debe dejar la fuente y versión, una prueba
reproducible y una nota sobre lo que queda sin probar. Seguí los
[pasos de mantenimiento](docs/mantenimiento.md), actualizá el
[catálogo](docs/catalogo.md) y registrá los cambios visibles en el
[changelog](CHANGELOG.md). El [workflow](.github/workflows/check.yml) comprueba
el árbol en cada push y pull request sin usar una cuenta de Flow ni conectarse
al worker de edición.

## Créditos

CalvoDev reúne las guías, las herramientas adaptadas y las demos. Las
[cuatro ilustraciones](assets/README.md) se hicieron con IA en Google Flow.
[GTAI-1](https://github.com/GTAI-1/flow-mcp) publicó el conector del que parte
`flow-images`; [Motion Canvas](https://motioncanvas.io/) renderizó las
animaciones. El trabajo de
[Mario Ortiz Valenzuela](https://www.youtube.com/watch?v=TAOh0HiG_1s) inspiró la
guía cinematográfica, que usa sus propios ejemplos. Los créditos y avisos que
corresponden al material incluido están en [THIRD-PARTY.md](THIRD-PARTY.md).

## Licencia

El trabajo original, salvo donde se indique otra licencia, se distribuye bajo
[MIT](LICENSE), © 2026 CalvoDev. Consultá [THIRD-PARTY.md](THIRD-PARTY.md) para
las licencias de las skills y los avisos de componentes de terceros.
