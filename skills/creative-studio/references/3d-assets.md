# 3D assets: Blender or Bob

Use [Blender](https://www.blender.org/) for finished, textured GLBs, camera work, rigs and directed animation. Use the [Bob CPU CLI](https://github.com/bndrwe/bob/releases/tag/v1.2.1) for solid props and quick previews. Keep editable .blend or .pipe sources and check geometry diagnostics. Run Bob with a job-only mount, no network and no MCP or live server. Defer [Sculta](https://github.com/wrong-nebula/sculta) unless the job needs STEP or dimensioned drawings.

The [3D recipe](../../../recipes/3d/README.md) pins both Linux binaries and checks their digests. The original smoke test produced a Cycles CUDA still, an EEVEE/OpenGL still and a GLB in Blender; Bob produced a watertight GLB and a preview. These tests do not establish performance for larger projects. Check available RAM before each job and run serially.

## CC0 sources and web export

[Poly Haven](https://polyhaven.com/assets) supplies models and HDRIs. The
[web-asset tool](../../../tools/web-asset/README.md) checks the glTF and its
dependencies against the download manifest. Use [ambientCG](https://ambientcg.com/)
for PBR textures: sRGB for color, Non-Color for roughness and OpenGL normals.
Keep the maps and the editable `.blend`. Use project-local
[glTF Transform](https://gltf-transform.dev/cli) on a copy after export;
validate and inspect it before opening it in the viewer. Keep plain GLB
unless the project ships and tests the required decoders.

For delivery, open the GLB in its actual viewer and check scale, pivots, materials, textures and named clips where applicable. Keep the source and deliver a still alongside motion when useful. The [Blender glTF guide](https://docs.blender.org/manual/en/5.2/addons/import_export/scene_gltf2.html) explains which data survives the export. For a cinematic website, keep the existing frontend route; for video camera blocking, see [animated video](animated-video.md).
