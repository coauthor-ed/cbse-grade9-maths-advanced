/**
 * ShiftUpScene - blk-l06-s01 "Moving a graph up" (3 beats). SvgScene + shared/RelCast plane parts.
 * f(x) = x^2, h(x) = f(x) + 1, g(x) = f(x) - 1 computed in code: tables, points, curves, move arrows and the
 * lowest point of g all come from the formulas. Plane x -3..4 (labels -3..4 every 1; the unit right of 3 is the
 * lane for the outer-arm tags), y -2..6 (labels every 2), scene-local uPlane with x and y units set separately
 * (side plane 436 of 680, panel 60%, units about 46 x 43; phone full width, x labels every 2). f.major 1000. Curves leave the top.
 *   b1 (STEP tables) two table chips: table-f "y = x^2" (x -2..2 / y 4 1 0 1 4) and table-h "y = x^2 + 1"
 *      (5 2 1 2 5); on the plane only the 5 points of each (f tone 1, h series 2), each set inside its table's
 *      focus group so it lights with its cue. Side: tables in the chip column right of the plane; phone: under it.
 *      No curves. O hidden (the dot at (0, 0) marks it).
 *   b2 (STEP up) graph-f draws, then graph-h slides up from it (0.9 s) and graph-f goes faint; 2 move arrows
 *      (moves) at x = -1 and 1, each from (x, x^2) straight up 1 to (x, x^2 + 1) (no vertex arrow: it would lie
 *      on the y-axis); tags "y = x^2" left of the outer (left) arm, "y = x^2 + 1" right of the right arms.
 *   b3 (STEP down) graph-h fades out (arrival only; at rest it is gone); graph-g y = x^2 - 1 draws (series 3)
 *      with its tag right of its own (outer) right arm; "y = x^2" tag inside its own U, top right; the lowest
 *      point (0, -1) lit (pt-0-m1) with tag "(0, -1)" below-right and a dashed accent tick over the y-axis from
 *      it up to the x-axis (1 unit, a paper halo under it); axis number -1 and O hidden. graph-f faint.
 * Side 680 x 420; phone 380 x 640 (plane 400 tall, the two tables under it in b1).
 * data-narr: table-f, table-h, graph-f, graph-h, moves, graph-g, pt-0-m1.
 * Narration focus ids: table-f table-h graph-f graph-h moves graph-g pt-0-m1.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { mathSvg, fmtCoord, planeFrame, textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, MOTION, textOf, arriving, plane, graph, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const SQ = '\u00b2', MINUS = '\u2212';
const fx = (x) => x * x;
const UP = 1, DOWN = -1;
const hx = (x) => fx(x) + UP;
const gx = (x) => fx(x) + DOWN;
const XS = [-2, -1, 0, 1, 2];
const PF = XS.map((x) => [x, fx(x)]);
const PH = XS.map((x) => [x, hx(x)]);
const MOVE_XS = [-1, 1];
const YTOP = 5.85;
// g's lowest point: x = 0 minimises x^2, so the vertex is (0, g(0)).
const VG = [0, gx(0)];
const FOCUS_IDS = ['table-f', 'table-h', 'graph-f', 'graph-h', 'moves', 'graph-g', 'pt-0-m1'];

const EQ_F = 'y = x' + SQ, EQ_H = 'y = x' + SQ + ' + 1', EQ_G = 'y = x' + SQ + ' ' + MINUS + ' 1';
const num = (v) => fmtCoord(v);
const idOf = (x, y) => `pt-${String(x).replace('-', 'm')}-${String(y).replace('-', 'm')}`;
const f1 = (v) => v.toFixed(1);
const SIDE_W = 436;
// b1 arrival pace: one table column + its point every EACH s (the whole beat lands by about 2.5 s).
const EACH = 0.18;
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';
const COL = (t) => `var(--sim-series-${t})`;
const INK = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const XR = [-3.3, 4.7], YR = [-2, 6];
/** The x where y = c + x^2 reaches level y on the right arm. */
const armX = (c, y) => Math.sqrt(Math.max(0, y - c));

const EXTRA_CSS = `
svg .su-dim { opacity: 0.32; animation: su-dim 0.6s ease both; animation-delay: var(--d, 0s); }
@keyframes su-dim { from { opacity: 1; } to { opacity: 0.32; } }
svg .su-out { opacity: 0; animation: su-out 0.6s ease both; animation-delay: var(--d, 0s); }
@keyframes su-out { from { opacity: 1; } to { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { svg .su-dim, svg .su-out { animation: none; } }
`;

