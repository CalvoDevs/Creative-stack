import {Circle, Line, Node, Rect, Txt, makeScene2D} from '@motion-canvas/2d';
import {createSignal, usePlayback} from '@motion-canvas/core';

const ink = '#10272b';
const device = '#17373a';
const well = '#0c2226';
const line = '#426260';
const paper = '#f8f3e7';
const soft = '#c9ddd4';
const mint = '#92dbbd';
const amber = '#e6c68c';
const coral = '#ff986f';

// Inclusive start frames at 30 fps, followed by the frame after the final hold.
const boundaries = [0, 54, 108, 165, 228, 285, 360];
const copy = [
  [['Grabás'], ['Queda una toma.']],
  [['El servidor'], ['Guarda el original.']],
  [['La laptop'], ['Transcribe la toma.']],
  [['Propone', 'un corte'], ['Marca una pausa.']],
  [['Aprobás'], ['Se quita la pausa.']],
  [['Video final'], ['La laptop exporta el MP4.']],
];

function box(x: number, y: number, width: number, height: number, fill: string, radius = 0, stroke: string | null = null, lineWidth = 0) {
  return new Rect({x, y, width, height, radius, fill, stroke, lineWidth});
}

function rule(points: [number, number][], stroke: string, lineWidth = 3) {
  return new Line({points, stroke, lineWidth, lineCap: 'round', lineJoin: 'round'});
}

function polygon(points: [number, number][], fill: string) {
  return new Line({points, fill, closed: true});
}

function text(text: string, x: number, y: number, fontSize: number, fill = paper, fontWeight = 700, left = false) {
  return new Txt({text, x, y, offsetX: left ? -1 : 0, fill, fontSize, fontWeight, fontFamily: 'DejaVu Sans'});
}

function landscape(second = false) {
  const tile = new Node({children: [
    box(0, 0, 164, 110, amber, 8),
    new Circle({x: second ? 28 : 44, y: -26, size: 22, fill: coral}),
    polygon([[-77, 44], [-36, -6], [-4, 20], [25, -5], [77, 44]], '#426260'),
    polygon([[-77, 45], [-38, 23], [-13, 37], [30, 9], [77, 45], [77, 49], [-77, 49]], '#204b46'),
    rule(second ? [[-13, 49], [19, 31], [29, 26]] : [[-39, 49], [-8, 38], [18, 33]], '#92dbbd', 2),
  ]});
  return tile;
}

function smooth(value: number) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

