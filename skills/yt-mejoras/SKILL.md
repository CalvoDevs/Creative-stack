---
name: yt-mejoras
description: "Trigger: auditoría por fuente, picos de retención, prueba de miniaturas, ficha de entrega, huecos de contenido, Shorts, B-roll, reutilización de YouTube. Complementa las rutas de agent-youtube."
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "1.0"
---

# yt-mejoras

## Contrato de activación

Leé primero la skill base que indique [agent-youtube](https://github.com/CalvoDevs/agent-youtube). Usá esta solo para el complemento que corresponda; no reemplaza la ruta base.

## Reglas

- No publiques, subas, programes, apliques cambios, inicies sesión, gastes ni pidas claves. Conservá las aprobaciones de `agent-youtube`: una vista previa o un token no son una confirmación del usuario.
- Automatizá tareas de preparación y dejá la revisión editorial en manos del creador. El contenido repetitivo o producido en masa no es apto para monetizar según la [política de contenido inauténtico](https://support.google.com/youtube/answer/1311392?hl=en) (leída el 2026-12-29). Revisá qué aporta cada pieza antes de proponerla.

## Decisiones

- Sin datos o permisos, indicá qué falta. No completes métricas por inferencia ni cambies de proveedor.
- Solo prepará borradores para otros canales o formatos de texto si el usuario lo pide.

## Pasos

No necesita dependencias propias. Cargá este `SKILL.md` desde el clon o enlazá
la carpeta de la skill en tu asistente; para desactivarla, quitá solo ese
enlace.

Leé solo la ficha aplicable y sumá su resultado al entregable de la ruta base.

## Entrega

Devolvé evidencia, datos faltantes y el siguiente paso propuesto. Conservá el cierre y la aprobación de la ruta base.

## Referencias

- `yt-audit`: [embudo por fuente](references/embudo.md).
- `yt-retention`: [picos de retención](references/picos.md).
- `yt-package`: [prueba de miniaturas](references/miniaturas.md).
- `yt-seo`: [entrega y Trends](references/entrega-seo.md).
- `yt-viral` y `yt-plan`: [huecos y vigencia](references/plan.md).
- `yt-shorts`: [ventanas de transcripción](references/shorts.md).
- `yt-edit`, si se propone material de apoyo: [procedencia de B-roll](references/b-roll.md).
- Si se solicita: [reutilización en texto](references/reutilizacion.md).
