import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdtemp, mkdir, readdir, readFile, rm, stat, symlink, writeFile } from "node:fs/promises";
import { createServer as httpServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { once } from "node:events";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { chromium } from "playwright-core";
import { chromeAccess, matchesChromeFlags } from "../dist/chrome.js";
import { createServer } from "../dist/server.js";
import { receiveOriginal, validateOriginalSource, watchProject } from "../dist/flow.js";
import { saveOriginal, Stop } from "../dist/files.js";

const project = ["11111111", "2222", "4333", "8444", "555555555555"].join("-");
const otherProject = ["aaaaaaaa", "bbbb", "4ccc", "8ddd", "eeeeeeeeeeee"].join("-");
const testChrome = process.env.FLOW_IMAGES_CHROME ?? "/opt/google/chrome/chrome";
let origin, alternateOrigin, contentOrigin, projectPage, http, contentHttp;
const signedQuery = "signature=must-not-leak";
const sourceError = "Flow original source check failed. Nothing was saved; inspect the project.";
const overflowingWarning = '<div aria-live="polite" style="height:0;width:200px;position:relative"><span style="position:absolute;top:0">Inspect this warning</span></div>';
const signedWarning = `Inspect https://example.invalid/image?${signedQuery}`;
const compositeGenerated = `<style>#composition::after{content:'Inspect this warning';display:block}</style><div class="notice" id="composition">Downloading your image… Dismiss</div>`;
const descendantGenerated = `<style>#generated-child::after{content:'Inspect this warning';display:block}</style><div class="notice" id="zero-notice" style="height:0;width:200px;position:relative"><span hidden>Hidden label</span><span id="generated-child" style="position:absolute;left:0;top:0"></span></div>`;
const zeroSnackbarHidden = '<mat-snack-bar-container aria-live="polite" style="display:block;width:100px;height:0"><span hidden>hidden DOM label</span></mat-snack-bar-container>';
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aEFsAAAAASUVORK5CYII=", "base64");
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xd9]); // Minimal fixture for the existing byte-signature check.
const costError = "Flow must display exactly one quote of 0 credits. Nothing was generated.";
const projectError = "Open the configured Flow project grid in the dedicated Chrome window.";
const originError = "Not on the Flow origin. Open the configured project in the dedicated Chrome window.";
const outputError = "Output directory must be an absolute, normalized path with trusted, non-symlink directories.";
const tools = ["flow_generate", "flow_status", "flow_wait"];
const prompt = "A cobalt mug";
let browser, scratch;
const fixtures = new Map();

before(async () => {
  scratch = await mkdtemp(join(process.env.TMPDIR ? tmpdir() : "/var/tmp", "flow-images-test-"));
  const content = (req, res) => {
    const url = new URL(req.url, origin);
    if (!url.pathname.startsWith("/image/")) return false;
    const mode = url.searchParams.get("fixture");
    const cors = { "access-control-allow-origin": "*", "cache-control": "no-store" };
    if (req.method === "OPTIONS") {
      res.writeHead(204, { ...cors, "access-control-allow-headers": "x-flow-test", "access-control-allow-methods": "GET" }).end();
    } else if (mode === "redirect") {
      res.writeHead(302, { ...cors, location: `${alternateOrigin}${url.pathname}?${signedQuery}` }).end();
    } else if (mode === "relay") {
      res.writeHead(302, { ...cors, location: `${contentOrigin}${url.pathname}?${signedQuery}` }).end();
    } else if (mode === "wrong path") {
      res.writeHead(302, { ...cors, location: `${contentOrigin}/image/wrong-id?${signedQuery}` }).end();
    } else {
      res.writeHead(mode === "failed" ? 404 : 200, { ...cors, "content-type": "image/jpeg" }).end(jpeg);
    }
    return true;
  };
  http = httpServer((req, res) => {
    if (content(req, res)) return;
    if (req.url === "/oversized-original" || req.url === "/interrupted-original") {
      res.writeHead(200, { "content-type": "image/jpeg", "content-disposition": 'attachment; filename="partial.jpg"',
        "content-length": req.url === "/oversized-original" ? 33 * 1024 * 1024 : 1024 * 1024 });
      res.flushHeaders();
      res.write(jpeg);
      if (req.url === "/interrupted-original") res.write(Buffer.alloc(64 * 1024));
      return;
    }
    const redirects = { "/redirect-download": alternateOrigin + "/return-download", "/return-download": origin + "/original.png", "/return-project": projectPage };
    if (req.url === `/project/${project}?leave`) { res.writeHead(302, { location: alternateOrigin + "/return-project" }).end(); return; }
    if (redirects[req.url]) { res.writeHead(302, { location: redirects[req.url] }).end(); return; }
    if (["/original.png", "/thumbnail"].includes(req.url)) {
      const attachment = req.url === "/original.png" ? { "content-disposition": 'attachment; filename="untrusted-name.png"' } : {};
      res.writeHead(200, { "content-type": "image/png", ...attachment }).end(png); return;
    }
    const config = fixtures.get(req.headers["x-flow-test"]);
    if (!config) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(fakePage(config));
  });
  await new Promise((resolve, reject) => { http.once("error", reject); http.listen(0, "127.0.0.1", resolve); });
  origin = `http://127.0.0.1:${http.address().port}`;
  alternateOrigin = origin.replace("127.0.0.1", "localhost");
  contentHttp = httpServer((req, res) => { if (!content(req, res)) res.writeHead(404).end(); });
  await new Promise((resolve, reject) => { contentHttp.once("error", reject); contentHttp.listen(0, "127.0.0.1", resolve); });
  contentOrigin = `http://127.0.0.1:${contentHttp.address().port}`;
  projectPage = `${origin}/project/${project}`;

});
after(async () => {
  try { await browser?.close(); }
  finally {
    await Promise.all([http, contentHttp].filter(server => server?.listening).map(server =>
      new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))));
    if (scratch) await rm(scratch, { recursive: true, force: true });
  }
});

const announcer = '<div class="cdk-live-announcer-element cdk-visually-hidden" aria-live="polite"></div>';
const warningError = "Flow displayed a warning. Stop and inspect the dedicated Chrome window.";
const emptyNoticeError = `${warningError} Flow displayed a notice without text.`;
const flowQuote = "Generating will use 0 credits";
const downloadingText = "Downloading your image…\nDismiss";
const downloadedText = "check_circle\nYour image has been downloaded!\nDismiss";
const snack = (text, attributes = "") => `<mat-snack-bar-container class="mat-mdc-snack-bar-container flow-snackbar-panel" ${attributes}>${text.replaceAll("\n", "<br>")}</mat-snack-bar-container>`;
const emptySnackbar = snack("<span></span>", 'data-empty-snackbar style="display:block; width:356px; height:34px"');
const emptyLiveRegion = '<div data-download-live aria-live="polite" style="width:354px; height:0"></div>';

function fakePage({ quotes = [flowQuote], notice = "", afterStart = "", failure = false, nextQuote, nextProject, directDownload = false, alternateDownload = false, redirectDownload = false, originalLabel = "2K Original size (2K)", blobFixture = "", downloadFixture = "", downloadNotice = "", snackbarDelay = 100, menuBackdrop = false, late, atClick, wrong, noResult = false, nativeDialog = false, icon = true, liveAnnouncer = true, trailingNewline = false } = {}) {
  const direct = directDownload || alternateDownload || redirectDownload || ["oversized", "interrupted"].includes(downloadFixture);
  const originalUrl = alternateDownload ? alternateOrigin + "/original.png" : redirectDownload ? "/redirect-download" :
    ["oversized", "interrupted"].includes(downloadFixture) ? `/${downloadFixture}-original` : "/original.png";
  return `<!DOCTYPE html><html lang="en"><style>.cdk-visually-hidden { position: absolute; width: 1px; height: 1px; clip-path: inset(50%); overflow: hidden; }</style><body>
    ${liveAnnouncer ? announcer : ""}${notice}<flow-project-page><flow-prompt-box>
    <button aria-pressed="false">Flow Agent</button>
    <div contenteditable="true" class="ProseMirror"></div>
    <button id="settings-trigger" aria-label="Settings trigger">🍌 Nano Banana 3 crop_16_9 x1</button>
    <button id="start">Start generation</button>
    </flow-prompt-box></flow-project-page>
    <div id="settings" class="cdk-overlay-pane" hidden>
      <button role="radio" aria-checked="${wrong !== "mode"}" name="mat-button-toggle-group-1">${icon ? '<mat-icon style="display:block" aria-hidden="true">image</mat-icon>' : ""}Image</button>
      <button role="radio" aria-checked="${wrong === "mode"}" name="mat-button-toggle-group-1">${icon ? '<mat-icon style="display:block" role="img" aria-hidden="true">videocam</mat-icon>' : ""}Video</button>
      <button role="radio" aria-checked="${wrong !== "count"}" name="mat-button-toggle-group-2">x1</button>
      <button role="radio" aria-checked="${wrong === "count"}" name="mat-button-toggle-group-2">x2</button>
      <button>Select model family</button>
      ${quotes.map(q => `<div class="credit-cost-label"><a class="credit-cost-link" href="#credits">${q}</a></div>`).join("")}
    </div>
    <div id="grid"></div>
    <div id="download-notices"></div>
    <button id="probe" onclick="probes++">Probe</button>
    <script>
    let starts = 0, retries = 0, downloads = 0, presses = 0, probes = 0;
    const startClicks = [], paidClicks = [];
    let menuEscapes = 0, backdropClicks = 0;
    const settings = document.querySelector('#settings');
    const editor = document.querySelector('.ProseMirror');
    const selectSecond = group => document.querySelectorAll('button[name="mat-button-toggle-group-' + group + '"]').forEach((button, i) => button.setAttribute('aria-checked', String(i === 1)));
    if (${trailingNewline}) editor.addEventListener('input', () => {
      editor.append(document.createElement('br'), document.createElement('br'));
    });
    let openings = 0;
    document.querySelector('#settings-trigger').onclick = () => {
      settings.hidden = !settings.hidden;
      if (!settings.hidden && ++openings === 2) {
        const nextQuote = ${JSON.stringify(nextQuote ?? null)};
        const nextProject = ${JSON.stringify(nextProject ?? null)};
        if (nextQuote) document.querySelector('.credit-cost-link').textContent = nextQuote;
        if (nextProject) history.pushState(null, '', nextProject);
        const late = ${JSON.stringify(late ?? null)};
        if (${nativeDialog}) setTimeout(() => alert('Confirma tu actividad.'), 0);
        if (late) {
          document.querySelector('#start').disabled = true;
          setTimeout(() => {
            if (late === 'cost') document.querySelector('.credit-cost-link').textContent = 'Generating will use 10 credits';
            if (late === 'mode') selectSecond(1);
            if (late === 'count') selectSecond(2);
            if (late === 'announcer') document.querySelector('.cdk-live-announcer-element').textContent = 'Check the account.';
            if (late === 'model') document.querySelector('#settings-trigger').textContent = 'Nano Banana 2 Lite';
            if (late === 'prompt') document.querySelector('.ProseMirror').textContent = 'Different prompt';
            if (late === 'navigation' && !sessionStorage.departed) {
              sessionStorage.departed = 'yes'; location.href = location.pathname + '?leave'; return;
            }
            document.querySelector('#start').disabled = false;
          }, 800);
        }
      }
    };
    window.addEventListener('keydown', e => { if (e.key === 'Escape') settings.hidden = true; });
    const start = document.querySelector('#start');
    const atClick = ${JSON.stringify(atClick ?? null)};
    start.addEventListener('pointerdown', e => {
      if (!e.isTrusted) return;
      presses++;
      if (atClick === 'cost') document.querySelector('.credit-cost-link').textContent = 'Generating will use 10 credits';
      if (atClick === 'model') document.querySelector('#settings-trigger').textContent = 'Nano Banana 2 Lite';
      if (atClick === 'prompt') editor.textContent = 'Different prompt';
      if (atClick === 'notice') document.querySelector('.cdk-live-announcer-element').textContent = 'Check the account.';
    });
    if (atClick === 'stop') window.addEventListener('click', e => {
      if (e.target === start) e.stopImmediatePropagation();
    }, true);
    function addShadowNotice(depth, html) {
      const host = document.querySelector('#download-notices').appendChild(document.createElement('div'));
      let root = host.attachShadow({ mode: 'open' });
      for (let i = 1; i < depth; i++) root = root.appendChild(document.createElement('div')).attachShadow({ mode: 'open' });
      root.innerHTML = html;
      return host;
    }
    function showResult(mediaId = 'result-1') {
        document.querySelector('#grid').innerHTML = ${JSON.stringify(afterStart || (failure
          ? '<flow-grid-tile-container><flow-error-tile>Generation failed <button id="retry">Retry</button></flow-error-tile></flow-grid-tile-container>'
          : `<flow-grid-tile-container><flow-image-tile><img src="/thumbnail" data-media-id="result-1"></flow-image-tile><button id="more">More options</button></flow-grid-tile-container>
            <div id="download" role="menuitem" aria-haspopup="menu" hidden>Download</div><div id="submenu" role="menu" hidden>
            ${originalLabel ? `<a id="original" role="menuitem" href="${originalUrl}">${originalLabel}</a>` : ""}
            <button role="menuitem" aria-disabled="true" id="upscale4">4K Upscaled</button><a href="#upgrade4">Upgrade</a>
            <button role="menuitem" aria-disabled="true" id="upscale8">8K Upscaled</button><a href="#upgrade8">Upgrade</a></div>`))}.replace('data-media-id="result-1"', 'data-media-id="' + mediaId + '"');
        const retry = document.querySelector('#retry');
        if (retry) retry.onclick = () => { retries++; };
        const more = document.querySelector('#more');
        const download = document.querySelector('#download');
        const closeMenu = () => {
          document.querySelector('.cdk-overlay-backdrop')?.remove();
          more.removeAttribute('aria-expanded');
          more.disabled = false;
          download.hidden = true;
          document.querySelector('#submenu').hidden = true;
        };
        if (more) more.onclick = () => {
          more.setAttribute('aria-expanded', 'true');
          more.disabled = ${menuBackdrop}; // Model the backdrop intercepting a second click on More options.
          if (${menuBackdrop}) {
            const backdrop = document.createElement('div');
            backdrop.className = 'cdk-overlay-backdrop';
            backdrop.style.cssText = 'position:fixed;inset:0;pointer-events:none';
            backdrop.onclick = () => { backdropClicks++; closeMenu(); };
            document.body.append(backdrop);
          }
          download.hidden = false;
          download.tabIndex = -1;
          download.focus();
        };
        document.onkeydown = e => {
          if (e.key !== 'Escape' || !more?.hasAttribute('aria-expanded')) return;
          menuEscapes++;
          closeMenu();
        };
        if (download) download.onclick = () => {
          document.querySelector('#submenu').hidden = false;
          if (${JSON.stringify(blobFixture)} === 'before arm') {
            const menu = document.querySelector('#submenu');
            menu.hidden = true;
            fetch(${JSON.stringify(contentOrigin + "/image/result-1?" + signedQuery)}).then(res => res.blob()).then(() => { menu.hidden = false; });
          }
        };
        document.querySelectorAll('#submenu [aria-disabled=true], #submenu [href^="#upgrade"]').forEach(option => {
          option.onclick = e => { paidClicks.push(option.textContent); e.preventDefault(); };
        });
        const original = document.querySelector('#original');
        if (original) original.onclick = async e => {
          downloads++;
          closeMenu();
          if (${direct}) return;
          e.preventDefault();
          if (${JSON.stringify(downloadFixture)} === 'timeout') return;
          const notices = document.querySelector('#download-notices');
          notices.innerHTML = ${JSON.stringify(snack(downloadingText) + downloadNotice)};
          const downloading = notices.firstElementChild;
          const fixture = ${JSON.stringify(blobFixture)};
          const host = fixture === 'wrong host' || fixture === 'relay' ? ${JSON.stringify(alternateOrigin)} : ${JSON.stringify(contentOrigin)};
          const id = fixture === 'wrong media' ? 'wrong-id' : mediaId;
          const url = host + '/image/' + id + '?' + ${JSON.stringify(signedQuery)} + '&fixture=' + fixture;
          const fallback = new Blob([Uint8Array.of(255, 216, 255, 217)], { type: 'image/jpeg' });
          const bytes = fixture === 'missing fetch' || fixture === 'before arm' ? fallback :
            await fetch(url, { method: fixture === 'wrong method' ? 'POST' : 'GET' }).then(res => res.blob()).catch(() => fallback);
          if (fixture === 'duplicate') await fetch(url + '&second=1').then(res => res.blob());
          const template = document.createElement('template');
          template.innerHTML = ${JSON.stringify(snack(downloadedText))};
          const downloaded = template.content.firstElementChild;
          notices.prepend(downloaded);
          setTimeout(() => { downloading.remove(); downloaded.remove(); }, ${snackbarDelay});
          const link = document.createElement('a');
          link.href = URL.createObjectURL(fixture === 'different bytes' ? new Blob([bytes, 'other bytes'], { type: 'image/jpeg' }) : bytes);
          link.download = 'Cobalt-blue_ceramic_mug_result-1.jpg';
          if (${JSON.stringify(downloadFixture)} === 'foreign frame') {
            const frame = document.createElement('iframe');
            frame.hidden = true;
            document.body.append(frame);
            frame.contentDocument.adoptNode(link).click();
          } else {
            link.click();
            if (${JSON.stringify(downloadFixture)} === 'two downloads') link.click();
          }
          URL.revokeObjectURL(link.href);
        };
    }
    start.onclick = e => {
      startClicks.push(e.isTrusted);
      if (!e.isTrusted) return;
      starts++;
      sessionStorage.totalStarts = String(Number(sessionStorage.totalStarts ?? '0') + 1);
      if (!${noResult}) setTimeout(() => showResult('result-' + starts), 120);
    };
    </script></body></html>`;
}

