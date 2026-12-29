# Animated video: storyboard and still approval before rendering

Choose one engine per project: [Motion Canvas](https://motioncanvas.io/) for a 2D explainer, [Remotion](https://www.remotion.dev/) for video built from React UI, or [Three.js](https://threejs.org/) for 3D camera blocking. Install only the chosen engine in the project; check [Remotion’s licence](https://www.remotion.dev/license) first. Motion Canvas rendered the cover, editing explainer and Stickman. [HyperFrames](../../../demos/hyperframes/README.md) is a project-local option when the scene is already HTML/CSS. The Remotion and Three.js video routes are untested here.

1. Infer audience, channel, style and format from the request and available material. Default to a silent 16:9 explainer of about 30–45 seconds with one message. Use confirmed claims and real product evidence. Draft a numbered storyboard with time ranges, visible proof, handoffs and a final hold. Use simple geometry to test a difficult shot. Describe camera and object motion separately and keep a visual anchor across cuts.
2. Make a style sheet from authorized references. Record timecodes, palette, lighting, camera height, focal length or framing, shot duration and motion. Label estimates; do not copy someone else's shot or assets. Write a card per shot with its time range, visible action, camera, framing, ending image and sound or silence.
3. Use a deterministic frame clock and load local fonts before frame zero. Render stills for key beats and boundaries. Get approval for both storyboard and still before rendering. Check a short silent preview, then the actual encoded export for legibility, timing and safe margins. Lay out vertical and square cuts separately. Return a still or contact sheet as well as the video.

## Reuse the Motion Canvas demo

Copy the [editing explainer](../../../demos/explicador-edicion/README.md) without dependencies or output. Edit `edition.ts`; use its README to adjust durations and render offline. The pinned Vite dependency is for static builds only. Do not start its development server. Check that devices have distinct silhouettes and that the last label has breathing room. The [cover demo](../../../demos/portada/README.md) is the alternative for a short animation of a still.

The [Stickman template](../../../demos/stickman/README.md) keeps the rig and
poses separate from the scene list. Check the silent preview before adding
narration. TeHablo is the default local route; the [Kokoro CPU recipe](../../../recipes/kokoro/README.md)
records a one-take comparison. WhisperX and FFmpeg prepare alignment,
captions and the final assembly. Confirm the rights to any voice before
sharing audio; the public captures have no audio tracks.

## Findings from the source material

- [LABS’s launch video breakdown](https://www.youtube.com/watch?v=8DVWyRjdcXA): test camera and timing with placeholder geometry before committing to finished assets. Build original shots from the authorized reference material.
- [@sanjii’s launch animation article](https://higgsfield.ai/@sanjii/blogs/how-to-make-saas-launch-videos-with-claude-motion-skill-prompts): show the actual interface at a readable scale and give the result time to register. The article’s cloud workflow is not needed here.
- [Matt Penny’s motion overview](https://www.youtube.com/watch?v=VpCU79z9E6M): for a mechanism, move the parts in the same coordinate system as their callouts; for a process, keep one piece of evidence visible while the next step begins. Reference footage is useful for studying timing, not automatic reconstruction.
- [Emil Kowalski’s motion references](https://github.com/emilkowalski/skills): use fewer effects and make them clarify a change of state. For a simple reveal, use a mask or opacity and keep a readable still fallback.

Start silent. Add only authorized audio whose licence covers the intended use. Openverse can help find candidates; verify their original sources before using them. No voice samples or model weights are bundled here. No Higgsfield connection is configured; keep it off without separate approval and an agreed spending cap.
