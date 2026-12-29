"""Calcula la tasa de error por palabra de los JSON de WhisperX."""
import json
from pathlib import Path
import sys
import unicodedata


def tokens(text):
    text = unicodedata.normalize("NFC", text.casefold())
    return "".join(char if char.isalnum() else " " for char in text).split()


def distance(reference, hypothesis):
    previous = list(range(len(hypothesis) + 1))
    for i, word in enumerate(reference, 1):
        current = [i]
        for j, heard in enumerate(hypothesis, 1):
            current.append(min(previous[j] + 1, current[j - 1] + 1,
                               previous[j - 1] + (word != heard)))
        previous = current
    return previous[-1]


def main():
    script, *transcripts = map(Path, sys.argv[1:])
    reference = tokens(script.read_text(encoding="utf-8"))
    if not reference or not transcripts:
        raise SystemExit("Se necesitan un guion no vacío y al menos una transcripción")
    for path in transcripts:
        asr = json.loads(path.read_text(encoding="utf-8"))
        text = " ".join(part["text"].strip() for part in asr["segments"])
        errors = distance(reference, tokens(text))
        print(f"{path.stem}: {errors}/{len(reference)} = {errors / len(reference):.2%}\t{text}")


if __name__ == "__main__":
    main()
