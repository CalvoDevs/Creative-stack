import {Renderer, RendererResult, Vector2} from '@motion-canvas/core';
import project from './project?project';
import {exporterId} from './exporter';
import {fps, frameCount, width, height} from './formato.mjs';

window.renderFrames = async samples => {
  window.sampleFrames = samples;
  const renderer = new Renderer(project);
  const completion = new Promise<RendererResult>(resolve => renderer.onFinished.subscribe(resolve));
  await renderer.render({
    name: 'portada', range: [0, (frameCount - 1) / fps], fps, size: new Vector2(width, height),
    resolutionScale: 1, colorSpace: 'srgb', background: '#e9de55',
    exporter: {name: exporterId, options: {}},
  });
  if (await completion !== RendererResult.Success) {
    throw new Error(project.logger.history.filter(entry => entry.level === 'error')
      .map(entry => entry.stack ?? entry.message).join('\n') || 'Motion Canvas no terminó el render.');
  }
};

declare global {
  interface Window {renderFrames: (samples: number[] | null) => Promise<void>}
}
