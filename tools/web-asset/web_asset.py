#!/usr/bin/env python3
"""Fetch a verified Poly Haven 1K glTF or run the scratch-only web asset proof."""

import argparse
import hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
import json
import os
from pathlib import Path
import re
import shutil
import signal
import subprocess
import sys
import tempfile
from threading import Thread
import zipfile
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import Request, urlopen


POLY_HAVEN = 'https://api.polyhaven.com'
USER_AGENT = 'CalvoDevs-creative-stack/1.0'


def get(url):
    with urlopen(Request(url, headers={'User-Agent': USER_AGENT}), timeout=60) as response:
        return response.read()


def download(asset, output, api=POLY_HAVEN):
    if output.exists() or output.is_symlink():
        raise ValueError(f'Output already exists: {output}')
    try:
        model = json.loads(get(f'{api}/files/{quote(asset, safe="")}'))['gltf']['1k']['gltf']
    except HTTPError as error:
        if error.code != 404:
            raise
        raise ValueError(f'Asset not found: {asset}') from error
    except KeyError as error:
        raise ValueError(f'No 1K glTF for asset: {asset}') from error
    name = f'{asset}.gltf'
    verified = {}
    for name_in_model, entry in {**model.get('include', {}), name: model}.items():
        if any(not re.fullmatch(r'[\w.-]+', part) or part in {'.', '..'} for part in name_in_model.split('/')):
            raise ValueError(f'Invalid asset path: {name_in_model}')
        data = get(entry['url'])
        digest = hashlib.md5(data, usedforsecurity=False).hexdigest()
        if digest != entry['md5']:
            raise ValueError(f'MD5 mismatch: {name_in_model}')
        verified[name_in_model] = data
    output.mkdir()
    for relative, data in verified.items():
        path = output / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    return output / name, len(verified)


BLENDER_SCRIPT = '''
import bpy, sys
from mathutils import Vector
from pathlib import Path

root = Path.cwd()
scene = bpy.context.scene
if '--render-proof' in sys.argv:
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'GPU'
    scene.cycles.samples = 256
    cycles = bpy.context.preferences.addons['cycles'].preferences
    cycles.compute_device_type = 'CUDA'
    cycles.refresh_devices()
    cuda = [d for d in cycles.devices if d.type == 'CUDA']
    assert cuda, 'No CUDA device'
    for device in cycles.devices:
        device.use = device in cuda
    print('Cycles GPU:', ', '.join(device.name for device in cuda), flush=True)
    scene.render.resolution_x, scene.render.resolution_y = 720, 540
    scene.render.resolution_percentage = 100
    scene.render.filepath = str(root / 'cycles-cuda.png')
    bpy.ops.render.render(write_still=True)
else:
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()
    model = next((root / 'model').glob('*.gltf'))
    bpy.ops.import_scene.gltf(filepath=str(model))
    meshes = [obj for obj in scene.objects if obj.type == 'MESH']
    assert meshes and all(obj.data.uv_layers for obj in meshes)
    material = bpy.data.materials.new('ambientCG Wood049')
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    shader = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
    for kind, socket in [('Color', 'Base Color'), ('Roughness', 'Roughness'), ('NormalGL', 'Normal')]:
        tex = nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(str(next((root / 'material').glob(f'*_{kind}.jpg'))))
        if kind != 'Color':
            tex.image.colorspace_settings.name = 'Non-Color'
        if kind == 'NormalGL':
            normal = nodes.new('ShaderNodeNormalMap')
            links.new(tex.outputs['Color'], normal.inputs['Color'])
            links.new(normal.outputs['Normal'], shader.inputs[socket])
        else:
            links.new(tex.outputs['Color'], shader.inputs[socket])
    for mesh in meshes:
        mesh.data.materials.clear()
        mesh.data.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(root / 'source.glb'), export_format='GLB')
    points = [mesh.matrix_world @ Vector(p) for mesh in meshes for p in mesh.bound_box]
    low = Vector(min(p[i] for p in points) for i in range(3))
    high = Vector(max(p[i] for p in points) for i in range(3))
    center, span = (low + high) / 2, (high - low).length
    bpy.ops.object.camera_add(location=center + span * Vector((0.9, -1.4, 0.85)))
    scene.camera = bpy.context.object
    scene.camera.rotation_euler = (center - scene.camera.location).to_track_quat('-Z', 'Y').to_euler()
    for offset, power in [((0.6, -1, 1.3), 750), ((-0.6, 1, 0.9), 500)]:
        bpy.ops.object.light_add(type='AREA', location=center + span * Vector(offset))
        light = bpy.context.object
        light.rotation_euler = (center - light.location).to_track_quat('-Z', 'Y').to_euler()
        light.data.energy = power * span ** 2
        light.data.shape = 'DISK'
        light.data.size = span
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(root / 'master.blend'))
'''

