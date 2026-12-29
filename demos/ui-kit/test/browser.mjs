import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

assert(process.env.TMPDIR?.startsWith('/var/tmp/recursos-ui.'), 'Ejecutá el control con test/with-heavy.sh');
const scratch = await mkdtemp(join(process.env.TMPDIR, 'browser-'));
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, configFile: false });
const base = `http://127.0.0.1:${server.httpServer.address().port}`;
const errors = [];
const external = [];
let browser;

async function tabsTo(page, target) {
  await target.waitFor({ state: 'visible' });
  for (let i = 0; i < 35; i++) {
    if (await target.evaluate(el => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  assert.fail(`No se llegó con Tab: ${target}`);
}

async function noOverflow(page) {
  const sizes = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  assert(sizes[0] <= sizes[1], `Desborde horizontal: ${sizes.join(' > ')}`);
}

async function deckAt(page, number) {
  assert.equal(await page.locator('#progress').textContent(), `${number} / 5`);
  assert.equal(await page.locator('.slide:visible').count(), 1);
  assert(await page.locator('.slide').nth(number - 1).isVisible());
}

try {
  browser = await chromium.launchPersistentContext(join(scratch, 'profile'), {
    executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
    headless: true,
    acceptDownloads: true,
    reducedMotion: 'no-preference',
  });
  await browser.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base });
  const page = browser.pages()[0];
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('request', req => { if (!req.url().startsWith(base) && /^https?:/.test(req.url())) external.push(req.url()); });
  const captures = [];

  for (const width of [1440, 1024, 768, 390]) {
    const capture = width === 1440 || width === 390;
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.goto(base);
    await page.locator('canvas').waitFor({ state: 'visible' });
    await page.locator('.recharts-line-curve').waitFor({ state: 'visible' });
    assert.equal(await page.locator('.recharts-line-curve[style*="mask"]').count(), 0);
    assert.equal(await page.getByText('Sáb', { exact: true }).filter({ visible: true }).count(), 1);
    await page.evaluate(() => document.fonts.ready);
    assert(await page.evaluate(() => [...document.fonts].some(font => font.family === 'Archivo' && font.status === 'loaded')));
    assert.equal(await page.locator('.masthead svg.lucide').count(), 2);
    await noOverflow(page);
    if (capture) {
      const path = join(scratch, `app-${width}.png`);
      await page.screenshot({ path, fullPage: true });
      captures.push(path);
    }

    if (width === 390) {
      assert.equal(await page.locator('.ui-tcl[data-status]').count(), 3);
      for (const status of ['running', 'success', 'error']) assert.equal(await page.locator(`.ui-tcl[data-status="${status}"]`).count(), 1);
      const failed = page.locator('.ui-tcl[data-status="error"]');
      assert.match(await failed.textContent(), /\[oculto\]/);
      assert.doesNotMatch(await page.locator('.call-list').textContent(), /fixture-api-key|fixture-auth/);
      const spinner = page.locator('.ui-tcl__spinner').first();
      assert.equal(await spinner.evaluate(el => getComputedStyle(el).animationName), 'ui-tcl-spin');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      assert.equal(await spinner.evaluate(el => getComputedStyle(el).animationName), 'none');
      assert.equal(await page.locator('.recharts-line-curve[style*="mask"]').count(), 0);
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Saltar al contenido');
      const successCard = page.locator('.ui-tcl[data-status="success"]');
      const success = successCard.locator('.ui-tcl__head');
      await tabsTo(page, success);
      await page.keyboard.press('Enter');
      assert.equal(await success.getAttribute('aria-expanded'), 'true');
      assert(await successCard.getByText('Resultado', { exact: true }).isVisible());
      await page.keyboard.press('Enter');
      assert.equal(await success.getAttribute('aria-expanded'), 'false');
      const copy = failed.getByRole('button', { name: 'Copiar argumentos' });
      await tabsTo(page, copy);
      await page.keyboard.press('Enter');
      const text = await page.evaluate(() => navigator.clipboard.readText());
      assert.match(text, /\[oculto\]/);
      assert.doesNotMatch(text, /fixture-api-key|fixture-auth/);
      const retry = failed.getByRole('button', { name: 'Reintentar' });
      await tabsTo(page, retry);
      await page.keyboard.press('Enter');
      await page.locator('.ui-tcl[data-status="running"]').getByText('indexar_recortes', { exact: true }).waitFor();
      await page.locator('.ui-tcl[data-status="success"]').getByText('indexar_recortes', { exact: true }).waitFor();
      assert.equal(await page.getByText('Reintentos: 1', { exact: true }).count(), 1);
      assert.equal(await page.getByRole('button', { name: 'Reintentar' }).count(), 0);
      const data = page.getByText('Ver valores de la serie', { exact: true });
      await tabsTo(page, data);
      await page.keyboard.press('Enter');
      assert.equal(await page.getByRole('row').count(), 7);
      assert.equal(await page.getByRole('cell', { name: '30' }).count(), 1);
      const a = page.getByRole('button', { name: 'Marca A' });
      const b = page.getByRole('button', { name: 'Marca B' });
      await tabsTo(page, b);
      await page.keyboard.press('Enter');
      assert.equal(await b.getAttribute('aria-pressed'), 'true');
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('Shift+ArrowUp');
      assert.equal(await page.locator('.position').textContent(), 'Marca B: x 222, y 110');
      const exportButton = page.getByRole('button', { name: 'Descargar PNG' });
      await tabsTo(page, exportButton);
      const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
      assert.equal(download.suggestedFilename(), 'plano-anotado.png');
      const pngPath = join(scratch, download.suggestedFilename());
      await download.saveAs(pngPath);
      const png = await readFile(pngPath);
      assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      assert.equal(png.readUInt32BE(16), 720);
      assert.equal(png.readUInt32BE(20), 448);
      const canvas = page.locator('canvas');
      await canvas.scrollIntoViewIfNeeded();
      const rect = await canvas.boundingBox();
      const scale = rect.width / 360;
      const x = rect.x + 118 * scale;
      const y = rect.y + 94 * scale;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 20 * scale, y + 16 * scale, { steps: 4 });
      await page.mouse.up();
      assert.equal(await a.getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('.position').textContent(), 'Marca A: x 116, y 88');
      await noOverflow(page);
      console.log(`App 390: tres estados, copia redactada, reintento 1, tabla 6 filas, teclado y arrastre, PNG 720×448 (${pngPath}), movimiento reducido en vivo.`);
    }

    await page.goto(pathToFileURL(join(process.cwd(), 'dist/deck.html')).href);
    await deckAt(page, 1);
    await noOverflow(page);
    const stage = await page.locator('.stage').boundingBox();
    assert(Math.abs(stage.width / stage.height - 16 / 9) < 0.01);
    if (capture) {
      const path = join(scratch, `deck-${width}.png`);
      await page.screenshot({ path, animations: 'disabled' });
      captures.push(path);
    }
    if (width === 390) {
      const next = page.getByRole('button', { name: 'Siguiente' });
      await tabsTo(page, next);
      await page.keyboard.press('Enter');
      await deckAt(page, 2);
      await page.keyboard.press('ArrowRight');
      await deckAt(page, 3);
      await page.keyboard.press('End');
      await page.keyboard.press('PageDown');
      await deckAt(page, 5);
      assert(await next.isDisabled());
      await page.keyboard.press('Home');
      await page.keyboard.press('ArrowLeft');
      await deckAt(page, 1);
      assert(await page.getByRole('button', { name: 'Anterior' }).isDisabled());
      assert.equal(await page.locator('.slide:visible').evaluate(el => getComputedStyle(el).animationName), 'none');
      const pdfPath = join(scratch, 'deck.pdf');
      await page.pdf({ path: pdfPath, preferCSSPageSize: true, printBackground: true });
      const info = execFileSync('pdfinfo', [pdfPath], { encoding: 'utf8' });
      assert.match(info, /^Pages:\s+5$/m);
      assert.match(info, /^Page size:\s+864 x 486 pts/m);
      const pdfText = execFileSync('pdftotext', [pdfPath, '-'], { encoding: 'utf8' });
      assert.deepEqual(pdfText.split('\f').map(s => s.match(/\/ 0[1-5]/)?.[0]).filter(Boolean), ['/ 01','/ 02','/ 03','/ 04','/ 05']);
      console.log(`Deck 390: archivo local, teclado y límites, 16:9, movimiento reducido y PDF de 5 páginas (${pdfPath}).`);
    }
    console.log(`App y deck a ${width}px: sin desborde; gráfico, lienzo, Archivo e iconos presentes.`);
  }

  assert.deepEqual(errors, [], 'Errores de consola o del navegador');
  assert.deepEqual(external, [], 'Peticiones fuera del origen local');
  console.log(`Chrome: ${execFileSync(process.env.CHROME_PATH || '/usr/bin/google-chrome', ['--version'], { encoding: 'utf8' }).trim()}; 0 errores de consola; 0 solicitudes externas.`);
  captures.forEach(path => console.log(path));
} finally {
  try { await browser?.close(); }
  finally { await new Promise((resolve, reject) => server.httpServer.close(error => error ? reject(error) : resolve())); }
}
