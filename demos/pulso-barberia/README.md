# Pulso Barbería

Pulso es una página para una barbería ficticia. En «El oficio», una máquina
de corte dibujada en Three.js se desarma mientras bajás por la página. En
«Entre cortes» podés calcular cuándo te tocaría volver según tu último corte
y el intervalo que elegís. La calculadora no toma reservas ni consulta la
agenda de un negocio.

## Abrir la demo y calcular una fecha

Abrí `index.html` en tu navegador desde una copia local. Si tu navegador
prefiere servir los archivos, corré desde la raíz del repositorio:

```sh
python3 -m http.server --bind 127.0.0.1 --directory demos/pulso-barberia 8000
```

Entrá en <http://127.0.0.1:8000/>. No hace falta instalar dependencias ni
conectar cuentas. Elegí el 15 de febrero de 2024 y dos semanas; la salida
esperada es **29 de febrero de 2024**, con una nota de que no es una reserva.
Si cambiás la fecha, la salida se limpia. El formulario pide una fecha válida
hasta hoy y un número entero de 1 a 52 semanas.

## Qué muestran las capturas

[![Máquina violeta junto a Cada línea cuenta y al botón para calcular el próximo corte.][escritorio]][escritorio]

*Captura de la portada de Pulso en un navegador de escritorio.*

Compará la [portada a 390 px][movil] con la de escritorio: la máquina queda
arriba del texto en la versión angosta. La [captura del calendario][agenda]
conserva los valores de la prueba y el resultado. El ancho de móvil se probó
en un navegador de escritorio, no en un teléfono real.

Las imágenes de [portada](hero.png), [despiece](despiece.png) y
[cierre](close.png) corresponden al modelo de `clipper.js`. Con WebGL desactivado
o preferencia por movimiento reducido, la demo usa imágenes fijas y mantiene
la calculadora. Separá esas dos comprobaciones si adaptás el ejemplo:
primero probá la acción del visitante; después comprobá que el despiece se
entienda con y sin movimiento.

## Código y créditos

`clipper.js` define las piezas, `motion.js` las anima y `calendar.js` calcula
la fecha en el propio navegador. La
[guía cinematográfica](../../skills/cinematic-landing/SKILL.md) explica qué
pedirle al movimiento y qué comprobar antes de entregar una página así.

Licencias incluidas: [Three.js, MIT](THREE-LICENSE.txt),
[Barlow, OFL](BARLOW-OFL.txt) y [Space Grotesk, OFL](SPACE-OFL.txt).

[escritorio]: shots/hero-d.jpg
[movil]: shots/hero-m.jpg
[agenda]: shots/agenda-m.jpg
