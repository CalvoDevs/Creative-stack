# flow-images

Servidor MCP no oficial para Google Flow, por stdio. Está adaptado de [GTAI-1/flow-mcp](https://github.com/GTAI-1/flow-mcp/tree/58487db53ee293a149576dde4392dfa746d59a00) y conserva la [licencia ISC](LICENSE). Solo genera una imagen por petición explícita y exige que Flow muestre una sola cotización de `0 credits`. Cero créditos no significa cuota ilimitada. El servidor no reintenta ni modifica la configuración de Agent.

Automatizar Flow puede entrar en conflicto con los términos de Google y poner en riesgo tu cuenta. Usa una cuenta secundaria si decides continuar; no cambies de cuenta para saltarte cuotas. Tú inicias sesión y completas las verificaciones a mano.

## Requisitos e instalación

Necesitas Linux, Node.js 22 o posterior, Google Chrome o Chromium, `ss` (iproute2) y `flock` (util-linux). Para abrir Chrome necesitas un escritorio gráfico. Desde el directorio de la herramienta, con al menos 2500 MiB disponibles (`free -m`):

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run build
```

## Configuración e inicio de sesión

- `FLOW_IMAGES_PROJECT` (obligatoria para el servidor): UUID de tu proyecto, tomado de `https://flow.google.com/project/<UUID>`. No compartas ese valor en el repositorio.
- `FLOW_IMAGES_OUTPUT` (opcional): ruta absoluta de salida. El valor predeterminado es `~/flow-images`, donde `~` representa tu directorio personal. Si configuras otra ruta, usa el valor expandido, sin enlaces simbólicos ni directorios que permitan escritura ajena. La salida y su directorio padre deben pertenecer al usuario del MCP y estar en el mismo sistema de archivos, fuera de `/tmp`.
- `FLOW_IMAGES_CHROME` (opcional): ruta absoluta del binario de Google Chrome o Chromium. El valor predeterminado es `/opt/google/chrome/chrome`. La ruta puede ser un enlace simbólico. Para los lanzadores de paquetes que resuelven a `/opt/google/chrome/google-chrome` o `/usr/bin/chromium`, se usa el binario de la instalación (`/opt/google/chrome/chrome` o `/usr/lib/chromium/chromium`). Si usas otra instalación, indica su binario, no un script lanzador. Usa la misma ruta para `npm run login` y el servidor.

Reserva `127.0.0.1:9333` para este Chrome y usa un solo proceso MCP. El perfil `~/.flow-images/chrome-profile` está separado de tu perfil habitual.

1. Desde una terminal del escritorio y en el directorio de la herramienta, ejecuta `npm run login`.
2. Inicia sesión en la ventana dedicada con tu cuenta secundaria. Completa la verificación tú mismo y no actives la sincronización de Chrome.
3. Abre un solo proyecto en una pestaña. Deja visible la cuadrícula en inglés, con el compositor directo clásico, Agent apagado y las opciones `Image` y `x1`. Selecciona Nano Banana 3, Nano Banana 2.1 o Nano Banana 2 Lite. Con otro modelo, el servidor rechaza la petición sin enviarla a Flow. No adjuntes archivos ni uses esa pestaña mientras haya una petición activa.
4. Configura tu cliente MCP por stdio: ejecutable `node`, argumento `/ruta/a/flow-images/dist/index.js` y las variables de arriba en el entorno del proceso. El MCP no abre Chrome ni navega por su cuenta.

Después de la configuración inicial, abre Chrome solo cuando necesites una imagen. `npm run login` abre la página inicial de Flow en inglés; abre el proyecto configurado en esa misma pestaña. El puerto CDP local no tiene autenticación: mientras Chrome esté abierto, cualquier proceso local puede usarlo. No reenvíes el puerto. Al terminar el pedido y cualquier recuperación, cierra solo la ventana dedicada con su botón de cierre, sin detener otros procesos de Chrome. Salir de la terminal no cierra esa ventana.

`npm run login` usa `--password-store=basic` para que Chrome no espere a que se desbloquee el llavero de GNOME. Las cookies de este perfil se guardan sin el cifrado del llavero; la protección local es el directorio del perfil con permisos `0700`. Si la ventana no responde, ciérrala y vuelve a ejecutar `npm run login` desde el escritorio.

## Uso

- `flow_status`: comprueba el proyecto y la ruta local o informa de un envío incierto (`uncertain`). Si comprueba la página, puede esperar hasta 10 segundos a que desaparezca un aviso.
- `flow_generate { "prompt": "…" }`: envía una imagen y devuelve `job_id`. No espera a que desaparezcan los avisos: si detecta uno, detiene el envío. Repetir un prompt ya enviado exige `new_image: true` y aprobación del usuario. Este argumento no desbloquea un envío incierto.
- `flow_wait { "job_id": "…" }`: consulta el último trabajo. Mientras se espera el resultado o se guarda el original, el servidor puede esperar hasta 10 segundos a que desaparezca un aviso. Si está `pending`, vuelve a consultar solo esta herramienta. Si está `saved`, devuelve la ruta del original. Si está `uncertain`, inspecciona el proyecto antes de llamar a `flow_wait` con ese ID y `resolve: true`. Resolver no genera ni borra nada. Si la imagen existe pero no se guardó, descarga ese original manualmente.

El ID y las huellas de prompts ya enviados sobreviven a reinicios en `~/.flow-images/state.json` (modo `0600`, sin texto del prompt). A partir de 4096 prompts distintos, el servidor deja de aceptar prompts nuevos hasta que el operador revise el historial. No borres el archivo para salir de un estado incierto.

## Límites de comprobación

Antes de abrir Chrome o consultar su puerto, el conector comprueba que el archivo sea un ejecutable ELF con cadenas propias del navegador de escritorio. No ejecuta el archivo para identificarlo. Esta comprobación no verifica la firma ni el origen del binario y puede rechazar compilaciones que no conserven esas cadenas.

El servidor no pulsa hasta que el documento principal recibe un movimiento real del puntero sobre el botón de inicio. Comprueba la cotización, el compositor y los avisos al pulsar, al soltar (`pointerup` y `mouseup`) y al recibir el clic. Si rechaza la pulsación, intenta apartar el puntero antes de soltarlo; si no puede apartarlo, intenta soltarlo de todos modos. No fuerza ni reintenta el clic. Si detecta un aviso antes de enviar la pulsación al navegador, rechaza la solicitud sin dejar un trabajo nuevo. Una vez enviada la pulsación, Flow ya pudo recibirla. Cualquier rechazo o falta de confirmación, incluso por un aviso al soltar o al comprobar el clic, conserva el trabajo como `uncertain` y bloquea nuevos envíos aunque se reinicie el servidor. Si lo detuvo un aviso, el servidor devuelve su texto sin URLs y no afirma que no se generó nada.

Los escuchadores de `window` registrados antes que el del servidor todavía pueden ver los eventos. Si aparece un iframe entre la confirmación del movimiento y la pulsación, puede recibir el clic, iniciar un arrastre o seleccionar texto. Ese envío queda como `uncertain`. Si falla la retirada del escuchador del servidor, puede quedar registrado hasta la siguiente pulsación sin bloquearla. Flow aún puede recalcular el coste al procesar el evento o en el servidor: la cotización visible no garantiza la facturación. Flow aceptó el gesto en un envío supervisado; no se comparó el saldo antes y después.

En el menú de la imagen, el servidor elige `Download` y luego `2K Original size (2K)` o uno de los nombres anteriores de `Original`. No elige `Upscaled` ni `Upgrade`. Una descarga directa debe tener una cadena observada que permanezca en `https://flow.google.com`. Para una descarga `blob:` del mismo origen, Chrome debe haber observado, desde que se habilitó la descarga, un solo GET con respuesta 200 a `https://flow-content.google/image/<id de esa imagen>`, sin credenciales en la URL ni redirecciones a otro origen. Si falta esa petición, hay más de una que coincide o no se puede leer su respuesta, no guarda el archivo. Si la descarga es `blob:`, al terminar compara el cuerpo de la respuesta con los bytes que se guardarían. Justo antes de escribir, comprueba la página y vuelve a verificar el origen. Si durante la lectura aparece un aviso que no desaparece, no guarda el archivo. El servidor no intercepta el tráfico; puede observar una petición externa cuando ya se ha iniciado. Los errores indican si falló el menú, la descarga o la comprobación del origen, sin mostrar la consulta firmada. Si la descarga falla con el menú que abrió aún visible, el servidor intenta cerrarlo durante menos de un segundo y conserva el error original. Solo pulsa el fondo del menú si hay exactamente uno y, en la misma comprobación, la página sigue en el proyecto y no hay CAPTCHA, diálogo ni avisos en el DOM, aunque estén ocultos. No espera a que desaparezcan los avisos ni usa el teclado.

El MCP se conecta sin cambiar los ajustes predeterminados de Chrome. Durante `Download` escucha en su propia sesión CDP y solo acepta una descarga del documento principal. Chrome escribe el temporal con el GUID de la descarga en un directorio privado (`0700`) junto al directorio de salida. Una cancelación, un tiempo de espera agotado o un tamaño superior a 32 MiB impiden guardar el original. El MCP elimina el directorio temporal y restaura el comportamiento predeterminado de descargas al terminar. Solo escribe el archivo final en el destino, sin sobrescribir archivos previos.

El servidor se detiene de inmediato ante un CAPTCHA, un diálogo nativo, una solicitud de iniciar sesión, una salida del proyecto o un aviso de verificación o de cuota. Busca avisos en el documento y en todas sus raíces de sombra abiertas, incluidas las anidadas; no puede leer las raíces cerradas. Los avisos bloquean aunque estén ocultos, no tengan texto o solo tengan contenido generado por CSS. Solo la consulta de estado, la espera del resultado y el guardado esperan hasta 10 segundos a que desaparezcan. Ese límite rige las comprobaciones repetidas de avisos; no limita cuánto tarda en responder Chrome si se cuelga. Si un aviso permanece, la respuesta muestra su texto sin URLs o indica que no tiene texto. Una barra de descarga que siga presente rechaza una nueva solicitud de inmediato, como cualquier otro aviso; espera a que desaparezca antes de volver a pedir la imagen. La única excepción es un solo anunciador CDK en el documento principal, sin texto, elementos hijos ni contenido `::before` o `::after`, que no sea ni esté dentro de una alerta o un diálogo.

## Pruebas

`npm test` usa páginas locales y un perfil temporal, sin abrir Flow. El conector rechaza directorios de pruebas o de salida bajo `/tmp` o bajo directorios que permitan escritura al grupo o a otros usuarios. La excepción para un ancestro temporal del sistema con *sticky bit*, como `/var/tmp`, permite usar un subdirectorio privado. Crea uno con permisos `0700` y usa esa ruta como `TMPDIR`, aunque el repositorio esté bajo un directorio con permisos `0775`. Después de instalar y compilar, ejecuta desde el directorio de la herramienta:

```sh
free -m  # Continúa solo si hay al menos 2500 MiB disponibles.
pruebas_tmp=$(mktemp -d -p /var/tmp) && TMPDIR="$pruebas_tmp" npm test
```

Si el navegador está en otra ruta, exporta `FLOW_IMAGES_CHROME` con la ruta a su binario antes de ejecutar la suite. Elimina el directorio temporal cuando terminen las pruebas.

La descarga automática de imágenes existentes ya funcionó en Flow y se comprobó que los archivos coincidían byte a byte con las respuestas originales. No se generó otra imagen para esa comprobación.

### Comprobar la descarga de una imagen existente

Importa `chromeAccess` de `dist/chrome.js`, `FLOW_ORIGIN`, `watchProject`, `receiveOriginal` y `validateOriginalSource` de `dist/flow.js`, y `saveOriginal` de `dist/files.js`. Con `outputDir` ya creado, el UUID `project` y un `Set` llamado `otherMediaIds` con los IDs de las demás imágenes visibles (vacío si solo hay una), usa estas llamadas en orden. `id` es un UUID nuevo para el nombre del archivo local:

```js
const chrome = chromeAccess(outputDir);
let watch, receiver, requests;
try {
  const page = await chrome.getPage();
  watch = watchProject(page, FLOW_ORIGIN, project);
  const guard = waitUntil => watch.guard(waitUntil);
  const { download, mediaId } = await receiveOriginal(page, guard, otherMediaIds, async () => {
    receiver = await chrome.armDownload(page);
    requests = watch.download();
    return receiver;
  }, () => {});
  const validate = bytes => validateOriginalSource(download, requests, mediaId, FLOW_ORIGIN, undefined, bytes);
  validate();
  await saveOriginal(download, outputDir, id, validate, async () => {
    await guard();
    validate();
  });
} finally {
  try { await receiver?.close(); }
  finally { watch?.close(); await chrome.close(); }
}
```

## Actualización y reversión

Revisa los cambios desde el SHA fijado y las dependencias antes de actualizar. Repite `npm ci --ignore-scripts --no-audit --no-fund`, `npm run build` y `npm test` (comprueba la memoria antes de la compilación y de las pruebas de Chrome). Conserva la revisión local anterior para poder reinstalarla con su lockfile.

Deshabilita solo `flow-images` en el cliente, detén el servidor y cierra su Chrome. Si abandonas el piloto, cierra la sesión o revoca ese dispositivo desde Google; conserva los originales que necesites antes de retirar el perfil dedicado. Esto no elimina nada de los proyectos de Flow ni afecta al perfil de Playwright MCP.