export default makeScene2D(function* (view) {
  const playback = usePlayback();
  const frame = createSignal(0);
  const fade = (start: number, frames = 10) => smooth((frame() - start) / frames);
  const active = (beat: number) => frame() >= boundaries[beat] && frame() < boundaries[beat + 1];

  copy.forEach(([heads, results], beat) => {
    const bodyY = heads.length === 1 ? 74 : 124;
    const group = new Node({
      opacity: () => active(beat) ? 0.8 + 0.2 * fade(boundaries[beat], 6) : 0,
      y: () => 14 * (1 - fade(boundaries[beat], 8)),
    });
    heads.forEach((heading, row) => group.add(text(heading, -820,
      (heads.length === 1 ? -72 : -130) + 130 * row, 114, paper, 700, true)));
    results.forEach((result, row) => group.add(text(result, -813, bodyY + 58 * row, 46, soft, 400, true)));
    view.add(group);
  });

  const drawing = new Node({x: 457, y: 0});
  const shell = box(0, -16, 724, 526, device, 34, mint, 4);
  shell.opacity(() => active(0) || active(1) ? 0 : 1);
  drawing.add(shell);
  const screen = box(0, -16, 664, 466, well, 17);
  screen.opacity(() => active(0) || active(1) ? 0 : 1);
  drawing.add(screen);
  drawing.add(new Node({opacity: () => active(0) ? 1 : 0, children: [
    polygon([[228, -45], [366, -130], [366, 173], [228, 113]], amber),
    box(-66, -15, 590, 380, device, 45, amber, 4),
    box(-66, -15, 546, 336, well, 24),
    rule([[-276, -47], [-276, -70], [-249, -70]], amber, 5),
    rule([[113, -70], [140, -70], [140, -47]], amber, 5),
    rule([[-276, 114], [-276, 137], [-249, 137]], amber, 5),
    rule([[113, 137], [140, 137], [140, 114]], amber, 5),
    new Circle({x: -202, y: -135, size: 20, fill: coral}),
    text('Grabando', -54, -135, 42),
  ]}));
  drawing.add(new Node({opacity: () => active(1) ? 1 : 0, children: [
    box(0, 0, 640, 530, device, 8, mint, 4),
    box(0, -143, 584, 124, well, 5),
    box(0, 31, 584, 174, well, 5),
    box(0, 187, 584, 88, well, 5),
    new Circle({x: -237, y: -143, size: 16, fill: mint}),
    text('Original intacto', 0, -143, 42),
    rule([[-259, 187], [-158, 187]], mint, 6),
    new Circle({x: 240, y: 187, size: 12, fill: mint}),
  ]}));
  drawing.add(new Node({opacity: () => frame() >= 108 && frame() < 285 ? 1 : 0, children: [
    new Circle({x: 0, y: -258, size: 9, fill: mint}),
    polygon([[-412, 246], [412, 246], [383, 279], [-383, 279]], mint),
    rule([[-70, 259], [70, 259]], device, 4),
  ]}));
  drawing.add(new Node({
    opacity: () => active(2) ? fade(116, 13) : 0,
    y: () => -141 + 15 * (1 - fade(116, 13)), children: [
      box(0, 0, 540, 88, '#315855', 12),
      text('«Así lo grabé»', 0, 0, 43),
    ],
  }));
  const flagged = new Node({opacity: () => active(3) ? fade(172, 11) : (active(4) ? 1 - fade(228, 5) : 0), children: [
    box(0, -137, 194, 76, '#422f2a', 12),
    text('Pausa', 0, -137, 42, coral),
    rule([[0, -94], [0, -56]], coral, 5),
  ]});
  drawing.add(flagged);
  drawing.add(new Node({opacity: () => active(4) ? fade(233, 6) : 0, children: [
    box(0, -137, 420, 82, mint, 13),
    rule([[-151, -137], [-143, -128], [-128, -146]], ink, 7),
    text('Aprobado', 26, -137, 43, ink),
  ]}));

  const strip = new Node({
    x: () => active(0) ? -66 : 0,
    y: () => 31 + 41 * fade(285, 14),
    scale: () => active(0) ? 0.70 : 1,
  });
  const cut = () => fade(239, 15);
  const finish = () => fade(285, 14);
  const backing = box(0, 0, 561, 152, '#315855', 13);
  backing.width(() => 561 - 155 * cut() + 24 * finish());
  strip.add(backing);
  for (const y of [-66, 66]) {
    for (let i = -5; i <= 5; i++) {
      const tooth = box(i * 47, y, 17, 6, well, 2);
      if (Math.abs(i) === 5) tooth.opacity(() => 1 - cut());
      strip.add(tooth);
    }
  }
  const first = landscape();
  first.x(() => -181 + 89 * cut());
  strip.add(first);
  const pause = new Node({children: [
    box(0, 0, 164, 110, '#375352', 8),
    rule([[-12, -22], [-12, 22]], amber, 9),
    rule([[12, -22], [12, 22]], amber, 9),
    new Rect({width: 164, height: 110, radius: 8, stroke: coral, lineWidth: 5,
      opacity: () => active(3) ? fade(172, 11) : (active(4) ? 1 - cut() : 0)}),
  ]});
  pause.y(() => 65 * cut());
  pause.scale(() => 1 - 0.25 * cut());
  pause.opacity(() => fade(7, 9) * (1 - cut()));
  strip.add(pause);
  const last = landscape(true);
  last.x(() => 181 - 89 * cut());
  last.opacity(() => fade(14, 10));
  strip.add(last);
  drawing.add(strip);

  const playerImage = landscape(true);
  playerImage.position([0, -113]);
  playerImage.scale(1.8);
  drawing.add(new Node({opacity: finish, children: [
    playerImage,
    new Circle({x: 0, y: -113, size: 61, fill: ink}),
    polygon([[-8, -128], [17, -113], [-8, -98]], paper),
    text('video-final.mp4', 0, 180, 42, mint),
  ]}));
  view.add(drawing);

  const width = 1640;
  const gap = 12;
  const segment = (width - gap * 5) / 6;
  for (let i = 0; i < 6; i++) {
    const x = -width / 2 + (segment + gap) * i;
    view.add(box(x + segment / 2, 429, segment, 5, line, 2));
    const progress = box(x, 429, 0, 5, mint, 2);
    progress.offset.x(-1);
    progress.width(() => segment * Math.min(1, Math.max(0,
      (frame() - boundaries[i] + 1) / (boundaries[i + 1] - boundaries[i]))));
    view.add(progress);
  }

  while (playback.frame < boundaries[boundaries.length - 1]) {
    frame(playback.frame);
    yield;
  }
});
