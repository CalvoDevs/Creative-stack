import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { probe } from './probe.mjs';
import { summarize } from './summarize.mjs';

const require = createRequire(import.meta.url);
const usage = 'Usage: node scripts/collect.mjs <url> [--viewport desktop|mobile|both] [--theme light|dark] [--focus text] [--out dir]';
const sizes = { desktop: { width: 1440, height: 900, mobile: false }, mobile: { width: 390, height: 844, mobile: true } };
const stop = new AbortController();
for (const name of ['SIGINT', 'SIGTERM']) process.once(name, () => stop.abort(new Error(`interrupted (${name})`)));

function isHttp(url) {
  try {
    const u = new URL(url);
    return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password;
  } catch { return false; }
}

function options([url, ...args]) {
  if (!url) throw new Error(usage);
  if (!isHttp(url)) throw new Error('expected an http or https URL without credentials');
  const parsed = { url, viewport: 'both', theme: 'light', focus: null, out: null };
  const seen = new Set();
  while (args.length) {
    const flag = args.shift();
    const key = flag.slice(2);
    if (!flag.startsWith('--') || !['viewport', 'theme', 'focus', 'out'].includes(key) || seen.has(key)) {
      throw new Error(`unknown or duplicate option ${flag}\n${usage}`);
    }
    const value = args.shift();
    if (!value?.trim() || value.startsWith('--')) throw new Error(`${flag} requires a value\n${usage}`);
    parsed[key] = value;
    seen.add(key);
  }
  if (!['desktop', 'mobile', 'both'].includes(parsed.viewport)) throw new Error('--viewport must be desktop, mobile or both');
  if (!['light', 'dark'].includes(parsed.theme)) throw new Error('--theme must be light or dark');
  return parsed;
}

async function connect(profile, exited) {
  const deadline = Date.now() + 8_000;
  let port, endpoint;
  while (Date.now() < deadline) {
    stop.signal.throwIfAborted();
    if (exited()) throw new Error('Chrome exited before opening its debugging endpoint');
    const content = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(error => {
      if (error.code !== 'ENOENT') throw error;
      return '';
    });
    [port, endpoint] = content.trim().split('\n');
    if (/^\d+$/.test(port) && endpoint?.startsWith('/devtools/browser/')) break;
    await sleep(50, undefined, { signal: stop.signal });
  }
  if (!/^\d+$/.test(port) || !endpoint?.startsWith('/devtools/browser/')) throw new Error('Chrome debugging endpoint timed out');
  const socket = new WebSocket(`ws://127.0.0.1:${port}${endpoint}`);
  try {
    await new Promise((ok, fail) => {
      const timer = setTimeout(() => fail(new Error('Chrome WebSocket timed out')), 4_000);
      socket.addEventListener('open', () => { clearTimeout(timer); ok(); }, { once: true });
      socket.addEventListener('error', () => { clearTimeout(timer); fail(new Error('Chrome WebSocket failed')); }, { once: true });
    });
  } catch (error) {
    socket.close();
    throw error;
  }
  let id = 0;
  const pending = new Map();
  const listeners = new Set();
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.id) pending.get(message.id)?.(message);
    else for (const listener of listeners) listener(message);
  });
  socket.addEventListener('close', () => {
    for (const finish of pending.values()) finish({ error: { message: 'Chrome connection closed' } });
  });
  return {
    listeners,
    close: () => socket.close(),
    async send(method, params = {}, sessionId, timeout = 10_000) {
      if (method !== 'Browser.close') stop.signal.throwIfAborted();
      if (socket.readyState !== WebSocket.OPEN) throw new Error('Chrome connection is not open');
      const request = ++id;
      let timer;
      try {
        return await new Promise((ok, fail) => {
          timer = setTimeout(() => fail(new Error(`${method} timed out`)), timeout);
          pending.set(request, ({ result, error }) => error ? fail(new Error(`${method}: ${error.message}`)) : ok(result));
          socket.send(JSON.stringify({ id: request, method, params, sessionId }));
        });
      } finally {
        clearTimeout(timer);
        pending.delete(request);
      }
    },
  };
}

