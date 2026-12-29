# Banco de interfaces

**Seis recursos gratuitos para probar en local antes de sumarlos a un proyecto.**

[Instalación](#instalación) · [Recetas](#recetas) · [Verificación](#verificación) · [Licencia](#licencia)

![Tarjetas de llamada, gráfico de recortes y plano con dos marcas](../../assets/capturas/banco-ui.webp)

*Captura del build local en Chrome a 1440 px, con los datos de prueba incluidos.*

La app muestra los estados de una llamada, un gráfico de seis días y un plano con dos marcas que podés mover y exportar. Los datos son de prueba. La presentación HTML se abre aparte, incluso sin conexión.

## Instalación

Desde `demos/ui-kit`, con Node `26.15.1` y npm `11.21.3` (versiones probadas):

```sh
bash test/with-heavy.sh npm ci --ignore-scripts --no-audit --no-fund
npm run dev -- --host 127.0.0.1
```

Abrí `http://127.0.0.1:5173/`. Deberías ver tres tarjetas de llamada y un botón **Reintentar** en la que falló. **Ver presentación** abre el mismo archivo que podés abrir con doble clic en `public/deck.html`.

La app usa Vite `8.4.6`, React y React DOM `19.3.1`, Tailwind y su plugin de Vite `4.3.5`, y TypeScript `7.1.2`. El [lockfile](package-lock.json) fija las dependencias transitivas. No se instala nada global ni se necesita una cuenta.

## Recetas

Para adoptar las rutas de shadcn, partí de un proyecto con React, Tailwind y un `components.json` configurado. El [de este banco](components.json) apunta a `src/` mediante `@/`; usalo como referencia si tu proyecto tiene otra estructura. La copia local es la opción reproducible: las URL del registro pueden cambiar aun con la CLI fijada.

### affectUI: tarjeta de llamada

Usala cuando alguien necesite ver qué hizo una herramienta y pueda reintentar desde la interfaz. El registro gratuito responde HTTP 200 sin clave y no declara dependencias adicionales.

```sh
npx --yes --ignore-scripts shadcn@4.24.1 view https://www.affectui.com/r/tool-call-card.json
npx --yes --ignore-scripts shadcn@4.24.1 add https://www.affectui.com/r/tool-call-card.json --path src/components
```

Para traer la versión exacta, copiá [la tarjeta del banco](src/components/tool-call-card.tsx) y el [aviso MIT](public/licenses/affectUI-MIT.txt). El original del registro coincide byte por byte con [`components/tool-call-card.tsx` en `a4e167e`](https://github.com/flohoeller/affectui/blob/a4e167e722a339204e4df293816d6df5c47effdc/components/tool-call-card.tsx), SHA-256 `6bb552abe963f414e0cba767f5623bc4ac81b0272b8f6b6fafa6197ec4743385`. La copia local traduce los textos que usa la demo; su propio hash está en [`SOURCES.sha256`](SOURCES.sha256).

Adaptá el montaje de [`src/proofs.tsx`](src/proofs.tsx): dale a `args` solo los campos permitidos por tu app, pasalos por `safeToolArgs` antes de renderizar y conectá `onRetry` al código que vuelve a ejecutar la operación. El filtro reconoce nombres de credenciales comunes en objetos y arreglos JSON; no detecta una clave pegada dentro de texto libre bajo un campo permitido. No le pases credenciales, respuestas ni errores crudos del backend. En la demo, abrí la tarjeta, copiá los argumentos y buscá `[oculto]`; al reintentar, el contador sube una vez y la tarjeta pasa a completada.

### EvilCharts: serie lineal en Recharts

Usalo para una serie ordenada por fecha. La [instalación de EvilCharts](https://evilcharts.com/docs/recharts/installation) indica traer solo el componente elegido. El ítem `recharts-line-chart` trae sus seis auxiliares; no hace falta instalar otros gráficos ni el tema del sitio.

```sh
npm install --save-exact --ignore-scripts recharts@3.11.3 react-is@19.3.1 motion@15.0.3 clsx@2.1.1 tailwind-merge@3.7.3
npx --yes --ignore-scripts shadcn@4.24.1 view @evilcharts/recharts-line-chart
npx --yes --ignore-scripts shadcn@4.24.1 add @evilcharts/recharts-line-chart
```

Para fijar la fuente, copiá [`src/components/evilcharts/`](src/components/evilcharts/), [`src/lib/utils.ts`](src/lib/utils.ts) si no tenés `cn`, y el [aviso MIT](public/licenses/EvilCharts-MIT.txt). El [JSON inspeccionado](https://evilcharts.com/r/recharts-line-chart.json) tiene SHA-256 `ad4a8203f6f05e476ccc221c10a2d75887fcf7dd68f9b84f4d9134ec760d3309`; [`SOURCES.sha256`](SOURCES.sha256) fija los siete archivos que generó shadcn. `motion` es una dependencia del componente, pero la demo pasa `animationType="none"`. Verificá que se lean los ejes sin pasar el mouse y que **Ver valores de la serie** abra la tabla con los seis valores.

### Konva: anotar sobre un plano

Usalo cuando necesites arrastrar marcas sobre una imagen o un plano y exportar la composición. Para un formulario de texto alcanza con HTML. Konva y react-konva tienen licencia MIT.

```sh
npm install --save-exact --ignore-scripts konva@10.14.0 react-konva@19.3.2
```

Tomá como ejemplo [`src/annotation.tsx`](src/annotation.tsx). Seleccioná **Marca B** con Tab y Enter. Flecha izquierda y Mayús + flecha arriba la llevan de `226, 126` a `222, 110`. El arrastre comparte los mismos límites. **Descargar PNG** también funciona con Enter; la exportación del plano es de 720 × 448 px. El ejemplo no guarda cambios al recargar.

### Lucide: iconos por nombre

Usalo para acciones conocidas, como descargar o abrir una presentación. Los iconos acompañan un texto; los decorativos llevan `aria-hidden="true"`.

```sh
npm install --save-exact --ignore-scripts lucide-react@1.96.0
```

Importá solo lo que usás, por ejemplo `import { Download } from 'lucide-react'`. Conservá [el aviso ISC y el aviso MIT de Feather](public/licenses/Lucide-ISC-MIT.txt). Verificá que se vea el icono junto a **Descargar PNG** y que el nombre accesible del botón siga siendo el texto.

### Fontshare: Archivo alojada en el proyecto

Usala cuando quieras servir la tipografía con la app y evitar pedidos a una CDN. En el [catálogo oficial](https://api.fontshare.com/v2/fonts), Archivo `2.001` figura con `license_type: sil_ofl`. [Fontshare publica los términos de la OFL](https://www.fontshare.com/licenses/sil_ofl). Se puede redistribuir el WOFF2 junto con su licencia y aviso de autoría, sin vender la fuente por separado.

```sh
work=$(mktemp -d -p /var/tmp archivo.XXXXXX)
curl -fsSL https://api.fontshare.com/v2/fonts/download/archivo -o "$work/archivo.zip"
unzip -p "$work/archivo.zip" Archivo_Complete/Fonts/WEB/fonts/Archivo-Bold.woff2 > "$work/Archivo-Bold.woff2"
unzip -p "$work/archivo.zip" Archivo_Complete/License/OFL.txt > "$work/Archivo-OFL.txt"
printf '%s  %s\n' 046ac8cc570ac3d420dc04ed241a7b5cb80683baac6609f6729d20b4495c4e66 "$work/Archivo-Bold.woff2" | sha256sum -c -
```

Copiá ambos archivos solo si coincide el hash. En este banco están en [`public/fonts`](public/fonts/) y [`public/licenses`](public/licenses/); [`src/styles.css`](src/styles.css) carga el peso 700, sin modificación. Revisá que la red muestre un WOFF2 del mismo origen y que los títulos estén en Archivo. Para una familia `itf_ffl`, cada cliente debe descargar su propia copia en Fontshare: no redistribuyas ese archivo ni lo subas al repo. Consultá los [términos de ITF FFL](https://www.fontshare.com/licenses/itf_ffl).

### Frontend Slides: presentación HTML

Usala para una presentación que se pueda abrir como archivo y enviar en PDF. El [repositorio de Zara Zhang en `9906a34d640d2111f724544cbc50f7f130569ae1`](https://github.com/zarazhangrui/frontend-slides/tree/9906a34d640d2111f724544cbc50f7f130569ae1) sirvió de referencia para el escenario 16:9 y el HTML autocontenido. La demo usa CSS y JS propios; conservamos [el aviso MIT de la referencia](public/licenses/Frontend-Slides-MIT.txt). No instales la skill.

```sh
cp public/deck.html /ruta/a/tu/proyecto/deck.html
```

Abrilo en el navegador. Navegá con ←/→, Page Up/Page Down, Home/End o los botones. En el diálogo de **Imprimir PDF**, elegí **Guardar como PDF** y comprobá que salgan cinco páginas. La presentación usa fuentes del sistema y no pide archivos externos.

## Verificación

```sh
node --test test/behavior.test.mjs test/portability.test.mjs
npm run typecheck
sha256sum -c SOURCES.sha256
bash test/with-heavy.sh npm run build
bash test/with-heavy.sh node test/browser.mjs
```

`CREATIVE_STACK_HEAVY_LOCK` permite cambiar el lock compartido (por defecto
`/var/tmp/recursos-x-heavy.lock`); el envoltorio comprueba 2500 MB disponibles.
El último comando usa Chrome local en modo headless y un perfil temporal. Requiere `pdfinfo` y `pdftotext`; si Chrome no está en `/usr/bin/google-chrome`, indicá su ruta con `CHROME_PATH`. El script comprueba el ancho, el teclado y la preferencia de movimiento reducido; imprime las rutas del PNG, el PDF y las capturas. El build puede advertir sobre `use client` de los componentes de origen y el tamaño del JS; esta prueba no usa React Server Components.

## Licencia

- [affectUI](public/licenses/affectUI-MIT.txt), [EvilCharts](public/licenses/EvilCharts-MIT.txt), [Recharts](public/licenses/Recharts-MIT.txt), [Motion](public/licenses/Motion-MIT.txt), [Konva](public/licenses/Konva-MIT.txt), [react-konva](public/licenses/React-Konva-MIT.txt) y [Frontend Slides](public/licenses/Frontend-Slides-MIT.txt): MIT.
- [Lucide](public/licenses/Lucide-ISC-MIT.txt): ISC; MIT para los iconos derivados de Feather.
- [Archivo](public/licenses/Archivo-OFL.txt): SIL Open Font License 1.1.

Para retirar el banco, guardá los PNG o PDF que quieras conservar y quitá
`node_modules/`, `dist/` y el scratch que imprimió el envoltorio. No hay
instalación ni ajuste global que revertir. No se incluyen esos resultados.
