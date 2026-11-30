/**
 * ReciprocalGraphScene - blk-l05-s05 "The reciprocal function" (3 beats). SvgScene + shared/RelCast plane parts.
 * f(x) = 1/x computed in code: the points, both branches and the break at 0 come from the formula; the
 * excluded value (where 1/x is not a number) is found by testing the formula, not typed.
 * Plane y -4..4; x -5..5 side (>= 60% of the width), x -4..4 phone (equal units, graph paper, numbers every 2,
 * no heavy grid lines: f.major 1000).
 *   b1 (STEP zero) the line x = 0 marked: a dashed accent guide along the y-axis, chip "1/0: not defined"
 *      (side: right strip; phone: under the plane). Nothing else.
 *   b2 (STEP branches) the right branch draws on through (1, 1), (2, 0.5), then the left branch through
 *      (-1, -1), (-2, -0.5); each piece ends in arrowheads close to the axes; the curve breaks at 0 (the
 *      guide stays faint). Name "f(x) = 1/x" in the strip.
 *   b3 (STEP parts) domain band on the whole x-axis and range band on the whole y-axis, each with an
 *      OPEN dot at 0 (the gap: 0 not included); the domain band sits 11 px under the x-axis and the range band
 *      11 px left of the y-axis, so the two open dots stand apart (the y numbers step aside in this beat);
 *      one chip "domain and range: all real numbers except 0".
 * Side 680 x 420: plane left-centre, one chip column on the right. Phone 380 x 520: plane full width, chips under.
 * data-narr: x0, right, left, pt-1-1, pt-2-0.5, pt-m1-m1, pt-m2-m0.5, name, dom-band, ran-band, except.
 * Narration focus ids: x0 right left dom-band ran-band.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, textOf, stageFor, arriving, planeFor, plane, graph, band, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MINUS = '\u2212';
const fx = (x) => 1 / x;
const XR = [-4, 4], YR = [-4, 4];
// The excluded x: the integer in the plane where the formula gives no number (1/0).
const HOLE = (() => { for (let x = XR[0]; x <= XR[1]; x++) if (!Number.isFinite(fx(x))) return x; return null; })();
const RIGHT = [1, 2].map((x) => [x, fx(x)]);
const LEFT = [-1, -2].map((x) => [x, fx(x)]);
// Each branch runs from near the y-axis (y = +-NEAR) to near the frame edge; arrowheads stay inside the grid.
const NEAR = 3.6;
// The far end of each branch: 0.2 short of the plane's x edge (side x -5..5, phone x -4..4).
const farOf = (f) => f.x1 - 0.2;
const FOCUS_IDS = ['x0', 'right', 'left', 'dom-band', 'ran-band'];

const num = (v) => (v < 0 ? MINUS : '') + fmtCoord(Math.abs(v));
const idOf = (x, y) => `pt-${num(x).replace(MINUS, 'm')}-${num(y).replace(MINUS, 'm')}`;
const f1 = (v) => v.toFixed(1);
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';
const DOM_COL = 'var(--sim-series-5-ink, var(--sim-series-5))', RAN_COL = 'var(--sim-series-3-ink, var(--sim-series-3))';

/** A plane point: filled dot with a pale ring. */
function dot(f, x, y, o = {}) {
  const p = f.toPx(x, y), r = o.r ?? 8;
  let s = `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r + 6)}" style="fill:var(--sim-series-1);opacity:0.2"/>`;
  s += `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r)}" style="fill:var(--sim-series-1);stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
  return s;
}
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
  let s = `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.rim ?? 'var(--sim-label-muted)'};stroke-width:2;opacity:0.96"/>`;
  let cy = y + pad * 0.6;
  rows.forEach((r, i) => {
    cy += lh[i];
    s += `<text x="${f1(x + pad)}" y="${f1(cy - r.size * 0.3)}" style="fill:${r.col ?? 'var(--sim-label)'};font-size:${r.size}px;font-weight:700;white-space:pre">${r.body}</text>`;
  });
  return { svg: s, w, h };
}

