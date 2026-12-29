# Editing recorded footage with video-cut

Use the repository's [video-cut tool](../../../tools/video-cut); in the examples below, `video-cut` stands for the configured invocation `./video-cut --config ARCHIVO`, run from the tool directory with your private configuration file. Follow its requirements before working with footage. Ask for the source file if it cannot be inferred. Default to trimming long pauses, repeated sentences and fillers, while keeping natural breathing room and adding Spanish captions. The pilot accepts 8-bit SDR, constant-frame-rate footage with one video track and at most one audio track.

## First draft

```sh
video-cut ingest mi-toma '/ruta/mi grabación.mp4'
video-cut transcribe mi-toma --language es
video-cut propose mi-toma
video-cut preview mi-toma v1
```

Use the actual revision returned by `propose` instead of assuming `v1`. Use `--language en` for English where appropriate. Protect useful breaths, intentional silences and silent demonstrations. Inspect the cut reasons and words in `cortes.txt`. If a suggestion needs work, edit only `work/cuts.json` and run `video-cut propose mi-toma --apply` before previewing the new revision. Keep originals, frames and audio on authorized machines; do not send transcript text to a hosted model without separate permission. Do not add replacement speech or music.

## Vertical excerpt

Use [clip](../../../tools/video-cut/README.md#shorts-reels-y-tiktok) for a
1080 × 1920 excerpt with burned captions. Give the start and end in seconds of
the original. Use `fit` to keep slides or code in view; use `crop` and choose
the horizontal position for a talking head. Open the preview and request
approval for that exact revision. For an editorial shortlist, see
[yt-mejoras](../../yt-mejoras/references/shorts.md).

## Review and render

For each proposed supporting shot, list its timecode, source, rights for the intended use and the narration it supports. Get the user's approval before using it. From [Matt Penny’s editing references](https://www.youtube.com/watch?v=zFlbP6Joh2k), keep the transcript-first proposal and shot rights check; review the picture around each join, not just the gap in words.

Give the user the private captioned preview and a numbered list with source times and what each cut removes. For example, they can say or type «Conservá el corte 3» or «Apruebo v1». Use `video-cut restore mi-toma 3` for a restore request against the last shown revision; if another revision exists, confirm which one to use. Show the new preview and list. The remaining cut numbers do not change.

Only the user approves the shown revision. After explicit approval by voice or text, use its exact identifier in both commands:

```sh
video-cut approve mi-toma v1
video-cut render mi-toma v1
```

Deliver the MP4, SRT and OTIO from that revision in the configured job directory. Approval permits rendering, not publication. OTIO is an interchange file, not a Kdenlive project; relink the source if needed. The synthetic Spanish test exercised transcription, cut proposals, restore, approval and export without changing the original. A real recording and OTIO import, relinking and playback in Kdenlive are untested. See the [Kdenlive manual](https://docs.kdenlive.org/) for manual editing.
