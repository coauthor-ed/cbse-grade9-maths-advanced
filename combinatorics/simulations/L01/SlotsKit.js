/**
 * SlotsKit - the shared slot-row drawing for the DecisionSlots scenes (combinatorics).
 * Written by DecisionSlotsKeypadScene (L01); DecisionSlotsScene, -passcode, -npr and
 * -mixed import it and must not edit it. A chip's number is that slot's count of
 * choices; the product line always shows the product of the current chip values,
 * numerals only ('?' while any slot is masked).
 */
import { chip, cushionRect } from 'simulations/base/kit/SimSvg.js';
import { fmtNum } from 'simulations/base/kit/SimText.js';
import { writeOnSvg } from 'simulations/base/kit/SimDrawOnSvg.js';
import { countSvg, transformTermsSvg } from 'simulations/base/kit/SimMorphSvg.js';

export const MUL = '\u00d7';

/** International grouping: 1222640 -> '1,222,640' (the slides' own formatting). */
export const group = (n) => fmtNum(n, { intl: true });

/** One row of slots: labels + count chips + optional masked ('?') slots. */
export class SlotsRow {
  constructor({ labels, counts, masked = [], min = 1, max = 12 }) {
    this.labels = [...labels];
    this.counts = [...counts];
    this.masked = this.counts.map((_, i) => !!masked[i]);
    this.min = min;
    this.max = max;
  }

  get n() { return this.counts.length; }
  get maskedAny() { return this.masked.some(Boolean); }

  product() { return this.maskedAny ? null : this.counts.reduce((a, b) => a * b, 1); }
  lhsText() { return this.counts.map((v, i) => (this.masked[i] ? '?' : String(v))).join(` ${MUL} `); }
  text() { const p = this.product(); return `${this.lhsText()} = ${p === null ? '?' : group(p)}`; }

  setChip(i, v) {
    if (i < 0 || i >= this.n || this.masked[i]) return;
    this.counts[i] = Math.max(this.min, Math.min(this.max, Math.round(Number(v)) || this.min));
  }

  /** Box rectangles for this stage width, row top at oy + 26. */
  layout(st, oy = 0) {
    const n = this.n, gap = 18, pad = 16;
    const boxW = Math.max(56, Math.min(124, (st.W - pad * 2 - (n - 1) * gap) / n));
    const boxH = 84;
    const total = n * boxW + (n - 1) * gap, x0 = (st.W - total) / 2, y0 = oy + 26;
    const boxes = [];
    for (let i = 0; i < n; i++) {
      const x = x0 + i * (boxW + gap);
      boxes.push({ x, y: y0, w: boxW, h: boxH, cx: x + boxW / 2, cy: y0 + boxH / 2 });
    }
    return { boxes, top: y0, bottom: y0 + boxH, lineY: y0 + boxH + 48 };
  }

  svg(st, oy = 0) {
    return this.layout(st, oy).boxes
      .map((b) => cushionRect(b.x, b.y, b.w, b.h, 14, 'var(--sim-bg-surface)'))
      .join('');
  }

  over(st, oy = 0) {
    const g = this.layout(st, oy);
    return g.boxes.map((b, i) =>
      chip(this.labels[i], b.cx, b.y - 20, { tone: 'plain' })
      + chip(this.masked[i] ? '?' : String(this.counts[i]), b.cx, b.cy, { tone: this.masked[i] ? 'warning' : (i % 5) + 1, size: 'big' })
    ).join('');
  }
}

/**
 * The product line on the live layer: lhs, '=', result - the same three keys
 * every frame so nothing goes stale. o.count { from, t, d } counts the result
 * up; o.terms { A, B, u } morphs the lhs (transformTerms, term strings use 'x').
 * Without them everything is instant (writeOn dur 0).
 * o.twoLine: the narrow-stage layout - the lhs on one line, '= result' centred
 * under it, so the line keeps its full size instead of being scaled down.
 * A two-line line is a static reading: o.count and o.terms are not used there.
 */
export function drawProductLine(live, row, cx, y, o = {}) {
  const size = o.size ?? 26, col = o.col ?? 'var(--sim-label)', key = o.key ?? 'pline';
  if (o.twoLine) {
    const p = row.product();
    const resText = p === null ? '?' : group(p);
    const eqW = live.measure('=', { size, weight: 800 }).w;
    const resW = live.measure(resText, { size, weight: 800 }).w;
    const gap = Math.round(size * 0.8);
    const x0 = cx - (eqW + gap + resW) / 2;
    const y2 = y + Math.round(size * 1.5);
    writeOnSvg(live, `${key}|lhs`, row.lhsText(), cx, y, 9, { size, align: 'center', col, dur: 0 });
    writeOnSvg(live, `${key}|eq`, '=', x0, y2, 9, { size, align: 'left', col, dur: 0, label: false });
    if (p === null) {
      writeOnSvg(live, `${key}|res`, '?', x0 + eqW + gap, y2, 9, { size, align: 'left', col, dur: 0, label: false });
    } else {
      countSvg(live, `${key}|res`, p, p, 9, 1, x0 + eqW + gap, y2, { size, align: 'left', col, fmt: (v) => group(Math.round(v)) });
    }
    return;
  }
  const lhsX = cx - 16, resX = cx + 16;
  if (o.terms) {
    transformTermsSvg(live, `${key}|lhs`, o.terms.A, o.terms.B, lhsX, y, o.terms.u, { size, align: 'right', col });
  } else {
    writeOnSvg(live, `${key}|lhs`, row.lhsText(), lhsX, y, 9, { size, align: 'right', col, dur: 0 });
  }
  writeOnSvg(live, `${key}|eq`, '=', cx, y, 9, { size, align: 'center', col, dur: 0, label: false });
  const p = row.product();
  if (p === null) {
    writeOnSvg(live, `${key}|res`, '?', resX, y, 9, { size, align: 'left', col, dur: 0, label: false });
  } else if (o.count) {
    countSvg(live, `${key}|res`, o.count.from, p, o.count.t, o.count.d, resX, y, { size, align: 'left', col });
  } else {
    countSvg(live, `${key}|res`, p, p, 9, 1, resX, y, { size, align: 'left', col, fmt: (v) => group(Math.round(v)) });
  }
}
