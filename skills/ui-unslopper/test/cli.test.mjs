import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { once } from 'node:events';
import { access, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import test from 'node:test';

const run = promisify(execFile);
const collect = fileURLToPath(new URL('../scripts/collect.mjs', import.meta.url));
const validate = fileURLToPath(new URL('../scripts/validate-report.mjs', import.meta.url));
const clean = `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Clean dashboard</title><style>
* { box-sizing:border-box } body,h1,h2,p { margin:0 } body { font:16px/1.5 system-ui; color:#111; background:#fff }
header, main, footer { padding:16px } h1 { font-size:32px } h2 { font-size:24px }
a,button,input { display:inline-flex; align-items:center; min-width:48px; min-height:48px; padding:8px; color:#111; background:#fff }
:focus-visible { outline:3px solid #005ac7 } #skip:not(:focus) { position:absolute; width:1px; height:1px; min-width:0; min-height:0; padding:0; overflow:hidden; clip-path:inset(50%) }
#centered { width:120px; margin-inline:auto } table { border-spacing:0 } :is(td,th) { padding:8px } td { text-align:right; font-variant-numeric:tabular-nums }
</style></head><body><a id="skip" href="#content">Skip to content</a><header><nav aria-label="Primary"><a href="/clean" aria-current="page">Home</a><a href="/help">Help</a></nav></header>
<main id="content"><h1>Dashboard</h1><h2 id="centered">Usage</h2><table><caption>Usage totals</caption><tr><th scope="col">Requests</th></tr><tr><td>1,200</td></tr></table>
<label for="filter">Filter</label><input id="filter"><button aria-label="Refresh">↻</button></main><footer>End</footer></body></html>`;
const bad = `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>Broken dashboard</title><style>
body { margin:0; color:#111; background:#fff } h1,h3 { font-size:16px; margin:0 } nav a { display:inline-block; width:20px; height:20px }
#tiny { width:20px; height:20px; padding:0; border:0; background:#eee; color:#111 } :focus { outline:none }
#pad { padding:7px; margin:5px; background:#ddd; border:1px solid #aaa; border-radius:7px; box-shadow:0 1px 2px #aaa }
#nested { background:#ccc; border-radius:11px; border:1px solid #999 }
#amount { text-align:left; font-variant-numeric:proportional-nums; line-height:1; font-size:16px }
#clip { width:60px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis } #faint { color:#aaa }
@media (prefers-color-scheme: dark) { #pad { background:#333; color:#fff } #nested { background:#222 } }
</style></head><body><nav><a href="/bad">A</a><a href="/help">B</a></nav><h1>Dashboard</h1><h3>Usage</h3>
<div id="pad"><div id="nested"><table><tr><td id="amount">250.00</td></tr></table></div></div>
<p id="clip">This account name should not be clipped</p><p id="faint">This is low contrast text</p>
<form action="/submit" method="post"><input id="unlabelled"><button id="tiny"><svg width="12" height="12" aria-hidden="true"><path d="M1 1h9v9H1z"/></svg></button></form>
<script>fetch('/submit', {method:'POST'}).catch(() => {}); fetch('/slow').catch(() => {});</script></body></html>`;

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'ui-unslopper-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const wrapper = join(root, 'chrome');
  const launches = join(root, 'launches');
  await writeFile(wrapper, '#!/bin/sh\nprintf "%s\\n" "$$" "$@" >> "$TEST_CHROME_LAUNCHES"\nexec "$TEST_REAL_CHROME" "$@"\n', { mode: 0o700 });
  const env = { ...process.env, TMPDIR: root, CHROME_PATH: wrapper, TEST_CHROME_LAUNCHES: launches,
    TEST_REAL_CHROME: process.env.CHROME_PATH || '/usr/bin/google-chrome' };
  return { root, env, launches };
}

async function cli(script, args, env = process.env) {
  try {
    return { code: 0, ...await run(process.execPath, [script, ...args], { env, timeout: 65_000 }) };
  } catch (error) {
    if (!Number.isInteger(error.code)) throw error;
    return { code: error.code, stdout: error.stdout, stderr: error.stderr };
  }
}