VIEWER = '''<!doctype html><meta charset="utf-8"><title>GLB proof</title>
<style>body{margin:0;background:#202933}p{position:absolute;margin:16px;color:white;font:18px sans-serif}</style>
<p id="status">Loading GLB…</p><script src="three.min.js"></script>
<script type="importmap">{"imports":{"three":"./three-shim.js"}}</script>
<script type="module">
import {GLTFLoader} from './loaders/GLTFLoader.js';
const T = window.THREE, status = document.getElementById('status');
try {
  const renderer = new T.WebGLRenderer({antialias:true, preserveDrawingBuffer:true});
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputEncoding = T.sRGBEncoding;
  document.body.appendChild(renderer.domElement);
  const scene = new T.Scene(); scene.background = new T.Color(0x202933);
  const {scene:model} = await new GLTFLoader().loadAsync('./web.glb');
  const bounds = new T.Box3().setFromObject(model);
  const center = bounds.getCenter(new T.Vector3()), span = bounds.getSize(new T.Vector3()).length();
  const camera = new T.PerspectiveCamera(34, innerWidth / innerHeight, span/100, span*20);
  camera.position.copy(center).addScaledVector(new T.Vector3(0.9, 0.85, 1.4), span);
  camera.lookAt(center); scene.add(model, new T.HemisphereLight(0xffffff, 0x9b8978, 1.4));
  const light = new T.DirectionalLight(0xffedd9, 2);
  light.position.set(1, 2, 3); scene.add(light);
  model.traverse(o => {
    if (o.isMesh && !(o.material.map && o.material.normalMap && o.material.roughnessMap)) {
      throw new Error('Missing PBR texture');
    }
  });
  renderer.render(scene, camera); status.textContent = 'GLB loaded • r' + T.REVISION + ' • Wood049 PBR';
} catch (error) { status.textContent = String(error); }
</script>'''


# Chrome and Node run in one disposable process group. CDP waits for the actual
# render status, rather than capturing on a virtual-time deadline.
CAPTURE = '''
const {spawn} = require('node:child_process');
const fs = require('node:fs/promises');
const [profile, url] = process.argv.slice(1);
const chrome = spawn(process.env.CHROME_PATH || 'google-chrome', ['--headless', '--remote-debugging-port=0',
  '--no-first-run', '--disable-background-networking', '--password-store=basic',
  '--enable-unsafe-swiftshader', '--window-size=900,680', '--user-data-dir=' + profile,
  url], {stdio: 'inherit'});
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
(async () => {
  let port, target;
  while (!port) {
    if (chrome.exitCode !== null) throw Error('Chrome exited before CDP was ready');
    try { port = (await fs.readFile(profile + '/DevToolsActivePort', 'utf8')).split('\\n')[0]; }
    catch (error) { if (error.code !== 'ENOENT') throw error; await sleep(50); }
  }
  while (!target) {
    const pages = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
    target = pages.find(page => page.url === url);
    if (!target) await sleep(50);
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, {once:true});
    ws.addEventListener('error', reject, {once:true});
  });
  let id = 0;
  function send(method, params = {}) {
    const seq = ++id;
    return new Promise((resolve, reject) => {
      const receive = event => {
        const msg = JSON.parse(event.data);
        if (msg.id !== seq) return;
        ws.removeEventListener('message', receive);
        if (msg.error) reject(Error(msg.error.message)); else resolve(msg.result);
      };
      ws.addEventListener('message', receive);
      ws.send(JSON.stringify({id:seq, method, params}));
    });
  }
  try {
    while (true) {
      const {result} = await send('Runtime.evaluate', {
        expression: "document.getElementById('status')?.textContent", returnByValue:true
      });
      if (result.value?.startsWith('GLB loaded')) { console.log(result.value); break; }
      if (result.value && !result.value.startsWith('Loading')) throw Error(result.value);
      await sleep(50);
    }
    const {data} = await send('Page.captureScreenshot', {format:'png', fromSurface:true});
    await fs.writeFile('chrome.png', Buffer.from(data, 'base64'));
  } finally { ws.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; })
    .finally(() => chrome.kill());
'''


