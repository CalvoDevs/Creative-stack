import os

os.environ['HF_HUB_OFFLINE'] = '1'
os.environ['HF_HUB_DISABLE_TELEMETRY'] = '1'

import json
from pathlib import Path
import wave

import nltk
import torch
import whisperx


def main():
    root = Path(__file__).resolve().parent
    output = root / 'output'
    scenes = json.loads((root / 'scenes.json').read_text())
    scratch = Path(os.environ['TMPDIR'])
    # The installed WhisperX can fetch its official Spanish alignment data if absent.
    # Keep both model data and Punkt in scratch; audio never leaves this process.
    nltk.data.path.insert(0, str(scratch))
    try:
        nltk.data.find('tokenizers/punkt_tab/spanish/')
    except LookupError:
        if not nltk.download('punkt_tab', download_dir=str(scratch), quiet=True):
            raise RuntimeError('No se pudieron obtener los datos de segmentación de NLTK.')
    torch.set_num_threads(4)
    model, metadata = whisperx.load_align_model('es', 'cpu', model_dir=str(scratch), model_cache_only=True)
    target = output / 'aligned'
    target.mkdir(parents=True, exist_ok=True)
    for i, scene in enumerate(scenes, 1):
        clip = output / 'clips' / f'{i:02}.wav'
        with wave.open(str(clip), 'rb') as wav:
            duration = wav.getnframes() / wav.getframerate()
        segment = {'start': 0.0, 'end': duration, 'text': scene['narration']}
        result = whisperx.align([segment], model, metadata, str(clip), 'cpu')
        (target / f'{i:02}.json').write_text(json.dumps(result, ensure_ascii=False) + '\n')
        print(f'{i:02}: {len(result["word_segments"])} palabras', flush=True)


if __name__ == '__main__':
    main()