async function withChrome(task) {
  const profile = await mkdtemp(join(tmpdir(), 'ui-unslopper-profile-'));
  let child, devtools, settled = false;
  try {
    child = spawn(process.env.CHROME_PATH || '/usr/bin/google-chrome', [
      '--headless', '--password-store=basic', `--user-data-dir=${profile}`, '--remote-debugging-address=127.0.0.1',
      '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
      '--disable-background-networking', '--disable-breakpad', '--disable-features=MediaRouter,Translate,OptimizationHints',
      '--enable-automation', '--disable-search-engine-choice-screen', '--disable-sync',
      '--disable-crash-reporter', '--mute-audio', 'about:blank',
    ], { stdio: 'ignore', detached: true, env: { ...process.env, XDG_CONFIG_HOME: profile, XDG_CACHE_HOME: profile, XDG_DATA_HOME: profile } });
    const done = new Promise(resolve => {
      child.once('exit', () => { settled = true; resolve(); });
      child.once('error', () => { settled = true; resolve(); });
    });
    try {
      await new Promise((ok, fail) => { child.once('spawn', ok); child.once('error', fail); });
    } catch (error) { throw new Error(`cannot launch Chrome (${error.code})`); }
    try {
      devtools = await connect(profile, () => settled);
      return await task(devtools);
    } finally {
      if (devtools) {
        await devtools.send('Browser.close', {}, undefined, 1_500).catch(() => {});
        devtools.close();
      }
      if (!settled) await Promise.race([done, sleep(2_000, undefined, { ref: false })]);
      // Chrome may have helper processes left in this invocation's process group.
      try { process.kill(-child.pid, 'SIGKILL'); } catch (error) { if (error.code !== 'ESRCH') throw error; }
      await done;
    }
  } finally {
    await rm(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}

async function collectView(devtools, config, name, axeSource) {
  const viewport = sizes[name];
  // Use a new context per viewport so cookies and site state cannot carry over.
  const { browserContextId } = await devtools.send('Target.createBrowserContext');
  const { targetId } = await devtools.send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await devtools.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (method, params, timeout) => devtools.send(method, params, sessionId, timeout);
  let lastActivity = Date.now(), blockedRequests = 0, interceptionError;
  const inFlight = new Set();
  // Track and guard the inspected page's traffic; no cookies, URLs or POST payloads go into evidence.
  const onEvent = ({ sessionId: owner, method, params }) => {
    if (owner !== sessionId) return;
    if (method === 'Network.requestWillBeSent') {
      inFlight.add(params.requestId);
      lastActivity = Date.now();
    } else if (['Network.loadingFinished', 'Network.loadingFailed'].includes(method)) {
      inFlight.delete(params.requestId);
      lastActivity = Date.now();
    } else if (method === 'Fetch.requestPaused') {
      const { requestId, request } = params;
      const allowed = ['GET', 'HEAD', 'OPTIONS'].includes(request.method) && isHttp(request.url);
      if (!allowed) blockedRequests++;
      const action = allowed ? send('Fetch.continueRequest', { requestId }) :
        send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' });
      action.catch(error => {
        // A cancelled request can disappear between the pause event and our reply.
        if (!/Invalid InterceptionId\.?$/.test(error.message)) interceptionError ??= error;
      });
    }
  };
  devtools.listeners.add(onEvent);
  try {
    await send('Page.enable');
    await send('Network.enable');
    await send('Network.setBypassServiceWorker', { bypass: true });
    await send('Network.setBlockedURLs', { urls: ['ws://*', 'wss://*'] });
    await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
    await send('Emulation.setDeviceMetricsOverride', { ...viewport, deviceScaleFactor: 1, screenWidth: viewport.width, screenHeight: viewport.height });
    if (viewport.mobile) {
      await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      const { userAgent } = await devtools.send('Browser.getVersion');
      await send('Emulation.setUserAgentOverride', {
        userAgent: userAgent.replace(/\([^)]*\)/, '(Linux; Android 13; Mobile)').replace('HeadlessChrome/', 'Chrome/').replace(' Safari/', ' Mobile Safari/'),
        platform: 'Android',
      });
    }
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: config.theme }] });
    const navigation = await send('Page.navigate', { url: config.url });
    if (navigation.errorText) throw new Error(`navigation failed: ${navigation.errorText}`);
    if (navigation.isDownload) throw new Error('URL returned a download, not a page');
    const { executionContextId } = await send('Page.createIsolatedWorld', { frameId: navigation.frameId, worldName: 'ui-unslopper' });
    async function evaluate(expression, timeout) {
      const { result, exceptionDetails } = await send('Runtime.evaluate', {
        expression, contextId: executionContextId, awaitPromise: true, returnByValue: true,
      }, timeout);
      if (exceptionDetails) throw new Error('browser probe could not evaluate the page');
      return result.value;
    }
    if (!isHttp(await evaluate('location.href'))) throw new Error('navigation did not produce an HTTP(S) page');
    const waitStarted = Date.now();
    const timeoutMs = 4_000, quietMs = 500;
    let idle = false;
    do {
      if (interceptionError) throw interceptionError;
      if (inFlight.size === 0 && Date.now() - lastActivity >= quietMs && await evaluate('document.readyState !== "loading"')) {
        idle = true;
        break;
      }
      await sleep(65, undefined, { signal: stop.signal });
    } while (Date.now() - waitStarted < timeoutMs);
    const network = { idle, waitedMs: Date.now() - waitStarted, quietMs, timeoutMs, pendingAtEnd: inFlight.size };
    const screenshot = async (file, clip) => {
      const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!clip, ...(clip && { clip }) });
      return [file, Buffer.from(data, 'base64')];
    };
    const viewportShot = await screenshot(`${name}-viewport.png`);
    const { cssContentSize } = await send('Page.getLayoutMetrics');
    const width = Math.ceil(Math.max(viewport.width, cssContentSize.width));
    const height = Math.ceil(Math.max(viewport.height, cssContentSize.height));
    // Bound raster size on very tall or broken pages; report the cut rather than hide it.
    const capturedWidth = Math.min(width, 4096);
    const capturedHeight = Math.min(height, 32_000, Math.floor(32_000_000 / capturedWidth));
    const fullShot = await screenshot(`${name}-full.png`, { x: 0, y: 0, width: capturedWidth, height: capturedHeight, scale: 1 });
    const measurements = await evaluate(`(${probe.toString()})(${viewport.mobile ? 44 : 36})`);
    const axe = await evaluate(`(async () => {
      ${axeSource}\n;
      const results = await axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }, resultTypes: ['violations', 'incomplete'] });
      const slim = entries => entries.map(({ id, impact, description, help, helpUrl, tags, nodes }) => ({
        id, impact, description, help, helpUrl, tags,
        nodes: nodes.map(({ target, impact, failureSummary }) => ({ target, impact, failureSummary })),
      }));
      return { version: results.testEngine.version, violations: slim(results.violations), incomplete: slim(results.incomplete) };
    })()`, 15_000);
    const { nodes } = await send('Accessibility.getFullAXTree', { frameId: navigation.frameId });
    const axTree = nodes.map(({ value, ...node }) => node);
    const keyboard = { steps: [], limit: 40, stopped: 'limit' };
    const visited = new Set();
    for (let i = 0; i < keyboard.limit; i++) {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      const step = await evaluate('globalThis.__uiUnslopperFocus()');
      if (!step) { keyboard.stopped = 'focus left document'; break; }
      if (visited.has(step.selector)) { keyboard.stopped = 'repeated target'; break; }
      visited.add(step.selector);
      keyboard.steps.push(step);
      if (!step.comparable || step.frame) continue;
      if (!step.changed || step.obscured || !step.inViewport) {
        measurements.flags.push({ rule: 'focus-indicator-candidate', selector: step.selector, pattern: step.pattern,
          details: { changed: step.changed, obscured: step.obscured, inViewport: step.inViewport } });
      }
    }
    if (interceptionError) throw interceptionError;
    network.blockedRequests = blockedRequests;
    return {
      files: [viewportShot, fullShot],
      evidence: {
        resolvedUrl: await evaluate('location.href'), viewport, network,
        screenshots: { viewport: viewportShot[0], full: fullShot[0], contentSize: { width, height },
          capturedSize: { width: capturedWidth, height: capturedHeight }, clipped: width !== capturedWidth || height !== capturedHeight },
        measurements, axe, axTree, keyboard,
      },
    };
  } finally {
    devtools.listeners.delete(onEvent);
    await devtools.send('Target.disposeBrowserContext', { browserContextId }).catch(() => {});
  }
}

