# Effects that survive a real browser

Treat smooth scrolling and phone performance as things to verify in the browser, not promises. Keep the page useful before adding a renderer.

## Start with a working static page

Keep headings, facts, labels, navigation, forms, calculator and CTA in semantic HTML. Make a poster, static SVG, or still composition that sits in the same reserved space as the scene. A decorative canvas must not receive focus; hide it from assistive technology and don't put the only copy in it. Pair meaningful diagrams with text. If you put a wordmark behind the object, leave the readable heading or brand in unobstructed HTML; check the contrast of copy above the brightest and darkest animation frames. Use real buttons, visible focus, keyboard and touch equivalents for drag/hover, and a pause control for continuous movement.

If you deliver the page as a file, make it open by double-click. Chrome blocks local ES module imports and `fetch()` from `file://` pages. Inline Three.js as a classic script or bundle it into one; avoid runtime imports and fetches for local assets. Ship fonts, images and license notices locally; embed the assets if delivering a single HTML file.

## Connect motion to the page

Frame the object with room for readable copy and reachable controls. If movement follows scroll, put the visual in a normal-flow range and derive its state from clamped scroll progress, not elapsed time. This makes reverse scroll work. Schedule at most one update per frame, and recalculate range and label anchors when the viewport changes. Avoid intercepting wheel and touch events. Keep the chapters and controls in reading order so they remain reachable without animation.

If stills or a coded scene do not show the motion you need, use the optional [local film scrubber](motionsites/craft.md). Serve it over same-origin HTTP(S) and keep the static poster for double-click delivery. [Kinfield](../../../demos/kinfield/README.md) shows both paths.

## Performance and fallbacks

- Start with a still and load only the effect needed. Use one renderer where possible; share geometries/materials, instance repeated objects and avoid blocking first paint on 3D assets. Render only when visible and active, or on demand. Pause offscreen and in background tabs; release buffers and listeners on unmount.
- Cap pixel ratio initially (for example, 1–1.5 on phones). Measure frame times during representative scroll or interaction; lower render scale after sustained slow frames and raise it only after sustained headroom, with a cooldown. Lower particles, samples, mesh detail and shadows before sacrificing content. If lower resolution and detail still don't steady the frames, stop continuous redraw: show a few fixed poses tied to the chapters, drawing only when the chapter changes. Keep the text and controls intact. If even that is too slow, use stills. A small viewport, desktop emulation and a fast desktop GPU do not prove phone performance.
- Start static; enable enhanced motion after checking `prefers-reduced-motion`. In reduced motion, skip canvas loops, pins and smooth scrolling; show all chapters, final visuals and fully usable controls. Respect preference changes. On missing WebGL, rejected initialization, shader failure or context loss, keep or restore the still immediately rather than showing a blank canvas. The page stays readable with JavaScript disabled (a JS-only tool may explain its requirement rather than pretend to calculate).

## Browser review and finish

This is the finish gate for every explicit cinematic request, including real company pages. Do not load taste-skill's house rules or gate on that route. For a plain company page borrowing an idea, taste-skill runs its own check-and-look step and gate instead. Run the existing project's required checks on either route. For the cinematic gate, use an authorized real browser. Capture and open screenshots of every section on desktop and a narrow phone, plus the important animation and UI states. Scroll both ways; check for overlap, lost focus, bad crops, contrast and slow or jumping frames, then patch the worst sections and inspect them again. Check an older/weak device when available; otherwise try a lower quality tier and report the device gap.

Capture the protagonist's rest poses and intermediate scroll positions, not just the hero. Check for blown-out panels, dull metal and an illegible logo. In tight Spanish display type, check `¿`, `¡` and accented capitals for collisions with adjacent lines at each wrap.

For file delivery, test the actual `file://` URL with the network off and a fresh temporary profile in headless Chrome. Playwright MCP refuses `file://`; serve the same files on `127.0.0.1` for interaction tests, but don't treat the HTTP run as proof that double-click works.

Use each button and link, navigate by keyboard and touch, and run the real tool with two hand-checked worked examples and invalid inputs. Repeat core tasks with reduced motion, WebGL blocked, and a lost WebGL context where supported. Look for errors and invisible content, and verify the fallback leaves the main action, text and tool intact. Verify actual form success/error only through an allowed endpoint or local test path. Report measured conditions, unresolved issues and behavior you could not verify.
