// Serialized into Chrome's isolated world; this function must not close over Node values.
export function probe(minTarget) {
  const patterns = new Map();
  const flag = (rule, selector, details = {}) => flags.push({ rule, selector, details, pattern: patterns.get(selector) });
  const flags = [], elements = [], headings = [], landmarks = [], navigation = [];
  const spacingScale = {};
  const componentPattern = e => {
    const parts = [];
    for (let p = e; p && parts.length < 5; p = p.parentElement) {
      const role = p.getAttribute('role');
      parts.unshift(p.localName + (role ? `[role=${role}]` : ''));
    }
    return parts.join(' > ');
  };
  const palette = { borderRadius: {}, border: {}, backgroundColor: {}, boxShadow: {} };
  const spacing = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'rowGap', 'columnGap'];
  const styles = [...spacing, 'display', 'position', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'fontVariantNumeric', 'color',
    'backgroundColor', 'backgroundImage', 'borderRadius', 'borderTop', 'borderRight', 'borderBottom', 'borderLeft', 'boxShadow',
    'textAlign', 'direction', 'whiteSpace', 'textOverflow', 'overflowX', 'overflowY'];
  const focusStyles = ['outlineColor', 'outlineStyle', 'outlineWidth', 'outlineOffset', 'boxShadow', 'backgroundColor', 'color',
    'borderTop', 'borderRight', 'borderBottom', 'borderLeft', 'textDecorationLine', 'textDecorationColor', 'fontWeight', 'opacity'];
  const controls = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="link"], [role="tab"], [role="checkbox"], [role="radio"], [role="switch"], [role="menuitem"], [tabindex]';
  const selectorFor = e => {
    if (e.id) return `#${CSS.escape(e.id)}`;
    const tag = e.localName;
    const parent = e.parentElement;
    if (!parent || (parent === document.body && [...parent.children].filter(s => s.localName === tag).length === 1)) return tag;
    const peers = [...parent.children].filter(s => s.localName === tag);
    return `${selectorFor(parent)} > ${tag}${peers.length === 1 ? '' : `:nth-of-type(${peers.indexOf(e) + 1})`}`;
  };
  const from = (css, props) => Object.fromEntries(props.map(p => [p, css[p]]));
  const box = rect => Object.fromEntries(['x', 'y', 'width', 'height'].map(key => [key, Math.round(rect[key] * 100) / 100]));
  const visible = (css, rect) => rect.width > 0 && rect.height > 0 && css.visibility === 'visible' && css.opacity !== '0';
  const visuallyHidden = (css, rect) => rect.width <= 1 && rect.height <= 1 &&
    (css.clipPath !== 'none' || css.clip !== 'auto' || ['hidden', 'clip'].includes(css.overflowX));
  const labelText = e => (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim();
  const ariaLabel = e => e.getAttribute('aria-label')?.trim() || e.getAttribute('aria-labelledby')?.trim().split(/\s+/).some(id => {
    const label = document.getElementById(id);
    return label && labelText(label);
  });
  const hierarchy = [];
  const navCandidates = [];
  const focusBefore = new WeakMap();
  const limit = 3500;
  const entries = document.querySelectorAll('body *');
  const hasDecoratedSurface = (css) => css.boxShadow !== 'none' || (css.borderTopWidth !== '0px' && css.borderTopStyle !== 'none') ||
    (/^rgba?\(/.test(css.backgroundColor) && !css.backgroundColor.endsWith(', 0)'));
  const surfaceElement = e => e.matches('div, section, article, aside, fieldset, main, header, footer, nav, [role="region"]');
  const number = /^[+−\-]?(?:[$€£¥]|[A-Z]{3}\s)?\s*\d(?:[\d.,'\s]*\d)?\s*(?:%|[$€£¥]|[A-Z]{3})?$/u;
  const transparent = 'rgba(0, 0, 0, 0)';
  const rgb = v => {
    const match = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(v);
    return match?.slice(1).map(Number);
  };
  const contrast = (a, b) => {
    const luminance = colors => colors.map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
      .reduce((acc, v, i) => acc + v * [.2126, .7152, .0722][i], 0);
    const [x, y] = [luminance(a), luminance(b)].sort((p, q) => p - q);
    return (y + .05) / (x + .05);
  };
  function backdrop(e) {
    for (let p = e; p; p = p.parentElement) {
      const css = getComputedStyle(p);
      if (css.backgroundImage !== 'none' || css.opacity !== '1') return;
      if (css.backgroundColor !== transparent) return rgb(css.backgroundColor);
    }
  }
  function focusStyle(e) {
    const css = getComputedStyle(e);
    const result = from(css, focusStyles);
    // Outline color tracks text even when the outline cannot paint.
    if (css.outlineStyle === 'none' || css.outlineWidth === '0px') {
      delete result.outlineColor;
      delete result.outlineOffset;
    }
    result.pseudo = ['::before', '::after'].map(pseudo => {
      const style = getComputedStyle(e, pseudo);
      return style.content === 'none' ? null : from(style, focusStyles);
    });
    return JSON.stringify(result);
  }
  const focusable = controls + ', iframe, [contenteditable]';
  const seenLandmarks = new Set();
  for (const e of Array.from(entries).slice(0, limit)) {
    const css = getComputedStyle(e);
    const rect = e.getBoundingClientRect();
    if (!visible(css, rect)) continue;
    if (e.matches(focusable)) {
      focusBefore.set(e, { self: focusStyle(e), parent: e.parentElement && focusStyle(e.parentElement) });
    }
    if (visuallyHidden(css, rect)) continue;
    const selector = selectorFor(e);
    const tag = e.localName;
    const role = e.getAttribute('role');
    const style = from(css, styles);
    elements.push({ selector, tag, role, rect: box(rect), style });
    patterns.set(selector, componentPattern(e));
    const offScale = {};
    for (const p of spacing) {
      const value = parseFloat(style[p]);
      if (!style[p].endsWith('px') || !Number.isFinite(value) || !value) continue;
      if ((p === 'marginLeft' || p === 'marginRight') && e.computedStyleMap?.().get(p === 'marginLeft' ? 'margin-left' : 'margin-right')?.value === 'auto') continue;
      const onScale = Math.abs(value - Math.round(value / 4) * 4) <= .05;
      spacingScale[style[p]] = (spacingScale[style[p]] ?? 0) + 1;
      if (!onScale) offScale[p] = style[p];
    }
    if (Object.keys(offScale).length) flag('off-scale-spacing', selector, offScale);
    for (const [key, value] of Object.entries({ borderRadius: style.borderRadius, border: style.borderTop, backgroundColor: style.backgroundColor, boxShadow: style.boxShadow })) {
      if (value && value !== 'none' && value !== transparent && !/^0px(?:\s|$)/.test(value)) palette[key][value] = (palette[key][value] ?? 0) + 1;
    }
    if (surfaceElement(e) && hasDecoratedSurface(css) && rect.width >= 48 && rect.height >= 24) {
      for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
        if (surfaceElement(p) && hasDecoratedSurface(getComputedStyle(p))) {
          flag('nested-surfaces', selector, { parent: selectorFor(p) });
          break;
        }
      }
    }

    const nativeLevel = /^h([1-6])$/.exec(tag);
    const level = role === 'heading' ? Number(e.getAttribute('aria-level')) || 2 : nativeLevel && Number(nativeLevel[1]);
    if (level) {
      const last = headings.at(-1)?.level ?? 0;
      if (level > last + 1) flag('heading-order', selector, { from: last, to: level });
      headings.push({ selector, level, text: labelText(e).slice(0, 200) });
    }
    if (level || ['label', 'th', 'td', 'p', 'output', 'strong', 'small'].includes(tag) || e.matches('[data-kpi], [class*="kpi" i]')) {
      hierarchy.push({ selector, level: level || null, tag, size: style.fontSize, weight: style.fontWeight, lineHeight: style.lineHeight });
    }
    const landmark = { header: 'banner', nav: 'navigation', main: 'main', footer: 'contentinfo', aside: 'complementary' }[tag];
    const landmarkRole = ['banner', 'navigation', 'main', 'contentinfo', 'complementary', 'region', 'search'].includes(role) ? role :
      (['header', 'footer'].includes(tag) && e.parentElement.closest('article, aside, main, nav, section') ? null : landmark);
    if (landmarkRole) { landmarks.push({ selector, role: landmarkRole, label: e.getAttribute('aria-label') }); seenLandmarks.add(landmarkRole); }

    const isNav = e.matches('nav, [role="navigation"], [role="tablist"]');
    if (isNav) navCandidates.push([e, selector]);
    const control = e.matches(controls);
    if (control && !e.matches(':disabled, [aria-disabled="true"]') && !e.closest('[inert]') && css.pointerEvents !== 'none') {
      // Tab stops, data cells and inline links are not necessarily standalone pointer targets.
      const context = e.matches('[aria-hidden="true"], [role="presentation"], [role="none"]') ? 'decorative' :
        e.matches('td, th, [role="cell"], [role="gridcell"], [role="rowheader"], [role="columnheader"]') ? 'data-cell' :
        e.matches('a[href]') && css.display === 'inline' ? 'inline-link' :
        e.matches('[tabindex]') && !e.matches(controls.replace(', [tabindex]', '')) ? 'tab-stop-only' : 'control';
      if (rect.width < minTarget || rect.height < minTarget) flag('small-target', selector, { width: box(rect).width, height: box(rect).height, minimum: minTarget, context });
      const outer = backdrop(e.parentElement);
      const border = css.borderTopStyle !== 'none' && parseFloat(css.borderTopWidth) > 0 ? rgb(css.borderTopColor) : undefined;
      const fill = css.backgroundImage === 'none' && css.opacity === '1' ? rgb(css.backgroundColor) : undefined;
      const ratios = outer ? [border, fill].filter(Boolean).map(color => contrast(color, outer)) : [];
      if ((border || ratios.some(ratio => ratio > 1.01)) && ratios.length && Math.max(...ratios) < 3) flag('component-contrast-candidate', selector, { maxBoundaryRatio: +Math.max(...ratios).toFixed(2), minimum: 3, context });
    }
    if (e.matches('input:not([type="hidden"], [type="submit"], [type="button"], [type="reset"], [type="image"]), textarea, select') &&
      !ariaLabel(e) && !Array.from(e.labels || []).some(label => labelText(label) || ariaLabel(label))) {
      flag('input-without-label', selector);
    }
    if (e.matches('button, [role="button"], a[href]') && !ariaLabel(e)) {
      const text = labelText(e);
      const icon = e.querySelector('svg, img, [aria-hidden="true"]') || /^[^\p{L}\p{N}]+$/u.test(text);
      const visibleText = !icon ? text : [...e.childNodes].filter(node => node.nodeType === 3 || !node.matches('svg, img, [aria-hidden="true"]'))
        .map(node => node.textContent).join('').trim();
      const imageAlt = [...e.querySelectorAll('img[alt]')].some(img => img.alt.trim() && !img.closest('[aria-hidden="true"]'));
      if (icon && !/[\p{L}\p{N}]/u.test(visibleText) && !imageAlt) flag('icon-button-without-label', selector);
    }
    const ownText = Array.from(e.childNodes).some(node => node.nodeType === 3 && node.textContent.trim());
    if ((ownText || css.textOverflow === 'ellipsis' || css.webkitLineClamp !== 'none') && !e.matches('input, select, textarea')) {
      const x = e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1 && ['hidden', 'clip', 'visible'].includes(css.overflowX);
      const y = e.clientHeight > 0 && e.scrollHeight > e.clientHeight + 1 && ['hidden', 'clip'].includes(css.overflowY);
      if (x || y) flag('clipped-text', selector, { x, y, overflowX: css.overflowX, overflowY: css.overflowY, textOverflow: css.textOverflow });
    }
    if (e.matches('td, [role="cell"], [role="gridcell"]') && number.test(labelText(e))) {
      if (css.textAlign !== 'right' && !(css.textAlign === 'end' && css.direction === 'ltr') && !(css.textAlign === 'start' && css.direction === 'rtl')) {
        flag('numeric-cell-alignment', selector, { textAlign: css.textAlign });
      }
      if (!css.fontVariantNumeric.includes('tabular-nums')) flag('numeric-cell-tabular-nums', selector, { value: css.fontVariantNumeric });
      const ratio = parseFloat(css.lineHeight) / parseFloat(css.fontSize);
      if (Number.isFinite(ratio) && ratio < 1.25) flag('numeric-cell-line-height', selector, { lineHeight: css.lineHeight, ratio: +ratio.toFixed(2) });
    }
  }
  for (const role of ['banner', 'navigation', 'main']) {
    if (!seenLandmarks.has(role)) flag('missing-landmark', 'html', { role });
  }
  if (!headings.some(h => h.level === 1)) flag('heading-order', 'html', { missing: 'h1' });
  for (const title of hierarchy.filter(e => e.level)) {
    const stronger = hierarchy.find(e => e.level === title.level - 1);
    if (stronger && parseFloat(title.size) >= parseFloat(stronger.size) && Number(title.weight) >= Number(stronger.weight)) {
      flag('type-hierarchy-candidate', title.selector, { reference: stronger.selector, size: title.size, weight: title.weight });
    }
    const prior = headings[headings.findIndex(h => h.selector === title.selector) - 1];
    const preceding = prior && hierarchy.find(e => e.selector === prior.selector);
    if (!stronger && preceding && preceding.level < title.level && preceding.size === title.size && preceding.weight === title.weight) {
      flag('type-hierarchy-candidate', title.selector, { reference: preceding.selector, size: title.size, weight: title.weight });
    }
  }
  for (const [e, selector] of navCandidates) {
    const links = Array.from(e.querySelectorAll('a[href], [role="tab"]')).filter(link => visible(getComputedStyle(link), link.getBoundingClientRect()));
    const tabs = e.matches('[role="tablist"]');
    const here = links.filter(link => link.matches('a[href]') && link.origin === location.origin && link.pathname === location.pathname &&
      link.search === location.search && link.hash === location.hash);
    const active = links.filter(link => link.matches('[aria-current]:not([aria-current="false"], [aria-current=""]), [aria-selected="true"]'));
    navigation.push({ selector, tabs, targets: links.length, exactUrlMatches: here.map(selectorFor), activeMarkers: active.map(selectorFor) });
    if ((tabs || here.length) && !active.length) flag('missing-active-marker', selector, { tabs, currentLink: here[0] && selectorFor(here[0]) });
  }

  globalThis.__uiUnslopperFocus = () => {
    const active = document.activeElement;
    if (!active || active === document.body || active === document.documentElement) return null;
    let e = active;
    while (e.shadowRoot?.activeElement) e = e.shadowRoot.activeElement;
    const before = focusBefore.get(e);
    const r = e.getBoundingClientRect();
    const x = Math.max(0, r.left), y = Math.max(0, r.top);
    const right = Math.min(innerWidth, r.right), bottom = Math.min(innerHeight, r.bottom);
    const inViewport = right > x && bottom > y;
    const at = inViewport ? document.elementFromPoint((x + right) / 2, (y + bottom) / 2) : null;
    return { selector: selectorFor(active), pattern: componentPattern(active), rect: box(r), comparable: !!before, frame: active.matches('iframe'),
      focusVisible: e.matches(':focus-visible'), inViewport, obscured: !!at && at !== active && !active.contains(at),
      changed: !!before && (before.self !== focusStyle(e) || before.parent !== (e.parentElement && focusStyle(e.parentElement))) };
  };
  return { minTarget, elements, scanned: Math.min(entries.length, limit), totalElements: entries.length, truncated: entries.length > limit,
    palette, spacingScale, hierarchy, headings, landmarks, navigation, flags };
}
