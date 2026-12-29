import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { annotationKey, retryFor, safeToolArgs } from '../src/behavior.ts';

test('redacts nested credentials without changing the request or harmless arguments', () => {
  const input = { query: 'Madrid', headers: [{ Authorization: 'Bearer demo', trace: true }], auth: { accessToken: 'secret' }, API_KEY: 'key', count: 3 };
  const original = structuredClone(input);
  assert.deepEqual(safeToolArgs(input), { query: 'Madrid', headers: [{ Authorization: '[oculto]', trace: true }], auth: { accessToken: '[oculto]' }, API_KEY: '[oculto]', count: 3 });
  assert.deepEqual(input, original);
  assert.deepEqual(safeToolArgs(JSON.stringify(input)), safeToolArgs(input));
  assert.equal(safeToolArgs('not structured, might contain a secret'), '[oculto]');
});

test('redacts credential keys but leaves unrelated key names visible', () => {
  const harmless = { key: 'K', keyboard: 'QWERTY', monkey: 'capuchino', primaryKey: 1, designingKey: 'icono' };
  const keys = ['accessKey', 'accessKeyId', 'secretKey', 'secretAccessKey', 'awsSecretAccessKey', 'AWS_ACCESS_KEY_ID', 'signing-key', 'encryptionKey'];
  const credentials = Object.fromEntries(keys.map(name => [name, 'fixture']));
  const expected = [{ ...harmless, ...Object.fromEntries(keys.map(name => [name, '[oculto]'])) }];
  const input = [{ ...harmless, ...credentials }];
  const original = structuredClone(input);
  assert.deepEqual(safeToolArgs(input), expected);
  assert.deepEqual(safeToolArgs(JSON.stringify(input)), expected);
  assert.deepEqual(input, original);
});

test('retry calls the app once only when wired on a failed card', () => {
  let calls = 0;
  const execute = () => { calls++; };
  assert.equal(retryFor('running', execute), undefined);
  assert.equal(retryFor('success', execute), undefined);
  assert.equal(calls, 0);
  assert.equal(typeof retryFor('error', execute), 'function');
  retryFor('error', execute)();
  assert.equal(calls, 1);
});

test('arrow keys move a selected annotation, with bounds and a larger Shift step', () => {
  const mark = { x: 96, y: 72 };
  assert.deepEqual(annotationKey(mark, 'ArrowRight'), { x: 100, y: 72 });
  assert.deepEqual(annotationKey(mark, 'ArrowDown', true), { x: 96, y: 88 });
  assert.deepEqual(annotationKey({ x: 0, y: 0 }, 'ArrowLeft'), { x: 0, y: 0 });
  assert.deepEqual(annotationKey({ x: 316, y: 180 }, 'ArrowDown'), { x: 316, y: 180 });
  assert.equal(annotationKey(mark, 'Tab'), null);
  assert.deepEqual(mark, { x: 96, y: 72 });
});

test('deck keyboard and buttons navigate with clamped first/last slides', () => {
  const html = readFileSync(new URL('../public/deck.html', import.meta.url), 'utf8');
  const handlers = {};
  const element = (initial = {}) => ({ ...initial, addEventListener: (name, fn) => { initial[name] = fn; }, click: () => initial.click?.() });
  const slides = [...html.matchAll(/<section class="slide"[^>]*>/g)].map((_, i) => ({ hidden: i !== 0 }));
  const prev = element({ disabled: true });
  const next = element({ disabled: false });
  const progress = element({ textContent: '1 / 5' });
  const elements = { prev, next, progress };
  runInNewContext(html.split('<script>')[1].split('</script>')[0], {
    document: { querySelectorAll: () => slides, getElementById: id => elements[id], addEventListener: (name, fn) => { handlers[name] = fn; } },
  });
  const key = (key, options = {}) => {
    let prevented = false;
    handlers.keydown?.({ key, target: {}, ...options, preventDefault: () => { prevented = true; } });
    return prevented;
  };
  const at = (position) => {
    assert.deepEqual(slides.map(s => s.hidden), slides.map((_, i) => i + 1 !== position));
    assert.equal(progress.textContent, position + ' / 5');
    assert.equal(prev.disabled, position === 1);
    assert.equal(next.disabled, position === 5);
  };
  at(1);
  assert.equal(key('ArrowRight'), true);
  at(2);
  assert.equal(key('ArrowRight', { altKey: true }), false);
  at(2);
  assert.equal(key('End'), true);
  at(5);
  key('PageDown');
  at(5);
  prev.click();
  at(4);
  next.click();
  at(5);
  key('Home');
  key('ArrowLeft');
  at(1);
});