async function main(args) {
  if (args.length === 1 && ['--help', '-h'].includes(args[0])) {
    console.log(`${usage}\nDefaults: both viewports, light theme, and a fresh temporary output directory. --out must not exist. --focus annotates the evidence, without filtering checks. Start with summary.json next to the printed evidence.json path.`);
    return;
  }
  const config = options(args);
  const axeSource = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8');
  // Capture fully and close Chrome before creating any output directory.
  const { browser, results } = await withChrome(async devtools => {
    const { product: browser } = await devtools.send('Browser.getVersion');
    const results = [];
    for (const name of config.viewport === 'both' ? Object.keys(sizes) : [config.viewport]) {
      results.push([name, await collectView(devtools, config, name, axeSource)]);
    }
    return { browser, results };
  });
  const evidence = { url: config.url, theme: config.theme, focus: config.focus, browser, collectedAt: new Date().toISOString(),
    views: Object.fromEntries(results.map(([name, { evidence }]) => [name, evidence])) };
  const out = config.out ? resolve(config.out) : await mkdtemp(join(tmpdir(), 'ui-unslopper-evidence-'));
  if (config.out) await mkdir(out);
  try {
    for (const [, { files }] of results) for (const [file, data] of files) await writeFile(join(out, file), data, { flag: 'wx' });
    await writeFile(join(out, 'evidence.json'), `${JSON.stringify(evidence)}\n`, { flag: 'wx' });
    await writeFile(join(out, 'summary.json'), summarize(evidence), { flag: 'wx' });
  } catch (error) {
    await rm(out, { recursive: true, force: true });
    throw error;
  }
  console.log(join(out, 'evidence.json'));
}

try { await main(process.argv.slice(2)); }
catch (error) { console.error(`ui-unslopper: ${error.message}`); process.exitCode = 1; }
