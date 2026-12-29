# MotionSites source and licence

[MotionSites cinematic-scroll](https://github.com/Motionsites-AI/cinematic-scroll/tree/31a0f83770e50f689eb3f6c6cd28430b2f31a47f),
revision `31a0f83770e50f689eb3f6c6cd28430b2f31a47f`. Copyright © 2026 MotionSites.
Retain the [MIT notice](LICENSE) with copies or substantial portions.

- [Patterns](index.md) indexes the ten unchanged MIT example briefs in
  `prompts/`. The plugin, paid catalog, hosted media and fonts are not included.
- [Film timing](craft.md), [shot preparation](media.md) and [scrub.js](scrub.js)
  adapt the upstream material. The scrubber uses one bounded, same-origin clip
  at a time and keeps the HTML and the poster usable when motion is unavailable.
- [mp4box 0.5.2](https://www.npmjs.com/package/mp4box/v/0.5.2) is vendored under
  its [BSD-3-Clause licence](vendor/LICENSE). The worker loads the local bundle,
  not a CDN.
