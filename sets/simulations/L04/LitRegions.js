/**
 * LitRegions - the sets bundle's L04-L05 say-and-show parts, on top of kit SimVenn.
 *   litRegionsSvg(V, masks, o)   draw over vennSvg: every other region dims to about 35 %, a lit region takes a
 *                                stronger tint of its own ring tone and a thicker outline. No glow, no gold flood.
 *   counts stay on the overlay, so numbers and labels stay readable.
 *   SAY_CSS                      the big worked line under a figure and the small in-scene control rows.
 *   lineHtml(parts)              a worked line: strings, or { t, ring } terms in the tone of ring 1..3.
 * Colours are tokens only. ASCII only.
 */
import { fill, stroke } from 'simulations/base/kit/SimSvg.js';
import { regionColor } from 'simulations/base/kit/SimVenn.js';
import { esc } from 'simulations/base/SimUi.js';

const SURF = 'var(--sim-bg-surface)';
export const RING_INK = { 1: 'var(--sim-series-1-ink)', 2: 'var(--sim-series-4-ink)', 3: 'var(--sim-series-3-ink)' };

/** Dim everything but `masks`, then light `masks`. Empty: nothing drawn. o: { tones, keep (masks left alone) } */
export function litRegionsSvg(V, masks, o = {}) {
  const lit = new Set(masks);
  if (!lit.size) return '';
  let svg = '';
  for (const reg of V.regions()) {
    if (lit.has(reg.mask)) continue;
    svg += `<path d="${reg.path}" ${fill(SURF, 'fill-rule:evenodd;opacity:0.65')}/>`;
  }
  for (const reg of V.regions()) {
    if (!lit.has(reg.mask)) continue;
    const rc = regionColor(V, o, reg.mask), c = rc ?? 'var(--sim-stroke)';
    svg += `<path d="${reg.path}" ${fill(`color-mix(in oklab, ${c} ${rc ? 46 : 20}%, ${SURF})`, 'fill-rule:evenodd')}/>`;
    svg += `<path d="${reg.path}" ${stroke(c, 6, 'fill-rule:evenodd')}/>`;
  }
  return svg;
}

/** Mark the chosen option of a flow choice row (kit setFlowChoice needs CSS.escape, absent in the check harness). */
export function setChoice(root, action, value) {
  for (const b of root?.querySelectorAll?.('.sflow-choice__opt') ?? []) {
    if (b.dataset?.sflowAction !== action) continue;
    const on = b.dataset.sflowValue === String(value);
    b.setAttribute('aria-checked', String(on));
    b.tabIndex = on ? 0 : -1;
  }
}

export function lineHtml(parts) {
  return parts.map((p) => (typeof p === 'string' ? esc(p) : `<b style="color:${RING_INK[p.ring] ?? 'inherit'}">${esc(p.t)}</b>`)).join('');
}

export const SAY_CSS = `
.say-line { font-family: var(--sim-font-display, var(--sim-font)), 'Sim Math', var(--sim-font); font-weight: 600; font-size: var(--sim-text-2xl);
  line-height: 1.2; min-height: 1.3em; text-align: center; color: var(--sim-label); margin: var(--sim-space-1) 0 0; }
.say-line b { font-weight: 600; }
.say-line small { display: block; font-size: var(--sim-text-lg); }
.say-line[data-tone="bad"] { color: var(--sim-error); }
.say-line[data-tone="good"] { color: var(--sim-good); }
.say-ctl { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--sim-space-2); margin-top: var(--sim-space-1); }
.say-ctl[hidden] { display: none; }
.say-ctl[data-off="1"] { visibility: hidden; }
.say-slider { display: flex; align-items: center; gap: var(--sim-space-2); width: 100%; font: 700 var(--sim-text-md)/1.2 var(--sim-font); color: var(--sim-label); }
.say-slider input { flex: 1 1 auto; min-width: 0; height: 44px; accent-color: var(--primary-color, var(--sim-accent)); margin: 0; }
.say-slider output { min-width: 3.4em; font-family: var(--sim-font-display, var(--sim-font)); font-size: var(--sim-text-lg); text-align: right; }
.say-tl[hidden] { display: none; }
/* Landscape: figure left, reading and controls right, so the whole scene fits the side panel at 1280 x 720. */
.svs.say-side:not(.sim-dom-root--portrait) { display: grid; grid-template-columns: minmax(0, 1fr) 208px; grid-auto-rows: min-content; column-gap: var(--sim-space-3); align-content: start; }
.svs.say-side:not(.sim-dom-root--portrait) > .svs-head { grid-column: 1 / -1; }
.svs.say-side:not(.sim-dom-root--portrait) > .svs-host { grid-column: 1; grid-row: 2 / span 6; }
.svs.say-side:not(.sim-dom-root--portrait) > .say-line, .svs.say-side:not(.sim-dom-root--portrait) > .say-ctl, .svs.say-side:not(.sim-dom-root--portrait) > .say-tl { grid-column: 2; }
.svs.say-side:not(.sim-dom-root--portrait) > .say-line { font-size: var(--sim-text-xl); margin-top: var(--sim-space-3); }
.svs.say-side:not(.sim-dom-root--portrait) > .say-line small { font-size: var(--sim-text-md); }
.svs.say-side:not(.sim-dom-root--portrait) .sflow-choice { grid-auto-flow: row; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); border-radius: var(--sim-radius-lg); }
.svs.say-side:not(.sim-dom-root--portrait) .say-ctl { margin-top: var(--sim-space-2); }
.svs.say-side:not(.sim-dom-root--portrait) .sflow-choice__opt { white-space: normal; line-height: 1.15; }
.say-ctl[data-portrait="1"] .sflow-choice--2 { grid-auto-flow: row; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); border-radius: var(--sim-radius-lg); }
`;