async function noChrome({ root, launches }) {
  assert.deepEqual((await readdir(root)).filter(name => name.startsWith('ui-unslopper-profile-')), []);
  const lines = (await readFile(launches, 'utf8')).trim().split('\n');
  const pids = lines.filter(line => /^\d+$/.test(line));
  assert.ok(pids.length > 0);
  for (const pid of pids) assert.throws(() => process.kill(Number(pid), 0), { code: 'ESRCH' });
}

async function png(path) {
  const data = await readFile(path);
  assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.ok(data.length > 1000);
  return [data.readUInt32BE(16), data.readUInt32BE(20)];
}

const check = (view, rule, selector) => view.measurements.flags.some(flag =>
  flag.rule === rule && (selector === undefined || flag.selector === selector));

test('collects the planted defects in both viewports and does not flag the corresponding clean controls', async t => {
  const scratch = await fixture(t);
  let writes = 0;
  const server = createServer((req, res) => {
    if (req.url === '/slow') return;
    if (req.url === '/submit' || req.method !== 'GET') writes++;
    res.setHeader('content-type', 'text/html');
    res.end(req.url === '/bad' ? bad : clean);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); server.close(); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const planted = [
    ['off-scale-spacing', '#pad'], ['type-hierarchy-candidate', 'h3'],
    ['numeric-cell-alignment', '#amount'], ['numeric-cell-tabular-nums', '#amount'], ['numeric-cell-line-height', '#amount'],
    ['nested-surfaces', '#nested'], ['small-target', '#tiny'], ['clipped-text', '#clip'],
    ['missing-active-marker', 'nav'], ['missing-landmark'], ['heading-order', 'h3'],
    ['input-without-label', '#unlabelled'], ['icon-button-without-label', '#tiny'],
    ['focus-indicator-candidate', '#tiny'], ['component-contrast-candidate', '#tiny'],
  ];
  for (const page of ['bad', 'clean']) {
    const url = `${origin}/${page}`;
    const out = join(scratch.root, page);
    const extra = page === 'bad' ? ['--theme', 'dark', '--focus', 'table density'] : [];
    assert.deepEqual(await cli(collect, [url, '--out', out, '--viewport', 'both', ...extra], scratch.env),
      { code: 0, stdout: `${join(out, 'evidence.json')}\n`, stderr: '' });
    assert.deepEqual((await readdir(out)).sort(), ['desktop-full.png', 'desktop-viewport.png', 'evidence.json', 'mobile-full.png', 'mobile-viewport.png', 'summary.json']);
    const data = JSON.parse(await readFile(join(out, 'evidence.json'), 'utf8'));
    assert.equal(data.url, url);
    assert.equal(data.theme, page === 'bad' ? 'dark' : 'light');
    assert.equal(data.focus, page === 'bad' ? 'table density' : null);
    for (const [name, width, height, minTarget] of [['desktop', 1440, 900, 36], ['mobile', 390, 844, 44]]) {
      const view = data.views[name];
      assert.deepEqual(view.viewport, { width, height, mobile: name === 'mobile' });
      assert.deepEqual(await png(join(out, view.screenshots.viewport)), [width, height]);
      const full = await png(join(out, view.screenshots.full));
      assert.ok(full[0] >= width && full[1] >= height);
      assert.equal(view.network.idle, page === 'clean');
      assert.ok(view.axTree.some(node => node.role?.value === 'heading' && node.name?.value === 'Dashboard'));
      assert.equal(view.measurements.minTarget, minTarget);
      assert.ok(view.measurements.elements.some(element => element.tag === 'h1' && element.rect.width > 0 && element.style.fontSize === (page === 'bad' ? '16px' : '32px')));
      assert.ok(view.keyboard.steps.some(step => step.selector === (page === 'bad' ? '#tiny' : '#content > button') && step.changed === (page === 'clean')));
      if (page === 'bad') {
        for (const [rule, selector] of planted) assert.ok(check(view, rule, selector), `${name} missing ${rule} ${selector ?? ''}`);
        assert.ok(view.axe.violations.some(v => v.id === 'color-contrast' && v.nodes.some(node => node.target.includes('#faint'))));
        assert.equal(view.measurements.elements.find(e => e.selector === '#pad').style.backgroundColor, 'rgb(51, 51, 51)');
        assert.ok(view.measurements.palette.borderRadius['7px']);
        assert.ok(view.network.blockedRequests >= 1);
      } else {
        for (const [rule] of planted) assert.ok(!check(view, rule), `${name} clean page flagged ${rule}`);
        assert.ok(view.keyboard.steps.some(step => step.selector === '#skip' && step.changed && step.rect.width >= minTarget));
        for (const rule of ['color-contrast', 'label', 'button-name']) assert.ok(!view.axe.violations.some(v => v.id === rule), rule);
      }
    }
    assert.equal(writes, 0);
    await noChrome(scratch);
  }
});

test('bounds summary size, groups repeated cells and prioritizes the unlabelled button', async t => {
  const scratch = await fixture(t);
  const cellCount = 480;
  const rows = Array.from({ length: 20 }, (_, row) => '<tr>' + Array.from({ length: 24 }, (_, col) =>
    `<td id="day-${row}-${col}" tabindex="0" aria-label="Day ${row + 1}, ${col + 1}"></td>`).join('') + '</tr>').join('');
  // Oversize and varied selectors, flags and type values also exercise the omission counts.
  const extras = Array.from({ length: 80 }, (_, i) => `<h2 id="${'é'.repeat(200)}-${i}" style="padding:${i * 4 + 1}px;font-size:${i + 14}px">Details</h2>`).join('');
  const server = createServer((req, res) => {
    res.setHeader('content-type', 'text/html');
    res.end(`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Calendar</title><style>
      body { background:#fff;color:#111 } td { width:8px;height:8px;background:#ddd }
      table { border-spacing:0;table-layout:fixed;width:240px } button { width:48px;height:48px }
    </style><main><h1>Calendar</h1><button id="unlabelled"><svg width="12" height="12" aria-hidden="true"><path d="M1 1h9v9H1z"/></svg></button>
    <table><caption>Activity</caption>${rows}</table>${extras}</main>`);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); server.close(); });
  const url = `http://127.0.0.1:${server.address().port}/`;
  const out = join(scratch.root, 'calendar');
  assert.deepEqual(await cli(collect, [url, '--out', out], scratch.env),
    { code: 0, stdout: `${join(out, 'evidence.json')}\n`, stderr: '' });
  const summaryBytes = await readFile(join(out, 'summary.json'));
  assert.ok(summaryBytes.length <= 60_000, `${summaryBytes.length} bytes`);
  const summary = JSON.parse(summaryBytes);
  const raw = JSON.parse(await readFile(join(out, 'evidence.json'), 'utf8'));
  for (const [name, minTarget] of [['desktop', 36], ['mobile', 44]]) {
    const view = summary.views[name], source = raw.views[name];
    const flags = view.flags.items;
    const button = flags.findIndex(group => group.rule === 'icon-button-without-label' && group.selectors.items.includes('#unlabelled'));
    assert.ok(button >= 0);
    assert.equal(flags[button].count, 1);
    for (const rule of ['small-target', 'component-contrast-candidate']) {
      const cellGroup = flags.findIndex(group => group.rule === rule && group.selectors.items.includes('#day-0-0'));
      assert.ok(cellGroup > button, rule);
      const group = flags[cellGroup];
      assert.equal(group.count, cellCount);
      assert.equal(group.selectors.omitted, cellCount - group.selectors.items.length);
      assert.equal(group.interpretation, 'visual-candidate');
      assert.equal(group.values.context, 'data-cell');
      assert.equal(group.values.minimum, rule === 'small-target' ? minTarget : 3);
      assert.equal(view.flags.byRule[rule].count, source.measurements.flags.filter(flag => flag.rule === rule).length);
    }
    const counts = section => section.items.length + section.omitted;
    assert.equal(view.flags.count, source.measurements.flags.length);
    assert.equal(view.flags.groups, counts(view.flags));
    assert.ok(view.flags.omitted > 0);
    for (const [rule, { count, groups, omitted }] of Object.entries(view.flags.byRule)) {
      assert.equal(count, source.measurements.flags.filter(flag => flag.rule === rule).length);
      assert.equal(groups, flags.filter(group => group.rule === rule).length + omitted);
    }
    assert.equal(counts(view.headings), source.measurements.headings.length);
    assert.ok(view.headings.omitted > 0);
    assert.equal(counts(view.landmarks), source.measurements.landmarks.length);
    assert.equal(counts(view.keyboard.steps), source.keyboard.steps.length);
    assert.deepEqual(view.network, source.network);
    for (const section of ['violations', 'incomplete']) {
      assert.equal(counts(view.axe[section]), source.axe[section].length);
      assert.deepEqual(view.axe[section].byRule, Object.fromEntries(source.axe[section].map(rule => [rule.id, rule.nodes.length])));
    }
    assert.equal(counts(view.spacing.values), Object.keys(source.measurements.spacingScale).length);
    for (const key of Object.keys(view.palette)) assert.equal(counts(view.palette[key]), Object.keys(source.measurements.palette[key]).length);
    const axeButton = view.axe.violations.items.find(rule => rule.id === 'button-name');
    assert.equal(axeButton.count, 1);
    assert.deepEqual(axeButton.selectors.items, [['#unlabelled']]);
  }
  await noChrome(scratch);
});

