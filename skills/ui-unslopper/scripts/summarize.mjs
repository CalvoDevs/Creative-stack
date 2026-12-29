const limitBytes = 60_000;
const priority = [
  'input-without-label', 'icon-button-without-label', 'focus-indicator-candidate',
  'missing-landmark', 'heading-order', 'clipped-text', 'missing-active-marker',
  'small-target', 'component-contrast-candidate', 'numeric-cell-alignment',
  'numeric-cell-tabular-nums', 'numeric-cell-line-height', 'type-hierarchy-candidate',
  'nested-surfaces', 'off-scale-spacing',
];
const ordered = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const byFrequency = ([keyA, a], [keyB, b]) => b - a || ordered(keyA, keyB);
const trim = value => typeof value === 'string' && value.length > 120 ? `${value.slice(0, 119)}…` : value;
const compact = object => Object.fromEntries(Object.entries(object).map(([key, value]) => [key, trim(value)]));
const visual = new Set(['decorative', 'data-cell', 'inline-link', 'tab-stop-only']);
const impactRank = { critical: 0, serious: 1, moderate: 2, minor: 3 };

export function summarize(evidence) {
  const lists = [];
  // Keep the count even when an entire list has to be dropped from the byte budget.
  const sample = (items, max, tier, map = x => x) => {
    const list = { items: items.slice(0, max).map(map), omitted: Math.max(0, items.length - max) };
    lists.push({ list, tier });
    return list;
  };
  const summarizeAxe = rules => Object.assign(
    sample([...rules].sort((a, b) => (impactRank[a.impact] ?? 4) - (impactRank[b.impact] ?? 4) || ordered(a.id, b.id)), 12, 2,
      ({ id, impact, nodes }) => ({ id, impact, count: nodes.length, selectors: sample(nodes, 3, 4,
        ({ target }) => target.length === 1 && typeof target[0] === 'string' ? [trim(target[0])] : trim(JSON.stringify(target))),
      })),
    { byRule: Object.fromEntries(rules.map(({ id, nodes }) => [id, nodes.length])) },
  );
  const frequency = entries => sample(entries.sort(byFrequency), 8, 0, ([value, count]) => ({ value: trim(value), count }));
  const summary = { ...compact(Object.fromEntries(Object.entries(evidence).filter(([key]) => key !== 'views'))),
    detailFile: 'evidence.json',
    limits: [
      'Abridged strings end in …; use the raw evidence for full selectors and axe target paths. Omitted counts refer to collected records, not untested states.',
      'DOM metrics cover visible main-document elements within the scan cap. Shadow roots, cross-origin frames and untested interaction states are not comprehensively covered.',
      'Inspect candidate hit areas, spacing/inline exceptions and contrast of necessary cues by eye. Axe incomplete rules require manual review; this is not a WCAG conformance audit.',
    ],
    views: {},
  };
  for (const [name, view] of Object.entries(evidence.views)) {
    const { measurements: m, axe, keyboard } = view;
    const byRule = Object.fromEntries(priority.map(rule => [rule, { count: 0, groups: 0, omitted: 0 }]));
    const groups = new Map();
    for (const { rule, selector, pattern = selector, details } of m.flags) {
      // References are shown on the sample; normalize indexed paths in the grouping key.
      const values = Object.fromEntries(Object.entries(details).sort(([a], [b]) => ordered(a, b)).map(([key, value]) =>
        [key, ['parent', 'reference', 'currentLink'].includes(key) ? value?.replace(/:nth-of-type\(\d+\)/g, '') : value]));
      const key = JSON.stringify([rule, pattern, values]);
      const stats = byRule[rule] ??= { count: 0, groups: 0, omitted: 0 };
      stats.count++;
      if (!groups.has(key)) {
        stats.groups++;
        groups.set(key, { rule, pattern, values: details, selectors: [] });
      }
      groups.get(key).selectors.push(selector);
    }
    const rank = group => visual.has(group.values.context) ? priority.length : priority.indexOf(group.rule);
    const sorted = [...groups.values()].sort((a, b) => rank(a) - rank(b) || b.selectors.length - a.selectors.length);
    // Keep a representative for both controls and visual candidates before filling extra slots.
    const first = new Map();
    for (const group of sorted) {
      const kind = `${group.rule}:${visual.has(group.values.context)}`;
      if (!first.has(kind)) first.set(kind, group);
    }
    const selected = new Set(first.values());
    for (const group of sorted) {
      if (selected.size >= 20) break;
      selected.add(group);
    }
    const groupList = sorted.filter(group => selected.has(group)).map(({ rule, pattern, values, selectors }) => ({
      rule, pattern: trim(pattern), count: selectors.length,
      interpretation: visual.has(values.context) ? 'visual-candidate' :
        ['small-target', 'component-contrast-candidate'].includes(rule) || rule.endsWith('-candidate') ? 'candidate' : 'measured',
      values: compact(values), selectors: sample(selectors, 3, 3, trim),
    }));
    const flags = { count: m.flags.length, groups: groups.size, items: groupList, omitted: 0,
      byRule: Object.fromEntries(Object.entries(byRule).filter(([, stats]) => stats.count)) };
    const type = new Map();
    for (const { level, tag, size, weight, lineHeight } of m.hierarchy) {
      const key = JSON.stringify([level, tag, size, weight, lineHeight]);
      type.set(key, (type.get(key) ?? 0) + 1);
    }
    summary.views[name] = {
      resolvedUrl: trim(view.resolvedUrl), viewport: view.viewport, network: view.network, screenshots: view.screenshots,
      coverage: { domScanned: m.scanned, domTotal: m.totalElements, domUnscanned: m.totalElements - m.scanned,
        visibleMeasurements: m.elements.length, axNodesInDetail: view.axTree.length },
      axe: { version: axe.version, violations: summarizeAxe(axe.violations), incomplete: summarizeAxe(axe.incomplete) },
      flags,
      landmarks: sample(m.landmarks, 12, 1, compact), headings: sample(m.headings, 12, 1, compact),
      keyboard: { limit: keyboard.limit, stopped: keyboard.stopped, sampled: keyboard.steps.length,
        notComparable: keyboard.steps.filter(step => !step.comparable || step.frame).length,
        steps: sample(keyboard.steps, 8, 0, ({ selector, comparable, frame, changed, focusVisible, inViewport, obscured }) =>
          ({ selector: trim(selector), comparable, frame, changed, focusVisible, inViewport, obscured })) },
      palette: Object.fromEntries(Object.entries(m.palette).map(([key, counts]) => [key, frequency(Object.entries(counts))])),
      typography: sample([...type].sort(byFrequency), 8, 0, ([key, count]) => {
        const [level, tag, size, weight, lineHeight] = JSON.parse(key);
        return { level, tag, size, weight, lineHeight, count };
      }),
      spacing: { basePx: 4, values: frequency(Object.entries(m.spacingScale)) },
    };
    lists.push({ list: flags, tier: 5 });
  }
  const encode = () => {
    for (const { flags } of Object.values(summary.views)) {
      flags.omitted = flags.groups - flags.items.length;
      const shown = new Map();
      for (const group of flags.items) shown.set(group.rule, (shown.get(group.rule) ?? 0) + 1);
      for (const [rule, stats] of Object.entries(flags.byRule)) stats.omitted = stats.groups - (shown.get(rule) ?? 0);
    }
    return `${JSON.stringify(summary, null, 1)}\n`;
  };
  // Prefer to keep at least one entry in each list, then trim low-priority samples first.
  let json = encode();
  const orderedLists = lists.sort((a, b) => a.tier - b.tier);
  for (const floor of [1, 0]) {
    for (const { list } of orderedLists) {
      while (Buffer.byteLength(json) > limitBytes && list.items.length > floor) {
        list.items.pop();
        list.omitted++;
        json = encode();
      }
    }
  }
  return json;
}
