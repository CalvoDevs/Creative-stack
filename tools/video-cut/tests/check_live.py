"""Read a live export on the VM; check its media clock, captions and OTIO."""
import bisect
from collections import Counter
from fractions import Fraction
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

import opentimelineio as otio


job = Path(sys.argv[1]).absolute()
revision = sys.argv[2]
export = job / 'deliverables' / revision
meta = json.loads((job / 'originals/source.json').read_text())
original = job / 'originals' / meta['filename']
keep = json.loads((export / 'keep.json').read_text())['keep_frames']
rate = Fraction(meta['rate'])
count = sum(end - start for start, end in keep)
with original.open('rb') as f:
    assert hashlib.file_digest(f, 'sha256').hexdigest() == meta['sha256']
words = json.loads((job / 'work/transcript/transcript.json').read_text())['segments']
aligned = sum('start' in word and 'end' in word for s in words for word in s['words'])
assert aligned > 0
tracks = otio.adapters.read_from_file(str(export / 'timeline.otio')).tracks
assert [track.kind for track in tracks] == (['Video', 'Audio'] if meta['audio'] else ['Video'])
for track in tracks:
    assert [[clip.source_range.start_time.value, clip.source_range.end_time_exclusive().value] for clip in track] == keep
    assert all(clip.media_reference.target_url == original.as_uri() for clip in track)
    assert abs(track.duration().to_seconds() - float(count / rate)) < 1e-6

overview = subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_packets',
                           '-show_entries', 'packet=codec_type,pts_time,duration_time:stream=codec_type,codec_name,duration,nb_frames',
                           '-of', 'json', str(export / 'video.mp4')], capture_output=True, text=True, check=True)
doc = json.loads(overview.stdout)
streams = {s['codec_type']: s for s in doc['streams']}
assert streams['video']['codec_name'] == 'h264' and int(streams['video']['nb_frames']) == count
if meta['audio']:
    assert streams['audio']['codec_name'] == 'aac'
    assert abs(Fraction(streams['audio']['duration']) - count/rate) <= max(1/rate, Fraction(22, 1000))
video = Counter(Fraction(p['pts_time']) for p in doc['packets'] if p['codec_type'] == 'video')
audio = sorted((Fraction(p['pts_time']), Fraction(p['duration_time'])) for p in doc['packets'] if p['codec_type'] == 'audio')
audio_starts = [start for start, _ in audio]
joins = []
cursor = 0
for start, end in keep[:-1]:
    cursor += end - start
    clock = Fraction(cursor, 1) / rate
    near = min(video, key=lambda t: abs(t-clock))
    assert abs(near-clock) <= Fraction(1, 100000)
    if audio:
        i = bisect.bisect_right(audio_starts, near) - 1
        assert i >= 0 and near <= sum(audio[i]) + Fraction(1, 100000)
    joins.append(round(float(near), 6))

srt = (export / 'captions.srt').read_text(encoding='utf-8')
ends = re.findall(r' --> (\d+):(\d+):(\d+),(\d+)', srt)
assert ends
assert all(Fraction(int(h)*3600 + int(m)*60 + int(s)) + Fraction(int(ms), 1000)
           <= count/rate + Fraction(1, 1000) for h, m, s, ms in ends)
print(json.dumps({'revision': revision, 'aligned_words': aligned, 'caption_cues': len(ends), 'frames': count,
                  'duration_s': float(count/rate), 'joins_s': joins, 'source_sha256': meta['sha256']}, ensure_ascii=False))
