import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';

const cwd = new URL('.', import.meta.url);

test('lint names the missing configured Chrome without taking a lock', () => {
  const scratch = mkdtempSync(join(tmpdir(), 'hyperframes-test-'));
  try {
    const lock = join(scratch, 'heavy.lock');
    const result = spawnSync('bash', ['local', 'lint', '--json'], {cwd, encoding: 'utf8',
      env: {...process.env, CHROME_PATH: join(scratch, 'missing'), TMPDIR: scratch, CREATIVE_STACK_HEAVY_LOCK: lock}});
    assert.deepEqual([result.status, result.stdout, result.stderr], [1, '',
      'No se encontró Chrome. Indicá CHROME_PATH.\n']);
    assert.equal(existsSync(lock), false);
  } finally {
    rmSync(scratch, {recursive: true});
  }
});
