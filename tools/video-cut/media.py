"""The source frame clock, timed text, and FFmpeg/OTIO exports."""
import json
import math
from fractions import Fraction
import re
import subprocess


LOCAL_MEDIA = ['-protocol_whitelist', 'file', '-format_whitelist', 'mov,matroska,webm']


def run(args, timeout=60, **kwargs):
    return subprocess.run(list(map(str, args)), capture_output=True, text=True,
                          timeout=timeout, **kwargs)


def checked(proc):
    if proc.returncode:
        raise ValueError((proc.stderr or proc.stdout).strip()[-1800:] or f'Código {proc.returncode}.')
    return proc.stdout


def probe_args(command, path, *, frames=False):
    args = [*command, '-v', 'error', *LOCAL_MEDIA, '-show_streams', '-of', 'json']
    if frames:
        args += ['-select_streams', 'v:0', '-show_frames', '-show_entries',
                 'frame=best_effort_timestamp:stream=codec_type,r_frame_rate,time_base,pix_fmt,color_transfer,width,height,sample_aspect_ratio:stream_side_data=rotation']
    return [*args, str(path)]


def source_clock(path, command):
    doc = json.loads(checked(run(probe_args(command, path), timeout=120)))
    video = [s for s in doc['streams'] if s['codec_type'] == 'video']
    audio = [s for s in doc['streams'] if s['codec_type'] == 'audio']
    if len(video) != 1 or len(audio) > 1 or video[0].get('disposition', {}).get('attached_pic'):
        raise ValueError('El piloto admite una pista de vídeo y hasta una de audio.')
    v = video[0]
    if (v['pix_fmt'] not in ('yuv420p', 'yuvj420p', 'nv12', 'yuv422p', 'yuv444p')
            or v.get('color_transfer') in ('smpte2084', 'arib-std-b67')
            or any(side.get('rotation') for side in v.get('side_data_list', []))):
        raise ValueError('El piloto requiere vídeo SDR de 8 bits sin metadatos de rotación.')
    f = json.loads(checked(run(probe_args(command, path, frames=True), timeout=600)))
    rate = Fraction(v['r_frame_rate'])
    tick = Fraction(v['time_base'])
    pts = [int(frame['best_effort_timestamp']) for frame in f['frames']]
    if (not pts or rate <= 0 or pts[0] != 0
            or any(b <= a or abs(b*tick - Fraction(i, 1)/rate) > tick
                   for i, (a, b) in enumerate(zip(pts, pts[1:]), 1))):
        raise ValueError('El piloto solo admite vídeo CFR con inicio en cero; no se modifica el original.')
    if audio and abs(float(audio[0].get('start_time', '0'))) > 0.001:
        raise ValueError('La pista de audio debe comenzar en cero junto al vídeo.')
    return {'frames': len(pts), 'rate': str(rate), 'audio': bool(audio)}


def timecode(seconds):
    ms = round(seconds * 1000)
    s, ms = divmod(ms, 1000)
    m, s = divmod(s, 60)
    h, m = divmod(m, 60)
    return f'{h:02}:{m:02}:{s:02},{ms:03}'


def timestamp(value):
    if type(value) not in (int, float) or not math.isfinite(value):
        raise ValueError('Se requieren tiempos numéricos finitos.')
    return Fraction(str(value))


def validate(cuts, meta):
    if not isinstance(cuts, list):
        raise ValueError('Se esperaba una lista de cortes.')
    rate, total = Fraction(meta['rate']), meta['frames']
    prior_start, prior_end, cursor = -1, 0, 0
    seen, keep = set(), []
    for cut in cuts:
        n = cut['id']
        if type(n) is not int or n < 1 or n in seen or cut['kind'] not in ('pausa', 'muletilla', 'retoma'):
            raise ValueError('Cada corte requiere un número positivo único y un tipo válido.')
        seen.add(n)
        start, end = timestamp(cut['start']), timestamp(cut['end'])
        a, b = round(start * rate), round(end * rate)
        # Permit the shortest decimal representation of the exact final frame time.
        limit = Fraction(str(float(Fraction(total, 1) / rate)))
        if not (0 <= start < end <= limit and 0 <= a < b <= total):
            raise ValueError(f'Corte {n} fuera del vídeo o vacío.')
        if start < prior_start:
            raise ValueError('Los cortes deben estar ordenados.')
        if start < prior_end or a < cursor:
            raise ValueError('Los cortes no pueden solaparse.')
        if a > cursor:
            keep.append([cursor, a])
        prior_start, prior_end, cursor = start, end, b
    if cursor < total:
        keep.append([cursor, total])
    if not keep:
        raise ValueError('Los cortes no pueden eliminar todo el vídeo.')
    return keep


def transcript(path, meta):
    doc = json.loads(path.read_text(encoding='utf-8'))
    duration = Fraction(meta['frames'], 1) / Fraction(meta['rate'])
    if not isinstance(doc.get('segments'), list):
        raise ValueError('WhisperX no devolvió segmentos.')
    segments = []
    for segment in doc['segments']:
        words = []
        for word in segment.get('words', []):
            text = word['word'].strip()
            if 'start' in word and 'end' in word:
                a, b = timestamp(word['start']), timestamp(word['end'])
                if text and 0 <= a < b <= duration + Fraction(1, 100):
                    words.append((a, min(b, duration), text))
            elif re.search(r'\w', text):
                # An unaligned spoken token is not a reliable edit boundary.
                raise ValueError('WhisperX dejó palabras sin alinear; no se inventaron tiempos.')
        if words:
            segments.append(words)
        elif segment.get('text', '').strip():
            raise ValueError('WhisperX dejó un segmento sin palabras alineadas.')
    if not segments:
        raise ValueError('WhisperX no encontró palabras alineadas.')
    last = -1
    for words in segments:
        for a, b, _ in words:
            if a < last or b <= a:
                raise ValueError('Los tiempos de WhisperX no están ordenados.')
            last = a
    return segments