async function attachedChrome(t, root, outputDir) {
  const profile = join(root, "chrome-profile");
  await mkdir(profile, { mode: 0o700 });
  const child = spawn(testChrome, ["--headless", "--no-first-run", "--disable-background-networking",
    "--remote-debugging-port=0", "--remote-debugging-address=127.0.0.1", `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
  const exited = once(child, "close");
  void exited.catch(() => {});
  let chrome;
  t.after(async () => {
    try { await chrome?.close(); }
    finally { child.kill(); await exited; }
  });
  let endpoint;
  for (let n = 0; n < 100 && !endpoint; n++) {
    const active = await readFile(join(profile, "DevToolsActivePort"), "utf8").catch(error => {
      if (error.code !== "ENOENT") throw error;
    });
    if (active) {
      const [port, path] = active.trim().split("\n");
      assert.notEqual(port, "9333");
      endpoint = `ws://127.0.0.1:${port}${path}`;
    } else {
      if (child.exitCode !== null) throw new Error(`Fixture Chrome exited: ${child.exitCode}`);
      await pause(50);
    }
  }
  assert.ok(endpoint, "Fixture Chrome did not publish its debugger endpoint");
  chrome = chromeAccess(outputDir, async () => ({ pid: child.pid, endpoint: async () => endpoint }));
  return chrome;
}

