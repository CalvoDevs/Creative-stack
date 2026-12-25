import {Renderer, RendererResult, Vector2} from '@motion-canvas/core';
import project from './project?project';
import {exporterId} from './exporter';

window.renderFrames = async () => {
  await Promise.all([400, 700].map(weight => document.fonts.load(
    `${weight} 48px "DejaVu Sans"`, 'Grabás Aprobás Así lo grabé',
  )));
  await document.fonts.ready;
  const renderer = new Renderer(project);
  const completion = new Promise<RendererResult>(resolve => renderer.onFinished.subscribe(resolve));
  await renderer.render({
    name: 'edicion', range: [0, 359 / 30], fps: 30, size: new Vector2(1920, 1080),
    resolutionScale: 1, colorSpace: 'srgb', background: '#10272b',
    exporter: {name: exporterId, options: {}},
  });
  if (await completion !== RendererResult.Success) {
    throw new Error(project.logger.history.filter(entry => entry.level === 'error')
      .map(entry => entry.stack ?? entry.message).join('\n') || 'Motion Canvas no terminó el render.');
  }
};

declare global {
  interface Window {renderFrames: () => Promise<void>}
}
