/**
 * GreatestIntegerScene - blk-l05-s07 "The greatest integer function" (3 beats). SvgScene + shared/RelCast plane parts.
 * f(x) = [x] computed in code with Math.floor: the table, the lit integer, the step, the steps and the range dots.
 *   b1 (STEP values) a large number line -0.35 .. 2.4 (phone 0.25 .. 2.25; 1 unit >= 170 px) with 0.5, 1.2, 1.8, 2 marked (dots on the line, values above);
 *      a 2-row table chip x / [x] (table: 0.5, 1.2, 1.8, 2 / 0, 1, 1, 2); 1.8 lit (x-1-8): its column ringed in
 *      the table, an arrow from 1.8 back to the ringed 1, tag "greatest integer <= 1.8".
 *   b2 (STEP steps) the plane x -3..4, y -3..3: the step for 1 <= x < 2 draws (step-1) with its filled dot at
 *      (1, 1) (filled, tag "included") and open dot at (2, 1) (open, tag "not included"); a rule chip
 *      "[x] = 1 for 1 <= x < 2" in the strip (rule).
 *   b3 (STEP range) all steps from x = -3 to 4 (steps: kit steps(), filled left ends, open right ends, pieces
 *      step-<k>); domain band on the whole x-axis (dom-band, tone 5, arrows both ways); the range as dots on
 *      the y-axis at each integer (ran-band, tone 3: not a solid band); chips "domain = all real numbers",
 *      "range: all integers" (inside the band groups).
 * Side 680 x 420: number line full width (b1); plane left-centre with one chip column on the right (b2, b3).
 * Phone 380 x 520: table on top, line under it; plane full width with chips under it.
 * data-narr: table, x-1-8, step-1, filled, open, rule, steps, dom-band, ran-band.
 * Narration focus ids: table x-1-8 step-1 filled open steps dom-band ran-band
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, textOf, arriving, planeFor, plane, endDot, steps, band, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MINUS = '\u2212', LE = '\u2264';
const fx = (x) => Math.floor(x);
const VALS = [0.5, 1.2, 1.8, 2];
const LIT = 1.8;                       // the value the slide names (x-1-8)
const XR = [-3, 4], YR = [-3, 3];
const STEP_K = 1;                      // the step the slide names: k <= x < k + 1
const INTS = [];
for (let k = YR[0]; k <= YR[1]; k++) INTS.push(k);  // range dots: every integer the frame shows
const FOCUS_IDS = ['table', 'x-1-8', 'step-1', 'filled', 'open', 'steps', 'dom-band', 'ran-band'];

const SM = (s) => `<tspan style="font-family:'Sim Math', var(--sim-font), sans-serif">${s}</tspan>`;
const num = (v) => (v < 0 ? MINUS : '') + fmtCoord(Math.abs(v));
const f1 = (v) => v.toFixed(1);
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';

/** Text with a paper halo. body is markup (already escaped). */
function txt(x, y, body, o = {}) {
  return `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${o.anchor ?? 'middle'}" style="fill:${o.col ?? 'var(--sim-label)'};font-size:${o.size}px;font-weight:${o.weight ?? 700};white-space:pre;${HALO}">${body}</text>`;
}
const pop = (d, inner) => (d == null ? inner : `<g class="spl-pop" style="--d:${d.toFixed(2)}s">${inner}</g>`);
const fade = (d, inner) => (d == null ? inner : `<g class="spl-in" style="--d:${d.toFixed(2)}s">${inner}</g>`);

/** A chip: rounded paper box with rows [{ body (markup), plain (for width), col, size }]. */
function chip(x, y, rows, o = {}) {
  const pad = 12, w = o.w ?? Math.max(...rows.map((r) => textWidth(r.plain, r.size))) + pad * 2;
  const lh = rows.map((r) => r.size * 1.4), h = lh.reduce((s, v) => s + v, 0) + pad * 1.2;
  let s = `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:var(--sim-label-muted);stroke-width:2;opacity:0.96"/>`;
  let cy = y + pad * 0.6;
  rows.forEach((r, i) => {
    cy += lh[i];
    s += `<text x="${f1(x + pad)}" y="${f1(cy - r.size * 0.3)}" style="fill:${r.col ?? 'var(--sim-label)'};font-size:${r.size}px;font-weight:700;white-space:pre">${r.body}</text>`;
  });
  return { svg: s, w, h };
}