async function setup(t, config = {}) {
  const root = await mkdtemp(join(scratch, "case-"));
  fixtures.set(root, config);
  t.after(() => { fixtures.delete(root); });
  const outputDir = join(root, "output");
  await mkdir(outputDir, { mode: 0o700 });
  let page, chrome;
  if (config.attach) {
    chrome = await attachedChrome(t, root, outputDir);
    page = await chrome.getPage();
    await page.setExtraHTTPHeaders({ "x-flow-test": root });
  } else {
    browser ??= await chromium.launch({ executablePath: testChrome, artifactsDir: scratch });
    const context = await browser.newContext({ acceptDownloads: true, serviceWorkers: "block", extraHTTPHeaders: { "x-flow-test": root } });
    t.after(() => context.close());
    page = await context.newPage();
  }
  await page.goto(config.url ?? (config.path ? origin + config.path : projectPage));
  const requested = (await config.output?.({ root, outputDir })) ?? outputDir;
  const stateDir = join(root, ".flow-images");
  const armDownload = chrome ? (page => chrome.armDownload(page, config.downloadTimeout)) : async page => {
    let download;
    return {
      async receive(click) {
        const delivery = page.waitForEvent("download", { timeout: 15000 });
        void delivery.catch(() => {});
        await click();
        return download = await delivery;
      },
      async close() { await download?.delete(); },
    };
  };
  const restart = async () => {
    const mcp = createServer({ origin, contentOrigin, project, outputDir: requested, stateDir, getPage: config.getPage ?? (async () => page),
      armDownload, resultTimeout: config.resultTimeout ?? (config.noResult ? 600 : undefined) });
    const client = new Client({ name: "local-test", version: "1" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await mcp.connect(serverTransport);
    await client.connect(clientTransport);
    let closed = false;
    const close = async () => { if (!closed) { closed = true; await client.close(); await mcp.close(); } };
    t.after(close);
    return { client, close };
  };
  const counts = () => page.evaluate(() => [Number(sessionStorage.totalStarts ?? '0'), retries, downloads, document.querySelector('.ProseMirror').innerText]);
  return { ...await restart(), restart, page, armDownload, outputDir, counts, stateDir, root };
}

async function invoke(client, name, args = {}) {
  const result = await client.callTool({ name, arguments: args });
  assert.equal(result.content.length, 1);
  assert.equal(result.content[0].type, "text");
  return { error: result.isError === true, text: result.content[0].text };
}

async function rejected(t, config, error) {
  const { client, outputDir, counts } = await setup(t, config);
  assert.deepEqual(await invoke(client, "flow_generate", { prompt }), { error: true, text: error });
  assert.deepEqual(await counts(), [0, 0, 0, ""]);
  assert.deepEqual(await readdir(outputDir), []);
}

async function submitted(client) {
  const start = await invoke(client, "flow_generate", { prompt });
  assert.equal(start.error, false, start.text);
  const { job_id, state } = JSON.parse(start.text);
  assert.equal(state, "pending");
  assert.match(job_id, /^[a-f0-9-]{36}$/);
  return job_id;
}

async function terminal(client, job_id) {
  for (const deadline = performance.now() + 40_000; performance.now() < deadline;) {
    const result = await invoke(client, "flow_wait", { job_id });
    if (result.error) return result;
    const payload = JSON.parse(result.text);
    if (payload.state !== "pending") return payload;
    await pause(100);
  }
  assert.fail("MCP job did not reach a terminal state");
}

test("stdio advertises the exact image-only tool list", async t => {
  const transport = new StdioClientTransport({
    command: process.execPath, args: [fileURLToPath(new URL("../dist/index.js", import.meta.url))],
    env: { FLOW_IMAGES_PROJECT: project, HOME: scratch }, stderr: "pipe",
  });
  let stderr = "";
  transport.stderr.on("data", chunk => { stderr += chunk; });
  const client = new Client({ name: "local-test", version: "1" });
  t.after(() => client.close());
  await client.connect(transport);
  assert.equal(client.getServerVersion().name, "flow-images");
  assert.deepEqual((await client.listTools()).tools.map(tool => tool.name).sort(), tools);
  assert.equal(stderr, "");
});

const chromeProfile = "/fixture/.flow-images/chrome-profile";
const chromeBinary = "/fixture/bin/chrome";
const chromeTitle = `${chromeBinary} --user-data-dir=${chromeProfile} --remote-debugging-port=9333 --remote-debugging-address=127.0.0.1 --password-store=basic --no-first-run --no-default-browser-check https://flow.google.com/?hl=en`;

test("config: Chrome ownership uses the configured binary in a flattened title", () => {
  assert.equal(matchesChromeFlags(`${chromeTitle}\0`, chromeProfile, 9333, chromeBinary), true);
  assert.equal(matchesChromeFlags(`${chromeTitle}\0`, chromeProfile, 9333, `${chromeBinary}-other`), false);
});

test("config: stdio validates the home output, override, Chrome path and project without connecting", async t => {
  const home = await mkdtemp(join(scratch, "home-"));
  await symlink(scratch, join(home, "flow-images"));
  const invalidChrome = join(home, "missing-chrome");
  const chromeError = "Set FLOW_IMAGES_CHROME to the absolute path of a Google Chrome or Chromium binary (not a custom launcher script).";
  for (const [extra, expected] of [
    [{}, outputError],
    [{ FLOW_IMAGES_OUTPUT: home }, chromeError],
    [{ FLOW_IMAGES_OUTPUT: home, FLOW_IMAGES_CHROME: "/usr/bin/true" }, chromeError],
    [{ FLOW_IMAGES_OUTPUT: "relative" }, outputError],
    [{ FLOW_IMAGES_PROJECT: "" }, "Set FLOW_IMAGES_PROJECT to the exact UUID from the Flow project URL."],
    [{ FLOW_IMAGES_PROJECT: "not-a-project" }, "Set FLOW_IMAGES_PROJECT to the exact UUID from the Flow project URL."],
  ]) {
    const transport = new StdioClientTransport({
      command: process.execPath, args: [fileURLToPath(new URL("../dist/index.js", import.meta.url))],
      env: { HOME: home, FLOW_IMAGES_PROJECT: project, FLOW_IMAGES_CHROME: invalidChrome, ...extra }, stderr: "pipe",
    });
    let stderr = "";
    transport.stderr.on("data", chunk => { stderr += chunk; });
    const client = new Client({ name: "local-test", version: "1" });
    try {
      await client.connect(transport);
      for (const [name, args] of [["flow_status", {}], ["flow_generate", { prompt }]]) {
        assert.deepEqual(await invoke(client, name, args), { error: true, text: expected });
      }
      assert.deepEqual(await readdir(home), ["flow-images"]);
      assert.equal(stderr, "");
    } finally { await client.close(); }
  }
});

test("config: status leaves output absent and generation saves private original bytes", async t => {
  const { client, counts, outputDir } = await setup(t, {
    directDownload: true, output: ({ outputDir }) => join(outputDir, "new"),
  });
  const directory = join(outputDir, "new");
  await assert.rejects(stat(directory), { code: "ENOENT" });
  assert.deepEqual(await invoke(client, "flow_status"), { error: false, text: JSON.stringify({ state: "ready", project }) });
  await assert.rejects(stat(directory), { code: "ENOENT" });
  assert.deepEqual(await counts(), [0, 0, 0, ""]);

  const job_id = await submitted(client);
  assert.equal((await stat(directory)).mode & 0o7777, 0o700);
  const name = `flow-${job_id}.png`;
  const file = join(directory, name);
  assert.deepEqual(await terminal(client, job_id), { state: "saved", job_id, file });
  assert.deepEqual(await readdir(directory), [name]);
  assert.equal((await stat(file)).mode & 0o7777, 0o600);
  assert.deepEqual(await readFile(file), png);
  assert.deepEqual(await counts(), [1, 0, 1, prompt]);
});

test("config: login refuses /usr/bin/true without launching it", async () => {
  const home = await mkdtemp(join(scratch, "home-"));
  // Node logs spawn attempts to stderr; give login only fixture environment values.
  const { error, status, signal, stdout, stderr } = spawnSync(process.execPath,
    [fileURLToPath(new URL("../dist/login.js", import.meta.url))], {
      encoding: "utf8", timeout: 5000,
      env: { HOME: home, TMPDIR: scratch, DISPLAY: ":999", FLOW_IMAGES_CHROME: "/usr/bin/true", NODE_DEBUG: "child_process" },
    });
  assert.equal(error, undefined);
  assert.equal(status, 1);
  assert.equal(signal, null);
  assert.equal(stdout, "");
  assert.match(stderr, /^Set FLOW_IMAGES_CHROME[^\n]*Chrome[^\n]*\n$/);
  assert.doesNotMatch(stderr, /CHILD_PROCESS/);
  assert.deepEqual(await readdir(home), []);
});

for (const [name, format] of [
  ["Chrome's space-joined process title", title => title + "\0"],
  ["NUL-separated argv", title => title.replaceAll(" ", "\0") + "\0"],
]) {
  test(`ownership flags accept ${name} and reject near matches`, () => {
    const valid = matchesChromeFlags(format(chromeTitle), chromeProfile, 9333, chromeBinary);
    for (const invalid of [
      chromeTitle.replace(chromeProfile, `${chromeProfile}-other`),
      chromeTitle.replace("--remote-debugging-port=9333", "--remote-debugging-port=9334"),
      chromeTitle.replace(" --remote-debugging-address=127.0.0.1", ""),
      chromeTitle.replace(" --password-store=basic", ""),
      chromeTitle.replace("--password-store=basic", "--password-store=basic-other"),
      chromeTitle.replace("--password-store=basic", "--password-store=basic --password-store=gnome-libsecret"),
      `${chromeTitle} --no-sandbox`,
    ]) assert.equal(matchesChromeFlags(format(invalid), chromeProfile, 9333, chromeBinary), false, invalid);
    assert.equal(valid, true);
  });
}

test("ownership flags refuse a space-ambiguous profile in a rewritten title", () => {
  const spaced = `${chromeProfile} test`;
  const rewritten = chromeTitle.replace(chromeProfile, spaced) + "\0";
  assert.equal(matchesChromeFlags(rewritten, spaced, 9333, chromeBinary), false);
  assert.equal(matchesChromeFlags(rewritten, chromeProfile, 9333, chromeBinary), false);
});

test("production stdio rejects a non-Chrome loopback debugger before HTTP", async t => {
  let requests = 0;
  const listener = httpServer((_req, res) => { requests++; res.end('{}'); });
  listener.listen(9333, "127.0.0.1");
  try { await once(listener, "listening"); }
  catch (error) {
    if (error.code !== "EADDRINUSE") throw error;
    t.skip("Port 9333 is already in use; leaving the existing listener untouched.");
    return;
  }
  t.after(() => new Promise((resolve, reject) => listener.close(error => error ? reject(error) : resolve())));
  const transport = new StdioClientTransport({
    command: process.execPath, args: [fileURLToPath(new URL("../dist/index.js", import.meta.url))],
    env: { FLOW_IMAGES_PROJECT: project, FLOW_IMAGES_OUTPUT: scratch, FLOW_IMAGES_CHROME: testChrome, HOME: scratch }, stderr: "pipe",
  });
  let stderr = "";
  transport.stderr.on("data", chunk => { stderr += chunk; });
  const client = new Client({ name: "local-test", version: "1" });
  t.after(() => client.close());
  await client.connect(transport);
  assert.deepEqual(await invoke(client, "flow_status"), {
    error: true, text: "Port 9333 is not owned by the dedicated Flow Chrome on loopback. Do not attach to it.",
  });
  assert.equal(requests, 0);
  assert.equal(stderr, "");
});

test("status explains a stuck dedicated Chrome attach", async t => {
  const sockets = new Set();
  let upgrades = 0;
  const debuggerServer = httpServer((_req, res) => { res.writeHead(404).end(); });
  debuggerServer.on("connection", socket => { sockets.add(socket); socket.once("close", () => sockets.delete(socket)); });
  debuggerServer.on("upgrade", () => { upgrades++; }); // Deliberately never answer the CDP handshake.
  debuggerServer.listen(0, "127.0.0.1");
  await once(debuggerServer, "listening");
  t.after(async () => {
    for (const socket of sockets) socket.destroy();
    await new Promise((resolve, reject) => debuggerServer.close(error => error ? reject(error) : resolve()));
  });
  const chrome = chromeAccess(scratch, async () => ({
    pid: 1, endpoint: async () => `ws://127.0.0.1:${debuggerServer.address().port}/devtools/browser/test`,
  }));
  t.after(() => chrome.close());
  const { client, outputDir, counts } = await setup(t, { getPage: chrome.getPage });
  assert.deepEqual(await invoke(client, "flow_status"), {
    error: true, text: "The dedicated Chrome window is not responding. Close it and run npm run login again on the VM desktop.",
  });
  assert.equal(upgrades, 1);
  assert.deepEqual(await counts(), [0, 0, 0, ""]);
  assert.deepEqual(await readdir(outputDir), []);
});

test("status refuses a visible warning overflowing a zero-height live region", async t => {
  const { client, page } = await setup(t, { notice: overflowingWarning });
  assert.ok(await page.getByText("Inspect this warning").isVisible());
  assert.deepEqual(await invoke(client, "flow_status"), { error: true, text: `${warningError} Inspect this warning` });
});

test("status refuses a hidden notice element", async t => {
  const { client, counts, outputDir, page } = await setup(t, { notice: '<div class="notice" hidden>Inspect this warning</div>' });
  assert.equal(await page.locator(".notice").isVisible(), false);
  assert.deepEqual(await invoke(client, "flow_status"), { error: true, text: `${warningError} Inspect this warning` });
  assert.deepEqual(await counts(), [0, 0, 0, ""]);
  assert.deepEqual(await readdir(outputDir), []);
});

test("status redacts a signed URL from a notice", async t => {
  const { client } = await setup(t, { notice: snack(signedWarning) });
  assert.deepEqual(await invoke(client, "flow_status"), { error: true, text: `${warningError} Inspect [URL hidden]` });
});

test("status refuses a persistent empty snackbar at the ten-second limit", async t => {
  const { client, counts, outputDir, page } = await setup(t, { notice: emptySnackbar });
  await page.evaluate(html => setTimeout(() => {
    document.querySelector("[data-empty-snackbar]").outerHTML = html;
  }, 1500), emptySnackbar); // Replacing the notice must not restart the clock.
  const started = performance.now();
  assert.deepEqual(await invoke(client, "flow_status"), { error: true, text: emptyNoticeError });
  const elapsed = performance.now() - started;
  assert.ok(elapsed >= 9900 && elapsed < 11_000, `Notice wait took ${elapsed} ms`);
  assert.deepEqual(await counts(), [0, 0, 0, ""]);
  assert.deepEqual(await readdir(outputDir), []);
});

test("a notice already present at generation entry refuses even if it is about to clear", async t => {
  const text = "Read the updated project terms.";
  const { client, page, counts, stateDir, outputDir } = await setup(t, {
    notice: `<div class="notice" id="terms-notice">${text}</div>`,
  });
  assert.equal(await page.locator("#terms-notice").isVisible(), true);
  await page.evaluate(() => setTimeout(() => document.querySelector("#terms-notice").remove(), 1500));
  const start = performance.now();
  const reply = await invoke(client, "flow_generate", { prompt });
  const elapsed = Math.round(performance.now() - start);
  const actual = await counts();
  if (!reply.error) await terminal(client, JSON.parse(reply.text).job_id);
  assert.deepEqual(reply, { error: true, text: `${warningError} ${text}` });
  assert.ok(elapsed < 1000, `Generation waited ${elapsed} ms for a notice already present`);
  assert.deepEqual(actual, [0, 0, 0, ""]);
  assert.deepEqual(await readdir(outputDir), []);
  assert.equal(await readFile(ledgerPath(stateDir), "utf8").catch(e => e.code === "ENOENT" ? null : Promise.reject(e)), null);
});

test("status waits for an ordinary hidden notice to clear and then reports ready", async t => {
  const { client, page } = await setup(t, {
    notice: '<div class="warning" id="background-notice" hidden>Project updated.</div>',
  });
  await page.evaluate(() => {
    window.noticeCleared = false;
    setTimeout(() => {
      document.querySelector("#background-notice").remove();
      window.noticeCleared = true;
    }, 750);
  });
  const reply = await invoke(client, "flow_status");
  const cleared = await page.evaluate(() => window.noticeCleared);
  assert.deepEqual(reply, { error: false, text: JSON.stringify({ state: "ready", project }) });
  assert.equal(cleared, true);
});

for (const depth of [1, 2]) {
  test(`status and generation refuse a notice at shadow depth ${depth}`, async t => {
    const { client, page, counts, outputDir, stateDir } = await setup(t);
    await page.evaluate(depth => addShadowNotice(depth, '<div class="notice" hidden>Daily image limit reached</div>'), depth);
    const expected = { error: true, text: "Flow displayed a quota or rate limit notice. Stop and inspect the dedicated Chrome window. Daily image limit reached" };
    const status = await invoke(client, "flow_status");
    const start = await invoke(client, "flow_generate", { prompt });
    const actual = await counts();
    if (!start.error) await terminal(client, JSON.parse(start.text).job_id);
    assert.deepEqual({ status, start, actual }, { status: expected, start: expected, actual: [0, 0, 0, ""] });
    assert.deepEqual(await readdir(outputDir), []);
    await assert.rejects(readFile(ledgerPath(stateDir)), { code: "ENOENT" });
  });
}

test("status reports the configured project when ready", async t => {
  const { client, counts } = await setup(t);
  assert.deepEqual(await invoke(client, "flow_status"), { error: false, text: JSON.stringify({ state: "ready", project }) });
  assert.deepEqual(await counts(), [0, 0, 0, ""]);
});

for (const quotes of [["7 credits"], ["10 credits"], ["Generating will use 10 credits"], ["0 of 50 credits"], ["Generating will use 0 credits today"], ["0 credits today"], ["0,001 credits"], ["0.01 credits"], ["Free"], [], ["0 credits", "5 credits"]]) {
  test(`rejects cost ${JSON.stringify(quotes)}`, t => rejected(t, { quotes }, costError));
}

test("rechecks the quote after the prompt is entered", async t => {
  const { client, outputDir, counts } = await setup(t, { nextQuote: "9 credits" });
  assert.deepEqual(await invoke(client, "flow_generate", { prompt }), { error: true, text: costError });
  assert.deepEqual(await counts(), [0, 0, 0, prompt]);
  assert.deepEqual(await readdir(outputDir), []);
});

test("rechecks the project after the prompt is entered", async t => {
  const { client, outputDir, counts } = await setup(t, { nextProject: `/project/${otherProject}` });
  assert.deepEqual(await invoke(client, "flow_generate", { prompt }), { error: true, text: projectError });
  assert.deepEqual(await counts(), [0, 0, 0, prompt]);
  assert.deepEqual(await readdir(outputDir), []);
});

test("refuses an origin with the same path", t => rejected(t, {
  url: alternateOrigin + `/project/${project}`,
}, originError));

for (const path of [`/project/${otherProject}`, `/project/${project}/collection/x`, `/project/${project}x`]) {
  test(`refuses path ${path}`, t => rejected(t, { url: origin + path }, projectError));
}

for (const [name, output] of [
  ["relative", () => "relative/output"],
  ["traversal", ({ outputDir }) => `${outputDir}/../escaped`],
  ["symlink", async ({ root, outputDir }) => { await symlink(outputDir, join(root, "link")); return join(root, "link"); }],
  ["symlink ancestor", async ({ root, outputDir }) => { await symlink(outputDir, join(root, "link")); return join(root, "link", "nested"); }],
]) {
  test(`refuses a ${name} output directory`, t => rejected(t, { output }, outputError));
}

const signedOut = '<a href="#sign-in">Sign in</a>';
const authError = "Sign in manually in the dedicated Chrome window, then open the configured project.";
test("status recognizes signed-out /about without a sign-in control", async t => {
  const { client, outputDir, counts } = await setup(t, { path: "/about" });
  assert.deepEqual(await invoke(client, "flow_status"), { error: true, text: authError });
  assert.deepEqual(await counts(), [0, 0, 0, ""]);
  assert.deepEqual(await readdir(outputDir), []);
});

const stops = [
  ["sign-in", { path: "/about", notice: signedOut }, authError],
  ["sign-in on the Flow landing page", { path: "/", notice: signedOut }, authError],
  ["captcha", { notice: '<iframe title="reCAPTCHA challenge"></iframe>' }, "Flow displayed a CAPTCHA. Stop and inspect the dedicated Chrome window."],
  ["warning", { notice: '<div role="alert">Unusual activity detected</div>' }, "Flow displayed a warning. Stop and inspect the dedicated Chrome window. Unusual activity detected"],
  ["quota", { notice: '<div role="alert">Daily image limit reached</div>' }, "Flow displayed a quota or rate limit notice. Stop and inspect the dedicated Chrome window. Daily image limit reached"],
];
for (const [name, config, error] of stops) {
  test(`stops on ${name}`, t => rejected(t, config, error));
}

test("zero credits submits once and fetches the exact original", async t => {
  const { client, outputDir, counts, page, stateDir } = await setup(t);
  let beforeClick;
  const press = page.mouse.down.bind(page.mouse);
  page.mouse.down = options => {
    beforeClick = readFile(join(stateDir, "state.json"), "utf8").then(JSON.parse);
    return beforeClick.then(() => press(options));
  };
  const id = await submitted(client);
  const { job } = await beforeClick;
  assert.deepEqual({ id: job.id, state: job.state }, { id, state: "uncertain" });
  assert.deepEqual(await page.evaluate(() => ({ presses, startClicks })), { presses: 1, startClicks: [true] });
  const file = join(outputDir, `flow-${id}.jpg`);
  assert.deepEqual(await terminal(client, id), { job_id: id, state: "saved", file });
  assert.deepEqual(await terminal(client, id), { job_id: id, state: "saved", file });
  assert.deepEqual(await counts(), [1, 0, 1, prompt]);
  assert.deepEqual(await readdir(outputDir), [`flow-${id}.jpg`]);
  assert.deepEqual(await readFile(file), jpeg);
  assert.deepEqual(await page.evaluate(() => paidClicks), []);
  assert.equal(await page.locator("#download-notices mat-snack-bar-container").count(), 0);
  assert.deepEqual(await invoke(client, "flow_status"), { error: false, text: JSON.stringify({ state: "ready", project }) });
});

for (const originalLabel of ["Original", "Original size", "1K Original size"]) {
  test(`direct download keeps the legacy menu name ${originalLabel}`, async t => {
    const { client, outputDir, counts } = await setup(t, { directDownload: true, originalLabel });
    const id = await submitted(client);
    const file = join(outputDir, `flow-${id}.png`);
    assert.deepEqual(await terminal(client, id), { job_id: id, state: "saved", file });
    assert.deepEqual(await readdir(outputDir), [`flow-${id}.png`]);
    assert.deepEqual(await readFile(file), png);
    assert.deepEqual(await counts(), [1, 0, 1, prompt]);
  });
}

test("source check refuses a blob with different bytes despite one trusted GET", async t => {
  const { client, outputDir, counts, stateDir } = await setup(t, { blobFixture: "different bytes" });
  const id = await submitted(client);
  assert.deepEqual(await terminal(client, id), { error: true, text: sourceError });
  assert.deepEqual(await counts(), [1, 0, 1, prompt]);
  assert.deepEqual(await readdir(outputDir), []);
  const { job } = JSON.parse(await readFile(ledgerPath(stateDir), "utf8"));
  assert.deepEqual({ id: job.id, state: job.state, detail: job.detail }, { id, state: "failed", detail: sourceError });
});

test("source check refuses an unavailable trusted response body", async t => {
  const { client, page, outputDir, counts } = await setup(t);
  page.on("response", response => {
    if (new URL(response.url()).pathname === "/image/result-1" && response.status() === 200) {
      response.body = async () => { throw new Error(`Cannot read ?${signedQuery}`); };
    }
  });
  assert.deepEqual(await terminal(client, await submitted(client)), { error: true, text: sourceError });
  assert.deepEqual(await readdir(outputDir), []);
  assert.deepEqual(await counts(), [1, 0, 1, prompt]);
});

test("an alert arriving during the trusted response-body read prevents publication", async t => {
  const { client, page, counts, outputDir } = await setup(t);
  let appeared = false;
  page.on("response", response => {
    if (new URL(response.url()).pathname !== "/image/result-1") return;
    const get = response.body.bind(response);
    response.body = async () => {
      const bytes = await get();
      await page.evaluate(() => document.querySelector("#download-notices").insertAdjacentHTML("beforeend", '<div role="alert">Inspect this warning</div>'));
      appeared = true;
      return bytes;
    };
  });
  const id = await submitted(client);
  const failure = { error: true, text: `${warningError} Inspect this warning` };
  assert.deepEqual(await terminal(client, id), failure);
  assert.ok(appeared);
  assert.deepEqual(await counts(), [1, 0, 1, prompt]);
  assert.deepEqual(await readdir(outputDir), []);
  assert.deepEqual(await invoke(client, "flow_wait", { job_id: id }), failure);
  assert.deepEqual(await invoke(client, "flow_generate", { prompt }), { error: true,
    text: "This prompt has already been submitted. Set new_image: true only if the user requests another image." });
});

test("final source revalidation rejects a second trusted GET during the save guard", async t => {
  const { client, page, outputDir, counts } = await setup(t);
  let bodyRead = false, added = false;
  page.on("response", response => {
    if (new URL(response.url()).pathname !== "/image/result-1") return;
    const get = response.body.bind(response);
    response.body = async () => {
      const bytes = await get();
      bodyRead = true;
      return bytes;
    };
  });
  const evaluateHandle = page.evaluateHandle.bind(page);
  page.evaluateHandle = async (...args) => {
    if (bodyRead && !added) {
      added = true;
      await page.evaluate(url => fetch(url).then(response => response.arrayBuffer()), `${contentOrigin}/image/result-1?verification=late`);
    }
    return evaluateHandle(...args);
  };
  assert.deepEqual(await terminal(client, await submitted(client)), { error: true, text: sourceError });
  assert.equal(added, true);
  assert.deepEqual(await readdir(outputDir), []);
  assert.deepEqual(await counts(), [1, 0, 1, prompt]);
});

for (const blobFixture of ["missing fetch", "wrong media", "wrong host", "duplicate", "redirect", "relay", "wrong path", "wrong method", "failed", "before arm"]) {
  test(`blob source check rejects ${blobFixture}`, async t => {
    const { client, outputDir, counts, stateDir, page } = await setup(t, { blobFixture });
    const id = await submitted(client);
    assert.deepEqual(await terminal(client, id), { error: true, text: sourceError });
    const raw = await readFile(ledgerPath(stateDir), "utf8");
    assert.equal(JSON.parse(raw).job.state, "failed");
    assert.ok(!raw.includes(signedQuery));
    assert.deepEqual(await counts(), [1, 0, 1, prompt]);
    assert.deepEqual(await page.evaluate(() => paidClicks), []);
    assert.deepEqual(await readdir(outputDir), []);
  });
}

test("original menu failure does not click Upscaled or Upgrade", async t => {
  const { client, outputDir, counts, page } = await setup(t, { originalLabel: "" });
  assert.deepEqual(await terminal(client, await submitted(client)), {
    error: true, text: "Flow original menu failed. Inspect the project and download it manually; do not resubmit.",
  });
  assert.deepEqual(await page.evaluate(() => paidClicks), []);
  assert.deepEqual(await counts(), [1, 0, 0, prompt]);
  assert.deepEqual(await readdir(outputDir), []);
});

test("download delivery failure identifies the download step without a URL", async t => {
  const { client, outputDir, counts, page } = await setup(t);
  const wait = page.waitForEvent.bind(page);
  page.waitForEvent = (name, options) => name === "download"
    ? Promise.reject(new Error(`simulated download failure: ?${signedQuery}`)) : wait(name, options);
  assert.deepEqual(await terminal(client, await submitted(client)), {
    error: true, text: "Flow original download failed. Inspect the project and download it manually; do not resubmit.",
  });
  assert.deepEqual(await counts(), [1, 0, 1, prompt]);
  assert.deepEqual(await readdir(outputDir), []);
});

test("failed arming closes the tile menu so the same original can be downloaded again", async t => {
  const { page, armDownload, outputDir, counts } = await setup(t, { menuBackdrop: true });
  await page.evaluate(() => showResult());
  const watch = watchProject(page, origin, project);
  const guard = waitUntil => watch.guard(waitUntil);
  let receiver;
  try {
    await assert.rejects(receiveOriginal(page, guard, new Set(), async () => {
      assert.ok(await page.getByRole("menuitem", { name: "Download", exact: true }).isVisible());
      throw new Stop("Could not arm the download.");
    }, () => {}), { message: "Flow original download failed. Could not arm the download." });
    assert.deepEqual(await readdir(outputDir), []);

    let requests;
    const { download, mediaId } = await receiveOriginal(page, guard, new Set(), async () => {
      receiver = await armDownload(page);
      requests = watch.download();
      return receiver;
    }, () => {});
    const validate = bytes => validateOriginalSource(download, requests, mediaId, origin, contentOrigin, bytes);
    validate();
    const path = await saveOriginal(download, outputDir, project, validate, async () => { await guard(); validate(); });
    assert.deepEqual(await readFile(path), jpeg);
    assert.deepEqual(await readdir(outputDir), [`flow-${project}.jpg`]);
    assert.deepEqual(await counts(), [0, 0, 1, ""]);
    assert.deepEqual(await page.evaluate(() => [menuEscapes, backdropClicks]), [0, 1]);
    assert.equal(await page.getByRole("menuitem").count(), 0);
  } finally {
    try { await receiver?.close(); } finally { watch.close(); }
  }
});

test("failed arming preserves its error when the backdrop does not close the menu", async t => {
  const { page, outputDir } = await setup(t, { menuBackdrop: true });
  await page.evaluate(() => {
    showResult();
    document.onkeydown = e => { if (e.key === "Escape") menuEscapes++; };
  });
  const watch = watchProject(page, origin, project);
  let refusedAt;
  try {
    await assert.rejects(receiveOriginal(page, () => watch.guard(), new Set(), async () => {
      await page.evaluate(() => { document.querySelector(".cdk-overlay-backdrop").onclick = () => { backdropClicks++; }; });
      refusedAt = performance.now();
      throw new Stop("Could not arm the download.");
    }, () => {}), { message: "Flow original download failed. Could not arm the download." });
    assert.ok(performance.now() - refusedAt < 1100, "Best-effort cleanup must finish in about one second");
    assert.deepEqual(await page.evaluate(() => [menuEscapes, backdropClicks]), [0, 1]);
    assert.ok(await page.getByRole("menuitem", { name: "Download", exact: true }).isVisible());
    assert.deepEqual(await readdir(outputDir), []);
  } finally { watch.close(); }
});

for (const [name, overlay] of [
  ["unknown notice", snack("Check the account.", 'id="protect"')],
  ["normal download snackbar", snack(downloadedText, 'id="protect"')],
  ["second backdrop", '<div id="protect" class="cdk-overlay-backdrop">Another backdrop</div>'],
  ["dialog overlay", '<dialog id="protect" open>Keep this message visible.</dialog>'],
  ["alert overlay", '<div id="protect" role="alert">Keep this message visible.</div>'],
  ["CAPTCHA", '<iframe id="protect" title="CAPTCHA challenge"></iframe>'],
]) {
  test(`failed arming leaves the menu alone with ${name} present`, async t => {
    const { page, outputDir, counts } = await setup(t, { menuBackdrop: true });
    await page.evaluate(() => showResult());
    const watch = watchProject(page, origin, project);
    try {
      let refusedAt;
      await assert.rejects(receiveOriginal(page, waitUntil => watch.guard(waitUntil), new Set(), async () => {
        await page.evaluate(html => document.querySelector("#download-notices").innerHTML = html, overlay);
        refusedAt = performance.now();
        throw new Stop("Could not arm the download.");
      }, () => {}), { message: "Flow original download failed. Could not arm the download." });
      assert.deepEqual(await page.evaluate(() => [menuEscapes, backdropClicks]), [0, 0]);
      assert.ok(performance.now() - refusedAt < 1100);
      assert.ok(await page.locator("#protect").isVisible());
      assert.ok(await page.getByRole("menuitem", { name: "Download", exact: true }).isVisible());
      assert.deepEqual(await counts(), [0, 0, 0, ""]);
      assert.deepEqual(await readdir(outputDir), []);
    } finally { watch.close(); }
  });
}

test("failed arming leaves the menu open if a notice arrives after the last guard sample", async t => {
  const { page } = await setup(t, { menuBackdrop: true });
  await page.evaluate(() => showResult());
  const watch = watchProject(page, origin, project);
  let failed = false;
  const guard = async waitUntil => {
    await watch.guard(waitUntil);
    if (failed) await page.evaluate(() => document.querySelector("#download-notices").innerHTML = '<div role="alert">Late warning</div>');
  };
  try {
    await assert.rejects(receiveOriginal(page, guard, new Set(), async () => {
      failed = true;
      throw new Stop("Could not arm the download.");
    }, () => {}), { message: "Flow original download failed. Could not arm the download." });
    assert.deepEqual(await page.evaluate(() => [menuEscapes, backdropClicks]), [0, 0]);
    assert.ok(await page.getByRole("alert").isVisible());
    assert.ok(await page.getByRole("menuitem", { name: "Download", exact: true }).isVisible());
  } finally { watch.close(); }
});

test("failed arming leaves the menu open with a generated child warning at the backdrop check", async t => {
  const { page, counts, outputDir } = await setup(t, { menuBackdrop: true });
  await page.evaluate(() => showResult());
  const watch = watchProject(page, origin, project);
  let refusedAt;
  const guard = async deadline => {
    await watch.guard(deadline);
    if (refusedAt !== undefined) await page.evaluate(html => document.querySelector("#download-notices").innerHTML = html, descendantGenerated);
  };
  try {
    await assert.rejects(receiveOriginal(page, guard, new Set(), async () => {
      refusedAt = performance.now();
      throw new Stop("Independent arming refusal.");
    }, () => {}), { message: "Flow original download failed. Independent arming refusal." });
    assert.ok(performance.now() - refusedAt < 1100);
    assert.equal(await page.locator("#generated-child").evaluate(node => getComputedStyle(node, "::after").content), '"Inspect this warning"');
    assert.deepEqual(await page.evaluate(() => [menuEscapes, backdropClicks]), [0, 0]);
    assert.ok(await page.getByRole("menuitem", { name: "Download", exact: true }).isVisible());
    assert.deepEqual(await counts(), [0, 0, 0, ""]);
    assert.deepEqual(await readdir(outputDir), []);
  } finally { watch.close(); }
});

for (const depth of [1, 2]) {
  test(`cleanup leaves its menu open with a hidden notice at shadow depth ${depth}`, async t => {
    const { page, counts, outputDir } = await setup(t, { menuBackdrop: true });
    await page.evaluate(() => showResult());
    const watch = watchProject(page, origin, project);
    const guard = async deadline => {
      await watch.guard(deadline);
      if (deadline === 0) await page.evaluate(depth => addShadowNotice(depth, '<div data-notice hidden>Inspect this warning</div>'), depth);
    };
    try {
      await assert.rejects(receiveOriginal(page, guard, new Set(), async () => {
        throw new Stop("Could not arm the local download.");
      }, () => {}), { message: "Flow original download failed. Could not arm the local download." });
      assert.deepEqual(await page.evaluate(() => [menuEscapes, backdropClicks]), [0, 0]);
      assert.ok(await page.getByRole("menuitem", { name: "Download", exact: true }).isVisible());
      assert.deepEqual(await counts(), [0, 0, 0, ""]);
      assert.deepEqual(await readdir(outputDir), []);
    } finally { watch.close(); }
  });
}

test("failed arming leaves a native dialog open without sending Escape", async t => {
  const { page, outputDir } = await setup(t, { menuBackdrop: true });
  await page.evaluate(() => showResult());
  const watch = watchProject(page, origin, project);
  const opened = page.waitForEvent("dialog", { timeout: 5000 });
  const request = receiveOriginal(page, () => watch.guard(), new Set(), async () => {
    await page.evaluate(() => setTimeout(() => alert("Keep this dialog open."), 0));
    await opened;
    throw new Stop("Could not arm the download.");
  }, () => {});
  void request.catch(() => {});
  try {
    const dialog = await opened;
    try {
      assert.equal(dialog.message(), "Keep this dialog open.");
      await assert.rejects(request, { message: "Flow original download failed. Could not arm the download." });
    } finally { await dialog.dismiss(); }
    assert.deepEqual(await page.evaluate(() => [menuEscapes, backdropClicks]), [0, 0]);
    assert.ok(await page.getByRole("menuitem", { name: "Download", exact: true }).isVisible());
    assert.deepEqual(await readdir(outputDir), []);
  } finally { watch.close(); }
});

test("failed arming does not send Escape after the page leaves the project", async t => {
  const { page, outputDir } = await setup(t, { menuBackdrop: true });
  await page.evaluate(() => showResult());
  const watch = watchProject(page, origin, project);
  try {
    await assert.rejects(receiveOriginal(page, () => watch.guard(), new Set(), async () => {
      await page.evaluate(() => history.pushState(null, "", "/another-page"));
      throw new Stop("Could not arm the download.");
    }, () => {}), { message: "Flow original download failed. Could not arm the download." });
    assert.deepEqual(await page.evaluate(() => [menuEscapes, backdropClicks]), [0, 0]);
    assert.ok(await page.getByRole("menuitem", { name: "Download", exact: true }).isVisible());
    assert.deepEqual(await readdir(outputDir), []);
  } finally { watch.close(); }
});

test("CDP attach saves an existing tile without submitting again", async t => {
  const { page, armDownload, outputDir, root, counts } = await setup(t, { attach: true });
  await page.evaluate(() => showResult());
  const watch = watchProject(page, origin, project);
  const guard = waitUntil => watch.guard(waitUntil);
  let requests, receiver;
  try {
    const original = await receiveOriginal(page, guard, new Set(), async () => {
      receiver = await armDownload(page);
      requests = watch.download();
      return receiver;
    }, () => {});
    assert.equal(original.mediaId, "result-1");
    assert.equal(original.download.suggestedFilename(), "Cobalt-blue_ceramic_mug_result-1.jpg");
    assert.deepEqual(await readdir(outputDir), []);
    const stage = (await readdir(root)).find(name => name.startsWith(".flow-download-"));
    assert.ok(stage);
    const staged = await readdir(join(root, stage));
    assert.equal(staged.length, 1);
    assert.match(staged[0], /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i);
    const info = await stat(join(root, stage));
    assert.equal(info.mode & 0o777, 0o700);
    assert.equal(info.uid, process.getuid());
    const validate = bytes => validateOriginalSource(original.download, requests, original.mediaId, origin, contentOrigin, bytes);
    validate();
    const file = await saveOriginal(original.download, outputDir, project, validate, async () => { await guard(); validate(); });
    assert.equal(file, join(outputDir, `flow-${project}.jpg`));
    assert.deepEqual(await readFile(file), jpeg);
    assert.deepEqual(await counts(), [0, 0, 1, ""]);
  } finally {
    try { await receiver?.close(); } finally { watch.close(); }
  }
  assert.deepEqual(await readdir(outputDir), [`flow-${project}.jpg`]);
  assert.ok(!(await readdir(root)).some(name => name.startsWith(".flow-download-")));
});

test("waiting after arming does not consume the CDP download timeout", async t => {
  const { page, armDownload, outputDir, counts } = await setup(t, { attach: true, downloadTimeout: 900 });
  await page.evaluate(() => showResult());
  const watch = watchProject(page, origin, project);
  const guard = waitUntil => watch.guard(waitUntil);
  let armedAt, receiver, requests;
  try {
    const { download, mediaId } = await receiveOriginal(page, guard, new Set(), async () => {
      receiver = await armDownload(page);
      requests = watch.download();
      armedAt = performance.now();
      await page.evaluate(html => {
        const notices = document.querySelector("#download-notices");
        notices.innerHTML = html;
        const notice = notices.firstElementChild;
        setTimeout(() => notice.remove(), 1250);
      }, snack(downloadedText));
      return receiver;
    }, () => {});
    assert.ok(performance.now() - armedAt >= 1200);
    const validate = bytes => validateOriginalSource(download, requests, mediaId, origin, contentOrigin, bytes);
    const file = await saveOriginal(download, outputDir, project, validate, async () => { await guard(); validate(); });
    assert.deepEqual(await readFile(file), jpeg);
    assert.deepEqual(await counts(), [0, 0, 1, ""]);
    assert.deepEqual(await readdir(outputDir), [`flow-${project}.jpg`]);
  } finally {
    try { await receiver?.close(); } finally { watch.close(); }
  }
});

test("CDP attach refuses a substituted symlink at the reported GUID", async t => {
  const { page, armDownload, outputDir, root } = await setup(t, { attach: true });
  await page.evaluate(() => showResult());
  const watch = watchProject(page, origin, project);
  const guard = waitUntil => watch.guard(waitUntil);
  let receiver;
  try {
    const { download } = await receiveOriginal(page, guard, new Set(), async () => {
      receiver = await armDownload(page);
      return receiver;
    }, () => {});
    const stage = (await readdir(root)).find(name => name.startsWith(".flow-download-"));
    const [guid] = await readdir(join(root, stage));
    await rm(join(root, stage, guid));
    const impostor = join(root, "impostor.jpg");
    await writeFile(impostor, jpeg);
    await symlink(impostor, join(root, stage, guid));
    await assert.rejects(saveOriginal(download, outputDir, project, () => {}, guard), {
      message: "Flow original download failed. Chrome's temporary download is not a regular file owned by this user.",
    });
    assert.deepEqual(await readFile(impostor), jpeg);
  } finally {
    try { await receiver?.close(); } finally { watch.close(); }
  }
  assert.deepEqual(await readdir(outputDir), []);
  assert.ok(!(await readdir(root)).some(name => name.startsWith(".flow-download-")));
});

for (const [label, config, message] of [
  ["wrong media", { blobFixture: "wrong media" }, sourceError],
  ["two downloads", { downloadFixture: "two downloads" }, "Flow original download failed. Chrome started more than one download."],
  ["foreign frame", { downloadFixture: "foreign frame" }, "Flow original download failed. The download did not begin in the main Flow frame."],
  ["timeout", { downloadFixture: "timeout", downloadTimeout: 500 }, "Flow original download failed. Chrome did not complete the download in time."],
  ["oversize", { downloadFixture: "oversized", downloadTimeout: 4000 }, "Flow original download failed. The Flow original exceeds 32 MiB. Inspect the image in Flow; do not resubmit."],
  ["cancellation", { downloadFixture: "interrupted", downloadTimeout: 6000 }, "Flow original download failed. Chrome canceled the download."],
]) {
  test(`CDP attach refuses ${label} and removes staged files`, async t => {
    const { client, page, outputDir, counts, root } = await setup(t, { attach: true, ...config });
    const id = await submitted(client);
    if (label === "cancellation") {
      let partial;
      for (let n = 0; n < 80 && !partial; n++) {
        const stage = (await readdir(root)).find(name => name.startsWith(".flow-download-"));
        if (stage) partial = (await readdir(join(root, stage))).find(name => name.endsWith(".crdownload"));
        if (!partial) await pause(50);
      }
      assert.ok(partial, "Chrome should have staged a partial file before cancellation");
      const session = await page.context().browser().newBrowserCDPSession();
      try { await session.send("Browser.cancelDownload", { guid: partial.slice(0, -".crdownload".length) }); }
      finally { await session.detach(); }
    }
    assert.deepEqual(await terminal(client, id), { error: true, text: message });
    assert.deepEqual(await readdir(outputDir), []);
    assert.ok(!(await readdir(root)).some(name => name.startsWith(".flow-download-")));
    assert.deepEqual(await counts(), [1, 0, 1, prompt]);
  });
}

for (const depth of [1, 2]) {
  test(`save refuses a persistent notice at shadow depth ${depth} at the ten-second bound`, async t => {
    const { client, page, outputDir, counts } = await setup(t);
    let installedAt;
    page.on("response", response => {
      if (new URL(response.url()).pathname !== "/image/result-1") return;
      const get = response.body.bind(response);
      response.body = async () => {
        const bytes = await get();
        await page.evaluate(([depth, html]) => addShadowNotice(depth, html), [depth, snack(signedWarning)]);
        installedAt = performance.now();
        return bytes;
      };
    });
    const id = await submitted(client);
    const failure = { error: true, text: `${warningError} Inspect [URL hidden]` };
    assert.deepEqual(await terminal(client, id), failure);
    const elapsed = performance.now() - installedAt;
    assert.ok(elapsed >= 9900 && elapsed < 11_500, `Save guard took ${elapsed} ms`);
    assert.deepEqual(await invoke(client, "flow_wait", { job_id: id }), failure);
    assert.deepEqual(await counts(), [1, 0, 1, prompt]);
    assert.deepEqual(await readdir(outputDir), []);
  });
}

for (const [name, downloadNotice, text] of [
  ["CAPTCHA", '<iframe title="CAPTCHA challenge"></iframe>', "Flow displayed a CAPTCHA. Stop and inspect the dedicated Chrome window."],
  ["challenge notice text", snack("Verify your identity"), "Flow displayed a CAPTCHA. Stop and inspect the dedicated Chrome window. Verify your identity"],
  ["quota notice text", snack("Daily image limit reached"), "Flow displayed a quota or rate limit notice. Stop and inspect the dedicated Chrome window. Daily image limit reached"],
]) {
  test(`save immediately refuses ${name} even with a normal snackbar present`, async t => {
    const { client, outputDir, counts } = await setup(t, { downloadNotice, snackbarDelay: 3500 });
    const started = performance.now();
    const id = await submitted(client);
    assert.deepEqual(await terminal(client, id), { error: true, text });
    assert.ok(performance.now() - started < 3000);
    assert.deepEqual(await counts(), [1, 0, 1, prompt]);
    assert.deepEqual(await readdir(outputDir), []);
  });
}

test("a lingering normal snackbar immediately refuses the next generation until it disappears", async t => {
  const { client, outputDir, counts, page, stateDir } = await setup(t);
  const first = await submitted(client);
  const file = join(outputDir, `flow-${first}.jpg`);
  assert.deepEqual(await terminal(client, first), { job_id: first, state: "saved", file });
  const prior = await readFile(ledgerPath(stateDir), "utf8");
  await page.evaluate(html => {
    const notices = document.querySelector("#download-notices");
    notices.innerHTML = html;
    setTimeout(() => notices.firstElementChild?.remove(), 1500);
  }, snack("Your image has been downloaded!"));
  const snackbar = page.locator("#download-notices mat-snack-bar-container");
  assert.equal(await snackbar.count(), 1);
  const args = { prompt: "Another mug" };
  const refusal = await invoke(client, "flow_generate", args);
  if (!refusal.error) await terminal(client, JSON.parse(refusal.text).job_id);
  assert.deepEqual(refusal, { error: true, text: `${warningError} Your image has been downloaded!` });
  assert.equal(await snackbar.count(), 1, "The request must refuse before the snackbar clears");
  assert.deepEqual(await counts(), [1, 0, 1, prompt]);
  assert.deepEqual(await readdir(outputDir), [`flow-${first}.jpg`]);
  assert.equal(await readFile(ledgerPath(stateDir), "utf8"), prior);
  await snackbar.waitFor({ state: "detached" });
  const reply = await invoke(client, "flow_generate", args);
  assert.equal(reply.error, false, reply.text);
  const { job_id: second, state } = JSON.parse(reply.text);
  assert.notEqual(second, first);
  assert.equal(state, "pending");
  assert.deepEqual(await terminal(client, second), { job_id: second, state: "saved", file: join(outputDir, `flow-${second}.jpg`) });
  assert.deepEqual(await counts(), [2, 0, 2, "Another mug"]);
  assert.deepEqual((await readdir(outputDir)).sort(), [`flow-${first}.jpg`, `flow-${second}.jpg`].sort());
});

test("does not accept an original from another origin", async t => {
  const { client, outputDir, counts } = await setup(t, { alternateDownload: true });
  assert.deepEqual(await terminal(client, await submitted(client)), { error: true, text: sourceError });
  assert.deepEqual(await counts(), [1, 0, 1, prompt]);
  assert.deepEqual(await readdir(outputDir), []);
});

test("a generation error never clicks Retry or submits again", async t => {
  const { client, outputDir, counts } = await setup(t, { failure: true });
  const id = await submitted(client);
  const error = { error: true, text: "Flow reported a generation failure. No retry was attempted; inspect the project." };
  assert.deepEqual(await terminal(client, id), error);
  assert.deepEqual(await terminal(client, id), error);
  assert.deepEqual(await counts(), [1, 0, 0, prompt]);
  assert.deepEqual(await readdir(outputDir), []);
});

test("notice waiting does not extend the result timeout", async t => {
  const { client, counts, outputDir } = await setup(t, {
    resultTimeout: 600, afterStart: '<div class="notice">Inspect the pending image</div>',
  });
  const id = await submitted(client);
  const started = performance.now();
  assert.deepEqual(await terminal(client, id), { job_id: id, state: "uncertain",
    message: `${warningError} Inspect the pending image` });
  assert.ok(performance.now() - started < 1600);
  assert.deepEqual(await counts(), [1, 0, 0, prompt]);
  assert.deepEqual(await readdir(outputDir), []);
});

test("wait stops when a quota notice appears after submission", async t => {
  const [, { notice }, text] = stops.find(([name]) => name === "quota");
  const { client, outputDir, counts } = await setup(t, { afterStart: notice });
  const id = await submitted(client);
  assert.deepEqual(await terminal(client, id), { job_id: id, state: "uncertain", message: text });
  assert.deepEqual(await counts(), [1, 0, 0, prompt]);
  assert.deepEqual(await readdir(outputDir), []);
});

for (const [name, notice] of [
  ["an announcer with a child element", announcer.replace("></div>", "><span></span></div>")],
  ["an announcer with generated content", '<style>.cdk-live-announcer-element::before{content:"warning"}</style>' + announcer],
  ["an announcer in a dialog", '<dialog>' + announcer + '</dialog>'],
  ["an announcer with alert semantics", announcer.replace(' aria-live=', ' role="alert" aria-live=')],
  ["a live region with only one CDK class", '<div class="cdk-live-announcer-element" aria-live="polite"></div>'],
]) {
  test(`press snapshot refuses ${name}`, async t => {
    const session = await setup(t, { noResult: true, liveAnnouncer: false });
    const { client, page, counts } = session;
    const down = page.mouse.down.bind(page.mouse);
    page.mouse.down = async options => {
      await page.evaluate(html => document.querySelector("#download-notices").innerHTML = html, notice);
      return down(options);
    };
    await assertUncertain(session, await invoke(client, "flow_generate", { prompt }), emptyNoticeError);
    assert.deepEqual(await page.evaluate(() => ({ presses, startClicks })), { presses: 0, startClicks: [] });
    assert.deepEqual(await counts(), [0, 0, 0, prompt]);
  });
}

for (const [name, liveAnnouncer, slotted] of [
  ["an announcer in a shadow root", false, false],
  ["a second announcer in a shadow root", true, false],
  ["a main-document announcer slotted into a shadow dialog", true, true],
]) {
  test(`generation refuses ${name}`, async t => {
    const session = await setup(t, { liveAnnouncer });
    const { client, page, counts } = session;
    await page.evaluate(([html, slotted]) => {
      const host = addShadowNotice(slotted ? 1 : 2, slotted ? '<dialog><slot></slot></dialog>' : html);
      if (slotted) host.append(document.querySelector(".cdk-live-announcer-element"));
    }, [announcer, slotted]);
    await assertNoticeRefusal(session, await invoke(client, "flow_generate", { prompt }), emptyNoticeError);
    assert.deepEqual(await counts(), [0, 0, 0, ""]);
  });
}

test("submission uses no page Function constructor for notices", async t => {
  const { client, page, outputDir, counts } = await setup(t);
  await page.evaluate(() => {
    window.readerAttempts = 0;
    window.Function = new Proxy(window.Function, { construct(target, args, newTarget) {
      window.readerAttempts++;
      return Reflect.construct(target, args, newTarget);
    } });
  });
  const id = await submitted(client);
  const file = join(outputDir, `flow-${id}.jpg`);
  assert.deepEqual(await terminal(client, id), { job_id: id, state: "saved", file });
  assert.deepEqual(await counts(), [1, 0, 1, prompt]);
  assert.deepEqual(await readdir(outputDir), [`flow-${id}.jpg`]);
  assert.equal(await page.evaluate(() => window.readerAttempts), 0);
});

for (const [label, notice, text] of [
  ["an empty live region", emptyLiveRegion, emptyNoticeError],
  ["an overflowing warning", overflowingWarning, `${warningError} Inspect this warning`],
  ["a rendered pseudo-element warning", '<style>#rendered-live::after {content:"Inspect this warning";position:absolute;top:0;left:0}</style><div id="rendered-live" aria-live="polite" style="position:relative;height:0;width:200px"></div>', emptyNoticeError],
  ["a signed warning", snack(signedWarning), `${warningError} Inspect [URL hidden]`],
  ["download text plus a generated warning", compositeGenerated, `${warningError} Downloading your image… Dismiss`],
  ["a zero-height snackbar with hidden text", zeroSnackbarHidden, `${warningError} hidden DOM label`],
  ["a second empty CDK announcer", announcer, emptyNoticeError],
  ["a nonempty CDK announcer", announcer.replace("></div>", ">Check the account.</div>"), `${warningError} Check the account.`],
  ["a download snackbar inside an alert", `<div role="alert">${snack(downloadingText)}</div>`, `${warningError} Downloading your image…Dismiss`],
]) {
  test(`press snapshot refuses ${label} before Start receives the press`, async t => {
    const session = await setup(t, { noResult: true });
    const { client, page, counts } = session;
    const down = page.mouse.down.bind(page.mouse);
    page.mouse.down = async options => {
      await page.evaluate(html => document.querySelector("#download-notices").innerHTML = html, notice);
      return down(options);
    };
    await assertUncertain(session, await invoke(client, "flow_generate", { prompt }), text);
    assert.deepEqual(await page.evaluate(() => ({ presses, startClicks })), { presses: 0, startClicks: [] });
    assert.deepEqual(await counts(), [0, 0, 0, prompt]);
  });
}

test("press snapshot refuses an empty snackbar at submission", async t => {
  const session = await setup(t, { noResult: true });
  const { client, page, counts } = session;
  const down = page.mouse.down.bind(page.mouse);
  page.mouse.down = async options => {
    await page.evaluate(notice => document.querySelector("#download-notices").innerHTML = notice, emptySnackbar);
    return down(options);
  };
  await assertUncertain(session, await invoke(client, "flow_generate", { prompt }), emptyNoticeError);
  assert.deepEqual(await page.evaluate(() => ({ presses, startClicks })), { presses: 0, startClicks: [] });
  assert.deepEqual(await counts(), [0, 0, 0, prompt]);
});

for (const [name, config] of [
  ["the full Flow quote", { liveAnnouncer: false, icon: false, quotes: ["Generating\n will use   0 credits"] }],
  ["Material radio icons", { liveAnnouncer: false, quotes: ["0 credits"] }],
  ["the decorated model label", { liveAnnouncer: false, icon: false, quotes: ["0 credits"] }],
  ["a ProseMirror trailing newline", { liveAnnouncer: false, icon: false, quotes: ["0 credits"], trailingNewline: true }],
]) {
  test(`submits with ${name}`, async t => {
    const { client, counts, outputDir } = await setup(t, config);
    const id = await submitted(client);
    const file = join(outputDir, `flow-${id}.jpg`);
    assert.deepEqual(await terminal(client, id), { job_id: id, state: "saved", file });
    const observed = await counts();
    if (config.trailingNewline) assert.match(observed[3], /^A cobalt mug\n+$/);
    else assert.equal(observed[3], prompt);
    assert.deepEqual(observed.slice(0, 3), [1, 0, 1]);
    assert.deepEqual(await readdir(outputDir), [`flow-${id}.jpg`]);
    assert.deepEqual(await readFile(file), jpeg);
  });
}

const composerError = "Use the classic direct Image composer in Flow, with Agent off and x1 selected. Nothing was generated.";
for (const wrong of ["mode", "count"]) {
  test(`refuses wrong initial ${wrong}`, t => rejected(t, { wrong }, composerError));
}
for (const [late, message] of [["cost", costError], ["mode", composerError], ["count", composerError], ["model", composerError], ["prompt", composerError], ["announcer", `${warningError} Check the account.`], ["navigation", originError]]) {
  test(`refuses late ${late} change before click`, async t => {
    const { client, outputDir, counts, stateDir, page } = await setup(t, { late });
    const reply = await invoke(client, "flow_generate", { prompt });
    if (late === "navigation") await page.waitForURL(projectPage);
    assert.deepEqual((await counts()).slice(0, 3), [0, 0, 0]);
    assert.deepEqual(reply, { error: true, text: message });
    assert.deepEqual(await readdir(outputDir), []);
    assert.deepEqual(await readdir(stateDir).catch(e => e.code === "ENOENT" ? [] : Promise.reject(e)), []);
  });
}

const uncertainError = "Flow did not confirm the submission. Check the project; do not resubmit.";
const blocked = { error: true, text: "A Flow submission is uncertain. Inspect the project, then resolve the job via flow_wait before generating again." };
const probe = page => page.getByRole("button", { name: "Probe", exact: true });

async function assertNoticeRefusal({ client, outputDir, stateDir }, reply, text) {
  if (!reply.error && JSON.parse(reply.text).state === "pending") await terminal(client, JSON.parse(reply.text).job_id);
  assert.deepEqual(reply, { error: true, text });
  assert.deepEqual(await readdir(outputDir), []);
  await assert.rejects(readFile(ledgerPath(stateDir)), { code: "ENOENT" });
}
const ledgerPath = dir => join(dir, "state.json");
const afterPress = message => message.replace(/ Nothing was generated\.$/, "");

async function assertUncertain({ client, close, restart, stateDir, outputDir }, reply, message) {
  assert.equal(reply.error, false, reply.text);
  const { job_id } = JSON.parse(reply.text);
  assert.match(job_id, /^[a-f0-9-]{36}$/);
  const uncertain = { job_id, state: "uncertain", message };
  assert.deepEqual(JSON.parse(reply.text), uncertain);
  assert.deepEqual(await terminal(client, job_id), uncertain);
  const raw = await readFile(ledgerPath(stateDir), "utf8");
  const { job } = JSON.parse(raw);
  assert.deepEqual({ job_id: job.id, state: job.state, message: job.detail }, uncertain);
  assert.deepEqual(await readdir(outputDir), []);
  await close();
  const next = await restart();
  assert.deepEqual(await terminal(next.client, job_id), uncertain);
  assert.deepEqual(await invoke(next.client, "flow_generate", { prompt: "Different prompt", new_image: true }), blocked);
  assert.equal(await readFile(ledgerPath(stateDir), "utf8"), raw);
}

for (const [atClick, message] of [["cost", afterPress(costError)], ["model", "The Flow model changed during submission."], ["prompt", "The Flow prompt changed during submission."], ["notice", `${warningError} Check the account.`]]) {
  test(`refuses ${atClick} changed during the trusted click`, async t => {
    const session = await setup(t, { atClick, noResult: true });
    const { client, page, counts } = session;
    // An earlier window listener can already have observed the press before the guard refuses the gesture.
    if (atClick === "cost") await page.evaluate(async () => {
      window.observed = [];
      for (const name of ["pointerdown", "click"]) window.addEventListener(name, event => {
        if (event.isTrusted && event.target.id === "start") observed.push(name);
      }, true);
      const frame = document.createElement("iframe");
      frame.style.cssText = "position:fixed;right:0;bottom:0;width:120px;height:50px;border:0";
      frame.srcdoc = '<button onclick="this.dataset.arrived = event.isTrusted">Frame control</button>';
      const loaded = new Promise(resolve => { frame.onload = resolve; });
      document.body.append(frame);
      await loaded;
    });
    await assertUncertain(session, await invoke(client, "flow_generate", { prompt }), message);
    assert.deepEqual(await counts(), [0, 0, 0, atClick === "prompt" ? "Different prompt" : prompt]);
    assert.deepEqual(await page.evaluate(() => ({ presses, startClicks })), { presses: 1, startClicks: [] });
    if (atClick === "cost") {
      assert.deepEqual(await page.evaluate(() => observed), ["pointerdown"]);
      assert.equal(await page.frameLocator("iframe").getByRole("button", { name: "Frame control" }).getAttribute("data-arrived"), null);
    }
    await probe(page).click();
    assert.equal(await page.evaluate(() => probes), 1);
  });
}

for (const capture of [false, true]) {
  test(`an iframe shown before the move receives no press${capture ? " even with pointer capture" : ""}`, async t => {
    const { client, page, counts, stateDir, outputDir } = await setup(t, { noResult: true });
    await page.evaluate(async capture => {
      const frame = document.createElement("iframe");
      frame.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0;z-index:1000;visibility:hidden";
      frame.srcdoc = '<button style="position:fixed;inset:0;width:100vw;height:100vh">Frame control</button>';
      const loaded = new Promise(resolve => { frame.onload = resolve; });
      document.body.append(frame);
      await loaded;
      const control = frame.contentDocument.querySelector("button");
      window.frameInput = [];
      for (const type of ["pointermove", "pointerdown", "mousedown", "pointerup", "mouseup", "click"]) {
        control.addEventListener(type, event => {
          if (!event.isTrusted) return;
          if (capture && type === "pointerdown") control.setPointerCapture(event.pointerId);
          frameInput.push(type);
        });
      }
    }, capture);
    const move = page.mouse.move.bind(page.mouse);
    page.mouse.move = async (x, y, options) => {
      if (x >= 0 && y >= 0) await page.evaluate(() => { document.querySelector("iframe").style.visibility = "visible"; });
      return move(x, y, options);
    };
    assert.deepEqual(await invoke(client, "flow_generate", { prompt }), {
      error: true, text: "Flow's Start generation button was not reached by the pointer. Nothing was generated.",
    });
    assert.deepEqual(await counts(), [0, 0, 0, prompt]);
    assert.deepEqual(await page.evaluate(() => ({ presses, startClicks, frameInput })), { presses: 0, startClicks: [], frameInput: ["pointermove"] });
    await assert.rejects(readFile(ledgerPath(stateDir)), { code: "ENOENT" });
    assert.deepEqual(await readdir(outputDir), []);
  });
}

test("a press transport error cannot clear the ledger after dispatch", async t => {
  const session = await setup(t, { noResult: true });
  const { client, page, counts } = session;
  const down = page.mouse.down.bind(page.mouse);
  page.mouse.down = async options => {
    await down(options);
    throw new Error("simulated transport failure after the press was sent");
  };
  await assertUncertain(session, await invoke(client, "flow_generate", { prompt }), uncertainError);
  assert.deepEqual(await page.evaluate(() => ({ presses, startClicks })), { presses: 1, startClicks: [] });
  assert.deepEqual(await counts(), [0, 0, 0, prompt]);
});

for (const stage of ["press", "click"]) {
  test(`rejects a wrong Start target at ${stage} with the snapshot otherwise valid`, async t => {
    const session = await setup(t, { noResult: true });
    const { client, page, counts } = session;
    const box = await probe(page).boundingBox();
    const move = page.mouse.move.bind(page.mouse);
    const down = page.mouse.down.bind(page.mouse);
    const up = page.mouse.up.bind(page.mouse);
    const moveToProbe = () => move(box.x + box.width / 2, box.y + box.height / 2);
    if (stage === "press") page.mouse.down = async options => { await moveToProbe(); return down(options); };
    else page.mouse.up = async options => { await moveToProbe(); return up(options); };
    await page.evaluate(() => {
      window.wrongClicks = 0;
      document.addEventListener("click", e => {
        if (e.isTrusted && e.target.id !== "settings-trigger" && !e.composedPath().includes(document.querySelector("#start"))) wrongClicks++;
      });
    });
    await assertUncertain(session, await invoke(client, "flow_generate", { prompt }), afterPress(composerError));
    assert.deepEqual(await counts(), [0, 0, 0, prompt]);
    assert.deepEqual(await page.evaluate(() => ({ presses, wrongClicks, startClicks })), { presses: stage === "press" ? 0 : 1, wrongClicks: 0, startClicks: [] });
  });
}

function interceptStartGuard(page, wrap) {
  const locate = page.locator.bind(page);
  page.locator = (...args) => {
    const locator = locate(...args);
    if (args[0] !== "flow-project-page flow-prompt-box") return locator;
    const role = locator.getByRole.bind(locator);
    locator.getByRole = (type, options) => {
      const target = role(type, options);
      if (options?.name !== "Start generation") return target;
      const element = target.elementHandle.bind(target);
      target.elementHandle = async (...args) => {
        const handle = await element(...args);
        const arm = handle.evaluateHandle.bind(handle);
        handle.evaluateHandle = (...args) => wrap(handle, () => arm(...args));
        return handle;
      };
      return target;
    };
    return locator;
  };
}

test("a failed cleanup call does not swallow the next ordinary click", async t => {
  const session = await setup(t, { noResult: true });
  const { client, page, counts } = session;
  let failed = 0;
  interceptStartGuard(page, async (_button, arm) => {
    const guard = await arm();
    const evaluate = guard.evaluate.bind(guard);
    guard.evaluate = (fn, ...args) => {
      if (!String(fn).includes("guard.disarm()")) return evaluate(fn, ...args);
      failed++;
      return Promise.reject(new Error("simulated failure to deliver removal to browser"));
    };
    return guard;
  });
  await assertUncertain(session, await invoke(client, "flow_generate", { prompt }), uncertainError);
  assert.equal(failed, 1);
  assert.deepEqual(await counts(), [1, 0, 0, prompt]);
  await probe(page).click();
  assert.equal(await page.evaluate(() => probes), 1);
});

test("an otherwise valid hovered Start without a move receipt is not pressed", async t => {
  const { client, page, counts, stateDir, outputDir } = await setup(t, { noResult: true });
  const move = page.mouse.move.bind(page.mouse);
  let downs = 0;
  const down = page.mouse.down.bind(page.mouse);
  page.mouse.down = options => { downs++; return down(options); };
  await page.evaluate(() => {
    const start = document.querySelector("#start");
    window.lostMove = 0;
    window.addEventListener("pointermove", event => {
      if (!event.isTrusted || !event.composedPath().includes(start)) return;
      lostMove++;
      event.stopImmediatePropagation();
    }, true);
  });
  let hovered;
  page.mouse.move = async (x, y, options) => {
    await move(x, y, options);
    if (x >= 0 && y >= 0) hovered = await page.evaluate(() => document.querySelector("#start").matches(":hover"));
  };
  const reply = await invoke(client, "flow_generate", { prompt });
  assert.equal(hovered, true);
  assert.equal(await page.evaluate(() => lostMove), 1);
  assert.deepEqual(reply, { error: true, text: "Flow's Start generation button was not reached by the pointer. Nothing was generated." });
  assert.deepEqual(await counts(), [0, 0, 0, prompt]);
  assert.equal(downs, 0);
  await assert.rejects(readFile(ledgerPath(stateDir)), { code: "ENOENT" });
  assert.deepEqual(await readdir(outputDir), []);
});

test("an already hovered Start gets a fresh trusted move before the press without retry", async t => {
  const { client, page, counts } = await setup(t, { noResult: true });
  const move = page.mouse.move.bind(page.mouse);
  let x, y;
  interceptStartGuard(page, async (button, arm) => {
    const box = await button.boundingBox();
    x = box.x + box.width / 2;
    y = box.y + box.height / 2;
    await move(x, y);
    await page.evaluate(() => {
      const start = document.querySelector("#start");
      if (!start.matches(":hover")) throw new Error("Start should already be hovered");
      window.startMoves = [];
      for (const type of ["pointermove", "pointerdown"]) start.addEventListener(type, e => { if (e.isTrusted) startMoves.push(type); });
    });
    return arm();
  });
  page.mouse.move = async (nextX, nextY, options) => {
    if (nextX === x && nextY === y) return; // The browser may suppress a same-position move.
    x = nextX; y = nextY;
    return move(x, y, options);
  };
  const id = await submitted(client);
  assert.deepEqual(await page.evaluate(() => startMoves), ["pointermove", "pointerdown"]);
  assert.deepEqual(await counts(), [1, 0, 0, prompt]);
  assert.deepEqual(await terminal(client, id), { job_id: id, state: "uncertain", message: "No confirmed Flow result arrived. Inspect the project; do not resubmit." });
});

for (const when of ["before pointerup", "between pointerup and mouseup"]) {
  test(`a 10-credit quote ${when} blocks the remaining release events on Start`, async t => {
    const session = await setup(t, { noResult: true });
    const { client, page, counts } = session;
    const changeQuote = () => { document.querySelector(".credit-cost-link").textContent = "Generating will use 10 credits"; };
    await page.evaluate(when => {
      const start = document.querySelector("#start");
      window.releaseEvents = [];
      for (const type of ["pointerup", "mouseup", "click"]) start.addEventListener(type, e => {
        if (!e.isTrusted) return;
        releaseEvents.push(type);
        if (type === "pointerup" && when === "between pointerup and mouseup") {
          document.querySelector(".credit-cost-link").textContent = "Generating will use 10 credits";
        }
      });
    }, when);
    if (when === "before pointerup") {
      const up = page.mouse.up.bind(page.mouse);
      page.mouse.up = async options => { await page.evaluate(changeQuote); return up(options); };
    }
    await assertUncertain(session, await invoke(client, "flow_generate", { prompt }), afterPress(costError));
    assert.deepEqual(await page.evaluate(() => releaseEvents), when === "before pointerup" ? [] : ["pointerup"]);
    assert.deepEqual(await counts(), [0, 0, 0, prompt]);
  });
}

test("failure of the move away still releases a pressed mouse button", async t => {
  const session = await setup(t, { noResult: true, atClick: "cost" });
  const { client, page, counts } = session;
  const move = page.mouse.move.bind(page.mouse);
  const up = page.mouse.up.bind(page.mouse);
  let releases = 0;
  page.mouse.move = async (x, y, options) => {
    if (x < 0) throw new Error("simulated loss of the off-viewport move");
    return move(x, y, options);
  };
  page.mouse.up = options => { releases++; return up(options); };
  await assertUncertain(session, await invoke(client, "flow_generate", { prompt }), uncertainError);
  await page.evaluate(() => window.addEventListener("mousemove", e => { window.moveButtons = e.buttons; }, { once: true }));
  await move(700, 400);
  assert.deepEqual({ releases, buttons: await page.evaluate(() => window.moveButtons) }, { releases: 1, buttons: 0 });
  assert.deepEqual(await counts(), [0, 0, 0, prompt]);
});

test("a nonzero quote before pointerdown stops the Start press handler", async t => {
  const session = await setup(t, { noResult: true });
  const { client, page, counts } = session;
  const down = page.mouse.down.bind(page.mouse);
  page.mouse.down = async options => {
    await page.evaluate(() => { document.querySelector(".credit-cost-link").textContent = "Generating will use 10 credits"; });
    return down(options);
  };
  await assertUncertain(session, await invoke(client, "flow_generate", { prompt }), afterPress(costError));
  assert.deepEqual(await page.evaluate(() => ({ presses, startClicks })), { presses: 0, startClicks: [] });
  assert.deepEqual(await counts(), [0, 0, 0, prompt]);
});

test("a notice after the move stops before press dispatch and leaves no new job", async t => {
  const session = await setup(t, { noResult: true });
  const { client, page, counts } = session;
  const text = "Inspect the notice before pressing.";
  await page.evaluate(text => {
    document.querySelector("#start").addEventListener("pointermove", e => {
      if (e.isTrusted) addShadowNotice(2, `<div class="notice" hidden>${text}</div>`);
    }, { once: true });
  }, text);
  let downs = 0;
  const down = page.mouse.down.bind(page.mouse);
  page.mouse.down = options => { downs++; return down(options); };
  await assertNoticeRefusal(session, await invoke(client, "flow_generate", { prompt }), `${warningError} ${text}`);
  assert.equal(downs, 0);
  assert.deepEqual(await counts(), [0, 0, 0, prompt]);
  assert.deepEqual(await page.evaluate(() => ({ presses, startClicks })), { presses: 0, startClicks: [] });
});

test("a notice after the press check blocks release on Start and retains the job", async t => {
  const session = await setup(t, { noResult: true });
  const { client, page, counts } = session;
  const text = "Inspect the notice before releasing.";
  await page.evaluate(() => {
    window.startReleases = [];
    for (const type of ["pointerup", "mouseup"]) document.querySelector("#start").addEventListener(type, e => {
      if (e.isTrusted) startReleases.push(type);
    });
  });
  const up = page.mouse.up.bind(page.mouse);
  page.mouse.up = async options => {
    await page.evaluate(text => addShadowNotice(2, `<div class="notice" hidden>${text}</div>`), text);
    return up(options);
  };
  await assertUncertain(session, await invoke(client, "flow_generate", { prompt }), `${warningError} ${text}`);
  assert.deepEqual(await counts(), [0, 0, 0, prompt]);
  assert.deepEqual(await page.evaluate(() => ({ presses, startClicks, startReleases })), { presses: 1, startClicks: [], startReleases: [] });
});

test("a notice on pointer approach preserves the last saved job byte for byte", async t => {
  const { client, page, stateDir, outputDir, counts } = await setup(t);
  const previous = await submitted(client);
  const file = join(outputDir, `flow-${previous}.jpg`);
  const saved = { job_id: previous, state: "saved", file };
  assert.deepEqual(await terminal(client, previous), saved);
  const prior = await readFile(ledgerPath(stateDir));
  const before = await page.evaluate(() => ({ presses, startClicks }));
  const text = "Inspect the project update before requesting another image.";
  await page.evaluate(text => document.querySelector("#start").addEventListener("pointermove", event => {
    if (!event.isTrusted) return;
    const notice = document.createElement("div");
    notice.className = "toast";
    notice.textContent = text;
    document.body.append(notice);
  }, { once: true }), text);
  const reply = await invoke(client, "flow_generate", { prompt: "A second mug" });
  assert.deepEqual(reply, { error: true, text: `${warningError} ${text}` });
  assert.deepEqual(await counts(), [1, 0, 1, "A second mug"]);
  assert.deepEqual(await page.evaluate(() => ({ presses, startClicks })), before);
  assert.deepEqual(await readFile(ledgerPath(stateDir)), prior);
  assert.deepEqual(await terminal(client, previous), saved);
  assert.deepEqual(await readdir(outputDir), [`flow-${previous}.jpg`]);
  assert.deepEqual(await readFile(file), jpeg);
});

test("a nested notice created by mouseup blocks the Start click and survives restart", async t => {
  const session = await setup(t, { noResult: true });
  const { client, page, counts } = session;
  const text = "Read the latest project notice before continuing.";
  await page.evaluate(text => {
    window.testStartReleases = 0;
    document.querySelector("#start").addEventListener("mouseup", event => {
      if (!event.isTrusted) return;
      window.testStartReleases++;
      addShadowNotice(3, `<div class="warning" hidden>${text}</div>`);
    }, { once: true });
  }, text);
  const reply = await invoke(client, "flow_generate", { prompt });
  if (!reply.error && JSON.parse(reply.text).state === "pending") await terminal(client, JSON.parse(reply.text).job_id);
  await assertUncertain(session, reply, `${warningError} ${text}`);
  assert.deepEqual(await counts(), [0, 0, 0, prompt]);
  const observed = await page.evaluate(() => ({ presses, startClicks, releases: window.testStartReleases }));
  assert.deepEqual(observed, { presses: 1, startClicks: [], releases: 1 });
});

test("a persistent nested notice bounds the result wait at ten seconds", async t => {
  const { client, page, counts, outputDir } = await setup(t);
  const text = "Inspect the project notice while waiting for the image.";
  await page.evaluate(text => document.querySelector("#start").addEventListener("click", event => {
    if (event.isTrusted) setTimeout(() => addShadowNotice(3, `<div class="notice">${text}</div>`), 80);
  }, { once: true }), text);
  const id = await submitted(client);
  const start = performance.now();
  const actual = await terminal(client, id);
  const elapsed = Math.round(performance.now() - start);
  assert.deepEqual(actual, { job_id: id, state: "uncertain", message: `${warningError} ${text}` });
  assert.ok(elapsed >= 9900 && elapsed < 12_000, `Result wait took ${elapsed} ms`);
  assert.deepEqual(await counts(), [1, 0, 0, prompt]);
  assert.deepEqual(await readdir(outputDir), []);
});

test("a dialog during the press stops release on Start without dismissing or retrying", { timeout: 10000 }, async t => {
  const session = await setup(t, { noResult: true });
  const { client, page, counts } = session;
  await page.evaluate(() => document.querySelector("#start").addEventListener("pointerdown", () => alert("Check this request.")));
  const opened = page.waitForEvent("dialog", { timeout: 5000 });
  const response = invoke(client, "flow_generate", { prompt });
  const dialog = await opened;
  try {
    assert.equal(dialog.message(), "Check this request.");
    await assertUncertain(session, await response, `${warningError} Check this request.`);
  } finally { await dialog.dismiss(); }
  await probe(page).click();
  assert.equal(await page.evaluate(() => probes), 1);
  assert.deepEqual(await counts(), [0, 0, 0, prompt]);
  assert.deepEqual(await page.evaluate(() => ({ presses, startClicks })), { presses: 1, startClicks: [] });
});

test("an unobserved trusted click is uncertain and is not retried", async t => {
  const { client, page, counts, outputDir } = await setup(t, { atClick: "stop", noResult: true });
  const reply = await invoke(client, "flow_generate", { prompt });
  assert.equal(reply.error, false, reply.text);
  const { job_id } = JSON.parse(reply.text);
  assert.match(job_id, /^[a-f0-9-]{36}$/);
  const uncertain = { job_id, state: "uncertain", message: "Flow did not confirm the submission. Check the project; do not resubmit." };
  assert.deepEqual(JSON.parse(reply.text), uncertain);
  assert.deepEqual(await terminal(client, job_id), uncertain);
  assert.deepEqual(await invoke(client, "flow_generate", { prompt, new_image: true }), {
    error: true, text: "A Flow submission is uncertain. Inspect the project, then resolve the job via flow_wait before generating again.",
  });
  assert.deepEqual(await counts(), [0, 0, 0, prompt]);
  assert.deepEqual(await page.evaluate(() => ({ presses, startClicks })), { presses: 1, startClicks: [] });
  assert.deepEqual(await readdir(outputDir), []);
  await page.getByRole("button", { name: "Probe", exact: true }).click();
  assert.equal(await page.evaluate(() => probes), 1);
});

test("rejects a foreign redirect even when the original ends back on Flow", async t => {
  const { client, outputDir, counts } = await setup(t, { redirectDownload: true });
  const id = await submitted(client);
  assert.deepEqual(await terminal(client, id), { error: true, text: sourceError });
  assert.deepEqual(await counts(), [1, 0, 1, prompt]);
  assert.deepEqual(await readdir(outputDir), []);
});

test("timeout after click blocks further generation and survives a server restart", async t => {
  const { client, close, restart, outputDir, counts, stateDir } = await setup(t, { noResult: true });
  const id = await submitted(client);
  const ledger = JSON.parse(await readFile(join(stateDir, "state.json"), "utf8"));
  assert.equal(ledger.job.id, id);
  assert.equal(ledger.job.state, "uncertain");
  const uncertain = await terminal(client, id);
  assert.equal(uncertain.state, "uncertain");
  assert.equal(uncertain.job_id, id);
  const blocked = { error: true, text: "A Flow submission is uncertain. Inspect the project, then resolve the job via flow_wait before generating again." };
  assert.deepEqual(await invoke(client, "flow_generate", { prompt: "Another prompt", new_image: true }), blocked);
  await close();
  const next = await restart();
  assert.deepEqual(await terminal(next.client, id), uncertain);
  assert.deepEqual(JSON.parse((await invoke(next.client, "flow_status")).text), uncertain);
  assert.deepEqual(await invoke(next.client, "flow_generate", { prompt }), blocked);
  assert.deepEqual(await counts(), [1, 0, 0, prompt]);
  assert.deepEqual(await readdir(outputDir), []);
  assert.deepEqual(await readdir(stateDir), ["state.json"]);
  assert.equal((await stat(join(stateDir, "state.json"))).mode & 0o777, 0o600);
  const state = await readFile(join(stateDir, "state.json"), "utf8");
  assert.ok(state.includes(id));
  assert.ok(!state.includes(prompt));
  assert.deepEqual(JSON.parse((await invoke(next.client, "flow_wait", { job_id: id, resolve: true })).text), { job_id: id, state: "resolved" });
  assert.deepEqual(await invoke(next.client, "flow_generate", { prompt }), { error: true, text: "This prompt has already been submitted. Set new_image: true only if the user requests another image." });
  assert.deepEqual(await counts(), [1, 0, 0, prompt]);
  const fresh = await invoke(next.client, "flow_generate", { prompt, new_image: true });
  assert.equal(fresh.error, false);
  const replacement = JSON.parse(fresh.text);
  assert.notEqual(replacement.job_id, id);
  assert.equal((await terminal(next.client, replacement.job_id)).state, "uncertain");
  assert.deepEqual(await counts(), [2, 0, 0, prompt]);
});

test("concurrent calls submit only once and repeats require new_image", async t => {
  const { client, counts, outputDir } = await setup(t);
  const [first, second] = await Promise.all([invoke(client, "flow_generate", { prompt }), invoke(client, "flow_generate", { prompt })]);
  const id = JSON.parse(first.text).job_id;
  assert.equal(first.error, false);
  assert.deepEqual(second, { error: true, text: "A Flow image request is already active. Wait for its result." });
  assert.equal((await terminal(client, id)).state, "saved");
  assert.deepEqual(await invoke(client, "flow_generate", { prompt }), { error: true, text: "This prompt has already been submitted. Set new_image: true only if the user requests another image." });
  assert.deepEqual(await counts(), [1, 0, 1, prompt]);
  assert.deepEqual(await readdir(outputDir), [`flow-${id}.jpg`]);
});

test("reports a native Spanish browser dialog without dismissing it", async t => {
  const { client, page, outputDir, stateDir } = await setup(t, { nativeDialog: true });
  const observed = page.waitForEvent("dialog", { timeout: 5000 });
  try {
    assert.deepEqual(await invoke(client, "flow_generate", { prompt }), { error: true,
      text: "Flow displayed a warning. Stop and inspect the dedicated Chrome window. Confirma tu actividad." });
    assert.equal((await observed).message(), "Confirma tu actividad.");
    assert.deepEqual(await readdir(outputDir), []);
    assert.deepEqual(await readdir(stateDir).catch(e => e.code === "ENOENT" ? [] : Promise.reject(e)), []);
  } finally { await (await observed).dismiss(); }
  assert.equal(await page.evaluate(() => Number(sessionStorage.totalStarts ?? '0')), 0);
});

test("stops on unknown Spanish notice and returns its text", t => rejected(t, {
  notice: '<div role="status">Hay una novedad que requiere tu atención.</div>',
}, "Flow displayed a warning. Stop and inspect the dedicated Chrome window. Hay una novedad que requiere tu atención."));

for (const kind of ["file", "symlink"]) {
  test(`never overwrites an existing output ${kind}`, async t => {
    const { client, outputDir, counts } = await setup(t);
    const id = await submitted(client);
    const destination = join(outputDir, `flow-${id}.jpg`);
    const original = kind === "file" ? destination : join(outputDir, "keep.png");
    await writeFile(original, "keep", { flag: "wx" });
    if (kind === "symlink") await symlink(original, destination);
    const result = await terminal(client, id);
    assert.equal(result.error, true);
    assert.equal(await readFile(original, "utf8"), "keep");
    assert.equal(await readFile(destination, "utf8"), "keep");
    assert.deepEqual(await counts(), [1, 0, 1, prompt]);
  });
}

test("rejects caller-supplied output filename", async t => {
  const { client, outputDir, counts } = await setup(t);
  const result = await invoke(client, "flow_generate", { prompt, filename: "wanted.png" });
  assert.equal(result.error, true);
  assert.match(result.text, /filename/);
  assert.deepEqual(await counts(), [0, 0, 0, ""]);
  assert.deepEqual(await readdir(outputDir), []);
});
