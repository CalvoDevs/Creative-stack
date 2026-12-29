# Catálogo de herramientas creativas

Para redactar un pedido, usá la [guía](guia.md). Consultá este catálogo cuando
tengas que elegir qué instalar: un conector como `flow-images` necesita una
cuenta configurada, una demo como Pulso se puede abrir directamente y una
referencia como Archify no agrega nada a tu instalación.

**Integrar** puede significar publicar código, recomendar un proyecto aparte
o habilitarlo solo para un caso; **adaptar** usa una idea sin
copiar el paquete; **aplazar** espera un proyecto que lo necesite; **descartar**
lo deja fuera de esta ruta. Un enlace a la fuente no implica que la herramienta
venga instalada ni que se haya probado de punta a punta.

<!-- markdownlint-disable MD013 -->

## Imagen

| Herramienta | Veredicto | Motivo y alcance |
| --- | --- | --- |
| [Google Flow](https://flow.google.com/) y [flow-images](../tools/flow-images/README.md) | Integrar el conector reducido | Se usó para generar y guardar las ilustraciones; ver la [procedencia del arte](../assets/README.md). El conector pide una imagen por vez y exige cotización visible de 0 créditos y aprobación previa. Automatizar pone en riesgo la cuenta. |
| [Flow manual](https://support.google.com/flow/answer/16729550?hl=en) | Integrar como opción | Si no hay conector, se puede usar un texto listo para pegar y revisar el costo en la interfaz. |
| [GTAI-1/flow-mcp](https://github.com/GTAI-1/flow-mcp) y [Gemini API](https://ai.google.dev/gemini-api/docs) | Aplazar su uso directo | El MCP original abarca más acciones; la API tiene condiciones y costos propios. Ninguno se usa como reemplazo automático. |
| Descripciones de movimiento y estilo | Adaptar | Una imagen fija muestra un instante; una secuencia describe cambios en el tiempo. La [guía de Flow][guía-flow] tiene ejemplos originales, no un catálogo de comandos. |
| [Openverse](https://openverse.org/) | Adaptar | Sirve para encontrar fuentes; comprobá la licencia en el origen y que permita tu uso antes de incorporar un recurso. |

[guía-flow]: ../skills/creative-studio/references/flow-images.md#describe-movement-and-style-in-plain-language

## Video animado

| Herramienta | Veredicto | Motivo y alcance |
| --- | --- | --- |
| [Motion Canvas](https://motioncanvas.io/) | Integrar por proyecto | Renderizó la portada, el explicador y el [Stickman](../demos/stickman/README.md). La vista previa pública del personaje no requiere voz. |
| [Remotion](https://www.remotion.dev/) y [React](https://react.dev/) | Integrar como guía | Permite planear un video con la interfaz de la app. Revisá la licencia de Remotion antes de usarlo; no hay un render de prueba aquí. |
| [Three.js](https://threejs.org/) | Integrar como guía para video | Sirve para probar movimientos de cámara con figuras simples. La demo web usa Three.js, pero no prueba esta ruta de video. |
| [LABS][fuente-labs], [@sanjii][fuente-sanjii], [Matt Penny][fuente-penny], [Cinetic][cinetic] y [Motionmaxxing][motionmaxxing] | Adaptar | Guion previo, pruebas de encuadre, continuidad entre planos y tiempo para leer el resultado. Se toman técnicas, no prompts ni paquetes. |
| [Teardown][teardown], [Anatomy Reveal][anatomy], [WebGL Fluid][fluid], [LottieFiles Motion][lottie] y [GSAP Skills][gsap] | Adaptar | Mostrar el armado o despiece por etapas y mover solo lo que aclara el cambio. Dejar GSAP como referencia si el proyecto ya lo usa. |
| [Huashu Art Motion][huashu-art], [MG Styles 15][mg], [Anidoodle][anidoodle] y [REA Video][rea] | Adaptar | Tomar métodos de dibujo, ritmo y análisis de planos para crear material propio, sin reconstruir una obra ajena. |
| [Huashu Motion][huashu] y Real SFX | Adaptar el método | Marcar tiempos de acción y sonido para revisar el ritmo. Sin instalar paquetes ni generar audio con ellos. No se identificó una fuente de software verificable para Real SFX. |
| [Rhubarb Lip Sync][rhubarb] | Integrar si hay un personaje que habla | Alinea la boca con audio autorizado que ya existe. No crea una voz ni hace falta en los ejemplos mudos. |
| [Higgsfield][higgsfield], su [CLI][higgsfield-cli], modelos web y Supercomputer; [Earshot][earshot] | Aplazar el uso | Las demos no requieren cuentas, créditos ni audio generado. No se incluye una conexión a Higgsfield ni se verificó el acceso. |
| [HyperFrames][hyperframes] | Integrar como opción local | [Piloto de 10 segundos](../demos/hyperframes/README.md), fijado a 0.10.81. Usalo si la escena ya está en HTML/CSS. |
| TeHablo, Pocket TTS y Kokoro | Mantener TeHablo como ruta habitual; Kokoro opcional | [Comparación en CPU](../recipes/kokoro/README.md) de una toma por voz. No se redistribuyen voces ni pesos. |
| [Manim][manim], [Spark][spark], [img2threejs][img2threejs] y [three.quarks][quarks] | Aplazar | Reevaluar si el proyecto necesita fórmulas animadas, nubes de puntos o partículas. |
| [Real-ESRGAN][esrgan] para video y [Higgsfield Skills][higgsfield-skills] | Descartar en esta ruta | No se necesita mejorar resolución ni instalar un paquete con más capacidades para las demos locales. |

[fuente-labs]: https://www.youtube.com/watch?v=8DVWyRjdcXA
[fuente-sanjii]: https://higgsfield.ai/@sanjii/blogs/how-to-make-saas-launch-videos-with-claude-motion-skill-prompts
[fuente-penny]: https://www.youtube.com/watch?v=VpCU79z9E6M
[cinetic]: https://github.com/Leonxlnx/cinetic
[motionmaxxing]: https://github.com/Tejashmakwana/motionmaxxing
[teardown]: https://github.com/elvarofficial/teardown
[anatomy]: https://github.com/annnguyentt/anatomy-reveal-skill
[fluid]: https://github.com/PavelDoGreat/WebGL-Fluid-Simulation
[lottie]: https://github.com/LottieFiles/motion-design-skill
[gsap]: https://github.com/greensock/gsap-skills
[huashu-art]: https://github.com/alchaincyf/huashu-art-motion
[mg]: https://github.com/Vincentwei1021/mg-styles-15
[anidoodle]: https://github.com/alexgreensh/anidoodle
[rea]: https://github.com/JuneYaooo/rea-video
[huashu]: https://github.com/alchaincyf/huashu-motion
[rhubarb]: https://github.com/DanielSWolf/rhubarb-lip-sync
[higgsfield]: https://higgsfield.ai/mcp
[higgsfield-cli]: https://github.com/higgsfield-ai/cli
[higgsfield-skills]: https://github.com/higgsfield-ai/skills
[earshot]: https://github.com/Leonxlnx/earshot
[manim]: https://github.com/ManimCommunity/manim
[hyperframes]: https://github.com/heygen-com/hyperframes
[spark]: https://github.com/sparkjsdev/spark
[img2threejs]: https://github.com/img2threejs/img2threejs
[quarks]: https://github.com/Alchemist0823/three.quarks
[esrgan]: https://github.com/xinntao/Real-ESRGAN

## Edición y análisis de video

| Herramienta | Veredicto | Motivo y alcance |
| --- | --- | --- |
| [video-cut](../tools/video-cut/README.md) con [FFmpeg](https://ffmpeg.org/) | Integrar | Conserva el original y genera MP4, SRT y OTIO de la revisión aprobada. `clip` agrega una salida vertical subtitulada. Pruebas con video y voz sintéticos. |
| [Kdenlive](https://kdenlive.org/) | Integrar como editor manual | Permite editar localmente. Se verificó el archivo con OpenTimelineIO, pero falta importar, relocalizar y reproducir el OTIO en Kdenlive. |
| [Watch](https://github.com/bradautomates/claude-video), [WhisperX](https://github.com/m-bain/whisperX) y [agent-youtube](https://github.com/CalvoDevs/agent-youtube) | Integrar por separado | Watch ayuda a ver el material; WhisperX transcribe y alinea el audio; agent-youtube cubre tareas propias de YouTube. Ninguno se incluye como binario. |
| [yt-mejoras](../skills/yt-mejoras/SKILL.md) | Adaptar | Fichas para analítica, miniaturas, Shorts y B-roll sobre la ruta de agent-youtube; no cambia su acceso a la cuenta. |
| [Rough Cut][rough], [Free B-roll][broll], [Motion Graphics][graphics] y [Storyboard][storyboard] | Adaptar | Proponer cortes con tiempos, mantener pausas útiles y revisar los permisos del material de apoyo antes de usarlo. |
| [OpenScreen][openscreen], [OpenFilm][openfilm], [Robust Video Matting][rvm], [MMAudio][mmaudio], [Lemo-Opuscar][lemo], Videro y avatares | Aplazar | Grabar pantalla, separar fondos, generar efectos y usar servicios de avatares exceden el primer borrador de cortes. Sin fuente pública verificada para Videro. |
| [Gaze Correction Camera][gaze], [ACE-Step][ace] y flujos de reconstrucción de video | Descartar en esta ruta | Cortar una grabación propia no requiere una cámara para macOS, música generada ni reconstrucción desde otra obra. |

[rough]: https://github.com/matt-j-penny/rough-cut
[broll]: https://github.com/matt-j-penny/free-b-roll
[graphics]: https://github.com/matt-j-penny/motion-graphics
[storyboard]: https://github.com/matt-j-penny/storyboard
[openscreen]: https://github.com/getopenscreen/openscreen
[openfilm]: https://github.com/openfilm/openfilm
[rvm]: https://github.com/PeterL1n/RobustVideoMatting
[mmaudio]: https://github.com/hkchengrex/MMAudio
[lemo]: https://github.com/lemomo-ai/lemo-opuscar
[gaze]: https://github.com/WangWilly/gaze-correction-cam
[ace]: https://github.com/ACE-Music/ACE-Step-1.5

## 3D

| Herramienta | Veredicto | Motivo y alcance |
| --- | --- | --- |
| [Documentación de Blender](https://docs.blender.org/) | Integrar | Para modelos terminados, materiales y cámaras. La [receta](../recipes/3d/README.md) incluye una comprobación con imágenes y un GLB sencillo; no incluye los binarios. |
| [Bob](https://github.com/bndrwe/bob/releases/tag/v1.2.1) en CPU | Integrar para piezas simples | En pruebas con geometría sencilla produjo una imagen y un GLB. Guardá escenas y archivos de trabajo fuera del repo. |
| [web-asset](../tools/web-asset/README.md) | Integrar | Descarga un 1K glTF de Poly Haven con verificación del manifiesto. Guía para aplicar un material de ambientCG y validar una copia GLB con glTF Transform. |
| [Sculta](https://github.com/wrong-nebula/sculta) | Aplazar | Reevaluar si necesitás un STEP o documentación con medidas para fabricación. |

## Web y diseño

| Herramienta | Veredicto | Motivo y alcance |
| --- | --- | --- |
| [Taste](https://github.com/Leonxlnx/taste-skill) y [cinematic-landing](../skills/cinematic-landing/SKILL.md) | Integrar según el pedido | Taste para sitios de empresa; la guía cinematográfica solo si se pide una experiencia inmersiva. Pulso Barbería muestra 3D interactivo; [Kinfield](../demos/kinfield/README.md) muestra video local controlado por scroll. |
| [UI Unslopper](../skills/ui-unslopper/README.md) | Integrar | Informe de una URL con capturas en dos tamaños, evidencia del DOM y axe-core. No edita el sitio ni certifica WCAG. |
| [Impeccable](https://github.com/pbakaus/impeccable) | Integrar por separado | Sirve para revisar y pulir una interfaz existente. No se copia su paquete ni se agrega otra lista de comprobaciones a la ruta. |
| [Unslop](https://github.com/heydamir/unslop) y [Learn Taste](https://aiforui.dev/skills/learn-taste) | Adaptar | Dar lugar a un detalle real del producto y pedir aprobación antes de fijar una preferencia permanente en un proyecto. |
| [Motion][motion], [Anime.js][anime], [Ola][ola], [Shifty][shifty], [Two.js][two], [Sonner][sonner] | Aplazar como dependencias | Agregar una biblioteca a una interfaz solo si no alcanza lo que ya usa ese proyecto. |
| [Banco de interfaces](../demos/ui-kit/README.md) | Integrar por proyecto | Una tarjeta gratuita de affectUI, un gráfico de EvilCharts, Konva, Lucide y Archivo. Frontend Slides se consultó como referencia para una presentación HTML propia. |
| [Referencias de diseño](../skills/creative-studio/references/design-references.md) | Consultar | Ejemplos de composición, fuentes, fondos y poses. La lista distingue acceso público de permisos para copiar. |
| [Archify](https://github.com/tt-a1i/archify) | Enlazar | Sirve para documentación con diagramas de flujos, estructura o datos. No es un requisito para ninguna demo. |

[motion]: https://github.com/motiondivision/motion
[anime]: https://github.com/juliangarnier/anime
[ola]: https://github.com/franciscop/ola
[shifty]: https://github.com/jeremyckahn/shifty
[two]: https://github.com/jonobr1/two.js
[sonner]: https://github.com/emilkowalski/sonner

## Calidad, SEO y otras herramientas

| Herramienta | Veredicto | Motivo y alcance |
| --- | --- | --- |
| [Hallmark][hallmark], [Unslop Anything][unslop] y [Fix Layout Shift][cls] | Adaptar | Comparar antes y después, probar tareas con distintos modos de uso y medir movimientos inesperados si se cuenta con el navegador adecuado. No se añaden instaladores. |
| [Cloudflare Security Audit][cloudflare] | Adaptar el formato | Revisar un cambio autorizado de forma defensiva, con evidencia y corrección. No se ejecuta el código ni se usa el paquete completo. |
| [Claude SEO][claude-seo] y [agent-youtube](https://github.com/CalvoDevs/agent-youtube) | Adaptar SEO web; enlazar YouTube | Una página pública se revisa sin iniciar sesión ni pagar datos. Los títulos y descripciones de YouTube siguen su propia ruta. |
| [Skills de documentos de Anthropic][docs] | Integrar si ya se usan | Sirven para documentos y planillas; quedan fuera del stack creativo y no se reinstalan desde acá. |
| [Engram][engram] y [Hindsight][hindsight]; [Claude Mem][claude-mem] | Mantener aparte; descartar agregar otra captura | La memoria no es requisito del stack. Duplicar la captura del historial no ayuda a crear o editar un archivo. |

[hallmark]: https://github.com/Nutlope/hallmark
[unslop]: https://github.com/erkamyaman/unslop-anything
[cls]: https://aiforui.dev/skills/fix-layout-shift
[cloudflare]: https://github.com/cloudflare/security-audit-skill
[claude-seo]: https://github.com/AgriciDaniel/claude-seo
[docs]: https://github.com/anthropics/skills
[engram]: https://github.com/Gentleman-Programming/engram
[hindsight]: https://github.com/vectorize-io/hindsight
[claude-mem]: https://github.com/thedotmack/claude-mem

<!-- markdownlint-enable MD013 -->

En una revisión pública de la [Wiki de CalvoDev](https://wiki.rdktech.us/),
el 25 de diciembre de 2026 se observaron metadatos y sitemap sin iniciar
sesión. Se comprobó el ancho de la página y los primeros pasos del foco con
teclado; el aviso de cookies ocupaba parte de la pantalla angosta. No se
midieron CLS ni indexación real, ni se usó un lector de pantalla.