def captions(segments, keep, rate):
    cues, offset = [], 0
    for first, last in keep:
        a, b = first/rate, last/rate
        for words in segments:
            retained = [(max(a, s), min(b, e), text) for s, e, text in words if a <= (s+e)/2 < b]
            if retained:
                start, end = retained[0][0] - a + offset, max(w[1] for w in retained) - a + offset
                if round(end*1000) <= round(start*1000):
                    continue
                text = ' '.join(' '.join(w[2].split()) for w in retained)
                text = re.sub(r'\s+([.,;:!?])', r'\1', text)
                # Captions are plain text, not HTML or ASS override tags.
                text = text.translate(str.maketrans('<>{}\\', '‹›｛｝＼'))
                cues.append(f'{len(cues)+1}\n{timecode(start)} --> {timecode(end)}\n{text}\n')
        offset += b-a
    return '\n'.join(cues)


def encode_args(command, src, out, keep, meta, encoder, preview, subs):
    graph = []
    rate = Fraction(meta['rate'])
    for i, (a, b) in enumerate(keep):
        graph.append(f'[0:v:0]trim=start_frame={a}:end_frame={b},setpts=PTS-STARTPTS[v{i}]')
        if meta['audio']:
            start, end = (round(frame*48000/rate) for frame in (a, b))
            # Pad a short audio tail, but use the same CFR clock at every splice.
            graph.append(f'[0:a:0]aresample=48000,apad,atrim=start_sample={start}:end_sample={end},'
                         f'asetpts=PTS-STARTPTS[a{i}]')
    graph.append(''.join(f'[v{i}]' + (f'[a{i}]' if meta['audio'] else '') for i in range(len(keep))) +
                 f'concat=n={len(keep)}:v=1:a={int(meta["audio"])}[joined]' + ('[joined_audio]' if meta['audio'] else ''))
    if meta['audio']:
        graph.append('[joined_audio]asetpts=N/SR/TB[audio]')
    # Rebuild the common clocks after concat; small audio rounding must not move video joins.
    vf = f'setpts=N/({rate}*TB)'
    if preview:
        vf += (',scale=1280:720:force_original_aspect_ratio=decrease:force_divisible_by=2,'
              'pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1')
        if subs:
            # The filter parser and its option parser each consume one escape layer.
            value = str(subs).replace('\\', '\\\\').replace("'", "\\'").replace(':', '\\:')
            value = ''.join('\\' + c if c in "\\'[],;" else c for c in value)
            vf += ',subtitles=filename=' + value
    graph.append(f'[joined]{vf}[video]')
    args = [*command, '-v', 'error', '-nostdin', '-n', '-threads', '2', *LOCAL_MEDIA,
            '-i', str(src), '-filter_complex_threads', '2', '-filter_complex', ';'.join(graph),
            '-map', '[video]', '-c:v', encoder, '-threads', '2', '-pix_fmt', 'yuv420p', '-r', str(rate)]
    if encoder == 'libx264':
        args += ['-preset', 'ultrafast' if preview else 'fast', '-crf', '21' if preview else '18']
    if meta['audio']:
        args += ['-map', '[audio]', '-c:a', 'aac', '-b:a', '192k']
    return [*args, '-movflags', '+faststart', str(out)]


def verify_export(doc, meta, keep, preview):
    v = next(s for s in doc['streams'] if s['codec_type'] == 'video')
    rate = Fraction(meta['rate'])
    count = sum(b-a for a, b in keep)
    if (v['codec_name'] != 'h264' or int(v['nb_frames']) != count or Fraction(v['r_frame_rate']) != rate
            or (preview and (v['width'], v['height']) != (1280, 720))):
        raise ValueError('FFprobe no confirmó el formato y los fotogramas esperados.')
    if meta['audio']:
        a = next(s for s in doc['streams'] if s['codec_type'] == 'audio')
        if a['codec_name'] != 'aac' or abs(Fraction(a['duration']) - count/rate) > max(1/rate, Fraction(22, 1000)):
            raise ValueError('FFprobe detectó una diferencia entre la duración de audio y vídeo.')


def export_timeline(path, source, keep, meta):
    import opentimelineio as otio
    rate = float(Fraction(meta['rate']))
    rt = otio.opentime.RationalTime
    tr = otio.opentime.TimeRange
    timeline = otio.schema.Timeline(name=source.parent.parent.name)
    timeline.metadata['video_cut'] = {'source_sha256': meta['sha256'], 'rate': meta['rate']}
    for kind in ('Video', 'Audio') if meta['audio'] else ('Video',):
        track = otio.schema.Track(name=kind, kind=kind)
        for a, b in keep:
            ref = otio.schema.ExternalReference(target_url=source.as_uri(), available_range=tr(rt(0, rate), rt(meta['frames'], rate)))
            track.append(otio.schema.Clip(name=source.name, media_reference=ref, source_range=tr(rt(a, rate), rt(b-a, rate))))
        timeline.tracks.append(track)
    otio.adapters.write_to_file(timeline, str(path))
