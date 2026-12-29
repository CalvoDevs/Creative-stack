---
name: creative-studio
description: "Trigger: generar imagen, image generation, Google Flow, storyboard, stickman, monigote, video explicativo animado, video animado, animated video, editar grabación, footage editing, Blender, Bob, 3D asset, revisar rediseño, redesign QA, SEO web, website SEO, revisión defensiva, defensive security review. Choose the creative tool and the smallest useful check."
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "1.0"
---

## Activation Contract

Use for media production, redesign verification, public-page SEO, or authorized defensive source review. Leave website design, reference-video analysis, and YouTube metadata to their existing routes.

## Hard Rules

- Choose sensible defaults from the request and available context. State them in one line. Ask only for a fact you cannot infer or find (such as which file to edit), plus the approvals the route requires.
- No global video engine. Pick by purpose; never two engines in one project. Install the selected audited engine inside a new project without asking again; check the Remotion licence first. No other automatic installs, sign-ins, private uploads, spending or publishing.
- Run one heavy job at a time. Before a browser, build or video job, check `free -m`; stop below 2500 MB available. Use `mktemp -d -p /var/tmp` and set `TMPDIR` to that directory for heavy scratch; report it for cleanup.
- Keep paid services off without separate authorization and an approved cost cap. This repository does not configure Higgsfield.

## Decision Gates

| Need | Choose |
| --- | --- |
| Generate an image | [Flow images](references/flow-images.md): use `flow-images` if available; else a paste-ready prompt. Default: one image, neutral background, 16:9 if configured in the project. |
| 2D explainer or stickman | Project-local Motion Canvas. Default: 16:9, about 30–45 seconds, silent, one message. Use the [stickman template](../../demos/stickman/README.md) for a character. See [animated video](references/animated-video.md). |
| Video from a scene already drawn in HTML/CSS | Optional project-local HyperFrames, using the [silent pilot](../../demos/hyperframes/README.md). |
| Product or launch video built from React UI | Project-local Remotion, licence check first. See [animated video](references/animated-video.md). |
| 3D camera blocking | Project-local Three.js. See [animated video](references/animated-video.md). |
| Edit recorded footage | `video-cut` (FFmpeg; Kdenlive for manual editing). Default: trim long pauses, repeated sentences and fillers, keep natural breathing room, add Spanish captions. See [recorded footage](references/recorded-footage.md). |
| Finished 3D asset or quick solid prop | Blender for finals; Bob CPU CLI for simple props and previews. See [3D assets](references/3d-assets.md). |
| Audit the UI, UX or accessibility of one authorized URL | [UI Unslopper](../ui-unslopper/SKILL.md) for a report, without editing the site. |
| Check a redesign or polish an existing app | [Functional check](references/functional-check-after-redesign.md) under the existing design route. |
| Check SEO for a public web page | [Public-page SEO](references/public-page-seo.md); keep YouTube SEO separate. |
| Check an authorized diff for security | [Defensive security review](references/defensive-security-review.md), source only. |

## Execution Steps

1. Read only the matching reference. Confirm availability and permission before touching tools, accounts or files.
2. For animation: get approval for both the storyboard and the still before rendering. Start silent. For local narration, keep TeHablo as the default; see the optional [Kokoro CPU recipe](../../recipes/kokoro/README.md). Use only audio the user owns or licensed media whose terms were checked. No model weights or sample voices are bundled.
3. For web work, preserve the governing design skill and its finish gate. Add no second set of design rules.

## Output Contract

Return files or findings, observed checks, and what remains untested. Ask for approval by text or voice only where needed.

## References

Open the decision-table references as needed. The included tools are [Flow images](../../tools/flow-images) and [video-cut](../../tools/video-cut). See the [design reference list and reuse limits](references/design-references.md) and [third-party notices](THIRD-PARTY-NOTICES.md).
