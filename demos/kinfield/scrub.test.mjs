import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clipAt, nearestFrame, frameSize, sameOriginMedia } from '../../skills/cinematic-landing/references/motionsites/scrub.js';

test('scroll clamps to film ends, chooses a joint, and rejects invalid or empty films', () => {
  assert.equal(clipAt(0, 0), null);
  assert.equal(clipAt(NaN, 1), null);
  assert.equal(clipAt(Infinity, 1), null);
  assert.deepEqual(clipAt(-1, 3), { index: 0, fraction: 0 });
  assert.deepEqual(clipAt(1, 3), { index: 1, fraction: 0 });
  assert.deepEqual(clipAt(2.5, 3), { index: 2, fraction: .5 });
  assert.deepEqual(clipAt(9, 3), { index: 2, fraction: 1 });
});

test('drawing follows presentation timestamps, including a one-frame clip and backward jumps', () => {
  assert.equal(nearestFrame([], .5), undefined);
  const frames = [100, 101, 190, 200].map(timestamp => ({ timestamp }));
  assert.equal(nearestFrame(frames, 0), frames[0]);
  assert.equal(nearestFrame(frames, 1), frames[3]);
  assert.equal(nearestFrame(frames, .8), frames[2]);
  assert.equal(nearestFrame(frames, .2), frames[1]);
  assert.equal(nearestFrame([frames[1]], .9), frames[1]);
});

test('an entire short clip fits the RGBA budget without enlarging source frames', () => {
  const budget = 12 * 1024 ** 2;
  const size = frameSize(1920, 1080, 120, budget, 960);
  assert.ok(4 * size.width * size.height * 120 <= budget);
  assert.ok(Math.abs(size.width / size.height - 16 / 9) < .03);
  assert.deepEqual(frameSize(8, 4, 1, budget, 960), { width: 8, height: 4 });
  assert.equal(frameSize(0, 4, 1, budget, 960), null);
  assert.equal(frameSize(8, 4, 0, budget, 960), null);
  assert.equal(frameSize(8, 4, 2, 4, 960), null);
});

test('clip and still URLs must resolve to the local HTTP(S) origin without credentials', () => {
  const base = 'http://127.0.0.1:8080/demo/index.html';
  assert.equal(sameOriginMedia('../still.webp', base), 'http://127.0.0.1:8080/still.webp');
  assert.equal(sameOriginMedia('http://127.0.0.1:8080/film.mp4', base), 'http://127.0.0.1:8080/film.mp4');
  for (const value of ['', '//example.test/film.mp4', 'data:video/mp4,123', 'http://user@127.0.0.1:8080/x', 'http://127.0.0.1/x']) {
    assert.equal(sameOriginMedia(value, base), null, value);
  }
  assert.equal(sameOriginMedia('film.mp4', 'file:///demo/index.html'), null);
});
