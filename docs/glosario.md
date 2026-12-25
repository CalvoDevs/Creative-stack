# Glosario

Si ya sabés qué querés entregar, la [guía de pedidos](guia.md) explica cómo
describirlo. Acá podés consultar los términos que aparecen en las guías y los
archivos de ejemplo.

## Lo que podés pedir

- **Imagen fija:** una ilustración o portada, con un encuadre y un tamaño para
  el uso final.
- **Explicador:** video breve que muestra cómo funciona un proceso.
- **Edición de una grabación:** cortes, orden y subtítulos para material ya
  filmado.
- **Modelo 3D:** un objeto digital que se puede girar y mirar desde distintos
  ángulos.
- **Landing:** una página centrada en una acción, como pedir un turno.
- **Revisión de un rediseño:** prueba de que las tareas de la página siguen
  funcionando después de un cambio.
- **Revisión de SEO:** comprobación de señales que los buscadores usan para leer
  una página pública.

## Lo que trabaja por detrás

- **Skill:** carpeta de instrucciones que un asistente puede cargar. No instala
  por sí sola programas ni cuentas.
- **MCP:** protocolo para que un asistente pueda llamar a una herramienta.
  En `flow-images`, el conector permite consultar si está listo, enviar una
  imagen y preguntar si ese mismo trabajo terminó. La cuenta y la sesión de
  Flow se configuran aparte.
- **Motor de render:** programa que dibuja los fotogramas. Motion Canvas dibuja
  las demos animadas de este repo.
- **FFmpeg y ffprobe:** programas para procesar video y audio e inspeccionar sus
  características.
- **WhisperX:** transcribe voz y alinea las palabras con tiempos del audio.
- **Worker:** otro equipo que recibe un trabajo. En `video-cut` transcribe y
  puede renderizar.
- **WebGL:** tecnología del navegador que permite dibujar 3D, como la máquina de
  corte de Pulso Barbería.

## Términos

- **Prompt:** el texto con el pedido y sus condiciones.
- **Storyboard o guion visual:** lista de escenas con qué se ve y cuándo cambia.
- **Fotograma:** una sola imagen del video. Una hoja de fotogramas reúne varias
  para revisar el resultado.
- **Renderizar:** calcular la imagen o la secuencia final. Exportar guarda el
  resultado en un formato de entrega.
- **MP4:** contenedor para distribuir video. **GIF:** formato que puede mostrar
  una animación corta en bucle.
- **SRT:** archivo de texto con subtítulos y marcas de tiempo. Podés revisarlo
  sin abrir un editor de video.
- **OTIO (OpenTimelineIO):** formato de intercambio de líneas de tiempo. En
  `video-cut` indica qué tramos usar y apunta a una copia del original; no
  incluye el video ni es un proyecto nativo de Kdenlive.
- **GLB:** archivo binario glTF que puede reunir un modelo 3D, materiales y
  texturas.
- **B-roll:** planos de apoyo que ilustran lo que se dice. Acá se revisan sus
  derechos antes de usarlos.
- **Muestra sintética:** material creado para una prueba. No equivale a probar
  una grabación de una persona.
- **CLS:** medida de cuánto se mueven inesperadamente los elementos de una
  página al cargar o cambiar de estado.
