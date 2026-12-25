import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const {default: motionCanvas, PLUGIN_OPTIONS} = require('@motion-canvas/vite-plugin');

export default {
  base: './',
  plugins: [
    {name: 'portada-png', [PLUGIN_OPTIONS]: {entryPoint: '/exporter.ts'}},
    motionCanvas({project: './project.ts'}),
  ],
  build: {
    modulePreload: false,
    rollupOptions: {input: {render: './render.html'}},
  },
};
