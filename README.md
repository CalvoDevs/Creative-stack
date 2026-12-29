<!-- markdownlint-configure-file {"MD013": false, "MD041": false, "MD033": {"allowed_elements": ["a", "b", "br", "div", "h1", "h2", "img", "p", "picture", "source", "sub"]}} -->
<div align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="assets/portada.webp">
    <img src="assets/portada.gif" width="100%" alt="Creative Stack: collage amarillo y fucsia con un rostro de perfil del que saltan una cámara, unas tijeras y una ventana de navegador, junto al logo circular de CalvoDev.">
  </picture>
  <br>
  <sub>Collage generado con IA en Google Flow y animado en Motion Canvas, con el logo de CalvoDev. GIF mudo de cinco segundos. <a href="assets/portada.webp">Ver la portada fija</a>.</sub>
  <h1 align="center">Creative-stack</h1>
  <b>Guías, herramientas y demos en español para crear imágenes, videos, sitios web y modelos 3D con asistentes de IA.</b>
  <br>
  Leé las guías y probá las demos sin conectar cuentas. Instalá solo la pieza que necesites.
  <br><br>
  <a href="CHANGELOG.md"><img alt="Cambios de Creative-stack" src="https://img.shields.io/badge/Proyecto-Cambios-2563eb?style=for-the-badge&amp;labelColor=050b1a"></a>
  <a href="#qué-incluye"><img alt="Python: verificador y video-cut" src="https://img.shields.io/badge/Stack-Python-3b82f6?style=for-the-badge&amp;labelColor=050b1a&amp;logo=python&amp;logoColor=white"></a>
  <a href="#qué-incluye"><img alt="Node.js: conector de Flow y animaciones" src="https://img.shields.io/badge/Stack-Node.js-2563eb?style=for-the-badge&amp;labelColor=050b1a&amp;logo=nodedotjs&amp;logoColor=white"></a>
  <a href="#licencia"><img alt="MIT para el trabajo original, con excepciones" src="https://img.shields.io/badge/Licencia-MIT-22d3ee?style=for-the-badge&amp;labelColor=050b1a"></a>
  <br>
  <a href="https://discord.gg/gbRjqCsv7"><img alt="Discord de CalvoDev" src="https://img.shields.io/badge/Discord-CalvoDev-5865F2?style=for-the-badge&amp;labelColor=050b1a&amp;logo=discord&amp;logoColor=white"></a>
  <a href="https://www.youtube.com/@Calvo-Dev"><img alt="Canal de YouTube: @Calvo-Dev" src="https://img.shields.io/badge/YouTube-%40Calvo--Dev-FF0000?style=for-the-badge&amp;labelColor=050b1a&amp;logo=youtube&amp;logoColor=white"></a>
  <a href="https://wiki.rdktech.us/"><img alt="Wiki pública de CalvoDev" src="https://img.shields.io/badge/Wiki-CalvoDev-22d3ee?style=for-the-badge&amp;labelColor=050b1a&amp;logo=readthedocs&amp;logoColor=white"></a>
  <br><br>
  <a href="#cómo-usarlo"><b>Probá una demo</b></a> ·
  <a href="#instalación">Instalación</a> ·
  <a href="docs/guia.md">Guía de pedidos</a>
</div>

---

