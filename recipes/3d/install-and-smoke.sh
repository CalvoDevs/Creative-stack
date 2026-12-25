#!/usr/bin/env bash
# Install pinned Linux x86-64 tools inside the output directory, then run serial smoke checks.
set -euo pipefail

OUT="${1:?usage: install-and-smoke.sh <output-dir>}"
mkdir -p "$OUT"
OUT=$(realpath "$OUT")
OPT="$OUT/tools"
BLENDER="$OPT/blender-5.2.6"
BOB="$OPT/bob-1.2.1"
ARCHIVE=blender-5.2.6-linux-x64.tar.xz
BLENDER_SHA=cb46b4a3f2cb033e4a1813d024ca5b184bd8738194e5aca8e6d313cd8a4cde4e
BOB_SHA=6f06ef63aec412fdbe7cf381b4dbfe95427f47051e67f36fe069ea12d1b300d8
mkdir -p "$OPT"
WORK=$(mktemp -d -p /var/tmp creative-3d.XXXXXX)
export TMPDIR="$WORK"
trap 'rm -rf "$WORK"' EXIT

need_ram() {
  local mb; mb=$(free -m | awk '/^Mem:/{print $7}')
  echo "available RAM: ${mb} MB"
  [ "$mb" -ge 2500 ] || { echo "Stop: less than 2500 MB available" >&2; exit 1; }
}

if [ ! -x "$BLENDER/blender" ]; then
  curl -fsSL --max-time 1200 -o "$WORK/$ARCHIVE" "https://download.blender.org/release/Blender5.2/$ARCHIVE"
  curl -fsSL --max-time 60 -o "$WORK/blender.sha256" https://download.blender.org/release/Blender5.2/blender-5.2.6.sha256
  grep -F "$ARCHIVE" "$WORK/blender.sha256" | grep -qF "$BLENDER_SHA"
  printf '%s  %s\n' "$BLENDER_SHA" "$WORK/$ARCHIVE" | sha256sum -c -
  mkdir "$WORK/blender"
  tar -xJf "$WORK/$ARCHIVE" --strip-components=1 -C "$WORK/blender"
  mv "$WORK/blender" "$BLENDER"
fi
if [ ! -x "$BOB/bob" ]; then
  curl -fsSL --max-time 300 -o "$WORK/bob" https://github.com/bndrwe/bob/releases/download/v1.2.1/bob-linux-x86_64
  printf '%s  %s\n' "$BOB_SHA" "$WORK/bob" | sha256sum -c -
  mkdir -p "$BOB"
  install -m 0755 "$WORK/bob" "$BOB/bob"
fi
"$BLENDER/blender" --version

mkdir "$WORK"/{config,scripts,extensions,bob-job}
export BLENDER_USER_CONFIG="$WORK/config" BLENDER_USER_SCRIPTS="$WORK/scripts" BLENDER_USER_EXTENSIONS="$WORK/extensions"
S='import bpy; s=bpy.context.scene; s.render.resolution_x=320; s.render.resolution_y=240; s.render.resolution_percentage=100; s.cycles.samples=8; s.cycles.use_denoising=False'
rc=0

echo "== Cycles CUDA"; need_ram
timeout --kill-after=5s 180s "$BLENDER/blender" -b --factory-startup -Y -t 4 -E CYCLES \
  --python-exit-code 1 --python-expr "$S" -o "$OUT/cycles-cuda-####" -F PNG -f 1 \
  -- --cycles-device CUDA --cycles-print-stats >"$OUT/cycles.log" 2>&1 || { rc=1; echo "FAILED"; }
grep -iE 'cuda|quadro|Saved|Time:|error' "$OUT/cycles.log" | tail -8 || true

echo "== EEVEE OpenGL"; need_ram
timeout --kill-after=5s 180s "$BLENDER/blender" -b --factory-startup -Y -t 4 -E BLENDER_EEVEE \
  --gpu-backend opengl --python-exit-code 1 \
  --python-expr "$S; import gpu; gpu.init(); r=gpu.platform.renderer_get(); b=gpu.platform.backend_type_get(); print('GPU', r, b); assert b == 'OPENGL' and not any(s in r.lower() for s in ('llvmpipe', 'softpipe', 'swrast', 'swiftshader')), (r, b)" \
  -o "$OUT/eevee-####" -F PNG -f 1 >"$OUT/eevee.log" 2>&1 || { rc=1; echo "FAILED"; }
grep -iE '^GPU|Saved|Time:|error' "$OUT/eevee.log" | tail -8 || true

echo "== GLB export"; need_ram
GLB_OUTPUT="$OUT/cube.glb" timeout 120s "$BLENDER/blender" -b --factory-startup -Y --python-exit-code 1 \
  --python-expr 'import bpy, os; bpy.ops.export_scene.gltf(filepath=os.environ["GLB_OUTPUT"])' >"$OUT/glb.log" 2>&1 || { rc=1; echo "FAILED"; }

echo "== Bob, sandboxed without network"; need_ram
(ulimit -v 3000000; timeout --kill-after=5s 120s bwrap --unshare-all --die-with-parent --new-session \
  --clearenv --setenv HOME /tmp --ro-bind "$BOB/bob" /bob --bind "$WORK/bob-job" /job --chdir /job --dev /dev --tmpfs /tmp \
  -- /bob version) || { rc=1; echo "FAILED"; }

ls -la "$OUT"
exit $rc