export class ReciprocalGraphScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph of f(x) = 1/x on graph paper. At x = 0 there is no image: 1/0 is not defined. The right branch passes through (1, 1) and (2, 0.5), the left branch through (-1, -1) and (-2, -0.5); both come close to the axes and never meet them, and the graph breaks at 0. The domain band covers the x-axis and the range band the y-axis, each with an open ring at 0: domain and range are all real numbers except 0.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return stageFor(st); }

  _frame(st) {
    const f = st.portrait
      ? planeFor(st, XR, YR, { labelEvery: 2, ph: 380 })
      : planeFor(st, [XR[0] - 1, XR[1] + 1], YR, { right: 206, labelEvery: 2, alignX: 1 });
    f.major = 1000;
    return f;
  }

  /** The strip: side = right column; phone = under the plane. */
  _strip(st, f) {
    return st.portrait ? { x: 14, y: f.bottom + 4, w: st.W - 28 } : { x: st.W - 196, y: 64, w: 190 };
  }

  /** The dashed guide along x = HOLE (the y-axis), plot top to bottom. */
  _guide(f) {
    const a = f.toPx(HOLE, YR[1]), b = f.toPx(HOLE, YR[0]);
    return `<path d="M${f1(a.x)} ${f1(a.y + 4)}V${f1(b.y - 4)}" style="fill:none;stroke:var(--sim-accent);stroke-width:5;stroke-dasharray:12 9;stroke-linecap:round"/>`;
  }

  /** One branch: the curve piece, its two named points and their coordinate tags. side +1 right, -1 left. */
  _branch(f, side, tag, d) {
    const FAR = farOf(f), lo = side > 0 ? 1 / NEAR : -FAR, hi = side > 0 ? FAR : -1 / NEAR;
    let s = graph(f, fx, { from: lo, to: hi, draw: d, dur: 1.2 });
    const pts = side > 0 ? RIGHT : LEFT;
    pts.forEach(([x, y], i) => {
      const p = f.toPx(x, y), label = esc(`(${num(x)}, ${num(y)})`), cap = tag * 0.74, o = f.toPx(0, 0);
      // The point nearer the y-axis: tag beside it, away from the axis (right branch right, left branch left),
      // a little above its centre (the curve falls away below it). The point nearer the x-axis: tag across the
      // x-axis from it (right branch under the axis, in place of the hidden number; left branch over the axis).
      let t;
      if (i === 0) t = txt(p.x + side * 20, (side > 0 ? p.y + 4 : p.y + 16 + cap), label, { size: tag, anchor: side > 0 ? 'start' : 'end' });
      else t = txt(p.x, side > 0 ? o.y + 10 + cap : o.y - 10, label, { size: tag });
      s += `<g data-narr="${idOf(x, y)}">${pop(d == null ? null : d + 0.5 + 0.4 * i, dot(f, x, y) + t)}</g>`;
    });
    return s;
  }

  /** The two bands beside their axes, each with its own open dot at 0: the domain band OFF px under the x-axis,
   *  the range band OFF px left of the y-axis (so the two dots at 0 sit apart, not nested at O). */
  _bands(f, P, at) {
    const u = f.unit, o = f.toPx(0, 0), OFF = 11, r = 7.5, w = 8, g = (r + 1) / u;
    const open = (x, y, col) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" style="fill:var(--sim-bg-surface);stroke:${col};stroke-width:3.5"/>`;
    const dom = `<g transform="translate(0 ${OFF})">` + band(f, [-Infinity, -g], 'x', { dots: false, width: w }) + band(f, [g, Infinity], 'x', { dots: false, width: w }) + '</g>'
      + open(o.x, o.y + OFF, 'var(--sim-series-5)');
    const ran = `<g transform="translate(${-OFF} 0)">` + band(f, [-Infinity, -g], 'y', { dots: false, width: w }) + band(f, [g, Infinity], 'y', { dots: false, width: w }) + '</g>'
      + open(o.x - OFF, o.y, 'var(--sim-series-3)');
    return { dom: fade(at(0), dom), ran: fade(at(1.0), ran) };
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const at = (d) => (fr == null ? null : fr + d);
    const P = st.portrait, T = textOf(st), f = this._frame(st), S = this._strip(st, f);
    const tag = P ? T.tag : 28;
    // b2: the dot (-2, -0.5) sits just under the x-axis number -2; that number steps aside (the tag names it).
    const near = [...LEFT, ...RIGHT].map((p) => p[0]).filter((x) => Math.abs(fx(x)) < 1);
    let svg = plane(f, step === 1 ? { hideNumbers: { x: near } } : step === 2 ? { hideNumbers: { y: [-4, -3, -2, -1, 1, 2, 3, 4] }, originLabel: null } : {});
    const zero = num(HOLE);
    if (step === 0) {
      const c = P
        ? chip(S.x, S.y, [{ body: `1/${zero}: not defined`, plain: `1/${zero}: not defined`, size: tag, col: 'var(--sim-accent)' }], { w: S.w })
        : chip(S.x, S.y + 30, [
          { body: `1/${zero}:`, plain: `1/${zero}:`, size: 32, col: 'var(--sim-accent)' },
          { body: 'not defined', plain: 'not defined', size: 28 },
        ], { w: S.w });
      // A short accent leader from the chip to the guide (side only: the chip sits beside the plane).
      const g0 = f.toPx(HOLE, 3);
      const lead = P ? '' : `<path d="M${f1(S.x - 6)} ${f1(S.y + 30 + 30)}L${f1(g0.x + 14)} ${f1(g0.y)}" style="fill:none;stroke:var(--sim-accent);stroke-width:2.5;stroke-dasharray:6 6;stroke-linecap:round"/>`;
      svg += narr('x0', fade(at(0), this._guide(f)) + fade(at(0.6), lead + c.svg));
    } else if (step === 1) {
      svg += narr('x0', `<g style="opacity:0.3">${this._guide(f)}</g>`);
      svg += narr('right', this._branch(f, 1, tag, at(0)));
      svg += narr('left', this._branch(f, -1, tag, at(1.7)));
      const nm = P
        ? txt(st.W / 2, S.y + tag * 1.3, 'f(x) = 1/x', { size: tag + 4, col: 'var(--sim-series-1-ink, var(--sim-series-1))' })
        : txt(S.x + 12, S.y + 70, 'f(x) = 1/x', { size: 34, anchor: 'start', col: 'var(--sim-series-1-ink, var(--sim-series-1))' });
      svg += narr('name', fade(at(0.4), nm));
    } else {
      const FAR = farOf(f);
      svg += narr('curve', `<g style="opacity:0.45">${graph(f, fx, { from: 1 / NEAR, to: FAR })}${graph(f, fx, { from: -FAR, to: -1 / NEAR })}</g>`);
      const b = this._bands(f, P, at);
      svg += narr('dom-band', b.dom);
      svg += narr('ran-band', b.ran);
      const c = P
        ? chip(S.x, S.y, [
          { body: 'domain and range:', plain: 'domain and range:', size: tag, col: 'var(--sim-label-muted)' },
          { body: `all real numbers except ${zero}`, plain: `all real numbers except ${zero}`, size: tag },
        ], { w: S.w })
        : chip(S.x, S.y + 10, [
          { body: 'domain', plain: 'domain', size: 28, col: DOM_COL },
          { body: 'and range:', plain: 'and range:', size: 28, col: RAN_COL },
          { body: 'all real', plain: 'all real', size: 27 },
          { body: 'numbers', plain: 'numbers', size: 27 },
          { body: `except ${zero}`, plain: `except ${zero}`, size: 30 },
        ], { w: S.w });
      svg += narr('except', fade(at(1.6), c.svg));
    }
    return { svg };
  }

  testState() {
    return { hole: HOLE, right: RIGHT, left: LEFT, focus: FOCUS_IDS };
  }
}
