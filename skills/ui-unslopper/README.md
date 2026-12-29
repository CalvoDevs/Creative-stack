# UI Unslopper

Audita una URL HTTP(S) autorizada, sin editar el sitio ni iniciar sesión.
Devuelve capturas, medidas de la interfaz, comprobaciones de axe-core y
muestras de navegación por teclado. La persona o el asistente que revise
las capturas redacta el informe con la [rúbrica](references/rubric.md).

## Preparación

Necesitás Linux, Node.js 22+ y Chrome instalado. Desde la raíz del clon:

```sh
cd skills/ui-unslopper
npm ci --ignore-scripts
node scripts/collect.mjs --help
```

Con `CHROME_PATH` podés indicar otro ejecutable de Chrome. La herramienta usa
un perfil temporal; no abras un perfil con sesión iniciada. Corré un trabajo
por vez y guardá las capturas fuera del repositorio:

```sh
free -m  # Continuá con al menos 2500 MiB disponibles.
export TMPDIR="$(mktemp -d -p /var/tmp)"
node scripts/collect.mjs https://example.org --viewport both --theme light
```

Usá tu URL autorizada en lugar de `example.org`. Leé primero `summary.json`
junto a `evidence.json`. Para evaluar composición y legibilidad, abrí las
capturas; el DOM y axe-core no bastan. Si el asistente redacta `report.json`,
comprobá su forma con `node scripts/validate-report.mjs RUTA/report.json`.

## Pruebas y reversión

Desde este directorio, con `TMPDIR` y las dependencias preparadas:

```sh
free -m  # Continuá con al menos 2500 MiB disponibles.
node --test test/cli.test.mjs
```

La suite usa páginas locales con defectos conocidos. No prueba todos los
lectores de pantalla ni certifica WCAG. Para desactivar la skill, quitá su
enlace del asistente; para limpiar la prueba, retirá solo la carpeta temporal
y, si no vas a usarla otra vez, el `node_modules` de esta skill.
