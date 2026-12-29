import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';

const cwd = new URL('..', import.meta.url);

test('the heavy runner accepts a separate lock and still forwards arguments', () => {
  const scratch = mkdtempSync(join(tmpdir(), 'ui-kit-test-'));
  try {
    const lock = join(scratch, 'heavy.lock');
    const result = spawnSync('bash', ['test/with-heavy.sh', 'printf', '%s\n', 'prueba'], {
      cwd, encoding: 'utf8', env: {...process.env, CREATIVE_STACK_HEAVY_LOCK: lock},
    });
    assert.deepEqual([result.status, result.stdout.split('\n').at(-2), result.stderr], [0, 'prueba', '']);
    assert.equal(existsSync(lock), true);
  } finally {
    rmSync(scratch, {recursive: true});
  }
});
