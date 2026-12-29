"""Une el guion y los modelos del piloto; no reproduce ni normaliza el audio."""
import argparse
import json
from pathlib import Path
import resource
import time


def main():
    start = time.perf_counter()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("voz", choices=("ef_dora", "em_alex", "lola"))
    root = Path(__file__).resolve().parent
    parser.add_argument("--models", type=Path, default=root / "models",
                        help="Directorio local con los pesos y voces de Kokoro")
    args = parser.parse_args()
    voice = args.voz
    models = args.models.resolve()
    if voice != "lola":
        required = ("config.json", "kokoro-v1_0.pth", f"voices/{voice}.pt")
        missing = [file for file in required if not (models / file).is_file()]
        if missing:
            raise SystemExit("Faltan archivos de Kokoro en --models: " + ", ".join(missing) + ".")
    text = (root / "guion.txt").read_text(encoding="utf-8").strip()
    try:
        import torch
    except ImportError as error:
        raise SystemExit("Falta PyTorch CPU. Activá el entorno de esta voz.") from error

    torch.set_num_threads(4)
    torch.set_num_interop_threads(1)
    torch.manual_seed(42)
    assert torch.version.cuda is None, "El piloto requiere la rueda de CPU"

    if voice == "lola":
        from pocket_tts import TTSModel
        from scipy.io.wavfile import write

        model = TTSModel.load_model(language="spanish")
        state = model.get_state_for_audio_prompt(voice, truncate=True)
        rate = model.sample_rate
        ready = time.perf_counter()
        result = model.generate_audio(state, text).detach().cpu().numpy()
    else:
        from kokoro import KModel, KPipeline
        from soundfile import write

        model = KModel(repo_id="hexgrad/Kokoro-82M", config=str(models / "config.json"),
                       model=str(models / "kokoro-v1_0.pth"))
        pipeline = KPipeline(lang_code="e", repo_id="hexgrad/Kokoro-82M", model=model, device="cpu")
        pack = pipeline.load_voice(str(models / "voices" / f"{voice}.pt"))
        rate = 24000
        ready = time.perf_counter()
        result = torch.cat([part.audio for part in pipeline(text, voice=pack, speed=1)]).numpy()

    generated = time.perf_counter() - ready
    if result.ndim != 1 or result.size == 0 or not torch.isfinite(torch.from_numpy(result)).all():
        raise ValueError("Se esperaba audio mono válido")
    output = root / "output"
    output.mkdir(exist_ok=True)
    path = output / f"{voice}-original.wav"
    if voice == "lola":
        write(path, rate, result)
    else:
        write(path, result, rate, subtype="FLOAT")
    duration = result.size / rate
    stats = {"voz": voice, "duration_s": duration, "generation_s": generated,
             "generation_rtf": generated / duration, "wall_s": time.perf_counter() - start,
             "max_rss_kib": resource.getrusage(resource.RUSAGE_SELF).ru_maxrss}
    print(json.dumps(stats))
    (output / f"{voice}-tts.json").write_text(json.dumps(stats) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
