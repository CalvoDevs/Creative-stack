import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parent


class PortabilityTests(unittest.TestCase):
    def test_lock_hashes_artifacts_and_names_http_requirers(self):
        lock = (ROOT / 'requirements.txt').read_text(encoding='utf-8')
        blocks = re.split(r'(?m)\n(?=[\w-]+(?:==| @ ))', '\n' + lock)[1:]
        by_name = {re.match(r'[\w-]+', block)[0]: block for block in blocks}
        self.assertIn('torch', by_name)
        for name, block in by_name.items():
            with self.subTest(package=name):
                self.assertRegex(block, r'--hash=sha256:[0-9a-f]{64}(?=\s|$)')
        for package, requirer in [('httpx2', 'weasel'), ('httpcore2', 'httpx2')]:
            with self.subTest(package=package, requirer=requirer):
                self.assertRegex(by_name[package],
                                 rf'(?m)^    # via(?: {requirer}$|\n(?:    #   .+\n)*'
                                 rf'    #   {requirer}$)')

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
