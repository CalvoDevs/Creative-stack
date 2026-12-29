# Cómo pedir un trabajo creativo

Con [creative-studio](../skills/creative-studio/SKILL.md) activa, escribí qué
querés entregar, qué material ya existe y qué querés comprobar antes de darlo
por terminado. Si la idea es para una miniatura, por ejemplo, el tamaño en el
que se tiene que leer importa más que el nombre del motor. El asistente propone
la ruta; vos decidís qué archivos puede usar y qué permisos le das.

Si todavía no instalaste la skill, probá el
[calendario de la demo](../README.md#cómo-usarlo). Para elegir qué configurar,
mirá el [catálogo](catalogo.md).

## Imagen fija

> Necesito una miniatura horizontal con una taza azul. Dejá libre el lado
> derecho para que yo ponga el título. No escribas texto en la imagen.

Decí si la imagen va a convivir con un título, un logo o una foto que ya
existe. Al revisar el original, mirá también una versión al tamaño de destino.
Un detalle que se ve en pantalla completa puede desaparecer en una miniatura.

Si usás el [conector](../tools/flow-images/README.md), abrí vos la sesión en
la ventana dedicada y confirmá el pedido antes del envío. Si el resultado es
incierto, revisá el proyecto abierto y recuperá el original si ya existe.
Volver a enviar el texto puede crear otra imagen. Si no querés automatizar
Flow, pedile al asistente que redacte el pedido para que lo pegues a mano.
Leé primero [los límites de cuenta y cuota](../README.md#límites-y-riesgos).

## Explicador animado

> Proponé un explicador mudo de cómo una grabación pasa de la cámara al editor.
> El público tiene que distinguir el original del borrador. Mostrame el guion
> visual y el cuadro de la propuesta de corte. Todavía no renderices.

En el guion visual, fijate qué tiene que entender la persona en cada plano.
En el cuadro de prueba, mirá si se distingue qué botón, objeto o rótulo señala
el cambio. Aprobá ambos antes del render. En la exportación, comprobá los
empalmes y que los textos tengan tiempo para leerse. El
[explicador](../demos/explicador-edicion/README.md) muestra los archivos que
permiten hacer esa revisión; la
[portada](../demos/portada/README.md) muestra otra salida, un GIF mudo en bucle.
Para un personaje, probá las poses del [Stickman](../demos/stickman/README.md).
Si ya dibujaste la escena en HTML, el [piloto HyperFrames](../demos/hyperframes/README.md)
muestra esa ruta local. No adjuntes una voz al render sin comprobar sus derechos.

Para un video basado en una interfaz React, identificá el estado que hay que
mostrar y compartí una copia autorizada de la app. Para probar una cámara 3D,
indicá qué debe verse al comienzo y al final del recorrido. La
[guía de animación](../skills/creative-studio/references/animated-video.md)
orienta esos pedidos hacia Remotion y Three.js, respectivamente. Revisá los
términos de Remotion antes de elegirlo. Acá no hay un video probado con esos
dos motores.

## Edición de una grabación

> Editá esta toma: sugerí cortes para las repeticiones y las pausas largas.
> Conservá el silencio mientras muestro el resultado. Pasame la vista previa
> subtitulada antes de exportar.

Con [video-cut](../tools/video-cut/README.md) configurado, compará la lista
`cortes.txt` con la vista previa. Si el corte 3 se lleva parte de una
explicación, pedí recuperar ese tramo y mirar la revisión nueva. Aprobá su
identificador, no el de un borrador anterior. Al recibir el MP4 y el SRT,
revisá los empalmes y la sincronía de subtítulos; el OTIO referencia la copia
verificada del original, que luego tendría que localizar tu editor.

Mantené el original y la transcripción en los equipos que autorizaste. Si vas
a sumar planos de apoyo, comprobá en la fuente la licencia, la atribución y
el permiso para ese uso antes de incluirlos. La prueba registrada usó voz
sintética; el estado del OTIO en Kdenlive figura en los
[límites del README](../README.md#límites-y-riesgos).

Para un short, pedí una [revisión vertical](../tools/video-cut/README.md#shorts-reels-y-tiktok)
con los segundos de inicio y fin del original. Especificá si querés encajar
la imagen completa o recortarla alrededor de una persona. Si todavía no
elegiste el pasaje, [yt-mejoras](../skills/yt-mejoras/SKILL.md) tiene una ficha
para separar candidatos que se solapan y registrar su procedencia.

Si solo querés saber en qué minuto aparece algo, pedí análisis a
[video-watcher](../skills/video-watcher/SKILL.md) en vez de edición. Pasale
material que puedas compartir. El informe debe separar lo que se vio en los
fotogramas de lo que dice la transcripción, e indicar qué pudo consultar.

## Modelo 3D

> Prepará un soporte para un teléfono de 75 mm de ancho. Pasame una vista de
> frente y el GLB para comprobar la escala en mi visor.

Indicá qué medidas no se pueden cambiar y qué lado tiene que quedar visible.
La [receta de Blender y Bob](../recipes/3d/README.md) permite probar el flujo
con geometría sencilla. Abrí el GLB en tu visor de destino, giralo y comprobá
materiales, texturas y escala junto a un objeto de referencia. Si lo vas a
fabricar, definí aparte el formato y la revisión dimensional que necesitás.
Si es para web y no hace falta modelar de cero, probá la
[ruta CC0](../tools/web-asset/README.md) antes de exportar el GLB.

## Web: diseño y revisión

- **Diseño.** «Armá una página para mi taller. En el celu se tienen que leer
  los horarios y tiene que funcionar el enlace de contacto». Usá
  [Taste](https://github.com/Leonxlnx/taste-skill) para un sitio de empresa.
  Si querés que el desplazamiento explique cómo se arma un objeto, mirá
  [cinematic-landing](../skills/cinematic-landing/SKILL.md) y probá el contraste
  entre la animación y la tarea concreta de [Pulso Barbería][pulso].
- **Componentes.** Para una tarjeta de llamada, un gráfico de líneas o un
  plano con marcas, abrí el [banco de interfaces](../demos/ui-kit/README.md).
  Tiene recetas fijadas y un ejemplo que podés probar con datos ficticios.
- **Auditoría de una URL.** «Auditá la interfaz de esta página en escritorio
  y móvil. Citá qué falla y qué cambiarías, sin editarla».
  [UI Unslopper](../skills/ui-unslopper/README.md) junta capturas y medidas;
  el informe distingue los fallos comprobados de los que falta revisar.
- **Rediseño.** «En las dos versiones, comprobá si se puede completar el
  formulario en pantalla angosta y con teclado». Indicá las versiones, el
  recorrido y el resultado esperado. En la
  [revisión funcional][rediseño], usá datos de prueba y no envíes un formulario
  real para probar. Separá regresiones de lo que no pudiste comprobar.
- **SEO.** «Revisá la página pública de contacto sin iniciar sesión. Mostrame
  el título y las señales de indexación que encontraste». La
  [guía de SEO][seo] contrasta lo que ve el navegador con lo que publica el
  sitio, por ejemplo, en el sitemap. No demuestra qué indexó el buscador.
  Para títulos y descripciones de YouTube, mirá
  [agent-youtube](https://github.com/CalvoDevs/agent-youtube).

## Revisión defensiva de código

Identificá el cambio que autorizás a leer y el problema que querés prevenir.
La [guía de revisión defensiva][defensa] pide una ubicación concreta, el efecto
y cómo corregirlo. Lee el cambio y el contexto indispensable; no ejecuta el
código ni reproduce ataques.

[pulso]: ../demos/pulso-barberia/README.md
[rediseño]: ../skills/creative-studio/references/functional-check-after-redesign.md
[seo]: ../skills/creative-studio/references/public-page-seo.md
[defensa]: ../skills/creative-studio/references/defensive-security-review.md
