import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdtempSync, rmSync, symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';

for (const [layout, target] of [['Debian', 'usr/lib64'], ['Arch', 'usr/lib'], ['sin enlace', null]]) {
  test(`/lib64 en ${layout}: reproduce el enlace del host`, async () => {
    const {lib64Args} = await import('./render.mjs');
    const scratch = mkdtempSync(join(tmpdir(), 'stickman-lib64-'));
    try {
      const path = join(scratch, 'lib64');
      if (target) symlinkSync(target, path);
      assert.deepEqual(lib64Args(path), target ? ['--symlink', target, '/lib64'] : []);
    } finally {
      rmSync(scratch, {recursive: true});
    }
  });
}

const cwd = new URL('.', import.meta.url);

for (const [command, variable, message] of [
  ['narrate', 'TEHABLO_PYTHON', 'No se encontró Python de TeHablo/Pocket TTS. Indicá TEHABLO_PYTHON.'],
  ['transcribe', 'WHISPERX_BIN', 'No se encontró WhisperX. Indicá WHISPERX_BIN.'],
  ['align', 'WHISPERX_PYTHON', 'No se encontró Python de WhisperX. Indicá WHISPERX_PYTHON.'],
]) {
  test(command + ' rejects a missing configured executable without creating its lock', () => {
    const scratch = mkdtempSync(join(tmpdir(), 'stickman-test-'));
    try {
      const lock = join(scratch, 'heavy.lock');
      const result = spawnSync('bash', ['heavy.sh', command], {cwd, encoding: 'utf8',
        env: {...process.env, [variable]: join(scratch, 'missing'), CREATIVE_STACK_HEAVY_LOCK: lock}});
      assert.deepEqual([result.status, result.stdout, result.stderr], [1, '', message + '\n']);
      assert.equal(existsSync(lock), false);
    } finally {
      rmSync(scratch, {recursive: true});
    }
  });
}

test('preview identifies the missing configured Chrome before building', () => {
  const result = spawnSync(process.execPath, ['render.mjs', '--preview', '305', '335'], {
    cwd, encoding: 'utf8', env: {...process.env, CHROME_PATH: '/dev/null/not-a-browser'},
  });
  assert.deepEqual([result.status, result.stdout, result.stderr], [1, '',
    'No se encontró Chrome. Indicá CHROME_PATH.\n']);
});

test('the command wrapper still forwards arguments and accepts a different lock', () => {
  const scratch = mkdtempSync(join(tmpdir(), 'stickman-test-'));
  try {
    const lock = join(scratch, 'heavy.lock');
    const result = spawnSync('bash', ['heavy.sh', 'printf', '%s\n', 'prueba'], {
      cwd, encoding: 'utf8', env: {...process.env, CREATIVE_STACK_HEAVY_LOCK: lock},
    });
    assert.deepEqual([result.status, result.stdout.split('\n').at(-2), result.stderr], [0, 'prueba', '']);
    assert.equal(existsSync(lock), true);
  } finally {
    rmSync(scratch, {recursive: true});
  }
});
