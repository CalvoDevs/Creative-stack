// Adapted from cinematic-scroll, Copyright (c) 2026 MotionSites. See LICENSE.
// Optional enhancement over an existing HTML poster. See craft.md for limits.
const MiB = 1024 ** 2;
const FRAME_BYTES = 12 * MiB;
const CLIP_BYTES = 6 * MiB;
const TIMEOUT = 10000;
const MP4BOX = new URL('./vendor/mp4box.all.min.js', import.meta.url).href;

export function clipAt(time, count) {
  if (!Number.isFinite(time) || count < 1) return null;
  const t = Math.min(count, Math.max(0, time));
  const index = Math.min(count - 1, Math.floor(t));
  return { index, fraction: t - index };
}

export function nearestFrame(frames, fraction) {
  const first = frames[0], last = frames.at(-1);
  if (!first || first === last) return first;
  const target = first.timestamp + fraction * (last.timestamp - first.timestamp);
  let lo = 0, hi = frames.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1;
    if (frames[mid].timestamp < target) lo = mid;
    else hi = mid;
  }
  return target - frames[lo].timestamp <= frames[hi].timestamp - target ? frames[lo] : frames[hi];
}

export function frameSize(width, height, count, budget, maxWidth) {
  const pixels = Math.floor(budget / count / 4);
  if (![width, height, count].every(Number.isSafeInteger) || Math.min(width, height, count, pixels) < 1) return null;
  const scale = Math.min(1, maxWidth / width, maxWidth / height, Math.sqrt(pixels / (width * height)));
  const w = Math.max(1, Math.floor(width * scale)), h = Math.max(1, Math.floor(height * scale));
  return w * h <= pixels ? { width: w, height: h } : null;
}

export function sameOriginMedia(value, base) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value, base);
    return /^https?:$/.test(url.protocol) && url.origin === new URL(base).origin && !url.username && !url.password
      ? url.href : null;
  } catch { return null; }
}

async function readLocal(url, limit, signal) {
  const response = await fetch(url, { mode: 'same-origin', redirect: 'error', signal });
  if (!response.ok || !response.body || Number(response.headers.get('content-length')) > limit) {
    throw new Error('Media unavailable or over budget');
  }
  const reader = response.body.getReader();
  try {
    const chunks = [];
    let size = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) throw new Error('Media exceeds byte budget');
      chunks.push(value);
    }
    return new Blob(chunks);
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  } finally { reader.releaseLock(); }
}

// Serialized into one classic worker so the vendored API can use importScripts.
function decodeFilm(sizeFor, budget) {
  self.onmessage = async ({ data: { buffer, maxWidth } }) => {
    let decoder;
    try {
      buffer.fileStart = 0;
      const file = MP4Box.createFile(), samples = [];
      let track, description, failure;
      file.onError = error => { failure = error || 'MP4 parsing failed'; };
      file.onReady = ({ videoTracks }) => {
        track = videoTracks[0];
        if (!track) return;
        const { width, height } = track.video;
        if (track.nb_samples < 1 || track.nb_samples > 120 || width * height > 1920 * 1080 ||
            Math.max(width, height) > 1920 || !/^avc[13]\./.test(track.codec)) return;
        const entry = file.getTrackById(track.id).mdia.minf.stbl.stsd.entries[0];
        if (!entry?.avcC) return;
        const ds = new DataStream(undefined, 0, DataStream.BIG_ENDIAN);
        entry.avcC.write(ds);
        description = new Uint8Array(ds.buffer, 8);
        file.setExtractionOptions(track.id, null, { nbSamples: 12 });
        file.start();
      };
      file.onSamples = (_id, _user, batch) => { samples.push(...batch); };
      file.appendBuffer(buffer);
      file.flush();
      if (failure || !description || !samples.length || samples.length !== track.nb_samples) {
        throw new Error('Invalid MP4 or unsupported clip (see craft.md)');
      }
      const { width, height } = track.video;
      const config = { codec: track.codec, codedWidth: width, codedHeight: height, description };
      if (!(await VideoDecoder.isConfigSupported(config)).supported) throw new Error('Unsupported video codec');
      const size = sizeFor(width, height, samples.length, budget, maxWidth);
      if (!size) throw new Error('Invalid frame size');
      const surface = new OffscreenCanvas(size.width, size.height), ctx = surface.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      let wake;
      decoder = new VideoDecoder({
        output(frame) {
          try {
            // No intermediate JPEG jobs or unbounded async bitmap creation.
            ctx.drawImage(frame, 0, 0, size.width, size.height);
            const bitmap = surface.transferToImageBitmap();
            try { postMessage({ timestamp: frame.timestamp, bitmap }, [bitmap]); }
            catch (error) { bitmap.close(); throw error; }
          } catch (error) { failure = error; }
          finally { frame.close(); }
        },
        error(error) { failure = error; wake?.(); },
      });
      decoder.ondequeue = () => wake?.();
      decoder.configure(config);
      for (const item of samples) {
        while (decoder.decodeQueueSize >= 4 && !failure) {
          await new Promise(resolve => { wake = resolve; });
          wake = undefined;
        }
        if (failure) throw failure;
        decoder.decode(new EncodedVideoChunk({
          type: item.is_sync ? 'key' : 'delta', timestamp: Math.round(1e6 * item.cts / item.timescale), data: item.data,
        }));
      }
      await decoder.flush();
      if (failure) throw failure;
      postMessage({ done: true });
    } catch (error) { postMessage({ error: String(error) }); }
    finally { if (decoder && decoder.state !== 'closed') decoder.close(); }
  };
}

