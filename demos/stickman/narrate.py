import os

os.environ['HF_HUB_OFFLINE'] = '1'
os.environ['HF_HUB_DISABLE_TELEMETRY'] = '1'

import argparse
import json
from pathlib import Path
import wave

import torch
from pocket_tts import TTSModel


def main():
    parser = argparse.ArgumentParser(description='Sintetiza los tramos de scenes.json sin reproducirlos.')
    parser.add_argument('--voice', default='lola', help='Voz española de catálogo o estado local .safetensors')
    args = parser.parse_args()
    if '://' in args.voice:
        parser.error('La referencia de voz debe ser local.')
    torch.set_num_threads(4)
    torch.manual_seed(18)
    root = Path(__file__).resolve().parent
    scenes = json.loads((root / 'scenes.json').read_text())
    model = TTSModel.load_model(language='spanish')
    state = model.get_state_for_audio_prompt(args.voice, truncate=True)
    target = root / 'output' / 'voice'
    target.mkdir(parents=True, exist_ok=True)
    for i, scene in enumerate(scenes, 1):
        samples = model.generate_audio(state, scene['narration']).cpu()
        if samples.ndim != 1 or not samples.numel() or not torch.isfinite(samples).all():
            raise ValueError(f'El tramo {i} no produjo audio válido.')
        pcm = (samples.clamp(-1, 1) * 32767).round().to(torch.int16).numpy().astype('<i2')
        with wave.open(str(target / f'{i:02}.wav'), 'wb') as file:
            file.setparams((1, 2, model.sample_rate, 0, 'NONE', 'not compressed'))
            file.writeframes(pcm.tobytes())
        print(f'{i:02}.wav: {len(pcm) / model.sample_rate:.3f} s', flush=True)


if __name__ == '__main__':
    main()
