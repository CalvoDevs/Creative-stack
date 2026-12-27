<!-- markdownlint-configure-file {"MD013": {"code_blocks": false}} -->

# Ilustraciones del README

Las nueve ilustraciones se generaron con IA en Google Flow. Cada ficha
registra el identificador local del conector (no el del proyecto ni del
recurso en Google Flow), el nombre del JPEG original y el prompt en una sola
línea, tal como se envió. Los originales no se incluyen; la copia publicable
es un WebP de 1200 píxeles de ancho, sin metadatos ni retoques de contenido.
Para repetir la conversión con FFmpeg 7.1.6:

```sh
ffmpeg -nostdin -v error -i "$origen" -map_metadata -1 -frames:v 1 \
  -vf 'scale=1200:-2:flags=lanczos' -c:v libwebp -preset picture \
  -quality 83 -threads 2 -update 1 "$salida"
```

## Cómo funciona

- Trabajo local: `0b3c3a18-dc8f-4068-99e9-1d4ea4898548`
- Original: `flow-0b3c3a18-dc8f-4068-99e9-1d4ea4898548.jpg`
- Salida: [`como-funciona.webp`](como-funciona.webp)

```text
Pop art comic illustration, wide 16:9. A frog switchboard operator with headphones plugs a cable into one of five big sockets while a red stop hand sign on a post blocks the last track. Bold ink, halftone, slight fisheye. Color palette of bright yellow, fuchsia, cyan, black and off-white. Not realistic. No text, no letters, no numbers, no logos, no watermark.
```

## Casos de uso

- Trabajo local: `c935093a-8fe9-4b60-985d-70654f6b5da4`
- Original: `flow-c935093a-8fe9-4b60-985d-70654f6b5da4.jpg`
- Salida: [`casos-de-uso.webp`](casos-de-uso.webp)

```text
Torn paper collage illustration, wide 16:9. A chess knight wearing sunglasses crosses a street made of five tiles, each with its own scene: a film clapper, a clay vase, a blank window, a paint tube and a cutting table. High angle, visible glue and paper edges. Color palette of bright yellow, fuchsia, cyan, black and off-white. Not realistic. No text, no letters, no numbers, no logos, no watermark.
```

## Cómo usarlo

- Trabajo local: `b361149b-7ed2-459e-93ab-ce1b3919cd9d`
- Original: `flow-b361149b-7ed2-459e-93ab-ce1b3919cd9d.jpg`
- Salida: [`como-usarlo.webp`](como-usarlo.webp)

```text
Silkscreen illustration, wide 16:9. A toucan director in a beret points a megaphone at a team of small paint tubes with legs that line up to climb a ladder toward a blank canvas. Low angle, misregistered ink. Color palette of bright yellow, fuchsia, cyan, black and off-white. Not realistic. No text, no letters, no numbers, no logos, no watermark.
```

## Por qué usarlo

- Trabajo local: `acd08429-8f78-4685-86b2-be33e2895792`
- Original: `flow-acd08429-8f78-4685-86b2-be33e2895792.jpg`
- Salida: [`por-que-usarlo.webp`](por-que-usarlo.webp)

```text
Paper cut-out illustration, wide 16:9. A lizard chooses a single tool from a wall of hanging paper tools while a second lizard in the background is buried under a mountain of all of them. Split composition, layered shadows. Color palette of bright yellow, fuchsia, cyan, black and off-white. Not realistic. No text, no letters, no numbers, no logos, no watermark.
```

## Ventajas

- Trabajo local: `966997eb-7a2a-46cc-93d4-771a572defc0`
- Original: `flow-966997eb-7a2a-46cc-93d4-771a572defc0.jpg`
- Salida: [`ventajas.webp`](ventajas.webp)

```text
Sticker collage illustration, wide 16:9. A flamingo acrobat balances on one leg on a stack of light blank cards while a heavy closed safe sits on the floor behind it. Bright flat background, thick white borders. Color palette of bright yellow, fuchsia, cyan, black and off-white. Not realistic. No text, no letters, no numbers, no logos, no watermark.
```

## Requisitos

- Trabajo local: `0e53a4a8-494c-48c2-8cc5-f632691d802a`
- Original: `flow-0e53a4a8-494c-48c2-8cc5-f632691d802a.jpg`
- Salida: [`requisitos.webp`](requisitos.webp)

```text
Pop art still life illustration, wide 16:9. A crocodile chef checks ingredients on a kitchen counter with a blank checklist: a reel of film, a gear, a jar of cables and a ceramic cube. Close three-quarter view, halftone steam. Color palette of bright yellow, fuchsia, cyan, black and off-white. Not realistic. No text, no letters, no numbers, no logos, no watermark.
```

## Instalación

- Trabajo local: `44d0cf23-8faf-4484-8d88-84efabb58f7b`
- Original: `flow-44d0cf23-8faf-4484-8d88-84efabb58f7b.jpg`
- Salida: [`instalacion.webp`](instalacion.webp)

```text
Punk zine illustration, wide 16:9. A rat mechanic with a pierced ear slides one glowing drawer into a tall cabinet with many empty slots. Xerox texture, bold ink, dynamic perspective. Color palette of bright yellow, fuchsia, cyan, black and off-white. Not realistic. No text, no letters, no numbers, no logos, no watermark.
```

## Qué incluye

- Trabajo local: `0af1698b-396e-4bc2-9a33-bde01aad2355`
- Original: `flow-0af1698b-396e-4bc2-9a33-bde01aad2355.jpg`
- Salida: [`que-incluye.webp`](que-incluye.webp)

```text
Cutaway screenprint illustration, wide 16:9. A cross-section of a four-floor building with a tiny animal at work in each room: a mouse projectionist, a bear sculptor, a fox painter and an owl at a blank window. Flat colors, thick ink. Color palette of bright yellow, fuchsia, cyan, black and off-white. Not realistic. No text, no letters, no numbers, no logos, no watermark.
```

## Agradecimientos

- Trabajo local: `620d4eb4-c241-4fd4-a8a1-ec2d12cb1784`
- Original: `flow-620d4eb4-c241-4fd4-a8a1-ec2d12cb1784.jpg`
- Salida: [`agradecimientos.webp`](agradecimientos.webp)

```text
Festival poster illustration, wide 16:9. A crowd of colorful hands lifts a joyful pelican over a concert stage, streamers and torn paper confetti everywhere. View from behind the crowd. Color palette of bright yellow, fuchsia, cyan, black and off-white. Not realistic. No text, no letters, no numbers, no logos, no watermark.
```
