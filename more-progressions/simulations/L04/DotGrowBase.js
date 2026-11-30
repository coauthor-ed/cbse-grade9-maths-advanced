/**
 * DotGrowBase - shared machinery for SquareDotsScene and TriangleDotsScene (L04 s01, s02). Not a scene by itself.
 * Two beats, the same for both shapes:
 *   b0 five dot figures (n = 1..5) side by side, bottom-aligned, counts under each (series-1). The dots each figure ADDS to
 *      the one before (the L border of a square, the new bottom row of a triangle) are drawn in a lighter tint.
 *   b1 the figures shrink into the columns of a staggered difference table (DiffKit): the counts are the terms row, the
 *      first differences pop in between their two terms, then the second differences (the equal row ringed). The added
 *      dots of every figure turn series-4, the colour of the first differences: each difference IS the new dots.
 * A subclass sets static TERMS, D1, D2 and parts(n) -> { old: cells, add: cells } (SimDots cell lists, n rows tall,
 * n cells wide). Every beat paints from its own state. ProgKit / DiffKit colours only. ASCII only.
 */
import { DiffBase } from './DiffBase.js';
import { tagFirst } from 'simulations/base/kit/SimNarration.js';
import { mathText } from '../shared/ProgKit.js';
import { diffTable } from '../shared/DiffKit.js';
import { patternSvg } from 'simulations/base/kit/SimDots.js';

const STEP = 0.45;
/** Phone: the host shows these scenes at about 0.83 scale, so their buttons grow to stay at least 44 px tall. */
const PHONE_BTN_CSS = '.sim-dom-root--portrait .pk-btn { min-height: 58px; min-width: 58px; } .sim-dom-root--portrait .pk-btn--icon { width: 58px; height: 58px; }';
const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
/** Push every --d delay in an svg string by `off` seconds (SimDots arrive starts at 0 for each call). */
const later = (svg, off) => svg.replace(/--d:([\d.]+)s/g, (_, v) => `--d:${(+v + off).toFixed(2)}s`);

export class DotGrowBase extends DiffBase {
  static PORTRAIT_HEIGHT = 300;
  static RUN = [1.3, 0.3 + 3 * STEP + 0.25 + 2 * STEP + 0.7];
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 2: MAIN };
  static TERMS = [];
  static D1 = [];
  static D2 = [];
  /** Optional data-narr id for the count under each figure in b0 (a subclass sets it; default none). */
  static NARR = null;

  css() { return super.css() + PHONE_BTN_CSS; }

  /** { old, add } cell lists for figure n (n rows tall, n cells wide). */
  parts() { return { old: [], add: [] }; }

  /**
   * Figure n with its bottom centre at (cx, base). mode 'grow': old dots full, added dots a lighter tint (b0);
   * 'match': old dots dimmed, added dots series-4 (b1). a: pop the dots in.
   */
  figure(n, cx, base, cell, mode, a) {
    const { old, add } = this.parts(n);
    const x = cx - (n * cell) / 2, y = base - n * cell;
    const one = (cells, tone, o = {}) => patternSvg(cells, { x, y, cell, tone, ...o }).svg;
    let svg = '';
    if (mode === 'grow') {
      svg += one(old, 1, a ? { arrive: true, lag: 0.03 } : {});
      if (add.length) svg += `<g style="opacity:0.5">${later(one(add, 1, a ? { arrive: true, lag: 0.03 } : {}), 0.5)}</g>`;
    } else {
      svg += `<g style="opacity:0.45">${one(old, 1)}</g>`;
      if (add.length) svg += one(add, 4);
    }
    return { svg };
  }

  paintView(v, k) {
    const { W, P, add } = k;
    const C = this.constructor, T = C.TERMS;
    if (P) k.btn = { x: W - 32, y: k.H - 35 };
    if (v === 0) {
      // Five figures side by side, bottom-aligned; a count under each.
      const L = P ? { cell: 19, gap: 18, base: 150, cy: 192, size: 36 } : { cell: 28, gap: 22, base: 290, cy: 344, size: 48 };
      let x = (W - (15 * L.cell + 4 * L.gap)) / 2;
      for (let n = 1; n <= 5; n++) {
        const w = n * L.cell, cx = x + w / 2;
        add(this.figure(n, cx, L.base, L.cell, 'grow', k.a));
        const m = mathText(cx, L.cy, String(T[n - 1]), { size: L.size, tone: 'term', ...k.fade(0.9) });
        m.over = tagFirst(m.over, C.NARR?.list);
        add(m);
        x += w + L.gap;
      }
      return;
    }
    // b1: the counts become the terms row of the table; the figures sit over their own count.
    const g = P
      ? { x: 50, y: 118, size: 28, colW: 70, dy: 62, cell: 14, labels: null }
      : { x: 176, y: 180, size: 38, colW: 80, dy: 82, cell: 16, labels: [null, 'differences', 'second\ndifferences'] };
    const t0 = 0.3, t1 = t0 + 3 * STEP + 0.25;
    const tbl = diffTable([T, C.D1, C.D2], {
      x: g.x, y: g.y, size: g.size, colW: g.colW, dy: g.dy, labels: g.labels,
      links: { 1: true, 2: true }, ring: [2],
      delay: (r, i) => (r === 1 ? k.d(t0 + i * STEP) : r === 2 ? k.d(t1 + i * STEP) : null),
    });
    const base = tbl.cell(0, 0).top - 8;
    for (let n = 1; n <= 5; n++) add(this.figure(n, tbl.cell(0, n - 1).cx, base, g.cell, 'match', false));
    add(tbl);
  }
}
