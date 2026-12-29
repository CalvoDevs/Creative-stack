import {Circle, Node, Rect, Txt, makeScene2D} from '@motion-canvas/2d';
import {createComputed, createSignal, usePlayback} from '@motion-canvas/core';
import scenes from './scenes.json';
import {blendPose, ease, poseAt} from './pose.mjs';
import {stickman} from './stickman';

export const fps = 30;
export const width = 1080;
export const height = 1920;
export const paper = '#f9f4e7';
const ink = '#17392d';
const soft = '#41604e';

type Cue = {start: number; end: number; lines: string[]};
type Timeline = {bounds: number[]; cues: Cue[]};
let total = 0;
export const rough: Timeline = {
  bounds: [0, ...scenes.map(scene => total += Math.round(fps * scene.estimate))], cues: [],
};

export const timeline = () => window.stickmanTiming ?? rough;

declare global {
  interface Window {stickmanTiming?: Timeline}
}

const text = (content: string | (() => string), x: number, y: number, size: number,
  {fill = ink, weight = 700, anchor = 0} = {}) => new Txt({
  text: content, x, y, fontSize: size, fill, fontWeight: weight, offsetX: anchor, fontFamily: 'DejaVu Sans',
});

export default makeScene2D(function* (view) {
  const playback = usePlayback();
  const {bounds, cues} = timeline();
  const frame = createSignal(0);
  const index = createComputed(() => Math.max(0, bounds.findIndex(start => frame() < start) - 1));
  const since = () => frame() - bounds[index()];
  const fraction = () => ease(since() / 13);
  const scenePose = (i: number, frames: number) => {
    const seconds = frames / fps;
    const name = scenes[i].pose;
    if (name !== 'walk') return poseAt(name, seconds);
    return blendPose(poseAt('walk', Math.min(seconds, 1.9)), poseAt('idle', seconds), (seconds - 1.6) / 0.4);
  };
  const scale = 1.72;
  const ground = 323;
  const bodyPose = createComputed(() => {
    const i = index();
    const next = scenePose(i, since());
    if (!i || since() >= 13) return next;
    return blendPose(scenePose(i - 1, bounds[i] - bounds[i - 1] - 1), next, since() / 13);
  });
  const figure = stickman(bodyPose, {color: ink, scale, ground: (ground - 5 * scale) / scale});
  figure.position(() => {
    const i = index();
    const [x, y] = scenes[i].position;
    const [fromX, fromY] = scenes[Math.max(0, i - 1)].position;
    const pace = scenes[i].pose === 'walk' ? -20 + 36 * ease(since() / 55) : 0;
    const prevPace = i > 0 && scenes[i - 1].pose === 'walk' ? 16 : 0;
    const t = fraction();
    return [fromX + prevPace + (x + pace - fromX - prevPace) * t, fromY + (y - fromY) * t];
  });

  view.add(new Rect({width, height, fill: paper}));
  view.add(text('NOTAS DE TALLER', -416, -758, 28, {fill: soft, anchor: -1}));
  view.add(text(() => String(index() + 1).padStart(2, '0') + ' / ' + String(scenes.length).padStart(2, '0'),
    416, -758, 28, {fill: soft, anchor: 1}));
  view.add(new Rect({y: -711, width: 832, height: 3, fill: '#b9c8b1'}));
  view.add(new Rect({y: 22, width: 832, height: 792, fill: '#dce8cd', radius: 40}));
  view.add(new Rect({y: ground, width: 832, height: 3, fill: '#adbea4'}));
  view.add(figure);

  scenes.forEach((scene, i) => {
    const shot = new Node({opacity: () => index() === i ? 1 : 0});
    scene.title.forEach((line, row) => shot.add(text(line, -416, (scene.title.length === 1 ? -542 : -598) + row * 106,
      88, {anchor: -1})));
    shot.add(new Rect({x: 180, y: 55, width: 436, height: 406, fill: paper, radius: 28,
      stroke: '#b9c8b1', lineWidth: 3}));
    shot.add(new Circle({x: -6, y: -86, size: 11, fill: '#ac6547'}));
    shot.add(text(scene.label, 12, -86, 23, {anchor: -1, fill: soft}));
    shot.add(new Rect({x: 180, y: -51, width: 380, height: 2, fill: '#d3d9c7'}));
    if (scene.screen.some(Array.isArray)) {
      shot.add(new Rect({x: 205, y: 82, width: 2, height: 207, fill: '#d3d9c7'}));
    }
    scene.screen.forEach((line, row) => {
      const y = 12 + row * 69;
      if (Array.isArray(line)) {
        shot.add(text(line[0], -10, y, 29, {anchor: -1, fill: soft}));
        shot.add(text(line[1], 232, y, 38, {anchor: -1}));
      } else {
        shot.add(text(line, -10, y, 33, {anchor: -1, weight: 400}));
      }
    });
    view.add(shot);
  });

  const activeCue = createComputed(() => cues.find(cue => frame() / fps >= cue.start && frame() / fps < cue.end));
  const captionBox = new Node({y: 565, opacity: () => activeCue() ? 1 : 0});
  captionBox.add(new Rect({width: 832, height: 168, fill: ink, radius: 30}));
  [0, 1].forEach(row => captionBox.add(text(() => activeCue()?.lines[row] ?? '', 0,
    26 * (row * 2 - 1), 42, {fill: paper})));
  view.add(captionBox);
  view.add(new Rect({width: 832, height: 6, y: 700, fill: '#d3d9c7', radius: 3}));
  view.add(new Rect({x: -416, y: 700, offsetX: -1, width: () => 832 * (frame() + 1) / bounds.at(-1)!,
    height: 6, fill: soft, radius: 3}));

  while (playback.frame < bounds.at(-1)!) {
    frame(playback.frame);
    yield;
  }
});