/** Plane with x and y units set separately (as L05 CubeGraphScene uFrame): rect px, ranges, labelEvery {x, y}. */
function uPlane(st, rect, xr, yr, le) {
  const T = textOf(st), size = T.tick, arrow = 16;
  const pad = { l: arrow + 8, r: arrow + 8, t: arrow + 8, b: arrow + 8 };
  const f = planeFrame(rect, xr, yr, { size, pad, labelEvery: 1 });
  const [x0, x1] = xr, [y0, y1] = yr;
  const plot = { x: rect.x + pad.l, y: rect.y + pad.t, w: rect.w - pad.l - pad.r, h: rect.h - pad.t - pad.b };
  const ux = plot.w / (x1 - x0), uy = plot.h / (y1 - y0);
  const px = (x) => plot.x + (x - x0) * ux, py = (y) => plot.y + (y1 - y) * uy;
  const vx = (X) => x0 + (X - plot.x) / ux, vy = (Y) => y1 - (Y - plot.y) / uy;
  Object.assign(f, {
    plot, ux, uy, unit: Math.min(ux, uy), px, py, vx, vy, text: T,
    toPx: (x, y) => ({ x: px(x), y: py(y) }), toData: (X, Y) => ({ x: vx(X), y: vy(Y) }),
    ox: px(Math.min(Math.max(0, x0), x1)), oy: py(Math.min(Math.max(0, y0), y1)),
    labelEvery: le, major: 1000, bottom: plot.y + plot.h + arrow + 6,
  });
  return f;
}
/** The axis letters drawn by the scene: y beside the y-axis arrow tip, x under the x-axis arrow tip (no room
 *  is spent beside the arrows, so the plane gets the width). */
const yLetter = (f) => `<text x="${f1(f.ox + 14)}" y="${f1(f.plot.y - f.arrow + f.size * 0.45)}" style="fill:var(--sim-label);font-size:${f.size}px;font-weight:700;font-style:italic">y</text>`
  + `<text x="${f1(f.plot.x + f.plot.w + f.arrow)}" y="${f1(f.oy + f.size + 6)}" text-anchor="end" style="fill:var(--sim-label);font-size:${f.size}px;font-weight:700;font-style:italic">x</text>`;

/** A plane point: filled dot with a pale ring (lit: an accent ring too). */
function dot(f, x, y, o = {}) {
  const p = f.toPx(x, y), r = o.r ?? 8, c = COL(o.tone ?? 1);
  let s = `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r + 6)}" style="fill:${c};opacity:0.2"/>`;
  if (o.lit) s += `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(o.ring ?? r + 8)}" style="fill:none;stroke:var(--sim-accent);stroke-width:3"/>`;
  s += `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r)}" style="fill:${c};stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
  return s;
}
function txt(x, y, body, o = {}) {
  return `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${o.anchor ?? 'middle'}" style="fill:${o.col ?? 'var(--sim-label)'};font-size:${o.size}px;font-weight:${o.weight ?? 700};letter-spacing:${o.ls ?? 0}px;white-space:pre;${HALO}">${body}</text>`;
}
const pop = (d, inner) => (d == null ? inner : `<g class="spl-pop" style="--d:${d.toFixed(2)}s">${inner}</g>`);
const fade = (d, inner) => (d == null ? inner : `<g class="spl-in" style="--d:${d.toFixed(2)}s">${inner}</g>`);
const cls = (c, d, inner) => (d == null ? `<g style="opacity:${c === 'su-out' ? 0 : 0.32}">${inner}</g>` : `<g class="${c}" style="--d:${d.toFixed(2)}s">${inner}</g>`);

/** A short move arrow from P to Q (px), inset from both dots, with a real head. */
function moveArrow(p, q) {
  const L = Math.hypot(q.x - p.x, q.y - p.y);
  if (L < 14) return '';
  const ux = (q.x - p.x) / L, uy = (q.y - p.y) / L, s = { x: p.x + ux * 3, y: p.y + uy * 3 }, e = { x: q.x - ux * 4, y: q.y - uy * 4 };
  const hl = 15, hw = 9, b = { x: e.x - ux * hl, y: e.y - uy * hl };
  return `<path d="M${f1(s.x)} ${f1(s.y)}L${f1(b.x)} ${f1(b.y)}" style="fill:none;stroke:var(--sim-accent);stroke-width:5;stroke-linecap:round"/>`
    + `<path d="M${f1(e.x)} ${f1(e.y)}L${f1(b.x - uy * hw)} ${f1(b.y + ux * hw)}L${f1(b.x + uy * hw)} ${f1(b.y - ux * hw)}Z" style="fill:var(--sim-accent)"/>`;
}

