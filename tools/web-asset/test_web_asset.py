import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer

import web_asset


SCRIPT = Path(__file__).with_name('web_asset.py')


class DownloadFailures(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.output = Path(temp.name) / 'download'
        self.requests = []
        self.files = {}
        fixture = self

        class Handler(BaseHTTPRequestHandler):
            def do_GET(self):
                fixture.requests.append((self.path, self.headers.get('User-Agent')))
                body = fixture.files.get(self.path)
                self.send_response(200 if body is not None else 404)
                self.end_headers()
                if body is not None:
                    self.wfile.write(body)

            def log_message(self, *args):
                pass

        server = HTTPServer(('127.0.0.1', 0), Handler)
        thread = threading.Thread(target=server.serve_forever)
        thread.start()
        self.addCleanup(server.server_close)
        self.addCleanup(thread.join)
        self.addCleanup(server.shutdown)
        self.api = f'http://127.0.0.1:{server.server_port}'
        self.user_agent = 'CalvoDevs-creative-stack/1.0'
        self.manifest = '/files/demo'
        self.file = '/demo.gltf'
        self.files[self.file] = b'imported bytes'
        self.files[self.manifest] = json.dumps({'gltf': {'1k': {'gltf': {
            'url': self.api + self.file, 'md5': hashlib.md5(b'expected bytes').hexdigest(),
        }}}}).encode()

    def reject(self, message):
        result = subprocess.run(
            [sys.executable, '-B', str(SCRIPT), '--api', self.api, 'demo', str(self.output)],
            capture_output=True, text=True, timeout=10,
        )
        self.assertEqual((result.returncode, result.stdout, result.stderr), (1, '', message + '\n'))

    def test_verified_manifest_including_dependencies(self):
        self.files[self.file] = b'expected bytes'
        texture = b'fixture texture'
        self.files['/image.jpg'] = texture
        model = json.loads(self.files[self.manifest])
        model['gltf']['1k']['gltf']['include'] = {'textures/image.jpg': {
            'url': self.api + '/image.jpg', 'md5': hashlib.md5(texture).hexdigest(),
        }}
        self.files[self.manifest] = json.dumps(model).encode()
        result = subprocess.run(
            [sys.executable, '-B', str(SCRIPT), '--api', self.api, 'demo', str(self.output)],
            capture_output=True, text=True, timeout=10,
        )
        gltf = self.output / 'demo.gltf'
        self.assertEqual((result.returncode, result.stdout, result.stderr),
                         (0, f'Verified 2 files: {gltf}\n', ''))
        self.assertEqual(gltf.read_bytes(), b'expected bytes')
        self.assertEqual((self.output / 'textures/image.jpg').read_bytes(), texture)
        self.assertEqual(self.requests, [(path, self.user_agent) for path in
                                        (self.manifest, '/image.jpg', self.file)])

    def test_bad_md5(self):
        self.reject('MD5 mismatch: demo.gltf')
        self.assertFalse(self.output.exists())
        self.assertEqual(self.requests, [(path, self.user_agent) for path in (self.manifest, self.file)])

    def test_missing_asset(self):
        self.files.clear()
        self.reject('Asset not found: demo')
        self.assertFalse(self.output.exists())
        self.assertEqual(self.requests, [(self.manifest, self.user_agent)])

    def test_existing_output(self):
        self.output.mkdir()
        original = self.output / 'existing.gltf'
        original.write_bytes(b'keep this')
        self.reject(f'Output already exists: {self.output}')
        self.assertEqual(list(self.output.iterdir()), [original])
        self.assertEqual(original.read_bytes(), b'keep this')
        self.assertEqual(self.requests, [])


class BrowserTimeout(unittest.TestCase):
    def test_kills_browser_and_child(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            pids = root / 'pids'
            fake = root / 'chrome.py'
            fake.write_text('''\
import os, subprocess, sys, time
from pathlib import Path
child = subprocess.Popen([sys.executable, '-c', 'import time; time.sleep(60)'])
Path('pids').write_text(f'{os.getpid()} {child.pid}')
time.sleep(60)
''')
            with self.assertRaisesRegex(ValueError, '^Chrome capture timed out after 1 seconds$'):
                web_asset.capture_chrome([sys.executable, fake], root, timeout=1)
            self.assertFalse((root / 'chrome.png').exists())
            remaining = {int(pid) for pid in pids.read_text().split()}
            deadline = time.monotonic() + 2
            while remaining and time.monotonic() < deadline:
                for pid in list(remaining):
                    try:
                        state = Path(f'/proc/{pid}/stat').read_text().rsplit(')', 1)[1].split()[0]
                    except FileNotFoundError:
                        state = 'Z'
                    if state == 'Z':
                        remaining.remove(pid)
                if remaining:
                    time.sleep(0.02)
            self.assertEqual(remaining, set())
