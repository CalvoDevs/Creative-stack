import {Img, Line, Node, makeScene2D} from '@motion-canvas/2d';
import {createSignal, usePlayback} from '@motion-canvas/core';
import {frameCount, width, height} from './formato.mjs';
import {separar} from './recortes';
import fuente from './explosion-pop.jpg';
import titulo from './titulo.svg';

const factor = width / 2000;
const centro = (x: number, y: number): [number, number] => [x * factor - width / 2, y * factor - height / 2];
type Punto = [number, number];
type Rayo = {puntos: Punto[]; color: string; giro: number};
const rayos: Rayo[] = [
  {puntos: [[1160, 394], [966, 200], [988, 239]], color: '#ed4a85', giro: 5},
  {puntos: [[1320, 418], [1281, 35], [1298, 98]], color: '#f28c3a', giro: -4},
  {puntos: [[1470, 405], [1635, 83], [1621, 159]], color: '#f4df49', giro: 6},
  {puntos: [[1505, 438], [1942, 150], [1865, 228]], color: '#5abac0', giro: -6},
  {puntos: [[1532, 510], [1958, 458], [1896, 482]], color: '#f28c3a', giro: 6},
  {puntos: [[1496, 570], [1969, 632], [1913, 652]], color: '#ec4a86', giro: -7},
  {puntos: [[1507, 614], [1856, 1029], [1774, 953]], color: '#55b7bb', giro: 4},
];

function impulso(frame: number, inicio: number, poses: readonly number[]) {
  return poses[frame - inicio] ?? 0;
}

export default makeScene2D(function* (view) {
  const playback = usePlayback();
  const frame = createSignal(0);
  const foto = new Image();
  foto.src = fuente;
  yield foto.decode();
  const capas = separar(foto);
  const fotos: Img[] = [];
  function imagen(src: string, x: number, y: number, w: number, h: number) {
    const nodo = new Img({src, position: centro(x + w / 2, y + h / 2), width: w * factor, height: h * factor});
    fotos.push(nodo);
    view.add(nodo);
    return nodo;
  }
  const pulso = () => impulso(frame(), 4, [.12, .52, 1, .7, .23, -.11, -.28, -.11, .10, .12])
    + impulso(frame(), 19, [.16, .54, .76, .47, .18, -.12, -.19, -.07, .08]);
  const respiracion = () => Math.sin(frame() / (frameCount - 1) * Math.PI * 4);
  imagen(capas.fondo, 0, 0, 2000, 1125);
  for (const {puntos, color, giro} of rayos) {
    const centroRayo = puntos[0];
    view.add(new Node({
      position: centro(...centroRayo), rotation: () => giro * pulso(),
      opacity: () => .55 * Math.max(0, pulso()),
      children: [new Line({closed: true, fill: color, points: puntos.map(([x, y]) => [
        (x - centroRayo[0]) * factor, (y - centroRayo[1]) * factor,
      ])})],
    }));
  }
  imagen(capas.cabeza, 0, 0, 2000, 1125);
  const nube = imagen(capas.nube, 901, 180, 924, 605);
  nube.scale(() => [1 + .044 * Math.max(0, pulso()), 1 + .046 * Math.max(0, pulso())]);
  nube.y(() => centro(1363, 482.5 - 7 * Math.max(0, pulso()))[1]);
  nube.opacity(() => Math.min(1, 2.5 * Math.abs(pulso())));

  capas.piezas.forEach(({caja: [x, y, w, h], salida: [dx, dy, giro], src}, i) => {
    const objeto = imagen(src, x, y, w, h);
    const salto = () => impulso(frame(), 4 + i % 4, [.06, .26, .66, 1, .82, .51, .1, -.16, -.22, -.1, .09, .08])
      + impulso(frame(), 19 + (6 - i) % 4, [.06, .22, .55, .71, .52, .27, .04, -.16, -.15, -.04]);
    const fase = i * .89;
    const balanceo = (offset: number) => {
      const f = frame() / (frameCount - 1);
      return Math.sin(Math.PI * f) * Math.sin(f * Math.PI * 6 + fase + offset);
    };
    objeto.position(() => centro(x + w / 2 + dx * salto() + 7 * balanceo(0), y + h / 2 + dy * salto() + 9 * balanceo(1.1)));
    objeto.rotation(() => giro * salto() + 2.1 * balanceo(0));
  });

  const letras = imagen(titulo, 52, 267, 815, 528);
  const golpe = () => impulso(frame(), 5, [-.16, 1, -.47, .13, -.12])
    + impulso(frame(), 20, [-.16, .68, -.36, .08]);
  letras.position(() => centro(459.5 - 9 * golpe(), 531 + 5 * golpe()));
  letras.rotation(() => 1.25 * golpe() + .19 * respiracion());

  yield Promise.all(fotos.map(capa => capa.toPromise()));
  while (playback.frame < frameCount) {
    frame(playback.frame);
    yield;
  }
});
