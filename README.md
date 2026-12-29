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
  <a href="#cómo-usarlo">Cómo usarlo</a> · <a href="#por-qué-usarlo">Por qué usarlo</a> ·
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
  demo web. Los dos proyectos de Motion Canvas usan Vite solo para compilar una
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
  Pulso Barbería y [Kinfield](demos/kinfield/README.md).
  [`recipes/3d/`](recipes/3d/) trae la prueba para Blender y Bob, sin sus binarios.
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
- [Motion Canvas](https://motioncanvas.io/), del equipo de Motion Canvas ([MIT](https://github.com/motion-canvas/motion-canvas/blob/main/LICENSE)): motor de la portada y el explicador.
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
