import argparse
import json
from pathlib import Path
import subprocess
import wave

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / 'output'
FPS = 30
RATE = 24_000


def scenes():
    return json.loads((ROOT / 'scenes.json').read_text())


def stem(index):
    return f'{index + 1:02}'


def stamp(seconds):
    ms = round(1000 * seconds)
    return f'{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}'


def prepare(tempo):
    clips = OUTPUT / 'clips'
    clips.mkdir(parents=True, exist_ok=True)
    samples = []
    bounds = [0]
    script = scenes()
    for i, _ in enumerate(script):
        source = OUTPUT / 'voice' / (stem(i) + '.wav')
        target = clips / source.name
        subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', str(source),
                        '-af', f'atempo={tempo},afade=t=in:d=0.008', '-ar', str(RATE),
                        '-ac', '1', '-c:a', 'pcm_s16le', str(target)], check=True)
        with wave.open(str(target), 'rb') as wav:
            length = wav.getnframes()
            pcm = wav.readframes(length)
        pause_frames = 8 if i == len(script) - 1 else 3
        samples_per_frame = RATE // FPS
        frames = -(-length // samples_per_frame) + pause_frames
        bounds.append(bounds[-1] + frames)
        samples.append(pcm + bytes(2 * (frames * samples_per_frame - length)))
    with wave.open(str(OUTPUT / 'narration.wav'), 'wb') as wav:
        wav.setparams((1, 2, RATE, 0, 'NONE', 'not compressed'))
        wav.writeframes(b''.join(samples))
    (OUTPUT / 'bounds.json').write_text(json.dumps(bounds) + '\n')
    print(f'{bounds[-1] / FPS:.3f} s, cortes (fotogramas): {bounds}')


def caption_lines(words):
    lines = ['']
    for word in words:
        trial = (lines[-1] + ' ' + word).strip()
        if len(trial) > 27 and lines[-1]:
            lines.append(word)
        else:
            lines[-1] = trial
    return lines


def group_words(text, words, offset, limit):
    script = text.split()
    if len(script) != len(words) or any(word['word'] != token for word, token in zip(words, script)):
        raise ValueError(f'La alineación no contiene las palabras del guion: {text}')
    if any('start' not in word or 'end' not in word for word in words):
        missing = [word['word'] for word in words if 'start' not in word or 'end' not in word]
        raise ValueError(f'WhisperX no alineó: {missing}')
    if any(word['end'] <= word['start'] for word in words):
        raise ValueError(f'WhisperX devolvió una palabra sin duración: {text}')
    groups = []
    first = 0
    for i, word in enumerate(words):
        if i > first and (len(caption_lines(script[first:i + 1])) > 2
                          or word['end'] - words[first]['start'] > 3.3):
            groups.append((first, i))
            first = i
        if script[i].endswith(('.', '?', '!')):
            groups.append((first, i + 1))
            first = i + 1
    if first < len(words):
        groups.append((first, len(words)))
    for i, (a, b) in enumerate(groups[1:], 1):
        left, _ = groups[i - 1]
        # Avoid leaving the last word of a sentence in a flash by itself.
        if b - a < 3 and a - left >= 5 and not script[a - 1].endswith(('.', '?', '!')):
            groups[i - 1], groups[i] = (left, a - 2), (a - 2, b)
    cues = []
    for group, (a, b) in enumerate(groups):
        start = words[a]['start']
        next_start = words[groups[group + 1][0]]['start'] if group + 1 < len(groups) else limit
        end = min(next_start, max(words[b - 1]['end'] + 0.22, start + 0.95))
        if end <= start:
            raise ValueError(f'Intervalo de subtítulo inválido: {script[a:b]}')
        cues.append({'start': round(offset + start, 3), 'end': round(offset + end, 3),
                     'lines': caption_lines(script[a:b])})
    return cues


def captions():
    bounds = json.loads((OUTPUT / 'bounds.json').read_text())
    cues = []
    for i, scene in enumerate(scenes()):
        aligned = json.loads((OUTPUT / 'aligned' / (stem(i) + '.json')).read_text())
        cues.extend(group_words(scene['narration'], aligned['word_segments'], bounds[i] / FPS,
                                (bounds[i + 1] - bounds[i]) / FPS))
    (OUTPUT / 'timing.json').write_text(json.dumps({'bounds': bounds, 'cues': cues}, ensure_ascii=False) + '\n')
    srt = ['\n'.join([str(i), f'{stamp(cue["start"])} --> {stamp(cue["end"])}', *cue['lines']])
           for i, cue in enumerate(cues, 1)]
    (OUTPUT / 'muestra.srt').write_text('\n\n'.join(srt) + '\n')
    check()


def check():
    expected = ' '.join(scene['narration'] for scene in scenes())
    timing = json.loads((OUTPUT / 'timing.json').read_text())
    srt = (OUTPUT / 'muestra.srt').read_text().strip().split('\n\n')
    cues = timing['cues']
    if len(srt) != len(cues):
        raise ValueError('El SRT y los subtítulos incrustados tienen distinta cantidad de bloques.')
    lines = []
    previous = 0
    for i, (block, cue) in enumerate(zip(srt, cues), 1):
        start, end = cue['start'], cue['end']
        block = block.splitlines()
        if (block != [str(i), f'{stamp(start)} --> {stamp(end)}', *cue['lines']]
                or start < previous or end <= start or end > timing['bounds'][-1] / FPS + 0.001
                or len(cue['lines']) > 2 or any(len(line) > 27 for line in cue['lines'])):
            raise ValueError(f'Subtítulo inválido en el bloque {i}.')
        previous = end
        lines.extend(cue['lines'])
    if ' '.join(lines) != expected:
        raise ValueError('El SRT o el texto que se incrusta no coincide con el guion.')
    print(f'{len(srt)} bloques, {len(expected.split())} palabras: texto del guion y tiempos iguales en SRT y render.')


def main():
    parser = argparse.ArgumentParser(description='Prepara la pista y exporta los subtítulos de WhisperX.')
    modes = parser.add_subparsers(dest='mode', required=True)
    modes.add_parser('prepare').add_argument('--tempo', type=float, default=1.12)
    modes.add_parser('captions')
    modes.add_parser('check')
    args = parser.parse_args()
    if args.mode == 'prepare':
        prepare(args.tempo)
    elif args.mode == 'captions':
        captions()
    else:
        check()


if __name__ == '__main__':
    main()
