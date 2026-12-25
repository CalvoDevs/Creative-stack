# Cómo pedir un trabajo creativo

Con [creative-studio](../skills/creative-studio/SKILL.md) instalada, describí el
resultado que buscás y el material que ya tenés. Podés escribirlo o decirlo por
voz si tu asistente acepta voz. La skill indica qué herramienta usaría antes de
tocar archivos, usar una cuenta o renderizar. No hace falta que aprendas los
comandos para pedir el trabajo.

## Crear una imagen

> Generá una imagen horizontal de una taza azul sobre fondo claro. Dejá el
> tercio derecho libre para el título.

Con [flow-images](../tools/flow-images/README.md) configurado, abrí el proyecto
en la ventana dedicada de Chrome. El conector solo envía una imagen si la
pantalla muestra 0 créditos. Si no lo tenés, pedí el texto listo para pegar en
Flow. Si ya se generó la imagen pero no se guardó, recuperá ese original; no
vuelvas a enviar el pedido. Revisá el
[riesgo para la cuenta](../README.md#límites-y-riesgos) antes de automatizar.

## Animar un explicador o una portada

> Hacé un video corto y sin audio que explique cómo pasa una grabación de la
> cámara al equipo que la edita.
>
> Animá esta ilustración: encendé la luz y mostrale al público el título antes
> de volver al primer plano.

Primero vas a ver el orden de las escenas y un fotograma. Aprobá ambos antes de
exportar. Podés ver cómo queda en el
[explicador 2D](../demos/explicador-edicion/README.md) y en la
[animación de portada](../demos/portada/README.md). Indicar el destino ayuda:
una historia vertical y un video horizontal necesitan composiciones distintas.

## Planear un video de producto o un plano 3D

> Prepará un guion de 20 segundos que muestre cómo se crea una factura en mi app
> React. Que se lea el total.
>
> Probá un recorrido de cámara alrededor de este producto con figuras simples
> antes de modelar los detalles.

Pasá una copia autorizada de la app o los recursos. La
[guía de animación][animación] propone Remotion para video con una interfaz
React y Three.js para probar la cámara. Antes de usar Remotion, verificá sus
condiciones de licencia. Esas dos rutas son guías: acá no hay un video probado
con ninguno de los dos motores.

[animación]: ../skills/creative-studio/references/animated-video.md

## Editar una grabación

> Editá esta grabación: recortá las pausas largas y lo que repetí. Conservá el
> silencio mientras muestro el resultado.

Con [video-cut](../tools/video-cut/README.md) configurado, vas a recibir una
vista previa privada con subtítulos junto a una lista de cortes numerados. Podés
decir «Conservá el corte 3» para recuperar ese tramo. Revisá el nuevo borrador y
aprobá la versión concreta para exportar. La entrega incluye MP4, subtítulos SRT
y línea de tiempo OTIO.

La copia del original, el audio y los fotogramas se quedan en los equipos
autorizados. No mandes la transcripción a un servicio externo sin permiso. Si se
agrega material de apoyo, comprobá su origen y los derechos para ese uso. La
prueba de principio a fin fue con voz sintética en español; falta probar una
grabación real y el OTIO en Kdenlive.

## Ver o resumir un video

> Mirá el video que te pasé y decime en qué minuto empieza la demostración.
> Separá lo que se ve de lo que se dice.

Con [video-watcher](../skills/video-watcher/SKILL.md) y Watch instalado, el
asistente consulta fotogramas y una transcripción con marcas de tiempo. Usá un
archivo que tengas permiso de compartir o una URL accesible con permiso. Si solo
se pudo leer la transcripción, el informe debe decirlo.

## Crear un objeto 3D

> Modelá un soporte de escritorio para mi teléfono de 75 mm de ancho. Pasame el
> GLB y una imagen de frente.

Indicá las medidas que importan y dónde vas a abrir el modelo.
[Blender y Bob](../recipes/3d/README.md) se probaron con objetos simples. Antes
de darlo por terminado, abrí el GLB en el visor donde lo vas a usar y revisá la
escala, los materiales y las texturas.

## Diseñar una página web

> Armá una página para mi taller con servicios, horarios y un enlace de
> contacto.
>
> Hacé una página inmersiva para mi línea de lámparas: quiero que se vea cómo se
> arman al bajar.

Para un sitio común, seguí [Taste](https://github.com/Leonxlnx/taste-skill);
para el segundo caso, usá la skill
[cinematic-landing](../skills/cinematic-landing/SKILL.md). Pasá el contenido
autorizado y la acción que debería poder hacer quien visita la página. En
[Pulso Barbería](../demos/pulso-barberia/README.md) podés ver una demo.

## Revisar un rediseño

> Compará ambas versiones y fijate si todavía puedo enviar el formulario desde
> el celular y con el teclado.

Identificá las versiones y el recorrido que querés comprobar. La
[guía de rediseño][rediseño] compara la misma tarea antes y después y separa lo
que funciona, lo que se rompió y lo que no se pudo probar. Usá datos de prueba y
evitá enviar un formulario real solo para comprobarlo.

[rediseño]: ../skills/creative-studio/references/functional-check-after-redesign.md

## Revisar SEO de una página pública

> Revisá el SEO de la página de contacto de mi negocio y proponé hasta tres
> cambios con ejemplos.

Pasá la URL pública. La [revisión de SEO web][seo] comprueba lo que se puede
observar sin iniciar sesión, como el título, la descripción, el encabezado
principal y las señales de indexación. No promete posicionamiento. Para títulos
y descripciones de YouTube, consultá
[agent-youtube](https://github.com/CalvoDevs/agent-youtube).

[seo]: ../skills/creative-studio/references/public-page-seo.md

## Revisar código de forma defensiva

> Revisá este cambio que te autorizo a leer. Marcá dónde podrían quedar datos
> sin protección y cómo corregirlo.

Identificá el cambio autorizado. La [revisión defensiva][defensa] lee el cambio
y el contexto indispensable. Entrega archivo, línea, efecto posible y una
corrección. No ejecuta el código ni prueba ataques.

[defensa]: ../skills/creative-studio/references/defensive-security-review.md
