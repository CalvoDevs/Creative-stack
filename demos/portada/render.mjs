import {spawn, spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {copyFileSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {performance} from 'node:perf_hooks';
import {fps, frameCount, width, height, storyboard} from './formato.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const ffmpeg = '/usr/bin/ffmpeg';
const pngPath = '/scratch/frames/%06d.png';

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {stdio: 'inherit', ...options});
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command}: ${result.status ?? result.signal}`);
  return result.stdout;
}

function phase(label, clock) {
  console.log(`${label}: ${((performance.now() - clock) / 1000).toFixed(2)} s`);
}

async function capture(samples) {
  // CDP uses inherited pipes, not a listening socket. The page is a local Vite build.
  const chrome = spawn('/opt/google/chrome/google-chrome', [
    '--headless', '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    '--disable-dev-shm-usage', '--disable-gpu', '--allow-file-access-from-files',
    '--user-data-dir=/scratch/profile', '--remote-debugging-pipe', 'about:blank',
  ], {stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe']});
  let diagnostics = '';
  chrome.stderr.setEncoding('utf8').on('data', value => { diagnostics = (diagnostics + value).slice(-4000); });
  const closed = once(chrome, 'close');
  const writing = chrome.stdio[3];
  const reading = chrome.stdio[4];
  const pending = new Map();
  let id = 0;
  let session;
  let loaded;
  let nextFrame = 0;
  let input = '';

  function send(method, params = {}, sessionId = session) {
    const request = ++id;
    return new Promise((resolve, reject) => {
      pending.set(request, {resolve, reject});
      writing.write(`${JSON.stringify({id: request, method, params, sessionId})}\0`);
    });
  }

  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    }
    return result.result.value;
  }

  function fail(error) {
    for (const {reject} of pending.values()) reject(error);
    pending.clear();
  }

  writing.on('error', fail);
  reading.on('error', fail);
  chrome.on('error', fail);
  chrome.on('exit', (code, signal) => fail(new Error(`Chrome: ${code ?? signal}\n${diagnostics}`)));
  reading.setEncoding('utf8').on('data', chunk => {
    input += chunk;
    let end;
    while ((end = input.indexOf('\0')) !== -1) {
      const message = JSON.parse(input.slice(0, end));
      input = input.slice(end + 1);
      if (message.id) {
        const waiter = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) waiter?.reject(new Error(message.error.message));
        else waiter?.resolve(message.result);
      } else if (message.sessionId === session && message.method === 'Page.loadEventFired') {
        loaded?.();
      } else if (message.sessionId === session && message.method === 'Runtime.bindingCalled' && message.params.name === 'sendFrame') {
        try {
          const {frame, data} = JSON.parse(message.params.payload);
          const expected = samples ? samples[nextFrame] : nextFrame;
          if (frame !== expected || frame >= frameCount) throw new Error(`Fotograma inesperado: ${frame}; se esperaba ${expected}.`);
          const png = Buffer.from(data, 'base64');
          if (png.length < 25 || png.toString('hex', 0, 8) !== '89504e470d0a1a0a' || png.readUInt32BE(16) !== width || png.readUInt32BE(20) !== height) {
            throw new Error(`PNG inválido en el fotograma ${frame}.`);
          }
          writeFileSync(`/scratch/frames/${String(nextFrame).padStart(6, '0')}.png`, png);
          nextFrame++;
          void evaluate('window.acceptFrame()').catch(fail);
        } catch (error) {
          fail(error);
        }
      }
    }
  });

  let timer;
  try {
    await Promise.race([(async () => {
      const {targetId} = await send('Target.createTarget', {url: 'about:blank'});
      ({sessionId: session} = await send('Target.attachToTarget', {targetId, flatten: true}));
      await send('Page.enable');
      await send('Runtime.enable');
      await send('Runtime.addBinding', {name: 'sendFrame'});
      const pageReady = new Promise(resolve => { loaded = resolve; });
      const nav = await send('Page.navigate', {url: 'file:///scratch/site/render.html'});
      if (nav.errorText) throw new Error(nav.errorText);
      await pageReady;
      await evaluate(`window.renderFrames(${JSON.stringify(samples)})`);
      const count = samples?.length ?? frameCount;
      if (nextFrame !== count) throw new Error(`Se exportaron ${nextFrame} de ${count} fotogramas.`);
    })(), new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`Tiempo agotado tras ${nextFrame} fotogramas.\n${diagnostics}`)), 180_000);
    })]);
  } finally {
    clearTimeout(timer);
    chrome.kill();
    await closed;
  }
}

async function render(mode) {
  const start = performance.now();
  run('/node', ['node_modules/vite/bin/vite.js', 'build', '--outDir', '/scratch/site']);
  phase('Vite', start);
  mkdirSync('/scratch/frames');
  const captureStart = performance.now();
  const samples = mode === 'storyboard' ? storyboard : null;
  await capture(samples);
  phase(`Motion Canvas/Chrome (${samples?.length ?? frameCount} PNG)`, captureStart);

  const input = ['-nostdin', '-v', 'error', '-framerate', String(fps), '-start_number', '0', '-i', pngPath];
  if (samples) {
    run(ffmpeg, [...input, '-filter_threads', '2', '-vf',
      'scale=640:360,format=rgb24,tile=3x3:padding=12:margin=12:color=0x102c2e',
      '-frames:v', '1', '-threads', '2', '-update', '1', '/scratch/storyboard.png']);
    return;
  }

  const encodeStart = performance.now();
  const gifFilter = 'scale=1120:-1:flags=lanczos';
  run(ffmpeg, [...input, '-filter_threads', '2', '-vf', `${gifFilter},palettegen=stats_mode=full`,
    '-frames:v', '1', '-threads', '2', '-update', '1', '/scratch/paleta.png']);
  run(ffmpeg, [...input, '-i', '/scratch/paleta.png', '-filter_complex_threads', '2', '-filter_complex',
    `[0:v]${gifFilter}[base];[base][1:v]paletteuse=dither=none:diff_mode=rectangle`,
    '-an', '-loop', '0', '/scratch/portada.gif']);
  run(ffmpeg, ['-nostdin', '-v', 'error', '-i', '/scratch/frames/000000.png', '-map_metadata', '-1',
    '-frames:v', '1', '-c:v', 'libwebp', '-preset', 'picture', '-quality', '85', '-threads', '2',
    '-update', '1', '/scratch/portada.webp']);
  phase('FFmpeg GIF y WebP', encodeStart);
}

const [command, workerMode] = process.argv.slice(2);
if (command === '--worker') {
  await render(workerMode);
} else {
  if (command != null && command !== '--storyboard') throw new Error('Uso: node render.mjs [--storyboard]');
  const mode = command === '--storyboard' ? 'storyboard' : 'portada';
  const mem = run('free', ['-m'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']});
  process.stdout.write(mem);
  const available = Number(mem.split('\n').find(line => line.startsWith('Mem:'))?.trim().split(/\s+/).at(-1));
  if (!(available >= 2500)) throw new Error('El render necesita al menos 2500 MB de RAM disponible.');
  const prefix = run('mktemp', ['-d', '-p', '/var/tmp'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']}).trim();
  try {
    mkdirSync(join(prefix, 'work'));
    // Vite 5 writes a temporary config bundle beside its inputs, so build a scratch copy.
    for (const name of ['vite.config.ts', 'render.mjs', 'render.html', 'render-page.ts', 'exporter.ts',
      'project.ts', 'project.meta', 'portada.ts', 'portada.meta', 'formato.mjs', 'package.json',
      'explosion-pop.jpg', 'recortes.ts', 'titulo.svg']) {
      copyFileSync(join(root, name), join(prefix, 'work', name));
    }
    run('bwrap', ['--unshare-all', '--die-with-parent', '--clearenv',
      '--ro-bind', '/usr', '/usr', '--symlink', 'usr/lib', '/lib', '--symlink', 'usr/lib64', '/lib64',
      '--symlink', 'usr/bin', '/bin', '--ro-bind', '/etc/fonts', '/etc/fonts',
      '--ro-bind', '/etc/ld.so.cache', '/etc/ld.so.cache', '--ro-bind', '/etc/alternatives', '/etc/alternatives',
      '--ro-bind', '/opt/google/chrome', '/opt/google/chrome',
      '--ro-bind', process.execPath, '/node', '--bind', prefix, '/scratch',
      '--ro-bind', join(root, 'node_modules'), '/scratch/work/node_modules',
      '--symlink', 'scratch', '/tmp', '--dev', '/dev', '--proc', '/proc', '--chdir', '/scratch/work',
      '--setenv', 'PATH', '/usr/bin', '--setenv', 'HOME', '/scratch', '--setenv', 'TMPDIR', '/scratch',
      '--', '/node', 'render.mjs', '--worker', mode]);
    mkdirSync(join(root, 'output'), {recursive: true});
    if (mode === 'storyboard') {
      copyFileSync(join(prefix, 'storyboard.png'), join(root, 'output', 'storyboard.png'));
    } else {
      copyFileSync(join(prefix, 'portada.gif'), join(root, 'output', 'portada.gif'));
      for (const name of ['portada.gif', 'portada.webp']) {
        copyFileSync(join(prefix, name), join(root, '..', '..', 'assets', name));
      }
    }
  } finally {
    // The runner owns this freshly created directory and removes it on all normal exits.
    rmSync(prefix, {recursive: true, force: true});
    console.log(`Scratch retirado: ${prefix}`);
  }
}