/** A number line from v0 to v1 between px l and r at height y. */
function lineFor(v0, v1, l, r, y) {
  const unit = (r - l) / (v1 - v0);
  return { v0, v1, l, r, y, unit, X: (v) => l + (v - v0) * unit };
}
/** The line, arrowheads both ends, integer ticks with numbers below. */
function lineSvg(N, size) {
  const { l, r, y } = N, c = 'var(--sim-label)';
  let s = `<path d="M${f1(l + 4)} ${f1(y)}H${f1(r - 4)}" style="fill:none;stroke:${c};stroke-width:3.5;stroke-linecap:round"/>`;
  s += `<path d="M${f1(r)} ${f1(y)}l-16 -9v18z M${f1(l)} ${f1(y)}l16 -9v18z" style="fill:${c}"/>`;
  for (let k = Math.ceil(N.v0); k <= Math.floor(N.v1); k++) {
    const x = N.X(k);
    s += `<path d="M${f1(x)} ${f1(y - 11)}V${f1(y + 11)}" style="fill:none;stroke:${c};stroke-width:3"/>`;
    s += txt(x, y + 14 + size, num(k), { size, col: 'var(--sim-label-muted)' });
  }
  return s;
}
/** An arrow from (xa, ya) up over and straight down onto (xb, yb); top = the height it rises to. */
function dropArrow(xa, ya, xb, yb, top, col = 'var(--sim-accent)') {
  const L = 16, W = 9, by = yb - L;
  let s = `<path d="M${f1(xa)} ${f1(ya)}C${f1(xa)} ${f1(top)} ${f1(xb)} ${f1(top)} ${f1(xb)} ${f1(by)}" style="fill:none;stroke:${col};stroke-width:4;stroke-linecap:round"/>`;
  s += `<path d="M${f1(xb)} ${f1(yb)}L${f1(xb - W)} ${f1(by)}L${f1(xb + W)} ${f1(by)}z" style="fill:${col}"/>`;
  return s;
}
/** A tag with a thin leader to the thing it names. */
function leader(x1, y1, x2, y2, col = 'var(--sim-label-muted)') {
  return `<path d="M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}" style="fill:none;stroke:${col};stroke-width:2.5;stroke-dasharray:5 5;stroke-linecap:round"/>`;
}
/** A ring round a tick: a paper disc under it hides the long tick, a short tick inside in the ring colour. */
const ring = (x, y, r, col) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" style="fill:var(--sim-bg-surface);stroke:${col};stroke-width:3.5"/>`
  + `<path d="M${f1(x)} ${f1(y - r * 0.5)}V${f1(y + r * 0.5)}" style="fill:none;stroke:${col};stroke-width:3"/>`;
