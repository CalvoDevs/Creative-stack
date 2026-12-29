import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { access, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join, extname } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

// Uses installed Chrome and Node's WebSocket. Requires a fresh disk-backed TMPDIR.
const [out] = process.argv.slice(2);
assert.ok(out?.startsWith('/var/tmp/'), 'Pass a fresh screenshot directory under /var/tmp as argument');
const root = new URL('../../', import.meta.url);
const demo = '/demos/kinfield/';
const source = '/skills/cinematic-landing/references/motionsites/';
const vendor = `${source}vendor/mp4box.all.min.js`;
const allowed = new Set([...['index.html', 'poster.webp', 'end.webp', 'lift.mp4', 'return.mp4', 'shot.py'].map(x => demo + x), `${source}scrub.js`, vendor]);
for (const path of allowed) {
  await access(new URL(`.${path}`, root)).catch(() => { throw new Error(`Missing demo file: ${path}`); });
}
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.mp4': 'video/mp4', '.py': 'text/plain' };
const requests = [], held = new Set();
let fault = '';
const fixture = `<!doctype html><link rel="icon" href="data:,"><img src="${demo}poster.webp"><canvas style="width:400px;height:225px"></canvas><script type="module">
import {createFilm} from '${source}scrub.js';
window.film = createFilm(document.querySelector('canvas'), {clips:['${demo}lift.mp4'], stills:['/test-still.webp']}); film.draw(0);
</script>`;
const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://127.0.0.1');
  requests.push(pathname);
  const send = (type, data) => res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(data);
  try {
    if (pathname === '/fixture') return send('text/html', fixture);
    if (pathname === '/test-still.webp') return send('image/webp', await readFile(new URL(`.${demo}poster.webp`, root)));
    if (!allowed.has(pathname) || (fault === 'missing' && pathname === `${demo}lift.mp4`)) return res.writeHead(404).end();
    if (fault === 'corrupt' && pathname === `${demo}lift.mp4`) return send('video/mp4', 'This is not an MP4');
    if (fault === 'hold' && pathname === vendor) {
      held.add(res);
      res.on('close', () => held.delete(res));
      return;
    }
    send(mime[extname(pathname)], await readFile(new URL(`.${pathname}`, root)));
  } catch { res.writeHead(404).end(); }
});
const profile = await mkdtemp(join(out, 'chrome-'));
const chrome = spawn(process.env.CHROME_PATH || 'google-chrome', ['--headless', '--disable-background-networking', '--disable-component-update', '--disable-breakpad', '--disable-sync', '--password-store=basic', '--no-proxy-server', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, XDG_CONFIG_HOME: profile, XDG_CACHE_HOME: profile, XDG_DATA_HOME: profile } });
const closed = once(chrome, 'close');
let ws;
let stderr = '';
chrome.stderr.on('data', data => { stderr = (stderr + data).slice(-16000); });
async function until(fn, label, timeout = 12000) {
  const stop = Date.now() + timeout;
  do { const value = await fn(); if (value) return value; await delay(35); } while (Date.now() < stop);
  throw new Error(`Timed out: ${label}`);
}
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  const port = (await until(() => stderr.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/), 'starting Chrome'))[1];
  const debug = `http://127.0.0.1:${port}`;
  const version = await (await fetch(`${debug}/json/version`)).json();
  console.log(`${version.Browser}; isolated headless profile; screenshots: ${out}`);
  const page = (await (await fetch(`${debug}/json/list`)).json()).find(target => target.type === 'page');
  assert.equal(page?.url, 'about:blank');
  assert.equal((await fetch(`${origin}/fixture`)).status, 200, 'local fixture server');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  const pending = new Map(), external = [], errors = [];
  let id = 0;
  ws.onmessage = ({ data }) => {
    const { id, result, error, method, params } = JSON.parse(data);
    if (id) {
      const reply = pending.get(id);
      if (!reply) return;
      const [resolve, reject] = reply;
      pending.delete(id);
      if (error) reject(new Error(error.message)); else resolve(result);
    }
    if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error') errors.push(params.args.map(x => x.value ?? x.description).join(' '));
    if (method === 'Log.entryAdded' && params.entry.level === 'error') errors.push(params.entry.text);
    if (method === 'Network.requestWillBeSent' && /^https?:/.test(params.request.url) && new URL(params.request.url).origin !== origin) external.push(params.request.url);
  };
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const key = ++id;
      const timer = setTimeout(() => { pending.delete(key); reject(new Error(`CDP timed out: ${method}; local requests: ${requests.slice(-8).join(', ')}; Chrome: ${stderr.slice(-500)}`)); }, 12000);
      pending.set(key, [value => { clearTimeout(timer); resolve(value); }, err => { clearTimeout(timer); reject(err); }]);
      ws.send(JSON.stringify({ id: key, method, params }));
    });
  }
  async function js(expression) {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  }
  for (const domain of ['Page', 'Runtime', 'Network', 'Log']) await send(`${domain}.enable`);
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  const viewport = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 });
  const motion = value => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
  const setup = value => send('Page.addScriptToEvaluateOnNewDocument', { source: `
    const saveData = ${value}; if (saveData && navigator.connection) Object.defineProperty(navigator.connection, 'saveData', {value:true});
    window.stats = { live: 0, maxBytes: 0 };
    const BrowserWorker = Worker;
    window.Worker = class extends BrowserWorker {
      constructor(...args) {
        super(...args); stats.live++; let bytes = 0;
        this.addEventListener('message', ({data:{bitmap}}) => {
          if (bitmap) { bytes += bitmap.width * bitmap.height * 4; stats.maxBytes = Math.max(stats.maxBytes, bytes); }
        });
      }
      terminate() { if (!this.terminated) { stats.live--; this.terminated = true; } return super.terminate(); }
    };` });
  const nav = async (path = `${demo}index.html`, saveData = false) => {
    const { identifier } = await setup(saveData);
    const target = `${origin}${path}?n=${id}`;
    const { errorText } = await send('Page.navigate', { url: target });
    assert.equal(errorText, undefined, `${target}: ${errorText}`);
    await until(() => js(`location.href === ${JSON.stringify(target)} && document.readyState === 'complete'`), target);
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  };
  const image = `document.querySelector('img')?.complete && document.querySelector('img').naturalWidth > 0`;
  const visible = `(() => { const c = document.querySelector('canvas'); return c && c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data[3] === 255; })()`;
  const media = from => requests.slice(from).filter(x => x.endsWith('.mp4') || x === vendor || x === '/test-still.webp' || x === `${demo}end.webp`);
  const snapshot = async name => {
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    await writeFile(join(out, `${name}.png`), Buffer.from(data, 'base64'));
  };
  const move = fraction => js(`(() => {
    const y = id => document.querySelector(id).getBoundingClientRect().top + scrollY;
    const [first, middle, last] = ['#assembled', '#separated', '#returned'].map(y);
    const top = innerWidth > 700 ? 0 : document.querySelector('.visual').clientHeight;
    const t = ${fraction};
    scrollTo(0, Math.floor((t <= .5 ? first + (middle-first)*t*2 : middle + (last-middle)*(t-.5)*2) - top));
  })()`);
  const pixels = () => js(`document.querySelector('canvas').toDataURL()`);
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    fault = '';
    const start = requests.length;
    const errorStart = errors.length;
    await viewport(w, h);
    await motion('no-preference');
    await nav();
    await until(() => js(visible), 'opening film frame');
    const opening = await pixels();
    await snapshot(`${w}-01-assembled`);
    await move(.5);
    await until(async () => await js(visible) && await pixels() !== opening, 'middle film frame');
    const middle = await pixels();
    await snapshot(`${w}-02-separated`);
    await move(1);
    await until(async () => await js(visible) && await pixels() !== middle, 'closing film frame');
    const end = await pixels();
    await snapshot(`${w}-03-reassembled`);
    await move(.5);
    await until(async () => await pixels() === middle, 'reverse to same middle frame');
    await js('scrollTo(0,0)');
    await until(async () => await pixels() === opening, 'reverse to same opening frame');
    await move(.81);
    await until(async () => await js(visible) && ![opening, middle, end].includes(await pixels()), 'jump to a distinct frame');
    const bytes = await js('stats.maxBytes');
    assert.ok(bytes > 0 && bytes <= 12 * 1024 ** 2, `decoded RGBA bytes: ${bytes}`);
    const prevWidth = await js('document.querySelector("canvas").width');
    await viewport(w - 30, h - 40);
    await until(() => js(`${visible} && document.querySelector('canvas').width !== ${prevWidth}`), 'resize and repaint');
    await viewport(w, h);
    await until(() => js(`${visible} && document.querySelector('canvas').width === ${prevWidth}`), 'restore capture viewport');
    await js(`document.querySelector('#returned a').click(); document.querySelector('summary').click()`);
    assert.equal(await js(`location.hash === '#details' && document.querySelector('details').open`), true);
    assert.equal(await js(`fetch(document.querySelector('a[download]').href).then(r => r.ok)`), true, 'scene download URL responds');
    await snapshot(`${w}-04-build-notes`);
    assert.equal(await js('document.documentElement.scrollWidth <= innerWidth'), true, 'no horizontal overflow');
    assert.ok(media(start).includes(`${demo}lift.mp4`) && media(start).includes(`${demo}return.mp4`));
    const midCheck = requests.length;
    await motion('reduce');
    await until(() => js(`!${visible} && document.querySelector('.story').classList.contains('static') && stats.live === 0`), 'mid-session reduced motion returns to poster');
    await move(.37);
    await delay(250);
    assert.deepEqual(media(midCheck), [], 'no enhanced requests after preference change');
    assert.deepEqual(errors.slice(errorStart), [], 'working page must have no console errors');
    await viewport(w, h);
    for (const save of [false, true]) {
      await send('Page.navigate', { url: 'about:blank' });
      await until(() => js(`location.href === 'about:blank'`), 'previous fixture unloaded');
      await motion(save ? 'no-preference' : 'reduce');
      const from = requests.length;
      await nav(undefined, save);
      await until(() => js(`(${image}) && document.querySelector('.story').classList.contains('static')`), save ? 'Save-Data poster' : 'reduced motion poster');
      assert.equal(await js(save ? 'navigator.connection.saveData' : `matchMedia('(prefers-reduced-motion: reduce)').matches`), true);
      await move(.8);
      await delay(250);
      assert.deepEqual(media(from), [], save ? 'Save-Data requests' : 'reduced motion requests');
      assert.equal(await js(visible), false);
    }
    await motion('reduce');
    const guarded = requests.length;
    await nav('/fixture');
    await until(() => js('Boolean(window.film)'), 'hardened fixture initialized');
    await js('film.draw(.5)');
    assert.deepEqual(media(guarded), [], 'module itself must not request enhanced media with reduced motion');
    await send('Page.navigate', { url: 'about:blank' });
    await until(() => js(`location.href === 'about:blank'`), 'guarded fixture unloaded');
    await motion('no-preference');
    for (fault of ['missing', 'corrupt']) {
      const from = requests.length;
      await nav();
      await until(() => media(from).includes(`${demo}lift.mp4`), `${fault} clip requested`);
      await delay(350);
      assert.equal(await js(`(${image}) && !${visible} && stats.live === 0`), true, `${fault} clip must leave the poster and stop decoding`);
      await snapshot(`${w}-${fault}-poster`);
    }
    fault = 'hold';
    await nav('/fixture');
    await until(() => held.size && js('stats.live === 1'), 'live worker awaiting vendor response');
    await js('film.dispose()');
    await until(() => held.size === 0, 'worker request canceled by dispose');
    assert.equal(await js(`stats.live === 0 && !${visible} && film.draw(.5) === false`), true);
    assert.deepEqual(external, [], `page requests outside ${origin}`);
    console.log(`${w}x${h}: scroll/reverse/jump, resize, working action, motion/Save-Data, mid-session change, missing/corrupt, dispose, local-only; peak clip bitmap bytes ${bytes}`);
  }
} finally {
  ws?.close();
  for (const res of held) res.destroy();
  server.closeAllConnections();
  server.close();
  chrome.kill();
  await closed.catch(() => {});
  await rm(profile, { recursive: true, force: true, maxRetries: 2 });
}
