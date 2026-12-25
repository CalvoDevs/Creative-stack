"""Conservative suggestions from audible silences and aligned text."""
from fractions import Fraction
import re
import unicodedata

from media import checked, LOCAL_MEDIA, run, timestamp


QUIET_MIN = Fraction(8, 100)
LONG_PAUSE = Fraction(4, 5)
FILLERS = {'eh', 'em', 'mmm', 'um', 'uh', 'so yeah', 'basically', 'bueno', 'este'}
AMBIGUOUS = {'bueno', 'este', 'basically'}
REASONS = {'pausa': 'pausa larga', 'retoma': 'frase repetida', 'muletilla': 'muletilla'}


def audio_silences(source, duration, command):
    proc = run([*command, '-v', 'info', '-nostdin', '-threads', '2', *LOCAL_MEDIA, '-i', source,
                '-map', '0:a:0', '-filter_threads', '2', '-af',
                f'apad=whole_dur={float(duration):.9f},silencedetect=n=-45dB:d={float(QUIET_MIN)}',
                '-t', f'{float(duration):.9f}', '-f', 'null', '-'], timeout=600)
    checked(proc)
    start, silences = None, []
    for event, time in re.findall(r'silence_(start|end):\s*(-?[\d.]+)', proc.stderr):
        point = min(duration, max(Fraction(0), Fraction(time)))
        if event == 'start':
            start = point
        elif start is not None:
            if point > start:
                silences.append((start, point))
            start = None
    if start is not None and start < duration:
        silences.append((start, duration))
    return silences


def normalize(text):
    folded = unicodedata.normalize('NFKD', text.casefold())
    return ' '.join(re.findall(r'[^\W_]+', ''.join(c for c in folded if not unicodedata.combining(c))))


def bound_words(segments, silences):
    # A word stretched across a real pause belongs to its strongest audible side.
    # Leave ordinary word timings in place, even on quiet speech near a pause.
    result = []
    for segment in segments:
        words = []
        for a, b, text in segment:
            sides = [(a, b)]
            for start, end in silences:
                if end-start >= LONG_PAUSE and a < end and b > start:
                    sides = [(lo, hi) for x, y in sides for lo, hi in ((x, min(y, start)), (max(x, end), y)) if lo < hi]
            if sides and (b-a >= LONG_PAUSE or sides == [(a, b)]):
                a, b = max(sides, key=lambda span: span[1]-span[0])
            words.append((a, b, text))
        result.append(words)
    return result


def sentences(segments, silences):
    for segment in segments:
        first = 0
        for i, (_, _, word) in enumerate(segment, 1):
            # A restart can share one WhisperX segment with the preceding take.
            pause = i < len(segment) and any(
                min(b, segment[i][0])-max(a, segment[i-1][1]) >= Fraction(3, 10) for a, b in silences)
            if word.rstrip('"»”').endswith(('.', '!', '?')) or pause:
                yield segment[first:i]
                first = i
        if first < len(segment):
            yield segment[first:]


def candidates(segments, silences, duration, rate, config):
    gap = timestamp(config['join_gap_seconds'])
    if not 0 <= gap <= 3:
        raise ValueError('join_gap_seconds debe estar entre 0 y 3 segundos.')
    segments = bound_words(segments, silences)
    words = sorted(w for segment in segments for w in segment)
    removals = []
    prior = None
    for sentence in sentences(segments, silences):
        text = ' '.join(w[2] for w in sentence)
        tokens = normalize(text).split()
        if not tokens or normalize(text) in FILLERS:
            continue
        a, b = sentence[0][0], max(w[1] for w in sentence)
        if prior:
            start, end, previous, actual = prior
            if (0 <= a-end <= 2 and len(previous) >= 3 and
                    tokens[:len(previous)] == previous):
                removals.append((start, end, 'retoma', actual))
        prior = (a, b, tokens, text)

    def quiet(a, b):
        return any(min(y, b)-max(x, a) >= Fraction(7, 100) for x, y in silences)

    i = 0
    while i < len(words):
        a, _, token = words[i]
        label = normalize(token)
        prev = words[i-1][1] if i else 0
        before = i == 0 or quiet(prev, a)
        j = i
        if label in FILLERS:
            while j < len(words):
                x, y, word = words[j]
                filler = normalize(word)
                isolated_after = j+1 == len(words) or quiet(y, words[j+1][0])
                if (filler not in FILLERS or (j > i and x-words[j-1][1] > LONG_PAUSE)
                        or (filler in AMBIGUOUS and not isolated_after and not word.endswith((',', '.', '!', '?', ';', ':')))):
                    break
                j += 1
            if j > i:
                b = max(w[1] for w in words[i:j])
                after = j == len(words) or quiet(b, words[j][0])
                starts_phrase = before or words[i-1][2].endswith(('.', '!', '?'))
                isolated = before and after and (label not in AMBIGUOUS or token.endswith((',', '.', '!', '?')))
                if (j-i >= 2 and starts_phrase) or isolated:
                    removals.append((a, b, 'muletilla', ' '.join(w[2] for w in words[i:j])))
        i = max(i+1, j)

    # Overlapping alignments are uncertain. Never cut part of an adjacent token.
    removals = [(x, y, kind, text) for x, y, kind, text in removals
                if not any(a < y and b > x and not (x <= a and b <= y) for a, b, _ in words)]
    kept = [(a, b) for a, b, _ in words if not any(x <= a and b <= y for x, y, _, _ in removals)]
    if not kept:
        return []
    last_word = max(b for _, b in kept)
    for a, b in silences:
        if b-a < LONG_PAUSE:
            continue
        if duration-b <= 1/rate and last_word <= a + gap:
            # Includes silence after the final audio packet, if the video goes on.
            tail = max(a, last_word) + gap
            if tail < duration:
                removals.append((tail, duration, 'pausa', ''))
            continue
        # Near the edges, trust the later start/earlier end, with room to breathe.
        lo, hi = a + gap/2, b - gap/2
        for x, y in kept:
            if x < hi and y > lo:
                if x <= a:
                    lo = max(lo, y + gap/2)
                elif y >= b:
                    hi = min(hi, x - gap/2)
                else:
                    hi = lo  # A kept token entirely in the pause: leave it for review.
        if hi-lo >= Fraction(1, 4):
            removals.append((lo, hi, 'pausa', ''))

    merged = []
    for a, b, kind, text in sorted(removals):
        if merged:
            x, y, types, affected = merged[-1]
            clear = not any(p < a and q > y for p, q in kept)
            close = a-y <= gap/2 + 1/rate
            # A retake remains independently restorable from the pause preceding it.
            if a < y or (close and clear and ('retoma' not in types and kind != 'retoma' or kind in types)):
                if kind not in types:
                    types.append(kind)
                if text and text not in affected:
                    affected.append(text)
                merged[-1] = (x, max(b, y), types, affected)
                continue
        merged.append((a, b, [kind], [text] if text else []))

    cuts = []
    for a, b, types, affected in merged:
        # Preserve all retained word frames: round the cut inward, not into speech.
        first = -((-a*rate)//1)
        last = (b*rate)//1
        if first < last:
            cuts.append(dict(id=len(cuts)+1, start=float(first/rate), end=float(last/rate), kind=types[0],
                             reason=' y '.join(REASONS[k] for k in types), words=' / '.join(affected)))
    return cuts
