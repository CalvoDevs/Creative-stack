import {Renderer, RendererResult, Vector2} from '@motion-canvas/core';
import project from './project?project';
import {fps, width, height, paper, timeline} from './edition';
import {exporterId} from './exporter';

window.renderFrames = async (start, end) => {
  await Promise.all([400, 700].map(weight => document.fonts.load(
    `${weight} 48px "DejaVu Sans"`, 'Café Búsqueda ¿Cómo? → ✓',
  )));
  await document.fonts.ready;
  const renderer = new Renderer(project);
  const completion = new Promise<RendererResult>(resolve => renderer.onFinished.subscribe(resolve));
  const last = Math.min(end, timeline().bounds.at(-1)!);
  // Motion Canvas 3.17.2 rounds up and exports at least two frames.
  const atFrame = (frame: number) => Math.max(0, frame - 0.25) / fps;
  window.stickmanEnd = last;
  await renderer.render({
    name: 'stickman', range: [atFrame(start), atFrame(last - 1)], fps, size: new Vector2(width, height),
    resolutionScale: 1, colorSpace: 'srgb', background: paper,
    exporter: {name: exporterId, options: {}},
  });
  if (await completion !== RendererResult.Success) {
    throw new Error(project.logger.history.filter(entry => entry.level === 'error')
      .map(entry => entry.stack ?? entry.message).join('\n') || 'Motion Canvas no terminó el render.');
  }
};

declare global {
  interface Window {renderFrames: (start: number, end: number) => Promise<void>}
}
