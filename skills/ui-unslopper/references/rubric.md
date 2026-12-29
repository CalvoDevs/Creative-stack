# UI Unslopper audit rubric

Audit the requested URL in the captured theme and viewports. Lead with the user's `--focus`, but cover all three layers. Cite a selector or precise screenshot location, the viewport, the observation, the user impact, and a CSS, Tailwind or HTML fix. Group repeated instances under one issue. Report what you verified, not every candidate flag.

| Layer | Check and corroborate |
| --- | --- |
| Technical / A11y | Read axe WCAG 2.1 A/AA violations and `incomplete` separately. Verify 4.5:1 normal text and 3:1 large text (≥24px regular or ≥18.67px bold) and meaningful component boundaries, icons and states. A solid-fill boundary ratio below 3:1 is a candidate. Confirm the boundary, icon, state, or graphic is necessary to identify the control or understand the content. Do not require 3:1 for a decorative surface or a redundant data-cell fill. Check `header`, `nav`, `main`, heading order, label associations and accessible names for icon buttons. Read the AX tree and real Tab steps; compare focus order and visibility against the layout. A style change is not proof of visible focus. |
| Visual / UI | Open initial and full PNGs at both widths. Check balance, grid edges and alignment, spacing on a 4/8px scale, relative type sizes and weight for titles, subtitles, labels and KPIs, and scan dense tables/KPIs. Check right-aligned numbers, `tabular-nums`, and room between lines. Use the border/radius/background/shadow palette and nested-surface candidates to judge component consistency and dark-mode clutter. Do not flag automatic centering margins, deliberate optical offsets, or intentional truncation that preserves access to the full text. |
| Usability / UX | Identify the primary CTA and judge whether its label and location make the next step clear. Check navigation (including sidebars), current menu/tab state, and skimmability. Active-state ARIA markers do not establish a visible active state, and missing markers do not prove there is no visual cue. Use 44×44px mobile and 36×36px desktop as audit targets, not WCAG failure thresholds. Verify the actual pointer hit area and neighboring targets; inline links and spacing exceptions need context. An undersized tab stop or decorative/data cell is a visual candidate, not proof of a touch target failure. Verify clipped/overflowing text and whether it blocks reading. |

Use `Crítico` for a blocked essential task, `Alto` for a serious barrier or repeated failure, `Medio` for localized friction, and `Pulido` for visual refinement. Sort by this priority. Score each evaluated layer independently from `0/10` to `10/10` and give a short rationale in Markdown: 0–3 task blockers or pervasive barriers, 4–6 costly friction, 7–8 mostly usable with localized issues, 9–10 no material issue observed in the sampled scope. Without vision set `visual_ui` to `No evaluado` (Spanish) or `Not evaluated`; score UX only against the part supported by the evidence and state what was unverified. Scores are audit judgments, not percentages or conformance claims.

## Output

Use this exact JSON shape. Translate prose, not keys, IDs, categories (`Visual`, `UX`, `A11y`) or severities. Use unique `UI-001`-style IDs in priority order. Keep any evidence references in the existing prose fields. In `report.md`, put issues under **Measured** or **Judged by eye** (cite both sources when they agree), then list **Not verified**, with reasons. Link the evidence and screenshots; record theme, viewports, and any capture/scan/network/keyboard limits. Keep unconfirmed candidates out of `issues`.

```json
{
  "url": "https://ejemplo.com",
  "summary_score": { "visual_ui": "6/10", "usability": "7/10", "accessibility": "5/10" },
  "issues": [
    {
      "id": "UI-001",
      "category": "A11y",
      "severity": "Alto",
      "element": "#refresh",
      "problem": "El botón de icono no tiene nombre accesible.",
      "impact": "El lector de pantalla no anuncia qué hace el botón.",
      "fix_recommendation": "Da al botón un nombre que indique qué actualiza.",
      "suggested_code": "<button id=\"refresh\" aria-label=\"Actualizar resultados\">…</button>"
    }
  ]
}
```

## Evidence and limits

Start with `summary.json`. Per-rule counts cover collected flags; groups combine matching element structure and measured values. `omitted` counts entries not displayed in a list, including repeated selector samples. For a particular issue, query the raw record, for example `jq --arg sel '#refresh' '.views.mobile.measurements.elements[] | select(.selector == $sel)' evidence.json`. Do not load the entire raw file.

The collector captures one initial state per viewport and theme. A bounded network wait may end with pending requests. Large pages can exceed screenshot or DOM caps; tabs, scroll-triggered content, styles based on JavaScript, shadow roots, cross-origin frames, contrast over complex backgrounds and custom focus styling may lack coverage. Tab samples are bounded, do not activate controls, and cannot stand in for a screen-reader walkthrough. Live pages and third-party scripts may still make requests on load; this is not a network sandbox. Audit only authorized URLs, never credential-bearing URLs, and keep potentially sensitive evidence local.