def capture_chrome(command, root, timeout=25):
    with (root / 'chrome.log').open('w') as log:
        with subprocess.Popen(command, cwd=root, start_new_session=True, stdout=log,
                              stderr=subprocess.STDOUT) as capture:
            try:
                code = capture.wait(timeout=timeout)
            except subprocess.TimeoutExpired as error:
                os.killpg(capture.pid, signal.SIGKILL)
                capture.wait()
                raise ValueError(f'Chrome capture timed out after {timeout} seconds') from error
    if code:
        raise ValueError(f'Chrome capture failed (exit {code}): {root / "chrome.log"}')


def prove(resume=None):
    tmp = Path(os.environ.get('TMPDIR', '.')).resolve()
    cli = tmp / 'node_modules/.bin/gltf-transform'
    if tmp.parent != Path('/var/tmp') or not cli.is_file():
        raise ValueError('Set TMPDIR to a fresh /var/tmp directory with glTF Transform installed')
    root = resume.resolve() if resume else Path(tempfile.mkdtemp(prefix='web-asset-', dir=tmp))
    if root.parent != tmp or not root.is_dir():
        raise ValueError('Proof directory must be directly under TMPDIR')
    print(f'Proof artifacts: {root}', flush=True)

    def ram():
        report = subprocess.check_output(['free', '-m'], text=True)
        print(report, end='', flush=True)
        if int(report.splitlines()[1].split()[-1]) < 2500:
            raise ValueError('Stop: fewer than 2500 MiB available')

    def run(*args, log=None):
        command = list(map(str, args))
        print('+', subprocess.list2cmdline(command), flush=True)
        result = subprocess.run(command, cwd=root, text=True, stdout=subprocess.PIPE,
                                stderr=subprocess.STDOUT, timeout=240)
        if log:
            (root / log).write_text(result.stdout)
        print(result.stdout, end='', flush=True)
        result.check_returncode()
        return result.stdout

    job = root / 'blender_job.py'
    blender = ('blender', '-b', '--factory-startup', '-Y', '--python-exit-code', '1')
    if not run('blender', '--version').startswith('Blender 5.2.6'):
        raise ValueError('The proof requires Blender 5.2.6')
    if run(cli, '--version').strip() != '4.5.1':
        raise ValueError('The proof requires glTF Transform 4.5.1')
    if resume:
        for name in ('source.glb', 'web.glb', 'master.blend', 'optimize.log'):
            if not (root / name).is_file():
                raise ValueError(f'Missing proof artifact: {root / name}')
        print('Reusing the exported and optimized GLBs; revalidating the web copy.', flush=True)
    else:
        _, count = download('wooden_crate_01', root / 'model')
        print(f'Poly Haven wooden_crate_01: {count} API MD5 values matched', flush=True)
        texture_url = 'https://ambientcg.com/get?file=Wood049_1K-JPG.zip'
        print(f'ambientCG: {texture_url}', flush=True)
        (root / 'material').mkdir()
        with zipfile.ZipFile(BytesIO(get(texture_url))) as archive:
            for kind in ('Color', 'NormalGL', 'Roughness'):
                name = f'Wood049_1K-JPG_{kind}.jpg'
                (root / 'material' / name).write_bytes(archive.read(name))
        job.write_text(BLENDER_SCRIPT)
        ram()
        run(*blender, '--python', job, log='blender-export.log')
        ram()
        run(cli, 'optimize', 'source.glb', 'web.glb', '--compress', 'false', '--texture-size', 512,
            '--simplify', 'false', '--flatten', 'false', '--join', 'false', log='optimize.log')
    if not job.is_file() or job.read_text() != BLENDER_SCRIPT:
        raise ValueError(f'Unexpected Blender proof script: {job}')
    run(cli, 'validate', 'web.glb', log='validate.log')
    run(cli, 'inspect', 'web.glb', log='inspect.log')
    original, optimized = ((root / name).stat().st_size for name in ('source.glb', 'web.glb'))
    print(f'GLB: {original:,} -> {optimized:,} bytes ({1 - optimized / original:.1%} smaller)', flush=True)
    if original <= optimized:
        raise ValueError('Optimized file did not get smaller')
    data = (root / 'web.glb').read_bytes()
    gltf = json.loads(data[20:20 + int.from_bytes(data[12:16], 'little')])
    assert not any('uri' in item for key in ('buffers', 'images') for item in gltf[key])
    assert not gltf.get('extensionsRequired'), gltf.get('extensionsRequired')

    # Use the repo's r149 UMD build with the same revision's ES module add-ons.
    three = Path(__file__).resolve().parents[2] / 'demos/pulso-barberia/three.min.js'
    shutil.copyfile(three, root / 'three.min.js')
    names = set()
    for module in ('loaders/GLTFLoader.js', 'utils/BufferGeometryUtils.js'):
        target = root / module
        if target.is_file() and resume:
            source = target.read_text()
        else:
            source = get(f'https://cdn.jsdelivr.net/npm/three@0.149.0/examples/jsm/{module}').decode()
            target.parent.mkdir(exist_ok=True)
            target.write_text(source)
        exported = re.search(r"import\s*\{([^}]+)\}\s*from\s*'three'", source)[1]
        names.update(name.strip() for name in exported.split(',') if name.strip())
    (root / 'three-shim.js').write_text('export const {' + ','.join(sorted(names)) + '} = window.THREE;')
    (root / 'index.html').write_text(VIEWER)

    class ViewerFiles(SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=root, **kwargs)

    ram()
    with ThreadingHTTPServer(('127.0.0.1', 0), ViewerFiles) as server:
        thread = Thread(target=server.serve_forever)
        thread.start()
        try:
            run(os.environ.get('CHROME_PATH', 'google-chrome'), '--version')
            profile = tempfile.mkdtemp(prefix='chrome-profile-', dir=root)
            capture_chrome(['node', '-e', CAPTURE, profile, f'http://127.0.0.1:{server.server_port}/'], root)
            print((root / 'chrome.log').read_text(), end='', flush=True)
        finally:
            server.shutdown()
            thread.join()
    assert (root / 'chrome.png').stat().st_size > 0

    ram()
    command = (*blender, 'master.blend', '--python', str(job), '--', '--render-proof')
    print('+', subprocess.list2cmdline(command), flush=True)
    gpu_seen = False
    with (root / 'cycles.log').open('w') as log, (root / 'nvidia-smi.log').open('w') as samples:
        with subprocess.Popen(command, cwd=root, stdout=log, stderr=subprocess.STDOUT, text=True) as render:
            for _ in range(240):
                if render.poll() is not None:
                    break
                sample = subprocess.check_output(['nvidia-smi', '--query-compute-apps=pid,process_name,used_gpu_memory',
                                                  '--format=csv,noheader'], text=True, timeout=5)
                samples.write(sample)
                gpu_seen |= any(line.startswith(f'{render.pid},') for line in sample.splitlines())
                try:
                    render.wait(timeout=0.5)
                except subprocess.TimeoutExpired:
                    continue
            code = render.wait(timeout=240)
    print((root / 'cycles.log').read_text(), end='')
    if code or not gpu_seen:
        raise ValueError(f'CUDA proof failed (Blender exit {code}; PID {render.pid} seen by nvidia-smi: {gpu_seen})')
    print(f'CUDA Blender PID {render.pid} sampled by nvidia-smi; open chrome.png and cycles-cuda.png in {root}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--prove', action='store_true', help='run the end-to-end proof under TMPDIR')
    parser.add_argument('--resume', type=Path, help='reuse the GLBs and master from a previous --prove run')
    parser.add_argument('--api', default=POLY_HAVEN, help='Poly Haven API base URL')
    parser.add_argument('asset', nargs='?', help='Poly Haven asset slug')
    parser.add_argument('output', nargs='?', type=Path, help='new output directory')
    args = parser.parse_args()
    try:
        if args.prove and args.asset is None and args.output is None:
            prove(args.resume)
        elif not args.prove and args.resume is None and args.asset and args.output:
            model, count = download(args.asset, args.output, args.api)
            print(f'Verified {count} files: {model}')
        else:
            parser.error('provide ASSET OUTPUT, or use --prove')
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        print(error, file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
