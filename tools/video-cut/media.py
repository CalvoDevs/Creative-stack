"""The source frame clock, timed text, and FFmpeg/OTIO exports."""
import json
import math
from fractions import Fraction
import re
import subprocess
import textwrap


LOCAL_MEDIA = ['-protocol_whitelist', 'file', '-format_whitelist', 'mov,matroska,webm']
VERTICAL_SIZE = (1080, 1920)
# FFmpeg's SRT-to-ASS styling uses a 288-unit vertical canvas.
VERTICAL_STYLE = ('FontName=DejaVu Sans Mono,FontSize=10,Bold=1,Outline=0.6,Shadow=0.4,'
                  'Alignment=2,MarginL=32,MarginR=64,MarginV=55,WrapStyle=2')
VERTICAL_LINE = 20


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


def frame_span(start, end, meta, error):
    rate, total = Fraction(meta['rate']), meta['frames']
    start, end = timestamp(start), timestamp(end)
    a, b = round(start * rate), round(end * rate)
    # Permit the shortest decimal representation of the exact final frame time.
    limit = Fraction(str(float(Fraction(total, 1) / rate)))
    if not (0 <= start < end <= limit and 0 <= a < b <= total):
        raise ValueError(error)
    return start, end, a, b


def clip_frames(clip, meta):
    framing, position = clip['framing'], clip['position']
    if framing not in ('crop', 'fit'):
        raise ValueError('El encuadre debe ser crop o fit.')
    if framing == 'fit' and position is not None:
        raise ValueError('Usa --position solo con --framing crop.')
    if framing == 'crop' and (type(position) is not int or not 0 <= position <= 100):
        raise ValueError('La posición debe estar entre 0 y 100.')
    _, _, a, b = frame_span(clip['start'], clip['end'], meta, 'Intervalo fuera del vídeo o vacío.')
    return [[a, b]]


def validate(cuts, meta):
    if not isinstance(cuts, list):
        raise ValueError('Se esperaba una lista de cortes.')
    total = meta['frames']
    prior_start, prior_end, cursor = -1, 0, 0
    seen, keep = set(), []
    for cut in cuts:
        n = cut['id']
        if type(n) is not int or n < 1 or n in seen or cut['kind'] not in ('pausa', 'muletilla', 'retoma'):
            raise ValueError('Cada corte requiere un número positivo único y un tipo válido.')
        seen.add(n)
        start, end, a, b = frame_span(cut['start'], cut['end'], meta, f'Corte {n} fuera del vídeo o vacío.')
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


def caption_text(words):
    text = ' '.join(' '.join(w[2].split()) for w in words)
    text = re.sub(r'\s+([.,;:!?])', r'\1', text)
    # Captions are plain text, not HTML or ASS override tags.
    return text.translate(str.maketrans('<>{}\\', '‹›｛｝＼'))


def vertical_cues(words):
    wrap = textwrap.TextWrapper(width=VERTICAL_LINE, break_on_hyphens=False)

    def layout(group):
        text = caption_text(group)
        lines = wrap.wrap(text)
        if len(lines) == 2:
            breaks = [i for i, c in enumerate(text) if c == ' ' and max(i, len(text)-i-1) <= VERTICAL_LINE]
            if breaks:
                split = min(breaks, key=lambda i: abs(i-(len(text)-1)/2))
                lines = [text[:split], text[split+1:]]
        return group[0][0], max(w[1] for w in group), '\n'.join(lines)

    group = []
    for word in words:
        start, end, _ = word
        if group and len(wrap.wrap(caption_text([*group, word]))) > 2:
            yield layout(group)
            group = []
        parts = wrap.wrap(caption_text([word]))
        if len(parts) > 2:
            # A long token (e.g. a URL) gets successive cues rather than a smaller font.
            for i in range(0, len(parts), 2):
                a, b = (start + (end-start)*j/len(parts) for j in (i, min(i+2, len(parts))))
                yield a, b, '\n'.join(parts[i:i+2])
        else:
            group.append(word)
    if group:
        yield layout(group)