export function createFilm(canvas, { clips = [], stills = [], focus = () => .5, focusY = () => .5, fit = 'cover', background = null } = {}) {
  const ctx = canvas.getContext('2d');
  const film = { progress: 0, ready: false, error: null, draw, dispose };
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const failed = new Set();
  let active, time, disposed = false, resize;
  const allowed = () => ctx && !disposed && !motion.matches && !connection?.saveData && !document.hidden;
  const supported = () => isSecureContext && typeof VideoDecoder !== 'undefined' &&
     typeof OffscreenCanvas !== 'undefined' && typeof Worker !== 'undefined';
  if (!ctx || !clips.length || !supported()) return film;

  function endJob(state) {
    clearTimeout(state.timer);
    state.controller.abort();
    state.worker?.terminate();
    if (state.workerURL) URL.revokeObjectURL(state.workerURL);
  }

  function clear() {
    if (active) {
      endJob(active);
      for (const { bitmap } of active.frames) bitmap.close();
      active.still?.close();
      active = undefined;
    }
    film.progress = 0;
    film.ready = false;
    film.error = null;
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  }

  function fail(state, reason) {
    if (state !== active) return;
    failed.add(state.index);
    clear();
    film.error = String(reason);
  }

  async function start({ index, fraction }) {
    clear();
    const state = active = { index, controller: new AbortController(), frames: [], bytes: 0 };
    const { signal } = state.controller;
    const url = sameOriginMedia(clips[index], location.href);
    if (!url) { fail(state, 'Clip must be same-origin HTTP(S)'); return; }
    state.timer = setTimeout(() => fail(state, 'Film timed out'), TIMEOUT);
    const still = sameOriginMedia(stills[index + Math.round(fraction)], location.href);
    if (still && typeof createImageBitmap !== 'undefined') {
      readLocal(still, MiB, signal).then(blob => createImageBitmap(blob, { resizeWidth: 640 })).then(bitmap => {
        if (state !== active || film.ready || bitmap.width * bitmap.height * 4 > MiB) { bitmap.close(); return; }
        state.still = bitmap;
        draw(time);
      }).catch(() => {}); // The DOM poster stays visible if this optional still fails.
    }
    try {
      const buffer = await (await readLocal(url, CLIP_BYTES, signal)).arrayBuffer();
      if (state !== active) return;
      const source = `importScripts(${JSON.stringify(MP4BOX)});(${decodeFilm})(${frameSize},${FRAME_BYTES});`;
      state.workerURL = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
      const worker = state.worker = new Worker(state.workerURL);
      worker.onerror = event => { event.preventDefault(); fail(state, event.message || 'Film worker failed'); };
      worker.onmessageerror = () => fail(state, 'Invalid film worker message');
      worker.onmessage = ({ data }) => {
        if (state !== active) { data.bitmap?.close(); return; }
        if (data.error) { fail(state, data.error); return; }
        if (data.bitmap) {
          state.bytes += data.bitmap.width * data.bitmap.height * 4;
          if (state.bytes > FRAME_BYTES) { data.bitmap.close(); fail(state, 'Film exceeds frame budget'); return; }
          state.frames.push(data);
        } else if (data.done) {
          if (!state.frames.length) { fail(state, 'No decoded frames'); return; }
          state.frames.sort((a, b) => a.timestamp - b.timestamp);
          endJob(state);
          state.still?.close();
          state.still = undefined;
          film.progress = 1;
          film.ready = true;
          draw(time);
        }
      };
      worker.postMessage({ buffer, maxWidth: canvas.clientWidth < 820 ? 640 : 960 }, [buffer]);
    } catch (error) { fail(state, error); }
  }

  function draw(t) {
    time = t;
    if (!allowed() || !supported()) return false;
    const target = clipAt(t, clips.length);
    if (!target) return false;
    if (failed.has(target.index)) {
      if (active) clear();
      film.error ??= 'Clip unavailable';
      return false;
    }
    if (target.index !== active?.index) { void start(target); return false; }
    const image = nearestFrame(film.ready ? active.frames : [], target.fraction)?.bitmap ?? active.still;
    if (!image || !canvas.clientWidth || !canvas.clientHeight) return false;
    const { clientWidth: w, clientHeight: h } = canvas;
    const dpr = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2_000_000 / (w * h)));
    const width = Math.max(1, Math.floor(w * dpr)), height = Math.max(1, Math.floor(h * dpr));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const scale = (fit === 'contain' ? Math.min : Math.max)(width / image.width, height / image.height);
    const iw = image.width * scale, ih = image.height * scale;
    const place = (size, drawn, f) => drawn <= size ? (size - drawn) / 2 : Math.min(0, Math.max(size - drawn, size / 2 - f * drawn));
    ctx.clearRect(0, 0, width, height);
    if (background) { ctx.fillStyle = background; ctx.fillRect(0, 0, width, height); }
    ctx.drawImage(image, place(width, iw, focus(t)), place(height, ih, focusY(t)), iw, ih);
    return true;
  }

  function preferences() { if (allowed()) draw(time); else clear(); }
  motion.addEventListener('change', preferences);
  connection?.addEventListener('change', preferences);
  document.addEventListener('visibilitychange', preferences);
  if (typeof ResizeObserver !== 'undefined') {
    resize = new ResizeObserver(() => draw(time));
    resize.observe(canvas);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    clear();
    resize?.disconnect();
    motion.removeEventListener('change', preferences);
    connection?.removeEventListener('change', preferences);
    document.removeEventListener('visibilitychange', preferences);
  }
  return film;
}
