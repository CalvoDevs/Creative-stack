import {spawn, spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {accessSync, constants, copyFileSync, existsSync, mkdirSync, readFileSync, readlinkSync, realpathSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {basename, delimiter, dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {performance} from 'node:perf_hooks';

const root = fileURLToPath(new URL('.', import.meta.url));
const fps = 30;
const width = 1080;
const height = 1920;
const ffmpeg = 'ffmpeg';

function executable(command) {
  const paths = command.includes('/') ? [resolve(command)]
    : (process.env.PATH ?? '').split(delimiter).map(directory => resolve(directory, command));
  for (const file of paths) {
    try {
      accessSync(file, constants.X_OK);
      if (statSync(file).isFile()) return realpathSync(file);
    } catch (error) {
      if (!['EACCES', 'ENOENT', 'ENOTDIR'].includes(error.code)) throw error;
    }
  }
}

function failPrerequisite(message) {
  console.error(message);
  process.exit(1);
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {stdio: 'inherit', ...options});
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command}: ${result.status ?? result.signal}`);
  return result.stdout;
}

function phase(label, clock) {
  console.log(`${label}: ${((performance.now() - clock) / 1000).toFixed(2)} s`);
}

async function capture(start, end, timing) {
  // CDP uses inherited pipes, not a listening socket. The page is a local Vite build.
  const chrome = spawn(process.env.CHROME_PATH, [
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
  let nextFrame = start;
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
          if (frame !== nextFrame || frame >= end) throw new Error(`Fotograma inesperado: ${frame}; se esperaba ${nextFrame}.`);
          const png = Buffer.from(data, 'base64');
          if (png.length < 25 || png.toString('hex', 0, 8) !== '89504e470d0a1a0a' || png.readUInt32BE(16) !== width || png.readUInt32BE(20) !== height) {
            throw new Error(`PNG inválido en el fotograma ${frame}.`);
          }
          writeFileSync(`/scratch/frames/${String(frame).padStart(6, '0')}.png`, png);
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
      if (timing) await evaluate(`window.stickmanTiming = ${JSON.stringify(timing)}`);
      await evaluate(`window.renderFrames(${start}, ${end})`);
      if (nextFrame !== end) throw new Error(`Se exportaron ${nextFrame - start} de ${end - start} fotogramas.`);
    })(), new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`Tiempo agotado tras ${nextFrame} fotogramas.\n${diagnostics}`)), 900_000);
    })]);
  } finally {
    clearTimeout(timer);
    chrome.kill();
    await closed;
  }
}

const source = ['vite.config.ts', 'render.mjs', 'render.html', 'render-page.ts', 'exporter.ts',
  'project.ts', 'project.meta', 'edition.ts', 'edition.meta', 'package.json', 'scenes.json', 'pose.mjs', 'stickman.ts'];

async function render(mode, start, end) {
  const begin = performance.now();
  const timing = existsSync('/scratch/timing.json') ? JSON.parse(readFileSync('/scratch/timing.json', 'utf8')) : null;
  run('/node', ['node_modules/vite/bin/vite.js', 'build', '--outDir', '/scratch/site']);
  phase('Vite', begin);
  mkdirSync('/scratch/frames');
  await capture(start, end, timing);
  phase('Motion Canvas (' + (end - start) + ' fotogramas)', begin);
  if (mode === 'still') {
    copyFileSync('/scratch/frames/' + String(start).padStart(6, '0') + '.png', '/scratch/estilo.png');
    return;
  }
  const full = mode === 'full';
  const file = full ? 'muestra.mp4' : 'preview.mp4';
  run(ffmpeg, ['-nostdin', '-v', 'error', '-framerate', String(fps), '-start_number', String(start),
    '-i', '/scratch/frames/%06d.png', ...(full ? ['-i', '/scratch/narration.wav', '-map', '0:v:0', '-map', '1:a:0',
      '-af', 'apad', '-c:a', 'aac', '-b:a', '128k'] : ['-an']),
    '-t', String((end - start) / fps), '-c:v', 'libx264', '-preset', 'fast', '-crf', '17', '-threads', '4',
    '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-movflags', '+faststart', '/scratch/' + file]);
  if (full) {
    const frames = timing.bounds.slice(0, -1).flatMap((first, i) => {
      const next = timing.bounds[i + 1];
      const cues = timing.cues.filter(cue => cue.start * fps >= first && cue.start * fps < next);
      const firstCue = cues[0];
      const lastCue = cues.at(-1);
      const a = Math.min(next - 1, Math.max(first + 14, firstCue ? Math.ceil(firstCue.start * fps) + 4 : first + 14));
      const b = i === timing.bounds.length - 2 || !lastCue ? next - 1
        : Math.min(next - 1, Math.round((lastCue.start + 0.65 * (lastCue.end - lastCue.start)) * fps));
      return a === b ? [a] : [a, b];
    });
    const select = [...new Set(frames)].map(frame => 'eq(n\\,' + frame + ')').join('+');
    run(ffmpeg, ['-nostdin', '-v', 'error', '-i', '/scratch/' + file, '-an', '-filter_threads', '2', '-vf',
      'select=' + select + ',scale=300:534,format=rgb24,tile=3x' + Math.ceil(new Set(frames).size / 3) + ':padding=12:margin=12:color=0x17392d',
      '-frames:v', '1', '-threads', '2', '-update', '1', '/scratch/contacto.png']);
  }
  phase('Total', begin);
}

export function lib64Args(path = '/lib64') {
  try {
    return ['--symlink', readlinkSync(path), '/lib64'];
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

if (import.meta.main && process.argv[2] === '--worker') {
  await render(process.argv[3], Number(process.argv[4]), Number(process.argv[5]));
} else if (import.meta.main) {
  const args = process.argv.slice(2);
  const scenes = JSON.parse(readFileSync(join(root, 'scenes.json'), 'utf8'));
  const bounds = [0];
  for (const scene of scenes) bounds.push(bounds.at(-1) + Math.round(fps * scene.estimate));
  const output = join(root, 'output');
  const full = args.length === 0;
  const still = args[0] === '--still' && args.length === 2;
  const preview = args[0] === '--preview' && args.length === 3;
  if (full && !['timing.json', 'narration.wav'].every(file => existsSync(join(output, file)))) {
    failPrerequisite('Generá narration.wav y timing.json antes del render final.');
  }
  const timing = full ? JSON.parse(readFileSync(join(output, 'timing.json'), 'utf8')) : null;
  const total = full ? timing.bounds.at(-1) : bounds.at(-1);
  const start = full ? 0 : Number(args[1]);
  const end = full ? total : still ? start + 1 : Number(args[2]);
  if (!(full || still || preview) || !Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start >= end || end > total) {
    throw new Error('Uso: node render.mjs [--still FOTOGRAMA | --preview INICIO FIN_EXCLUSIVO]');
  }
  if (full && (!existsSync(join(output, 'narration.wav')) || timing.bounds.length !== bounds.length || !timing.cues.length)) {
    throw new Error('Generá narration.wav y timing.json antes del render final.');
  }
  const chrome = process.env.CHROME_PATH ? executable(process.env.CHROME_PATH)
    : ['google-chrome', 'chromium', 'chromium-browser'].map(executable).find(Boolean);
  if (!chrome) failPrerequisite('No se encontró Chrome. Indicá CHROME_PATH.');
  for (const command of ['bwrap', 'free', 'mktemp', ffmpeg]) {
    if (!executable(command)) failPrerequisite('Falta el comando requerido: ' + command + '.');
  }
  if (!existsSync(join(root, 'node_modules/vite/bin/vite.js'))) {
    failPrerequisite('Faltan las dependencias de Node. Ejecutá npm ci.');
  }
  const chromeDir = dirname(chrome);
  const insideChrome = chrome.startsWith('/usr/') ? chrome : join('/browser', basename(chrome));
  const mem = run('free', ['-m'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']});
  process.stdout.write(mem);
  const available = Number(mem.split('\n').find(line => line.startsWith('Mem:'))?.trim().split(/\s+/).at(-1));
  if (!(available >= 2500)) throw new Error('El render necesita al menos 2500 MB de RAM disponible.');
  const prefix = run('mktemp', ['-d', '-p', '/var/tmp'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']}).trim();
  try {
    mkdirSync(join(prefix, 'work'));
    for (const name of source) copyFileSync(join(root, name), join(prefix, 'work', name));
    if (full) {
      for (const name of ['timing.json', 'narration.wav']) copyFileSync(join(output, name), join(prefix, name));
    }
    run('bwrap', ['--unshare-all', '--die-with-parent', '--clearenv',
      '--ro-bind', '/usr', '/usr', '--symlink', 'usr/lib', '/lib', ...lib64Args(),
      '--symlink', 'usr/bin', '/bin', '--ro-bind', '/etc/fonts', '/etc/fonts',
      '--ro-bind', '/etc/ld.so.cache', '/etc/ld.so.cache', '--ro-bind', '/etc/alternatives', '/etc/alternatives',
      ...(!chrome.startsWith('/usr/') ? ['--ro-bind', chromeDir, '/browser'] : []),
      '--ro-bind', process.execPath, '/node', '--bind', prefix, '/scratch',
      '--ro-bind', join(root, 'node_modules'), '/scratch/work/node_modules',
      '--symlink', 'scratch', '/tmp', '--dev', '/dev', '--proc', '/proc', '--chdir', '/scratch/work',
      '--setenv', 'PATH', '/usr/bin', '--setenv', 'HOME', '/scratch', '--setenv', 'TMPDIR', '/scratch',
      '--setenv', 'CHROME_PATH', insideChrome,
      '--', '/node', 'render.mjs', '--worker', full ? 'full' : still ? 'still' : 'preview', String(start), String(end)]);
    mkdirSync(output, {recursive: true});
    for (const name of full ? ['muestra.mp4', 'contacto.png'] : [still ? 'estilo.png' : 'preview.mp4']) {
      copyFileSync(join(prefix, name), join(output, name));
    }
  } finally {
    rmSync(prefix, {recursive: true, force: true});
    console.log('Scratch retirado: ' + prefix);
  }
}
