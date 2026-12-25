# Pulso Barbería

Página de una barbería ficticia. Una máquina de corte dibujada en Three.js se desarma al bajar por la sección «El oficio». La calculadora suma semanas a la fecha del último corte; no consulta disponibilidad ni toma reservas.

Abrí [`index.html`](index.html) en el navegador o serví esta carpeta con un servidor estático local:

```sh
python3 -m http.server --bind 127.0.0.1 --directory demos/pulso-barberia 8000
```

Entrá en `http://127.0.0.1:8000/`. No hace falta instalar dependencias. Con WebGL desactivado o con preferencia por movimiento reducido, la página mantiene la ilustración fija y la calculadora.

Las tres imágenes de la máquina ([portada](hero.png), [despiece](despiece.png) y [cierre](close.png)) corresponden al modelo que define `clipper.js`. Las [capturas de escritorio](shots/hero-d.jpg) y [móvil](shots/hero-m.jpg) se hicieron sobre esta demo, no sobre un video ni sobre el sitio de referencia. El tamaño de móvil se comprobó en un navegador de escritorio, no en un teléfono real.

Licencias incluidas: [Three.js, MIT](THREE-LICENSE.txt), [Barlow, OFL](BARLOW-OFL.txt) y [Space Grotesk, OFL](SPACE-OFL.txt). La [guía de páginas cinematográficas](../../skills/cinematic-landing/SKILL.md) explica el flujo de trabajo.