def captions(segments, keep, rate, *, vertical=False):
    spans, offset = [], 0
    for first, last in keep:
        a, b = first/rate, last/rate
        for words in segments:
            retained = [(max(a, s), min(b, e), text) for s, e, text in words
                        if (s < b and e > a if vertical else a <= (s+e)/2 < b)]
            if retained:
                groups = vertical_cues(retained) if vertical else [
                    (retained[0][0], max(w[1] for w in retained), caption_text(retained))]
                spans.extend((start-a+offset, end-a+offset, text) for start, end, text in groups)
        offset += b-a
    cues = []
    for i, (start, end, text) in enumerate(spans):
        if vertical and i+1 < len(spans):
            end = min(end, spans[i+1][0])  # Never stack two cues, even when word timings overlap.
        if round(end*1000) > round(start*1000):
            cues.append(f'{len(cues)+1}\n{timecode(start)} --> {timecode(end)}\n{text}\n')
    return '\n'.join(cues)


def encode_args(command, src, out, keep, meta, encoder, preview, subs, *, clip=None):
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
    if clip:
        width, height = VERTICAL_SIZE
        if clip['framing'] == 'crop':
            # Crop before upscaling, using display aspect ratio for non-square pixels.
            vf += (f",crop=w='max(1,min(iw,iw*{width}/{height}/dar))':"
                   f"h='max(1,min(ih,ih*dar*{height}/{width}))':"
                   f"x=(iw-ow)*{clip['position']}/100:y=(ih-oh)/2:exact=1,scale={width}:{height}")
        else:
            vf += (f",scale=w='max(2,trunc(min({width},{height}*dar)/2)*2)':"
                   f"h='max(2,trunc(min({height},{width}/dar)/2)*2)',"
                   f'pad={width}:{height}:(ow-iw)/2:(oh-ih)/2:color=black')
        vf += ',setsar=1'
    elif preview:
        vf += (',scale=1280:720:force_original_aspect_ratio=decrease:force_divisible_by=2,'
               'pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1')
    if subs and (preview or clip):
        # The filter parser and its option parser each consume one escape layer.
        value = str(subs).replace('\\', '\\\\').replace("'", "\\'").replace(':', '\\:')
        value = ''.join('\\' + c if c in "\\'[],;" else c for c in value)
        vf += ',subtitles=filename=' + value
        if clip:
            vf += f":force_style='{VERTICAL_STYLE}'"
    graph.append(f'[joined]{vf}[video]')
    args = [*command, '-v', 'error', '-nostdin', '-n', '-threads', '2', *LOCAL_MEDIA,
            '-i', str(src), '-filter_complex_threads', '2', '-filter_complex', ';'.join(graph),
            '-map', '[video]', '-c:v', encoder, '-threads', '2', '-pix_fmt', 'yuv420p', '-r', str(rate)]
    if encoder == 'libx264':
        draft = preview and not clip
        args += ['-preset', 'ultrafast' if draft else 'fast', '-crf', '21' if draft else '18']
    if meta['audio']:
        args += ['-map', '[audio]', '-c:a', 'aac', '-b:a', '192k']
    return [*args, '-movflags', '+faststart', str(out)]


def verify_export(doc, meta, keep, preview, *, clip=None):
    v = next(s for s in doc['streams'] if s['codec_type'] == 'video')
    rate = Fraction(meta['rate'])
    count = sum(b-a for a, b in keep)
    size = VERTICAL_SIZE if clip else (1280, 720) if preview else None
    if (v['codec_name'] != 'h264' or int(v['nb_frames']) != count or Fraction(v['r_frame_rate']) != rate
            or (size and (v['width'], v['height']) != size)
            or (clip and (v['pix_fmt'] != 'yuv420p' or v.get('sample_aspect_ratio') != '1:1'
                          or Fraction(v['start_time']) != 0 or abs(Fraction(v['duration']) - count/rate) > 1/rate))):
        raise ValueError('FFprobe no confirmó el formato y los fotogramas esperados.')
    if meta['audio']:
        a = next(s for s in doc['streams'] if s['codec_type'] == 'audio')
        tolerance = 1/rate if clip else max(1/rate, Fraction(22, 1000))
        if (a['codec_name'] != 'aac' or abs(Fraction(a['duration']) - count/rate) > tolerance
                or (clip and abs(Fraction(a['start_time'])) > tolerance)):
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
