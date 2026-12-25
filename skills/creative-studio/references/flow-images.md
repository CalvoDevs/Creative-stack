# Flow images and shot vocabulary

Use the image-only [Flow connector](../../../tools/flow-images) when available. Otherwise give the user a prompt they can paste into Flow. Default to one image against a neutral background. Set the aspect ratio in the Flow project; the connector does not take an aspect-ratio argument.

1. Read the connector's setup and account-risk notes. Get explicit authorization for the account and the automated submission. Open the dedicated Chrome window with `npm run login` only for this task, open the configured project manually, and let the user sign in if needed; the MCP does not open or navigate Chrome. Do not reuse a personal browser profile or send confidential material. Start with `flow_status` to check the project and output location; `flow_generate` checks the displayed quote of 0 credits before submitting.
2. Call `flow_generate` once, under supervision. Stop on sign-in, CAPTCHA, quota, a different project, a nonzero quote or a page notice. Do not bypass protections or retry automatically. After submission, call `flow_wait` with the returned identifier; if pending, only check that same job again.
3. If a job is uncertain, inspect the authorized project before using `flow_wait` with `resolve: true` on the same identifier. If the image exists but saving failed, retrieve that original through the authorized window. Do not generate again to replace a failed download. A deliberate second image using the same prompt requires approval and `new_image: true`.
4. Return the saved image. Close only the dedicated Flow window after the work and any recovery, since local processes can access its debugging port while it is open.

The connector generated and saved the four [repository images](../../../assets/README.md) in uninterrupted runs. Zero credits does not mean unlimited. For current limits and supported settings, see [Google's image guide](https://support.google.com/flow/answer/16729550?hl=en). This connector is a narrower adaptation of [GTAI-1/flow-mcp](https://github.com/GTAI-1/flow-mcp), centered on supervised image generation and saving. Browser automation can put the account at risk; read [Google’s terms](https://policies.google.com/terms) before opting in.

## Describe movement and style in plain language

Credit to @melisaescobarta for inspiring the movement/style distinction. The examples below are original descriptions. They are not commands. Google's [video prompting guide](https://support.google.com/flow/answer/16353334?hl=en) describes shots in ordinary language. The bundled connector makes still images only; describe a visible instant for a still and timed changes for a storyboard.

| Use | Example |
| --- | --- |
| Put motion in a still | A potter's thumb presses into a wet clay bowl. The rim bends at the point of contact, with the wheel's outer edge slightly blurred and the hand in focus. Overcast window light, earthy clay against a pale gray wall. |
| Separate subject and camera motion | A model train rolls toward a signal. The camera travels parallel to the track at half the train's speed, then stops when the signal turns red. Keep the horizon level. Use the flat colors and ink edges of a printed timetable. |
| Describe a change without moving the camera | In a locked overhead shot, a translucent ruler slides onto graph paper and settles against the edge of a folded map. Light comes from the left so its shadow shows the tiny gap before contact. |
| Specify a material instead of an adjective | Frame a glass float against off-white paper. Use a large soft light from above, a black strip reflected along one edge and a mint cast only in the thicker glass. Leave the top third empty for a title. |
