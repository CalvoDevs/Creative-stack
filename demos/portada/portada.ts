import {Circle, Gradient, Img, Line, Node, Rect, Txt, makeScene2D} from '@motion-canvas/2d';
import {createSignal, usePlayback} from '@motion-canvas/core';
import {fps, frameCount, width, height} from './formato.mjs';
import foto from './foto.jpg';

const tinta = '#102c2e';
const crema = '#fff4dc';
const terracota = '#e6a07f';
type Punto = [number, number];
const centro = ([x, y]: Punto): Punto => [x - width / 2, y - height / 2];
const rotulos: {texto: string; desde: number; pose: Punto; guia: Punto[]}[] = [
  {texto: 'Video', desde: 1.25, pose: [132, 335], guia: [[255, 342], [267, 342], [311, 408]]},
  {texto: 'Edición', desde: 1.95, pose: [346, 913], guia: [[513, 919], [538, 919], [602, 855]]},
  {texto: '3D', desde: 2.65, pose: [755, 361], guia: [[818, 368], [853, 368], [895, 399]]},
  {texto: 'Imagen y web', desde: 3.35, pose: [1192, 432], guia: [[1254, 455], [1254, 473], [1315, 531]]},
];

export default makeScene2D(function* (view) {
  const playback = usePlayback();
  const frame = createSignal(0);
  const suave = (inicio: number, fin: number) => {
    const t = Math.max(0, Math.min(1, (frame() / fps - inicio) / (fin - inicio)));
    return t * t * (3 - 2 * t);
  };
  const luz = () => suave(0.24, 1.46) * (1 - suave(5.64, 6.94));
  const foco = () => suave(0.24, 0.74) * (1 - suave(5.94, 6.94));

  const imagen = new Img({src: foto, width, height});
  view.add(imagen);
  view.add(new Rect({width, height, fill: '#0b1d22', opacity: () => 0.52 - 0.47 * luz()}));

  // El aro se enciende antes que la luz sobre la mesa, sin dibujar un haz sobre la foto.
  const halo = (pose: Punto, radio: number, aspecto: number, giro: number, opacidad: () => number) => new Circle({
    position: centro(pose), size: radio * 2, scaleY: aspecto, rotation: giro,
    composite: true, compositeOperation: 'screen', opacity: opacidad,
    fill: new Gradient({type: 'radial', from: [0, 0], to: [0, 0], toRadius: radio, stops: [
      {offset: 0, color: '#ffd094'}, {offset: 0.38, color: '#e8a8598c'}, {offset: 1, color: '#dd934400'},
    ]}),
  });
  view.add(halo([1521, 252], 115, 0.27, 18, () => 0.68 * foco()));
  view.add(halo([1290, 505], 616, 0.54, -25, () => 0.31 * luz()));

  view.add(new Rect({width, height, fill: new Gradient({
    from: centro([0, 0]), to: centro([0, 346]), stops: [
      {offset: 0, color: '#10292bd2'}, {offset: 0.49, color: '#10292b83'},
      {offset: 0.82, color: '#10292b30'}, {offset: 1, color: '#10292b00'},
    ],
  })}));
  view.add(new Rect({position: centro([147, 105]), width: 62, height: 4, fill: terracota}));
  view.add(new Txt({
    text: 'Creative-stack', position: centro([112, 182]), offsetX: -1,
    fontFamily: 'DejaVu Serif', fontSize: 116, fill: crema,
  }));

  for (const {texto, desde, pose, guia} of rotulos) {
    const entra = () => suave(desde, desde + 0.45);
    const sale = () => 1 - suave(5.48, 6.04);
    view.add(new Node({opacity: () => entra() * sale(), children: [
      new Line({points: guia.map(centro), stroke: tinta, lineWidth: 3, lineCap: 'round', lineJoin: 'round',
        end: () => suave(desde + 0.09, desde + 0.54)}),
      new Circle({position: centro(guia[guia.length - 1]), size: 9, fill: tinta, stroke: crema, lineWidth: 2,
        opacity: () => suave(desde + 0.36, desde + 0.54)}),
      new Txt({text: texto, position: centro(pose), offsetX: -1, fontFamily: 'DejaVu Sans', fontWeight: 700,
        fontSize: 39, fill: tinta, stroke: '#fff4dcc7', strokeFirst: true, lineWidth: 2.5, lineJoin: 'round'}),
    ]}));
  }

  yield imagen.toPromise();
  while (playback.frame < frameCount) {
    frame(playback.frame);
    yield;
  }
});