export class ShiftUpScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 640;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graphs of y = x squared, y = x squared + 1 and y = x squared - 1 on graph paper. Tables: for x = -2, -1, 0, 1, 2, y = x squared gives 4, 1, 0, 1, 4 and y = x squared + 1 gives 5, 2, 1, 2, 5. The second graph is the first moved 1 unit up: arrows show points moving straight up 1. Then y = x squared - 1 is the first moved 1 unit down; its lowest point (0, -1) is 1 unit below the x-axis.';

  css() { return REL_CAST_CSS + EXTRA_CSS; }

  stageHeight(st) { return st.portrait ? 616 : 396; }

  /** Side: plane 420 wide (62%), chip column right; phone: full width, b1 shorter so the two tables fit under it. */
  _frame(st, step) {
    const rect = st.portrait ? { x: 0, y: 0, w: st.W, h: step === 0 ? 384 : 470 } : { x: 0, y: 0, w: SIDE_W, h: 396 };
    return uPlane(st, rect, XR, YR, { x: st.portrait ? 2 : 1, y: 2 });
  }

  /** One table chip: title (equation, in the graph's colour) over a 2-row x / y grid. fl = flash delay. */
  _table(st, x0, y0, tw, title, pts, tone, fl) {
    const P = st.portrait, T = textOf(st), size = P ? T.tag : 26, hw = P ? 30 : 20;
    // Cells as wide as their x value (the real minus is wide) plus an equal share of the rest: >= 14 px between values.
    const tws = pts.map(([x]) => textWidth(num(x), size) * 1.2), spare = (tw - hw - 4 - tws.reduce((a, b) => a + b, 0)) / pts.length;
    const cws = tws.map((w) => w + spare), rh = size * 1.5, th = size * 1.35;
    const h = th + rh * 2 + 10;
    let s = `<rect x="${f1(x0)}" y="${f1(y0)}" width="${f1(tw)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${COL(tone)};stroke-width:2.5"/>`;
    s += mathSvg(x0 + 12, y0 + th - size * 0.15, title, { size, col: INK(tone), halo: false }).svg;
    const g0 = y0 + th + 2;
    s += `<path d="M${f1(x0 + 8)} ${f1(g0)}H${f1(x0 + tw - 8)}M${f1(x0 + 8)} ${f1(g0 + rh)}H${f1(x0 + tw - 8)}M${f1(x0 + hw)} ${f1(g0 + 4)}V${f1(y0 + h - 6)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:1.5;opacity:0.55"/>`;
    const base = (row) => g0 + rh * row + rh * 0.5 + size * 0.36;
    s += txt(x0 + hw / 2, base(0), '<tspan style="font-style:italic">x</tspan>', { size, col: 'var(--sim-label-muted)' });
    s += txt(x0 + hw / 2, base(1), '<tspan style="font-style:italic">y</tspan>', { size, col: 'var(--sim-label-muted)' });
    pts.forEach(([x, y], i) => {
      const cw = cws[i], cx = x0 + hw + 2 + cws.slice(0, i).reduce((a, b) => a + b, 0) + cw / 2;
      if (fl != null) s += `<rect class="spl-flash" style="--d:${(fl + EACH * i).toFixed(2)}s;--dur:${EACH}s;fill:var(--sim-accent);opacity:0" x="${f1(cx - cw / 2 + 2)}" y="${f1(g0 + 3)}" width="${f1(cw - 4)}" height="${f1(rh * 2 - 6)}" rx="8"/>`;
      s += txt(cx, base(0), num(x), { size, });
      s += txt(cx, base(1), num(y), { size, col: INK(tone) });
    });
    return { svg: s, h };
  }

  /** Equation tag outside an arm of y = c + x^2 (side 1 right, -1 left), 12 px off it, baseline at data level yb. */
  _tagOut(f, c, yb, side, src, size, tone) {
    const top = f.vy(f.py(yb) - size * 0.82), m = mathSvg(0, 0, src, { size });
    const ax = f.px(side * armX(c, top));
    return mathSvg(side > 0 ? ax + 12 : ax - 12 - m.w, f.py(yb), src, { size, col: INK(tone), halo: true });
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const at = (d) => (fr == null ? null : fr + d);
    const P = st.portrait, T = textOf(st), f = this._frame(st, step);
    const tag = P ? T.tag : 26;
    const XT = (c) => Math.sqrt(YTOP - c);
    let svg = plane(f, { yLabel: '', xLabel: '', ...(step === 1 ? {} : { originLabel: null }), ...(step === 2 ? { hideNumbers: { y: [VG[1]] } } : {}) }) + yLetter(f);
    if (step === 0) {
      let x0, tw, y0, gap;
      if (P) { x0 = 14; tw = st.W - 28; y0 = f.bottom; gap = 10; }
      else { x0 = SIDE_W + 6; tw = st.W - 4 - x0; gap = 12; y0 = (396 - 2 * (26 * 1.35 + 26 * 3 + 12) - gap) / 2; }
      const ta = this._table(st, x0, y0, tw, EQ_F, PF, 1, at(0.3));
      const tb = this._table(st, x0, y0 + ta.h + gap, tw, EQ_H, PH, 2, at(1.15));
      let pf = '', ph = '';
      PF.forEach(([x, y], i) => { pf += pop(at(0.3 + EACH * i), dot(f, x, y, { tone: 1 })); });
      PH.forEach(([x, y], i) => { ph += pop(at(1.15 + EACH * i), dot(f, x, y, { tone: 2 })); });
      svg += narr('table-f', fade(at(0), ta.svg) + pf);
      svg += narr('table-h', fade(at(0.9), tb.svg) + ph);
      return { svg };
    }
    // The original y = x^2: b2 draws it bright then it goes faint as the moved copy lands; b3 faint at rest.
    if (step === 1) {
      // y = x^2 is the outer U: its tag left of its left arm; y = x^2 + 1 is inside it: its tag right of the right arms.
      const tF = this._tagOut(f, 0, 0.95, -1, EQ_F, tag, 1);
      const fBody = graph(f, fx, { from: -XT(0), to: XT(0), draw: at(0), dur: 1.2 });
      svg += narr('graph-f', cls('su-dim', at(1.7), fBody) + `<g style="opacity:0.75">${fade(at(0.4), tF.svg)}</g>`);
      // y = x^2 + 1: slides up from the original (it starts UP units lower), then its tag; then the move arrows.
      const hBody = graph(f, hx, { from: -XT(UP), to: XT(UP), tone: 2 });
      const sh = fr == null ? hBody : `<g class="spl-shift" style="--d:${f1(at(1.5))}s;--dur:${MOTION.shift}s;--sx:0px;--sy:${f1(UP * f.uy)}px">${fade(at(1.5), hBody)}</g>`;
      const tH = this._tagOut(f, 0, 1.95, 1, EQ_H, tag, 2);
      svg += narr('graph-h', sh + fade(at(2.5), tH.svg));
      let arr = '';
      MOVE_XS.forEach((x) => { arr += moveArrow(f.toPx(x, fx(x)), f.toPx(x, hx(x))); });
      svg += narr('moves', fade(at(2.5), arr));
      return { svg };
    }
    // b3: f faint with its tag inside its own U (top); h fading out on arrival only; g draws with its tag.
    const tF3 = mathSvg(f.ox + 14, f.py(5.3), EQ_F, { size: tag, col: INK(1), halo: true });
    svg += narr('graph-f', `<g style="opacity:0.32">${graph(f, fx, { from: -XT(0), to: XT(0) })}</g>` + `<g style="opacity:0.75">${tF3.svg}</g>`);
    if (fr != null) svg += cls('su-out', at(0), graph(f, hx, { from: -XT(UP), to: XT(UP), tone: 2 }));
    const tG = this._tagOut(f, DOWN, 0.35, 1, EQ_G, tag, 3);
    svg += narr('graph-g', graph(f, gx, { from: -XT(DOWN), to: XT(DOWN), tone: 3, draw: at(0.5), dur: 1.3 }) + fade(at(1.6), tG.svg));
    // The lowest point of g: lit dot, coordinate tag below-right, a dashed accent tick over the y-axis (paper halo
    // under it so it reads) from the ring up to the x-axis: 1 unit, with a short cap on the x-axis.
    const v = f.toPx(VG[0], VG[1]), o0 = f.toPx(0, 0), rr = 14;
    const tick = `M${f1(v.x)} ${f1(v.y - rr - 2)}V${f1(o0.y)}M${f1(v.x - 10)} ${f1(o0.y)}H${f1(v.x + 10)}`;
    let pt = `<path d="${tick}" style="fill:none;stroke:var(--sim-bg-surface);stroke-width:10;stroke-linecap:round"/>`;
    pt += `<path d="${tick}" style="fill:none;stroke:var(--sim-accent);stroke-width:5;stroke-dasharray:6 4;stroke-linecap:round"/>`;
    pt += dot(f, VG[0], VG[1], { tone: 3, lit: true, ring: rr });
    pt += txt(v.x + 20, v.y + 16 + tag * 0.8, esc(`(${num(VG[0])}, ${num(VG[1])})`), { size: tag, anchor: 'start' });
    svg += narr(idOf(VG[0], VG[1]), pop(at(2.2), pt));
    return { svg };
  }

  testState() {
    return { f: PF, h: PH, moves: MOVE_XS.map((x) => [[x, fx(x)], [x, hx(x)]]), vertex: VG, focus: FOCUS_IDS };
  }
}
