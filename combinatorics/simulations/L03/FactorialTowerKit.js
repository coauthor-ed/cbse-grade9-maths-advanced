// FactorialTowerKit.js - shared kit for the L03 factorial-tower scenes (SVG data scenes).
// Pure data + markup helpers: no scene state lives here. A !-block like '5!' stands
// for the product of every number from k down to 1.
import { tone, cushionRect } from 'simulations/base/kit/SimSvg.js';
import { fmtNum } from 'simulations/base/kit/SimText.js';

export const BLOCK_W = 76;
export const BLOCK_H = 32;
export const BLOCK_GAP = 4;

// Value of one term: 6 -> 6, '5!' -> 120.
export function factValue(t) {
  if (typeof t === 'number') return t;
  const k = Math.max(1, parseInt(t, 10) || 1);
  let r = 1;
  for (let i = 2; i <= k; i++) r *= i;
  return r;
}

// Product of a term list: [6, '5!'] -> 720.
export function termsValue(terms) {
  return terms.reduce((a, t) => a * factValue(t), 1);
}

// Display form of one term: 6 -> '6', '5!' -> '5!'.
export function fmtTerm(t) {
  return typeof t === 'number' ? String(t) : t;
}

// A short, stable id for a block label ('(n - 2)!' -> 'n-2-'), used in data-region.
export function slug(label) {
  return String(label).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'x';
}

// Numbered tail k..1 becomes one block labelled 'k!'. k falsy returns a copy.
// collapseTo([6, 5, 4, 3, 2, 1], 5) -> [6, '5!'];  collapseTo(FULL, 4) -> [6, 5, '4!'].
export function collapseTo(terms, k) {
  if (!k) return terms.slice();
  const out = terms.filter((t) => typeof t === 'number' && t > k);
  out.push(k + '!');
  return out;
}

// One product-line string. productLine([6, 5, '4!']) -> '6 x 5 x 4!' (real times sign).
// productLine([6, 24], { join: ' + ', equals: 30 }) -> '6 + 24 = 30'.
// equals may be a number (Indian-grouped) or a placeholder string like '?'.
export function productLine(terms, o = {}) {
  let s = terms.map(fmtTerm).join(o.join || ' \u00d7 ');
  if (o.equals !== undefined) s += ' = ' + (typeof o.equals === 'number' ? fmtNum(o.equals) : o.equals);
  return s;
}

// One tower as SVG, biggest factor first (top-down). factors: numbers and/or 'k!' strings,
// or a symbol { label, fact } for a block whose text is not a number (e.g. 'n', '(n-2)!').
// o: { x, y, w, bh, gap, spread, tone, factTone, region }
// -> { svg, w, h, pitch, blocks: [{ x, y, w, h, label, region, isFact, value }] }
// Block rects are stage px, for hit tests and glows; every block carries data-region
// ('<region>blk-<n>' / '<region>fact-<k>' / '<region>sym-<slug>') so tests can click it.
export function drawTower(factors, o = {}) {
  const w = o.w || BLOCK_W;
  const bh = o.bh || BLOCK_H;
  const gap = (o.gap === undefined ? BLOCK_GAP : o.gap) + (o.spread || 0);
  const nT = o.tone === undefined ? 1 : o.tone;
  const fT = o.factTone === undefined ? 3 : o.factTone;
  const pre = o.region || '';
  const x0 = o.x || 0;
  let svg = '';
  const blocks = [];
  let y = o.y || 0;
  for (const f of factors) {
    const sym = f !== null && typeof f === 'object';
    const isFact = sym ? !!f.fact : typeof f !== 'number';
    const t = isFact ? fT : nT;
    const k = isFact ? parseInt(f, 10) : f;
    const label = sym ? f.label : fmtTerm(f);
    const region = sym ? `${pre}sym-${slug(label)}` : (isFact ? `${pre}fact-${k}` : `${pre}blk-${f}`);
    svg += `<g data-region="${region}" style="cursor:pointer">`
      + cushionRect(x0, y, w, bh, Math.min(10, Math.round(bh / 3)), tone(t), { lift: 3 })
      + `<text x="${x0 + w / 2}" y="${y + bh / 2 + 1}" text-anchor="middle" dominant-baseline="central" style="fill:var(--sim-ink-on-${t});font:700 19px var(--sim-font)">${label}</text>`
      + '</g>';
    blocks.push({ x: x0, y, w, h: bh, label, region, isFact, value: sym ? 0 : factValue(f) });
    y += bh + gap;
  }
  const n = factors.length;
  return { svg, w, h: n ? n * (bh + gap) - gap : 0, pitch: bh + gap, blocks };
}