> [!IMPORTANT]
> **25 de diciembre de 2026, Linux y Python 3.13:** verificador del árbol OK,
> 9 pruebas. `video-cut` se probó ese día con voz sintética. Todavía falta
> editar una grabación real y abrir la línea de tiempo en Kdenlive con una
> persona. Automatizar Flow pone en riesgo la cuenta.
> [Alcance de las pruebas](#pruebas-y-evidencia).

<p align="center">
  <a href="#qué-es">Qué es</a> · <a href="#qué-hace">Qué hace</a> ·
  <a href="#cómo-funciona">Cómo funciona</a> · <a href="#casos-de-uso">Casos de uso</a> ·
  <a href="#cómo-usarlo">Cómo usarlo</a> · <a href="#pruebas-y-evidencia">Pruebas y evidencia</a> ·
  <a href="#por-qué-usarlo">Por qué usarlo</a> ·
  <a href="#ventajas">Ventajas</a> · <a href="#límites-y-riesgos">Límites y riesgos</a> ·
  <a href="#requisitos">Requisitos</a> · <a href="#instalación">Instalación</a> ·
  <a href="#qué-incluye">Qué incluye</a> · <a href="#agradecimientos">Agradecimientos</a> ·
  <a href="#licencia">Licencia</a> · <a href="#comunidad">Comunidad</a>
</p>

<a name="qué-es"></a>
<h2 align="center">Qué es</h2>

Creative-stack es un taller que podés abrir por partes. Si tenés un dibujo para
animar, una grabación para recortar o una página que querés probar en el celu,
acá encontrás la guía que corresponde y, cuando hay un ejemplo hecho, el
resultado para mirar. Podés leerlo aunque nunca hayas instalado una *skill*.
Esa palabra significa que el asistente carga un archivo de instrucciones: la
skill le indica qué herramienta elegir y qué revisar, pero no ejecuta esos
programas ni te crea una cuenta.

<p align="center">
  <img src="assets/estudio.webp" width="540" alt="Pulpo violeta con auriculares y anteojos de púas; sostiene una cámara, una claqueta, un aerosol, unas tijeras y otras herramientas.">
  <br><sub>Ilustración de IA en Google Flow para la skill que orienta el pedido.</sub>
</p>

La entrada es [`creative-studio`](skills/creative-studio/SKILL.md). Podés decirle
qué querés obtener y qué tenés a mano; no hace falta que nombres un programa.
Si ya elegiste un editor o tu proyecto usa una guía de diseño, decíselo. La
skill respeta ese punto de partida y evita instalar otro motor por defecto.

<a name="qué-hace"></a>
<h2 align="center">Qué hace</h2>

### Crear una imagen fija

<p align="center">
  <img src="assets/imagen.webp" width="540" alt="Seis bananas con anteojos en una cuadrícula: trama de cómic, rayado, papel rasgado, neón, aerosol y tinta corrida.">
  <br><sub>Ilustración generada con IA en Google Flow; muestra estilos, no la interfaz del conector.</sub>
</p>

Contale al asistente dónde se va a usar la imagen. Para una miniatura importa
que el objeto se reconozca en chico y que quede espacio para el texto.
[`flow-images`](tools/flow-images/README.md) pide una imagen por vez
al proyecto de Flow que configuraste y guarda el original. Si preferís usar
Flow a mano, pedí la descripción lista para pegar y comprobá el costo vos.
Si una imagen ya apareció pero no se guardó, recuperá ese original en vez de
repetir el envío.

### Animar un dibujo o explicar un proceso

<p align="center">
  <img src="assets/animacion.webp" width="540" alt="Ocho gallos con botas, de distintos colores, corren hacia la derecha sobre una franja clara.">
  <br><sub>Ilustración de IA en Google Flow: las poses dibujadas sugieren cómo cambia una carrera.</sub>
</p>

Para un explicador 2D, la guía propone Motion Canvas. Antes de renderizar,
revisá el orden de las escenas y una imagen de prueba. Ahí podés corregir un
texto que no entra o pedir que un plano dure más. La portada de este repo
parte de una imagen fija: se recortaron los objetos del collage y se animaron
por separado. El [proyecto de portada](demos/portada/README.md) conserva la
imagen de origen, las máscaras y los tiempos del bucle.

<p align="center">
  <a href="demos/portada/output/storyboard.png"><img src="assets/portada-storyboard.webp" width="680" alt="Nueve fotogramas en cuadrícula: la cámara, las tijeras y el cubo cambian de posición alrededor del mismo rostro de perfil."></a>
  <br><sub>Hoja de fotogramas del render original de Motion Canvas, anterior al logo. Abrila para comparar el primer salto de los recortes y su vuelta al punto de partida.</sub>
</p>

#### Dejá una pista: un personaje para un explicador vertical

<p align="center">
  <a href="assets/capturas/stickman-contacto.webp"><img src="assets/capturas/stickman-contacto.webp" width="505" alt="Doce fotogramas del stickman: saluda, piensa, señala, camina y levanta los brazos junto a una tarjeta de pruebas y subtítulos en español."></a>
  <br><sub>Hoja del render original de Motion Canvas; abrila para leer cómo la búsqueda de «Café» pasa de una nota a una prueba.</sub>
</p>

El [proyecto Stickman](demos/stickman/README.md) separa las poses, el guion
por escenas y los subtítulos. Probá la vista previa muda sin instalar los
modelos de voz. El audio del render original no se incluye: no se confirmaron
los derechos de publicación de la voz.

#### Del plano al video: una escena en HTML

<p align="center">
  <a href="assets/capturas/hyperframes.webp"><img src="assets/capturas/hyperframes.webp" width="330" alt="Fotograma vertical de Del plano al video: Montaje está resaltado y el cabezal cruza la segunda de tres tomas, Puente."></a>
  <br><sub>Fotograma a 4,8 s del render mudo de HyperFrames: se ve dónde cae el corte entre tomas.</sub>
</p>

En [HyperFrames](demos/hyperframes/README.md), el mismo archivo HTML dibuja
el boceto, el montaje y la salida. El piloto dura diez segundos; usalo como
punto de partida si la escena ya se arma con HTML y CSS.

### Editar una grabación que ya existe

<p align="center">
  <img src="assets/edicion.webp" width="540" alt="Tijeras dentadas con ojos cortan una tira de película sobre un estallido rojo y celeste.">
  <br><sub>Ilustración de IA en Google Flow para la propuesta de cortes.</sub>
</p>

[`video-cut`](tools/video-cut/README.md) conserva una copia verificada del
original. WhisperX transcribe la voz con marcas de tiempo y el editor prepara
cortes numerados para revisar junto con la vista previa subtitulada. Una pausa
puede tener algo que quieras mostrar: recuperá ese tramo y mirá la nueva
versión antes de aprobarla. La entrega de una revisión aprobada contiene un
MP4, subtítulos SRT y una línea de tiempo OTIO. Si solo querés ubicar un
pasaje o resumir lo que se ve, usá [video-watcher](skills/video-watcher/SKILL.md).
Para sacar un fragmento vertical con los subtítulos incrustados, [creá una
revisión con `clip`](tools/video-cut/README.md#shorts-reels-y-tiktok) y aprobá
la vista previa antes de exportar. [yt-mejoras](skills/yt-mejoras/SKILL.md)
ayuda a elegir el tramo y revisar la entrega para YouTube.

#### Exportar un clip vertical con `video-cut`

<p align="center">
  <a href="assets/capturas/shorts-crop-y-fit.webp"><img src="assets/capturas/shorts-crop-y-fit.webp" width="520" alt="Dos versiones verticales del mismo cuadro: crop muestra de cerca la laptop con el cartel Aprobado; fit conserva la laptop y el texto Aprobás, Se quita la pausa, entre franjas negras."></a>
  <br><sub>Fotograma del segundo 8,6 del <a href="demos/explicador-edicion/output/video.mp4">explicador de edición</a>, después de reencuadrar el mismo tramo con video-cut. El texto ya estaba dibujado en el video original, que no tiene audio ni SRT.</sub>
</p>

`clip` crea una revisión en **1080 × 1920** a partir de un tramo del original.
`crop` llena el cuadro recortando los lados; podés mover el encuadre horizontal
con `--position`. `fit` conserva todo el ancho y agrega franjas negras arriba
y abajo. Elegí `fit` si necesitás que se lea una diapositiva entera. Cuando hay
palabras alineadas en el tramo, los subtítulos se incrustan después del
reencuadre y también se entregan en un SRT separado.

Seguí la [configuración de `video-cut`](tools/video-cut/README.md#configuración)
y usá `cut_video` como en la guía. Para la imagen se importó el MP4 como
`explainer` y se recortó el tramo de los segundos 8 a 9 en los dos modos:

```sh
cut_video clip explainer 8 9 --framing crop --position 82
cut_video clip explainer 8 9 --framing fit
```

El explicador es mudo, así que no hizo falta transcribirlo. Para una toma con
voz, transcribila primero. Abrí la vista previa con el número de revisión que
imprime `clip`. Si cambiás el encuadre, revisá y aprobá la nueva versión. La
exportación entrega el mismo MP4 de la revisión que aprobaste.

En una prueba aparte, el 29 de diciembre de 2026, pasaron 52 casos de la suite
de `video-cut` y se comprobó que los subtítulos se leían en un cuadro de `fit`
con voz sintética. Quedaron sin probar una grabación de cámara real, la
ejecución remota del clip y su reproducción dentro de las apps de destino.
El OTIO conserva el tramo del original; el reencuadre y los subtítulos
incrustados quedan en el MP4.

#### Qué agrega `yt-mejoras` para YouTube

La skill [yt-mejoras](skills/yt-mejoras/SKILL.md) viene en este repo. Cargá
primero la ruta correspondiente de [agent-youtube](https://github.com/CalvoDevs/agent-youtube)
y después abrí `SKILL.md` y la ficha que necesites. Esta skill no tiene
dependencias propias. Prepara notas o borradores; el clip se hace en el editor.

| Ruta | Qué agrega |
| --- | --- |
| `yt-audit` | Revisa el embudo por fuente de tráfico con exportaciones de YouTube Studio. Deja sin completar los datos que no están. |
| `yt-retention` | Revisa qué se ve y qué se oye alrededor de cada pico y anota una hipótesis con su marca de tiempo. |
| `yt-package` | Propone hasta tres miniaturas, incluida la base, con el título fijo y una variable visual por comparar. No inicia la prueba. |
| `yt-seo` | Revisa subtítulos, idioma, público, tarjetas y pantalla final. Si se comparan términos en Trends, informa interés relativo, no volumen. |
| `yt-viral` y `yt-plan` | Buscan preguntas o formatos que el canal todavía no cubrió y separan las ideas duraderas de las que tienen fecha de vencimiento. |
| `yt-shorts` | Busca tramos en ventanas solapadas de la transcripción, evita repetir el mismo momento y conserva los tiempos del original. |
| `yt-edit` | Anota el origen, la licencia y las restricciones de cada plano de apoyo propuesto. |
| Reutilización a pedido | Redacta un borrador para el destino que le indiques a partir del material autorizado. |

No se probó `yt-mejoras` en una ejecución del agente con datos reales. La
skill no inicia sesión, no cambia nada en Studio y no sube ni publica videos.

### Modelar y revisar un objeto 3D

<p align="center">
  <img src="assets/3d.webp" width="540" alt="Busto clásico partido por un cierre que deja ver la malla del rostro, con cubos y conos de colores alrededor.">
  <br><sub>Ilustración de IA en Google Flow. La malla dibujada no es un modelo descargable.</sub>
</p>

La [receta 3D](recipes/3d/README.md) usa Blender para terminar modelos y Bob
en CPU para probar objetos simples. Si el objeto tiene que encajar, indicá
la medida que manda y en qué visor lo vas a abrir. Un PNG te deja mirar la
forma; para comprobar la escala o girar el objeto necesitás abrir el GLB.
Para preparar un modelo CC0 para un sitio, seguí [web-asset](tools/web-asset/README.md):
conservá la escena de Blender y validá una copia del GLB antes de abrirla en
tu visor. Las pruebas no cubren piezas de fabricación.

#### Kinfield: la lámpara original de Blender

<p align="center">
  <a href="assets/capturas/kinfield-poses.webp"><img src="assets/capturas/kinfield-poses.webp" width="680" alt="Tres poses de una lámpara verde, rotuladas Armada, Separada y Rearmada. En el centro, la pantalla y el disco difusor quedan suspendidos sobre el pie."></a>
  <br><sub>Tres fotogramas del modelo original renderizado en Blender. Abrí la imagen para mirar de cerca cómo se separan las piezas en el cuadro del medio.</sub>
</p>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="demos/kinfield/poster.webp">
    <img src="assets/capturas/kinfield-movimiento.gif" width="336" alt="La pantalla verde y el difusor claro se levantan del pie de la lámpara y vuelven a su lugar; la secuencia se repite.">
  </picture>
  <br><sub>Bucle del render de Blender, recortado alrededor de la lámpara a 336 × 378 píxeles y 20 fps. Con movimiento reducido se muestra el póster fijo.</sub>
</p>

El archivo [`shot.py`](demos/kinfield/shot.py) construye la lámpara en Blender,
le asigna materiales, coloca las luces y anima las piezas con fotogramas clave.
Seguí las [instrucciones de la escena](demos/kinfield/README.md#escena-editable)
para sacar primero una imagen y revisar el modelo. Si querés reproducir la
secuencia, agregá `--animate` como indica la guía: Blender renderiza 47 cuadros
a 24 fps. Los cuadros sirven para ver cómo se separan las piezas; la escena
no verifica tolerancias de fabricación.

#### Un baúl CC0 del render al navegador

<p align="center">
  <a href="assets/capturas/baul-render-y-web.webp"><img src="assets/capturas/baul-render-y-web.webp" width="680" alt="El mismo baúl cerrado con asa de cuerda en dos vistas: Render · Blender a la izquierda, con madera clara, y GLB · Web a la derecha, con vetas más marcadas."></a>
  <br><sub>En el render de Cycles con CUDA (izquierda), la madera se ve mucho más clara, casi blanca. En el GLB abierto en Chrome (derecha), se ve marrón.</sub>
</p>

La [receta de `web-asset`](tools/web-asset/README.md) parte del modelo CC0
`wooden_crate_01` de Poly Haven. En Blender se aplicó el material CC0 Wood049
de ambientCG. Para repetir la prueba, seguí la descarga y exportación que
indica la receta: guardá el `.blend`, exportá un GLB y usá glTF Transform
para optimizar y validar una copia. El modelo y las texturas se descargan
aparte; acá se incluyen las imágenes del resultado.

En la prueba del 29 de diciembre de 2026, el GLB pasó de **3,81 MB a 498,91 KB**
(de 3.805.136 a 498.908 bytes). El validador no dio errores y dejó tres avisos
por tangentes que genera el visor.
La comparación sirve para comprobar la forma del baúl y que se vea la veta
en las dos vistas. No verifica que el color coincida. Si cambiás de visor o
de modelo, volvé a revisar la escala y el material: la validación del archivo
no comprueba cómo se ve.

### Diseñar un sitio o comprobarlo después de un cambio

<p align="center">
  <img src="assets/web.webp" width="540" alt="Ciudad de viñeta con edificios hechos de ventanas de navegador y una figura con cabeza de monitor sobre una patineta.">
  <br><sub>Ilustración de IA en Google Flow para la ruta de diseño web.</sub>
</p>

[Taste](https://github.com/Leonxlnx/taste-skill) guía el diseño de sitios de
empresa. Para una página cuyo recorrido dependa del movimiento al bajar,
seguí [cinematic-landing](skills/cinematic-landing/SKILL.md). En
[Kinfield](demos/kinfield/README.md), el scroll separa y vuelve a armar una
lámpara; el texto y el póster siguen disponibles si la animación no carga.
Para auditar una URL sin editarla, usá [UI Unslopper](skills/ui-unslopper/README.md):
compara escritorio y móvil con capturas, datos del DOM y axe-core. La
[guía de pedidos](docs/guia.md#web-diseño-y-revisión) separa esa auditoría de
la comprobación de un rediseño y del SEO.

#### Kinfield: una página que mueve la lámpara al bajar

<p align="center">
  <a href="assets/capturas/kinfield-pagina.webp"><img src="assets/capturas/kinfield-pagina.webp" width="680" alt="Capítulo 02, Separated: en escritorio, el título Give the shade room está al lado de la lámpara desarmada; en móvil queda debajo."></a>
  <br><sub>Dos capturas del mismo capítulo de Kinfield, hechas en Chrome en escritorio y móvil emulado. La pantalla y el difusor quedan suspendidos sobre el pie.</sub>
</p>

`cinematic-landing` documenta cómo ligar el avance de un video al scroll.
Kinfield usa dos MP4 locales del render de Blender: uno para separar las
piezas y otro para volver a armarlas. Para probarlo, desde la raíz del clon
levantá `python3 -m http.server --bind localhost 8000` y abrí
<http://localhost:8000/demos/kinfield/> en Chrome. Bajá hasta «Separated»
y volvé hacia arriba para ver el movimiento en reversa. Detené el servidor
con `Ctrl+C` cuando termines. Si solo querés leer los capítulos y ver el
póster, abrí `demos/kinfield/index.html` directamente.

El 29 de diciembre de 2026, la [verificación de la demo](demos/kinfield/README.md#verificación-local)
pasó con vistas de 1440 × 900 y 390 × 844. Se probaron los saltos de scroll, la
vuelta hacia arriba y el recorrido estático con movimiento reducido, ahorro
de datos simulado o un clip que no carga. Es una prueba técnica del
reproductor y del texto que lo acompaña. Quedaron sin probar Safari y los
teléfonos físicos.

#### UI Unslopper: auditar una URL sin modificarla

<p align="center">
  <a href="assets/capturas/ui-unslopper-vistas.webp"><img src="assets/capturas/ui-unslopper-vistas.webp" width="680" alt="Portada de Pulso Barbería con una máquina de corte violeta. En escritorio queda al lado de Cada línea cuenta; en móvil aparece encima del título y del botón para calcular el próximo corte."></a>
  <br><sub>UI Unslopper capturó la portada de Pulso Barbería en Chrome, en escritorio y móvil emulado.</sub>
</p>

UI Unslopper junta capturas, medidas del DOM, resultados de axe-core y
muestras de navegación por teclado. Para repetir la captura, serví
[Pulso en tu equipo](demos/pulso-barberia/README.md#abrir-la-demo-y-calcular-una-fecha),
seguí la [preparación del recolector](skills/ui-unslopper/README.md#preparación)
(Linux, Node.js 22+ y Chrome) y corré desde `skills/ui-unslopper`:

```sh
node scripts/collect.mjs http://127.0.0.1:8000/ --viewport both --theme light
```

También podés pasar otra URL que tengas permiso de auditar. Leé `summary.json`
antes de `evidence.json` y mirá las dos capturas: en Pulso, por ejemplo, se
ve cómo la máquina pasa de estar al lado del título a quedar encima.
La [rúbrica](skills/ui-unslopper/references/rubric.md) sirve para priorizar
los hallazgos de diseño, uso y accesibilidad y proponer correcciones. La
herramienta no edita la página ni certifica WCAG; sus comprobaciones de
teclado no reemplazan una prueba con lectores de pantalla.

#### Banco de interfaces: probar componentes con datos ficticios

<p align="center">
  <a href="assets/capturas/banco-ui.webp"><img src="assets/capturas/banco-ui.webp" width="680" alt="Banco de interfaces en Chrome: tres tarjetas de llamada, un gráfico de seis días y un plano con las marcas A y B."></a>
  <br><sub>Captura del banco compilado a 1440 px: la llamada fallida muestra los argumentos ocultos y el botón Reintentar.</sub>
</p>

El [banco](demos/ui-kit/README.md) reúne seis recetas. Podés reintentar una
llamada ficticia, abrir la tabla del gráfico o mover y exportar las marcas
del plano. La presentación HTML se abre por separado, sin conexión.

<a name="cómo-funciona"></a>
<h2 align="center">Cómo funciona</h2>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/flujo-dark.svg">
    <img src="assets/flujo-light.svg" width="397" alt="El pedido y su material pasan a la elección de la ruta y a la confirmación de permisos. Luego se prepara una muestra, se revisa el resultado y se entrega.">
  </picture>
  <br><sub>Recorrido habitual; las aprobaciones dependen de la tarea. <a href="assets/flujo.workflow.json">Fuente editable</a>.</sub>
</p>

1. Contá qué necesitás y qué material está autorizado. Una grabación propia
   para recortar y un dibujo para animar entran por rutas distintas.
2. El asistente lee la guía correspondiente y propone el próximo paso. Si
   falta permiso para acceder a una cuenta, transferir un archivo o gastar,
   se detiene. Para animar, necesitás aprobar el guion visual y el fotograma
   de muestra antes del render.
3. Revisá el resultado en el formato que vas a usar. En edición, si recuperás
   un tramo se genera otra revisión; aprobá esa versión concreta antes de
   exportar. La entrega distingue lo comprobado de lo pendiente. Compartir
   o publicar requiere otra autorización.

<p align="center">
  <img src="assets/como-funciona.webp" width="540" alt="Una rana con auriculares sostiene un cable frente a una central de enchufes; una mano roja bloquea el último.">
  <br><sub>Ilustración generada con IA en Google Flow para el paso de confirmación de permisos.</sub>
</p>

<a name="casos-de-uso"></a>
<h2 align="center">Casos de uso</h2>

<p align="center">
  <img src="assets/casos-de-uso.webp" width="540" alt="Un caballo de ajedrez con anteojos cruza un collage con una claqueta, un jarrón, una ventana, pintura y tijeras.">
  <br><sub>Collage generado con IA en Google Flow. Las dos demos que siguen tienen sus propias capturas.</sub>
</p>

### Mostrar cómo quedaría un corte

<p align="center">
  <a href="demos/explicador-edicion/output/storyboard.png"><img src="demos/explicador-edicion/output/storyboard.png" width="680" alt="Seis fotogramas: una cámara graba, un servidor guarda el original y una laptop dibujada muestra la transcripción, un corte, su aprobación y el video final."></a>
  <br><sub>Fotogramas extraídos del explicador 2D renderizado, no de una sesión real de edición.</sub>
</p>

El [explicador de edición](demos/explicador-edicion/README.md) muestra en doce
segundos qué se conserva y cuándo se aprueba un corte. Si vas a contar un
proceso parecido, abrí el [video de la demo](demos/explicador-edicion/output/video.mp4)
y después mirá los [empalmes](demos/explicador-edicion/output/empalmes.png): se
puede revisar un cambio de plano sin volver a mirar el video completo.

### Combinar una página con 3D y una tarea que se pueda probar

<p align="center">
  <a href="demos/pulso-barberia/shots/hero-d.jpg"><img src="demos/pulso-barberia/shots/hero-d.jpg" width="680" alt="Pulso Barbería en escritorio: una máquina de corte violeta junto al título Cada línea cuenta y al botón Calcular tu próximo corte."></a>
  <br><sub>Captura de la demo Pulso Barbería en un navegador de escritorio, no de un comercio en producción.</sub>
</p>

En [Pulso Barbería](demos/pulso-barberia/README.md), la máquina se desarma al
bajar por «El oficio». En «Entre cortes», la calculadora suma semanas a la
fecha que elegís. Mirá la
[captura de la calculadora a 390 px](demos/pulso-barberia/shots/agenda-m.jpg)
para ver cómo se acomoda el formulario. La página sigue siendo usable sin el
3D: el movimiento explica el objeto, pero no es parte del cálculo.

<a name="cómo-usarlo"></a>
<h2 align="center">Cómo usarlo</h2>

<p align="center">
  <img src="assets/como-usarlo.webp" width="540" alt="Un tucán con megáfono dirige una fila de pomos de pintura que suben por una escalera hacia un lienzo en blanco.">
  <br><sub>Ilustración generada con IA en Google Flow para el primer pedido al asistente.</sub>
</p>

Desde la raíz de una [copia local](#instalación), abrí
`demos/pulso-barberia/index.html` en un navegador. No hace falta una cuenta,
servidor ni extensiones. Entrá a «Calculá tu fecha», elegí el 15 de febrero de
2024 como último corte, poné dos semanas y tocá «Calcular fecha». El resultado
es **29 de febrero de 2024**. No se envía nada ni se toma una reserva. Si tu
navegador no abre el archivo local, la [guía de Pulso](demos/pulso-barberia/README.md)
muestra cómo servirlo en tu equipo.

Para usar un asistente, cargá [creative-studio](#instalación) y empezá con un
pedido que no requiera permisos ni cuentas:

```text
Quiero un explicador mudo de cómo guardo y recorto un video propio.
Proponé el orden de los planos y un fotograma clave. Todavía no renderices.
```

Esperá una propuesta de escenas y un cuadro para revisar, no un MP4 listo.
Si usás otra herramienta o querés conservar cierta pausa, agregalo al pedido.

### Guías

- [Escribir un pedido con un resultado comprobable](docs/guia.md).
- [Elegir qué instalar y qué consultar como referencia](docs/catalogo.md).
- [Entender qué son un MCP, un render o un OTIO](docs/glosario.md).
- [Actualizar demos, guías o herramientas de la copia pública](docs/mantenimiento.md).

### Pruebas y evidencia

La comprobación rápida corre desde la raíz en Linux con Python 3.13, sin Flow
ni un worker de edición. El verificador revisa el árbol y los enlaces
relativos; sus pruebas crean árboles descartables con enlaces, rutas y archivos
que deberían aceptarse o rechazarse.

```sh
python3 scripts/check.py
python3 -m unittest scripts/test_check.py
```

El 25 de diciembre de 2026 también quedaron registrados estos resultados de la
primera publicación: **162 pruebas** de `flow-images` con páginas locales y
**40 pruebas** de `video-cut` con muestras sintéticas y servicios simulados.
En una prueba separada con el equipo de edición, `video-cut` redujo la muestra
de 30,7 a 17,6 segundos. Rechazó exportar sin aprobación y dejó intacto el
original. OpenTimelineIO leyó el archivo de intercambio en las pruebas;
no se abrió en Kdenlive. Las ilustraciones se obtuvieron y guardaron en Flow
con una cotización visible de cero créditos; no se comparó el saldo antes y
después. Consultá los [cambios registrados](CHANGELOG.md) y el
[alcance del verificador](docs/mantenimiento.md#comprobaciones-antes-de-enviar-cambios).

El 29 de diciembre se probaron copias de los tres proyectos nuevos:
[Stickman](demos/stickman/README.md#verificar) pasó 18 pruebas y generó
30 fotogramas mudos; [HyperFrames](demos/hyperframes/README.md#preparación)
validó el HTML sin avisos y renderizó 300 fotogramas sin audio; el
[banco](demos/ui-kit/README.md#verificación) pasó cinco pruebas y su control
de Chrome a 1440, 1024, 768 y 390 px. La
[comparación de voces en CPU](recipes/kokoro/README.md) conserva las medidas
originales de una toma por voz, no sus WAV.

<a name="por-qué-usarlo"></a>
<h2 align="center">Por qué usarlo</h2>

<p align="center">
  <img src="assets/por-que-usarlo.webp" width="540" alt="Una lagartija elige una llave de la pared; otra queda sepultada bajo herramientas de papel.">
  <br><sub>Collage generado con IA en Google Flow para la elección de herramientas.</sub>
</p>

Usalo cuando la entrega importa más que el nombre de la herramienta y todavía
hay algo que decidir. Si vas a preparar un video corto para mostrar cómo
trabajás, podés discutir los planos con el guion visual antes de invertir en un
render. Si ya tenés la toma, podés revisar qué se va a cortar sin rehacer la
filmación. Para una edición manual de varias pistas o un proyecto que ya tiene
su propio flujo, seguí con tu editor y consultá solo la guía que te sirva.

<a name="ventajas"></a>
<h2 align="center">Ventajas</h2>

<p align="center">
  <img src="assets/ventajas.webp" width="540" alt="Un flamenco hace equilibrio sobre una pila de tarjetas junto a una caja fuerte cerrada.">
  <br><sub>Ilustración generada con IA en Google Flow para la idea de trabajar sin tocar el original.</sub>
</p>

En `video-cut` podés recuperar un tramo de la propuesta sin sobrescribir la
fuente. La suite comprueba que una aprobación quede ligada a la revisión y el
original correctos. En los proyectos de Motion Canvas, los guiones y los
fotogramas se guardan junto a las exportaciones: podés comparar con lo que se
renderizó aunque no tengas instalado el motor. Pulso, por su parte, permite
separar la prueba del calendario de la animación WebGL, y la captura móvil
muestra el cálculo con un caso que podés repetir.

<a name="límites-y-riesgos"></a>
<h2 align="center">Límites y riesgos</h2>

<p align="center">
  <img src="assets/limites.webp" width="540" alt="Bulldog con chaleco de púas y una pata levantada junto a una barrera con candado y cinta amarilla y negra.">
  <br><sub>Ilustración de IA en Google Flow para los límites de permisos y alcance.</sub>
</p>

- **Flow.** El MCP es extraoficial. Automatizar Flow puede entrar en conflicto
  con los términos de Google y afectar tu cuenta. La cotización visible de cero
  créditos no garantiza la facturación ni elimina cuotas. Si no aceptás el
  riesgo, usá Flow a mano. Si decidís automatizarlo, leé las notas del
  [perfil dedicado y el puerto local](tools/flow-images/README.md#configuración-e-inicio-de-sesión).
- **Grabaciones.** `video-cut` se probó con voz sintética; todavía no se editó
  una grabación real. Falta que una persona abra, relocalice y reproduzca el
  OTIO en Kdenlive. La aprobación de un render no permite subir el material ni
  compartirlo con terceros. Si usás planos de apoyo, verificá sus derechos.
- **Animación.** Remotion y Three.js para *video* son rutas documentadas, sin
  un render verificado acá. El uso de Three.js en Pulso sí corresponde a una
  demo web. Los tres proyectos de Motion Canvas usan Vite solo para compilar una
  página estática; no levantes ni expongas su servidor de desarrollo.
- **Web.** Una prueba a 390 px en un navegador no sustituye un teléfono real.
  Una revisión pública de SEO no comprueba indexación real ni promete alcanzar
  una posición en resultados de búsqueda.

<a name="requisitos"></a>
<h2 align="center">Requisitos</h2>

<p align="center">
  <img src="assets/requisitos.webp" width="540" alt="Un cocodrilo cocinero revisa una lista junto a un rollo de película, un engranaje, un frasco de cables y un cubo.">
  <br><sub>Ilustración generada con IA en Google Flow para los requisitos de cada ruta.</sub>
</p>

Para leer o probar Pulso alcanza un navegador con JavaScript. WebGL se usa
para la vista 3D; hay alternativas estáticas con WebGL desactivado o movimiento
reducido. Para cargar una skill, necesitás un asistente que admita `SKILL.md` y
conocer el directorio donde busca sus skills. Los demás requisitos dependen de
lo que quieras hacer:

- [Generar con Flow](tools/flow-images/README.md#requisitos-e-instalación):
  Linux, Node.js 22 o posterior, Chrome o Chromium de escritorio, `ss`, `flock`
  y un inicio de sesión manual. El proyecto tiene que mostrar `Image`, `x1`,
  un modelo compatible y la cotización admitida.
- [Editar una toma](tools/video-cut/README.md#requisitos-e-instalación): Linux,
  Python 3.13, FFmpeg/ffprobe, SSH y rsync en tu equipo, más un segundo equipo
  autorizado con WhisperX y los modelos ya preparados.
- [Volver a renderizar el explicador](demos/explicador-edicion/README.md#volver-a-renderizar)
  o [la portada](demos/portada/README.md#volver-a-renderizar): Node.js, Chrome,
  FFmpeg y Bubblewrap, con las dependencias de cada proyecto fijadas por
  separado. La [receta 3D](recipes/3d/README.md) detalla sus binarios y requisitos
  de CPU o GPU. Antes de un trabajo pesado, comprobá que haya al menos 2500
  MiB disponibles con `free -m` y ejecutá un trabajo por vez.

<a name="instalación"></a>
<h2 align="center">Instalación</h2>

<p align="center">
  <img src="assets/instalacion.webp" width="540" alt="Una rata mecánica desliza un cajón iluminado en un gabinete con ranuras vacías.">
  <br><sub>Viñeta generada con IA en Google Flow para la instalación por pieza.</sub>
</p>

### Manual

Cloná [Creative-stack](https://github.com/CalvoDevs/Creative-stack) o descargá
un ZIP desde el botón «Code» en GitHub. Mantené la copia completa para que la
skill pueda seguir los enlaces a guías y herramientas. Si solo querés mirar
una demo, ya podés [abrir Pulso](#cómo-usarlo).

Para cargar *solo* `creative-studio`, este ejemplo usa GNU `ln` en Linux y un
asistente que lee `$HOME/.agents/skills`. Ejecutalo desde la raíz del clon.
No agregues `-f`: si existe un enlace o carpeta con el mismo nombre, la orden
se detiene sin reemplazarlo.

```sh
mkdir -p "$HOME/.agents/skills" &&
  ln -sT "$PWD/skills/creative-studio" "$HOME/.agents/skills/creative-studio" &&
  test -r "$HOME/.agents/skills/creative-studio/SKILL.md"
```

La última orden sale sin imprimir nada si puede leer la skill. Abrí una sesión
nueva y pedí un guion sin render como en el [primer ejemplo](#cómo-usarlo). Si
tu asistente usa otro directorio, consultá su manual. Para actualizar, revisá
los cambios de la copia local; el enlace apunta a esa copia. Para desinstalar,
retirá solo ese enlace una vez que hayas comprobado que no es una carpeta de
otra instalación. Activar la skill no instala `video-cut` ni `flow-images`:
seguí el manual de cada uno desde [Requisitos](#requisitos).

### Con un asistente de IA

```text
En mi copia local de Creative-stack, leé la instalación manual del README.
Quiero activar solo creative-studio. Confirmá qué directorio de skills lee mi
asistente, qué enlace crearías y que no hay una instalación con ese nombre.
Esperá mi aprobación antes de escribir. No descargues dependencias ni uses
cuentas. Si te apruebo el enlace, comprobá que se pueda leer SKILL.md y decime
qué cambió. No reemplaces nada si el destino ya existe.
```

No hay un instalador general. Los pasos y dependencias por pieza están en sus
manuales; las demos con exportaciones incluidas se pueden consultar primero.

<a name="qué-incluye"></a>
<h2 align="center">Qué incluye</h2>

<p align="center">
  <img src="assets/que-incluye.webp" width="540" alt="Edificio abierto en corte: un búho mira por la ventana, un zorro pinta, un oso esculpe y un ratón maneja un proyector.">
  <br><sub>Ilustración generada con IA en Google Flow para el inventario del taller.</sub>
</p>

- [`skills/`](skills/): creative-studio, cinematic-landing, video-watcher,
  [UI Unslopper](skills/ui-unslopper/SKILL.md) y [yt-mejoras](skills/yt-mejoras/SKILL.md).
  Taste, Impeccable y Watch siguen siendo proyectos separados.
- [`tools/`](tools/): `flow-images` para imágenes, `video-cut` para revisar y
  exportar tomas y [web-asset](tools/web-asset/README.md) para preparar un GLB
  web. El worker y los modelos de WhisperX se configuran afuera del repositorio.
- [`demos/`](demos/): los proyectos editables de la portada y del explicador,
  Pulso Barbería, [Kinfield](demos/kinfield/README.md),
  [Stickman](demos/stickman/README.md), [HyperFrames](demos/hyperframes/README.md)
  y el [banco de interfaces](demos/ui-kit/README.md): siete demos.
- [`recipes/`](recipes/): Blender y Bob en [3D](recipes/3d/), sin sus binarios;
  [Kokoro y Pocket TTS](recipes/kokoro/README.md) en CPU, sin pesos ni audio.
- [`assets/`](assets/README.md), [`docs/`](docs/) y [`scripts/`](scripts/): arte
  y diagramas con su procedencia, las guías y el verificador del árbol. El
  [catálogo](docs/catalogo.md) distingue código incluido de referencias externas.

### Mantenimiento de la copia pública

Si actualizás una pieza, anotá su fuente y versión, repetí las pruebas que la
cubren y dejá el cambio fechado en el [changelog](CHANGELOG.md). La
[guía de mantenimiento](docs/mantenimiento.md) explica qué queda fuera del
árbol público y qué revisar en cada entrega. El
[workflow](.github/workflows/check.yml) corre el verificador y una selección de
pruebas de configuración de `video-cut`, sin cuenta de Flow ni worker real.

<a name="agradecimientos"></a>
<h2 align="center">Agradecimientos</h2>

<p align="center">
  <img src="assets/agradecimientos.webp" width="540" alt="Una multitud levanta a un pelícano frente a un escenario con serpentinas y papel picado.">
  <br><sub>Afiche generado con IA en Google Flow para los agradecimientos.</sub>
</p>

### Código y referencias

- [Creative-stack](https://github.com/CalvoDevs/Creative-stack), de CalvoDev ([MIT](LICENSE) para el trabajo original): reúne las guías, las herramientas y las demos.
- [flow-mcp](https://github.com/GTAI-1/flow-mcp), de GTAI-1 ([ISC](tools/flow-images/LICENSE)): código de origen del conector de imágenes.
- [Motion Canvas](https://motioncanvas.io/), del equipo de Motion Canvas ([MIT](demos/stickman/MOTION-CANVAS-MIT.txt)): motor de la portada, el explicador y Stickman.
- [HyperFrames](https://github.com/heygen-com/hyperframes) (Apache-2.0): render del piloto en HTML.
- [Componentes y tipografía del banco](demos/ui-kit/README.md#licencia): avisos de las piezas incluidas y de la presentación que se usó como referencia.
- [Three.js](https://threejs.org/), de Ricardo Cabello y colaboradores ([MIT](demos/pulso-barberia/THREE-LICENSE.txt)): vista 3D de Pulso Barbería.
- [Mario Ortiz Valenzuela](https://www.youtube.com/watch?v=TAOh0HiG_1s) ([términos de YouTube](https://www.youtube.com/t/terms)): referencia para la guía cinematográfica; Pulso usa un diseño y contenido propios.
- [Archify](https://github.com/tt-a1i/archify), de tt-a1i (Apache-2.0, [revisión fijada](https://github.com/tt-a1i/archify/tree/d6b0f71f25a3337ed2fcd09c973cacf67be7baba)): exportó el diagrama a partir del flujo descrito en la skill.
- [MotionSites](https://github.com/Motionsites-AI/cinematic-scroll) ([MIT](skills/cinematic-landing/references/motionsites/LICENSE)): patrones de películas con scroll y base del reproductor de Kinfield.
- [mp4box](https://github.com/gpac/mp4box.js), de GPAC ([BSD-3-Clause](skills/cinematic-landing/references/motionsites/vendor/LICENSE)): lee los MP4 locales de Kinfield.
- [axe-core](https://github.com/dequelabs/axe-core), de Deque Systems ([MPL-2.0](https://www.mozilla.org/MPL/2.0/)): comprobaciones de accesibilidad para UI Unslopper.
- [claude-youtube](https://github.com/agricidaniel/claude-youtube), de Daniel Agrici ([MIT](skills/yt-mejoras/notices/claude-youtube.txt)): guías de analítica, retención, miniaturas y preparación editorial.
- [AI-Youtube-Shorts-Generator](https://github.com/Anil-matcha/AI-Youtube-Shorts-Generator), de Anil Chandra Naidu Matcha ([MIT](skills/yt-mejoras/notices/AI-Youtube-Shorts-Generator.txt)): selección de pasajes sin solapamientos y referencia de exportación vertical.
- [MoneyPrinterTurbo](https://github.com/harry0703/MoneyPrinterTurbo), de Harry ([MIT](skills/yt-mejoras/notices/MoneyPrinterTurbo.txt)): registro de procedencia de planos de apoyo.
- [glTF Transform](https://github.com/donmccurdy/glTF-Transform), de Don McCurdy y colaboradores ([MIT](https://github.com/donmccurdy/glTF-Transform/blob/v4.5.1/LICENSE.md)): optimización y validación de la copia web del GLB.

### Arte y tipografía

- [Poly Haven](https://polyhaven.com/license) y [ambientCG](https://docs.ambientcg.com/license/) (CC0): modelo y texturas que se descargan para la receta 3D, no incluidos en el repo.

- [Google Flow](https://flow.google.com/), de Google ([términos del servicio](https://policies.google.com/terms?hl=es)): herramienta con la que se generaron las ilustraciones de IA, incluido el collage de portada.
- [Noto Sans](https://github.com/notofonts/latin-greek-cyrillic), de Google ([SIL OFL 1.1](demos/portada/OFL-Noto.txt)): trazados del subtítulo de portada.
- [Arte de marca](docs/brand/calvodev-logo.png), provisto por [CalvoDev](https://github.com/CalvoDevs): logo de portada y cartel de bienvenida de Discord, separados de la licencia del código.

Consultá [THIRD-PARTY.md](THIRD-PARTY.md) para los avisos y el
[inventario de arte](assets/README.md) para las fuentes, los prompts y las
exportaciones.

### Otros proyectos de CalvoDev

- [agent-youtube](https://github.com/CalvoDevs/agent-youtube), de CalvoDev ([MIT](https://github.com/CalvoDevs/agent-youtube/blob/main/LICENSE) para el código): cubre el borrador y los metadatos de YouTube.
- [Post-GitHub](https://github.com/CalvoDevs/post-github), de CalvoDev ([MIT](https://github.com/CalvoDevs/post-github/blob/main/LICENSE) para el código): cubre portada, estructura y comprobaciones para publicar un repositorio.

<a name="licencia"></a>
<h2 align="center">Licencia</h2>

El trabajo original de Creative-stack se distribuye bajo [MIT](LICENSE),
© 2026 CalvoDev, salvo donde figure otra licencia. creative-studio,
cinematic-landing, ui-unslopper y yt-mejoras conservan Apache-2.0; `flow-images`
conserva ISC. Consultá [THIRD-PARTY.md](THIRD-PARTY.md) para los avisos, las fuentes tipográficas y el
material con atribución propia, y [el inventario de imágenes](assets/README.md)
para distinguir ilustraciones de IA, exportaciones y capturas.

<a name="comunidad"></a>
<h2 align="center">Comunidad</h2>

Sumate a [Discord](https://discord.gg/gbRjqCsv7), mirá [YouTube](https://www.youtube.com/@Calvo-Dev), leé la [Wiki](https://wiki.rdktech.us/) o encontrá a [CalvoDev en GitHub](https://github.com/CalvoDevs).

<p align="center">
  <a href="https://discord.gg/gbRjqCsv7"><img src="docs/brand/calvodev-community.jpg" width="600" alt="Cartel de bienvenida del Discord de CalvoDev con un retrato celeste sobre un circuito."></a>
  <br>
  <sub>Ilustración de bienvenida provista por CalvoDev.</sub>
</p>
