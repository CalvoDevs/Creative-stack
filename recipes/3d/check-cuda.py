"""Prove Cycles renders on the CUDA device. Run: blender -b --factory-startup --python-exit-code 1 -P check-cuda.py -- <out.png>"""
import subprocess
import sys
import threading
import time

import bpy

out = sys.argv[sys.argv.index("--") + 1]
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "CUDA"
prefs.get_devices()
for device in prefs.devices:
    device.use = device.type == "CUDA"
enabled = [d.name for d in prefs.devices if d.use]
print("CUDA devices:", enabled)
assert enabled, "no CUDA device"

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "GPU"
scene.cycles.samples = 512
scene.cycles.use_adaptive_sampling = False
scene.cycles.use_denoising = False
scene.render.resolution_x, scene.render.resolution_y = 1280, 720
scene.render.filepath = out

usage, done = [], threading.Event()


def sample():
    query = ["nvidia-smi", "--query-gpu=utilization.gpu,memory.used", "--format=csv,noheader,nounits"]
    while not done.is_set():
        usage.append(tuple(int(v) for v in subprocess.check_output(query, text=True).split(",")))
        time.sleep(0.3)


sampler = threading.Thread(target=sample)
sampler.start()
start = time.time()
bpy.ops.render.render(write_still=True)
elapsed = time.time() - start
done.set()
sampler.join()
print(f"RESULT seconds={elapsed:.1f} peak_gpu={max(u for u, _ in usage)}% peak_vram={max(m for _, m in usage)}MiB")
assert max(u for u, _ in usage) > 50, "GPU was not used"
