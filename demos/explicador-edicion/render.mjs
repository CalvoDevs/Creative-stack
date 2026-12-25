import {spawn, spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {copyFileSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {performance} from 'node:perf_hooks';

const root = fileURLToPath(new URL('.', import.meta.url));
const frameCount = 360;
const ffmpeg = '/usr/bin/ffmpeg';

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {stdio: 'inherit', ...options});
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command}: ${result.status ?? result.signal}`);
  return result.stdout;
}

function phase(label, clock) {
  console.log(`${label}: ${((performance.now() - clock) / 1000).toFixed(2)} s`);
}

async function capture() {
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
          if (frame !== nextFrame || frame >= frameCount) throw new Error(`Fotograma inesperado: ${frame}; se esperaba ${nextFrame}.`);
          const png = Buffer.from(data, 'base64');
          if (png.length < 25 || png.toString('hex', 0, 8) !== '89504e470d0a1a0a' || png.readUInt32BE(16) !== 1920 || png.readUInt32BE(20) !== 1080) {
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
      await evaluate('window.renderFrames()');
      if (nextFrame !== frameCount) throw new Error(`Se exportaron ${nextFrame} de ${frameCount} fotogramas.`);
    })(), new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`Tiempo agotado tras ${nextFrame} fotogramas.\n${diagnostics}`)), 180_000);
    })]);
  } finally {
    clearTimeout(timer);
    chrome.kill();
    await closed;
  }
}

function sheet(frames, name, rows) {
  const select = frames.map(n => `eq(n\\,${n})`).join('+');
  run(ffmpeg, ['-nostdin', '-v', 'error', '-i', '/scratch/video.mp4', '-an', '-filter_threads', '2', '-vf',
    `select=${select},scale=640:360,format=rgb24,tile=3x${rows}:padding=12:margin=12:color=0x09191c`,
    '-frames:v', '1', '-threads', '2', '-update', '1', `/scratch/${name}`]);
}

async function render() {
  const start = performance.now();
  run('/node', ['node_modules/vite/bin/vite.js', 'build', '--outDir', '/scratch/site']);
  phase('Vite', start);
  mkdirSync('/scratch/frames');
  const captureStart = performance.now();
  await capture();
  phase(`Motion Canvas/Chrome (${frameCount} PNG)`, captureStart);

  const encodeStart = performance.now();
  run(ffmpeg, ['-nostdin', '-v', 'error', '-framerate', '30', '-start_number', '0', '-i', '/scratch/frames/%06d.png',
    '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '17', '-threads', '4', '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '/scratch/video.mp4']);
  phase('FFmpeg H.264', encodeStart);

  const info = JSON.parse(run('/usr/bin/ffprobe', ['-v', 'error', '-show_entries',
    'stream=codec_name,codec_type,width,height,pix_fmt,r_frame_rate,nb_frames:format=duration', '-of', 'json', '/scratch/video.mp4'],
  {encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']}));
  const [video] = info.streams;
  if (info.streams.length !== 1 || video.codec_type !== 'video' || video.codec_name !== 'h264' || video.width !== 1920 ||
      video.height !== 1080 || video.pix_fmt !== 'yuv420p' || video.r_frame_rate !== '30/1' ||
      Number(video.nb_frames) !== frameCount || Number(info.format.duration) !== 12) {
    throw new Error(`El MP4 no cumple el formato: ${JSON.stringify(info)}`);
  }
  console.log(`ffprobe: ${JSON.stringify(info)}`);
  sheet([34, 89, 148, 202, 264, 359], 'storyboard.png', 2);
  sheet([53, 54, 62, 107, 108, 126, 164, 165, 186, 227, 239, 249, 284, 285, 295], 'empalmes.png', 5);
  run(ffmpeg, ['-nostdin', '-v', 'error', '-i', '/scratch/video.mp4', '-vf', 'select=eq(n\\,359)',
    '-frames:v', '1', '-threads', '2', '-update', '1', '/scratch/cierre.png']);
  phase('Total con hojas PNG', start);
}

if (process.argv[2] === '--worker') {
  await render();
} else {
  const mem = run('free', ['-m'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']});
  process.stdout.write(mem);
  const available = Number(mem.split('\n').find(line => line.startsWith('Mem:'))?.trim().split(/\s+/).at(-1));
  if (!(available >= 2500)) throw new Error('El render necesita al menos 2500 MB de RAM disponible.');
  const prefix = run('mktemp', ['-d', '-p', '/var/tmp'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']}).trim();
  try {
    mkdirSync(join(prefix, 'work'));
    // Vite 5 writes a temporary config bundle beside its inputs, so build a scratch copy.
    for (const name of ['vite.config.ts', 'render.mjs', 'render.html', 'render-page.ts', 'exporter.ts',
      'project.ts', 'project.meta', 'edition.ts', 'edition.meta', 'package.json']) {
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
      '--', '/node', 'render.mjs', '--worker']);
    mkdirSync(join(root, 'output'), {recursive: true});
    for (const name of ['video.mp4', 'storyboard.png', 'empalmes.png', 'cierre.png']) {
      copyFileSync(join(prefix, name), join(root, 'output', name));
    }
  } finally {
    // The runner owns this freshly created directory and removes it on all normal exits.
    rmSync(prefix, {recursive: true, force: true});
    console.log(`Scratch retirado: ${prefix}`);
  }
}
