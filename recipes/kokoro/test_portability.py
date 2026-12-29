import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parent


class PortabilityTests(unittest.TestCase):
    def test_missing_models_are_reported_before_importing_torch(self):
        with tempfile.TemporaryDirectory() as tmp:
            result = subprocess.run([sys.executable, '-B', str(ROOT / 'narrar.py'),
                                     'ef_dora', '--models', tmp], cwd=tmp,
                                    capture_output=True, text=True)
            self.assertEqual((result.returncode, result.stdout, result.stderr),
                             (1, '', 'Faltan archivos de Kokoro en --models: '
                              'config.json, kokoro-v1_0.pth, voices/ef_dora.pt.\n'))
            self.assertEqual(list(Path(tmp).iterdir()), [])

    def test_wer_keeps_accents_and_ignores_case_and_punctuation(self):
        with tempfile.TemporaryDirectory() as tmp:
            work = Path(tmp)
            (work / 'guion.txt').write_text('CAFÉ, guion\n', encoding='utf-8')
            (work / 'muestra.json').write_text(json.dumps({'segments': [{'text': 'café guión!'}]}),
                                               encoding='utf-8')
            result = subprocess.run([sys.executable, '-B', str(ROOT / 'wer.py'),
                                     'guion.txt', 'muestra.json'], cwd=work, capture_output=True, text=True)
            self.assertEqual((result.returncode, result.stdout, result.stderr),
                             (0, 'muestra: 1/2 = 50.00%\tcafé guión!\n', ''))


if __name__ == '__main__':
    unittest.main()