/** A value dot on the number line (tone 1, pale ring). */
function vdot(x, y, r = 9) {
  return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r + 4)}" style="fill:var(--sim-series-1);opacity:0.2"/>`
    + `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" style="fill:var(--sim-series-1);stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
}

export class GreatestIntegerScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'The greatest integer function [x]. On a number line, 0.5, 1.2, 1.8 and 2 are marked; a table gives [0.5] = 0, [1.2] = 1, [1.8] = 1, [2] = 2, and an arrow goes from 1.8 back to 1, the greatest integer less than or equal to 1.8. On graph paper the step for 1 <= x < 2 sits at height 1, with a filled dot at (1, 1) (included) and an open dot at (2, 1) (not included). Then all the steps from x = -3 to 4: the domain is all real numbers and the range is all the integers, shown as dots on the y-axis.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return st.portrait ? 496 : 396; }

  _frame(st) {
    return st.portrait
      ? planeFor(st, XR, YR, {})
      : planeFor(st, XR, YR, { right: 234, alignX: 1 });   // side: plane >= 60% of the width (x is the binding axis)
  }

  /** The strip: side = right column; phone = under the plane. */
  _strip(st, f) {
    return st.portrait ? { x: 14, y: f.bottom + 2, w: st.W - 28 } : { x: st.W - 226, y: 24, w: 218 };
  }

  /** The table chip x / [x] for VALS (computed); the LIT column ringed in accent. */
  _table(st, x0, y0, tw, size) {
    const hw = st.portrait ? 58 : 66, cw = (tw - hw - 8) / VALS.length, rh = size * 1.55, h = rh * 2 + 8;
    let s = `<rect x="${f1(x0)}" y="${f1(y0)}" width="${f1(tw)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:var(--sim-label-muted);stroke-width:2"/>`;
    s += `<path d="M${f1(x0 + 8)} ${f1(y0 + 4 + rh)}H${f1(x0 + tw - 8)}M${f1(x0 + hw)} ${f1(y0 + 8)}V${f1(y0 + h - 8)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:1.5;opacity:0.6"/>`;
    const base = (row) => y0 + 4 + rh * row + rh * 0.5 + size * 0.36;
    s += txt(x0 + hw / 2, base(0), '<tspan style="font-style:italic">x</tspan>', { size, col: 'var(--sim-label-muted)' });
    s += txt(x0 + hw / 2, base(1), '[<tspan style="font-style:italic">x</tspan>]', { size, col: 'var(--sim-label-muted)' });
    VALS.forEach((v, i) => {
      const cx = x0 + hw + 4 + cw * (i + 0.5);
      if (v === LIT) s += `<rect x="${f1(cx - cw / 2 + 3)}" y="${f1(y0 + 5)}" width="${f1(cw - 6)}" height="${f1(h - 10)}" rx="9" style="fill:none;stroke:var(--sim-accent);stroke-width:3"/>`;
      s += txt(cx, base(0), num(v), { size });
      s += txt(cx, base(1), num(fx(v)), { size, col: 'var(--sim-series-1-ink, var(--sim-series-1))' });
    });
    return { svg: s, h };
  }

  _values(st, at) {
    const xt0 = (N) => N.X(fx(LIT));
    const P = st.portrait, W = st.W;
    const size = P ? 24 : 28, nsz = P ? 26 : 30;
    const tb = P ? this._table(st, 14, 14, W - 28, size) : this._table(st, 150, 18, 380, size);
    const N = P ? lineFor(0.25, 2.25, 16, W - 16, 372) : lineFor(-0.35, 2.4, 28, W - 28, 300);   // 1 unit: 174 px phone, 227 px side
    let svg = lineSvg(N, nsz);
    svg += narr('table', fade(at(0), tb.svg));
    // The marked values: dots on the line, numbers above (an integer value is named by its tick number).
    let marks = '';
    VALS.forEach((v, i) => {
      if (v === LIT) return;
      const x = N.X(v), w = textWidth(num(v), size), xt = xt0(N);
      const lx = x > xt && x - w / 2 < xt + 14 ? xt + 14 + w / 2 : x;   // clear of the arrow dropping onto [LIT]
      marks += pop(at(0.3 + 0.3 * i), vdot(x, N.y, P ? 7 : 9) + (Number.isInteger(v) ? '' : txt(lx, N.y - 26, num(v), { size })));
    });
    svg += narr('marks', marks);
    // 1.8: its dot and number, the ring at [1.8], the arrow back to it, the tag above the arrow.
    const xl = N.X(LIT), xt = N.X(fx(LIT)), top = N.y - 150;
    let lit = vdot(xl, N.y, P ? 7 : 9) + txt(xl, N.y - 26, num(LIT), { size, col: 'var(--sim-accent)' });
    lit += ring(xt, N.y, 17, 'var(--sim-accent)');
    lit += dropArrow(xl, N.y - 54, xt, N.y - 21, top);
    const tagS = P ? 24 : 28, tl = 'greatest integer ' + LE + ' ' + num(LIT), tw = textWidth(tl, tagS);
    const tagX = Math.max(tw / 2 + 10, Math.min(W - tw / 2 - 10, (xl + xt) / 2));
    lit += txt(tagX, N.y - 140, 'greatest integer ' + SM(LE) + ' ' + num(LIT), { size: tagS, col: 'var(--sim-accent)' });
    svg += narr('x-1-8', pop(at(1.6), lit));
    return svg;
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const at = (d) => (fr == null ? null : fr + d);
    if (step === 0) return { svg: this._values(st, at) };
    const P = st.portrait, T = textOf(st), f = this._frame(st), S = this._strip(st, f);
    const tag = P ? T.tag : 28;
    const yNums = [];
    for (let k = YR[0]; k <= YR[1]; k++) if (k !== 0) yNums.push(k);
    let svg = step === 2 ? plane(f, { hideNumbers: { y: yNums } }) : plane(f);
    if (step === 2) {
      // -1 is left out: beside the axis it would sit on the x number 1 (its range dot still marks it).
      yNums.filter((k) => k !== -1).forEach((k) => {
        const p = f.toPx(0, k);
        svg += txt(p.x + 16, p.y + f.text.tick * 0.36, num(k), { size: f.text.tick, anchor: 'start', col: 'var(--sim-label-muted)', weight: 600 });
      });
    }
    if (step === 1) {
      const k = STEP_K, y = fx(k);
      svg += narr('step-1', steps(f, { from: k, to: k + 1, narrStep: 'piece-', draw: at(0) }));
      const a = f.toPx(k, y), b = f.toPx(k + 1, y);
      // Tags in the empty quadrants with leaders, clear of the axis numbers: "included" below the x-axis,
      // "not included" above the step.
      const ti = f.toPx(k + 0.9, -1.25), tn = f.toPx(k + 1.5, y + 1.3);
      svg += narr('filled', pop(at(0.6), endDot(f, k, y, { r: 10 })
        + leader(ti.x - 12, ti.y - 4, a.x + 6, a.y + 15) + txt(ti.x, ti.y + tag * 0.8, 'included', { size: tag })));
      svg += narr('open', pop(at(1.0), endDot(f, k + 1, y, { r: 10, open: true })
        + leader(tn.x - 6, tn.y + 8, b.x + 4, b.y - 15) + txt(tn.x, tn.y, 'not included', { size: tag })));
      const body = `[<tspan style="font-style:italic">x</tspan>] = ${num(y)}`;
      const cond = `${num(k)} ${SM(LE)} <tspan style="font-style:italic">x</tspan> ${SM('&lt;')} ${num(k + 1)}`;
      const condPlain = `${num(k)} ${LE} x < ${num(k + 1)}`;
      const rc = P
        ? chip(S.x, S.y, [{ body: `${body}  for  ${cond}`, plain: `[x] = 1  for  ${condPlain}`, size: tag }], { w: S.w })
        : chip(S.x, S.y + 40, [{ body: `${body}  for`, plain: '[x] = 1  for', size: 28 }, { body: cond, plain: condPlain, size: 30 }], { w: S.w });
      svg += narr('rule', fade(at(0.3), rc.svg));
    } else {
      const domCol = 'var(--sim-series-5-ink, var(--sim-series-5))', ranCol = 'var(--sim-series-3-ink, var(--sim-series-3))';
      let dc, rc;
      if (P) {
        dc = chip(S.x, S.y, [{ body: 'domain = all real numbers', plain: 'domain = all real numbers', size: tag, col: domCol }], { w: S.w });
        rc = chip(S.x, S.y + dc.h + 8, [{ body: 'range: all integers', plain: 'range: all integers', size: tag, col: ranCol }], { w: S.w });
      } else {
        dc = chip(S.x, S.y + 40, [
          { body: 'domain =', plain: 'domain =', size: 28, col: domCol },
          { body: 'all real numbers', plain: 'all real numbers', size: 26 },
        ], { w: S.w });
        rc = chip(S.x, S.y + 40 + dc.h + 22, [
          { body: 'range:', plain: 'range:', size: 28, col: ranCol },
          { body: 'all integers', plain: 'all integers', size: 28 },
        ], { w: S.w });
      }
      svg += narr('dom-band', band(f, [-Infinity, Infinity], 'x', { draw: at(1.9) }) + fade(at(2.0), dc.svg));
      // The range: one dot on the y-axis for each integer (tone 3), not a solid band.
      let rd = '';
      INTS.forEach((k, i) => {
        const p = f.toPx(0, k);
        rd += pop(at(2.5 + 0.08 * i), `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="9" style="fill:var(--sim-series-3);stroke:var(--sim-bg-surface);stroke-width:2.5"/>`);
      });
      svg += narr('ran-band', rd + fade(at(2.6), rc.svg));
      svg += narr('steps', steps(f, { draw: at(0), each: 0.22, narrStep: 'step-' }));
    }
    return { svg };
  }

  testState() {
    return { values: VALS.map((v) => [v, fx(v)]), lit: [LIT, fx(LIT)], rangeDots: INTS, focus: FOCUS_IDS };
  }
}