test('rejects malformed and non-HTTP URLs without launching Chrome or writing output', async t => {
  const { root, env, launches } = await fixture(t);
  const out = join(root, 'audit');
  for (const target of ['garbage', 'file:///not-an-http-page', 'https://name:password@localhost/']) {
    assert.deepEqual(await cli(collect, [target, '--out', out], env),
      { code: 1, stdout: '', stderr: 'ui-unslopper: expected an http or https URL without credentials\n' });
    await assert.rejects(access(out), { code: 'ENOENT' });
    await assert.rejects(access(launches), { code: 'ENOENT' });
    assert.deepEqual(await readdir(root), ['chrome']);
  }
});

test('rejects an unreachable URL without publishing partial files and cleans up Chrome', async t => {
  const scratch = await fixture(t);
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}/`;
  await promisify(server.close.bind(server))();
  const out = join(scratch.root, 'audit');
  assert.deepEqual(await cli(collect, [url, '--out', out], scratch.env),
    { code: 1, stdout: '', stderr: 'ui-unslopper: navigation failed: net::ERR_CONNECTION_REFUSED\n' });
  await assert.rejects(access(out), { code: 'ENOENT' });
  await noChrome(scratch);
});

test('validates the exact PRD report shape, issue enums and scores through the CLI', async t => {
  const { root } = await fixture(t);
  const path = join(root, 'report.json');
  const issue = { id: 'UI-001', category: 'A11y', severity: 'Alto', element: '#filter', problem: 'No label',
    impact: 'Unknown field purpose', fix_recommendation: 'Associate the label', suggested_code: '<label for="filter">Filter</label>' };
  const report = { url: 'https://example.com/', summary_score: { visual_ui: '6/10', usability: '7/10', accessibility: '5/10' }, issues: [issue] };
  const cases = [
    [report, 0, 'Valid UI Unslopper report\n', ''],
    [{ ...report, summary_score: { ...report.summary_score, visual_ui: 'No evaluado' } }, 0, 'Valid UI Unslopper report\n', ''],
    [{ ...report, evidence: {} }, 1, '', 'report must contain exactly: url, summary_score, issues'],
    [{ ...report, issues: [{ ...issue, severity: 'Pulido visual' }] }, 1, '', 'issues[0].severity must be Crítico, Alto, Medio or Pulido'],
    [{ ...report, issues: [{ ...issue, category: 'Accessibility' }] }, 1, '', 'issues[0].category must be Visual, UX or A11y'],
    [{ ...report, issues: [issue, issue] }, 1, '', 'issues[1].id is a duplicate'],
    [{ ...report, issues: [{ ...issue, impact: '' }] }, 1, '', 'issues[0].impact must be a nonempty string'],
    [{ ...report, summary_score: { ...report.summary_score, accessibility: '11/10' } }, 1, '', 'summary_score.accessibility must be scored 0/10 through 10/10'],
  ];
  for (const [value, code, stdout, error] of cases) {
    const contents = JSON.stringify(value);
    await writeFile(path, contents);
    assert.deepEqual(await cli(validate, [path]), { code, stdout, stderr: error ? `ui-unslopper: ${error}\n` : '' });
    assert.equal(await readFile(path, 'utf8'), contents);
  }
});
