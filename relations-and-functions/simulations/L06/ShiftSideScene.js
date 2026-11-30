/**
 * ShiftSideScene - blk-l06-s03 "Moving left and right" (3 beats). SvgScene + shared/RelCast plane parts.
 * y = x^2 and the moved graphs y = (x + k)^2 are computed in code: each moved graph's lowest point is found by
 * sampling its formula, the move dx is that point's x minus the lowest x of y = x^2, the move arrows run from
 * points (x, x^2) of the old graph to (x + dx, x^2), and the chip k comes from the formula.
 * Plane x -4..4 (data -4.4..4.4, no number under an arrowhead), y -1.5..6.4, scene-local uPlane with x and y units
 * set separately (side plane 452 of 680, panel 62%, chip column right; phone full width, chips under it). Every U is
 * drawn up to y = 5 (arrowheads: it goes on; the (x + 2)^2 right arm ends clear right of the y-axis); the strip above holds the equation tags, each above the end of its
 * own outer arm (inside the plane, clear of the axes, numbers and other curves).
 *   b1 (STEP right) y = x^2 faint (tag above its left arm); y = (x - 1)^2 slides in (graph-r, series 2, tag above
 *      its right arm, chip "k = -1"); 2 move arrows 1 unit right from (1, 1) and (2, 4) (no vertex arrow: it
 *      would lie on the x-axis under the ring); lowest point (1, 0) lit (pt-1-0), tag "(1, 0)" under the numbers.
 *   b2 (STEP left) graph-r gone; y = (x + 2)^2 slides in (graph-l, series 4, tag above its left arm; y = x^2's tag
 *      above its right arm); 2 move arrows 2 units left from (-1, 1) and (-2, 4); lowest point (-2, 0) lit
 *      (pt-m2-0), tag "(-2, 0)". No chip.
 *   b3 (STEP rule) both moved graphs with their tags, y = x^2 faint between them (no tag: both ends are taken);
 *      all four move arrows light together (moves) with the rule chip "y = f(x + k)" / "k > 0: left" / "k < 0: right".
 * data-narr: graph-f, graph-r, pt-1-0, graph-l, pt-m2-0, moves.
 * Narration focus ids: graph-r pt-1-0 graph-l pt-m2-0 moves.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { mathSvg, textWidth, planeFrame } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, FRAME, MOTION, textOf, arriving, plane, graph, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MINUS = '\u2212', SQ = '\u00b2';
const sq = (x) => x * x;
// The lowest point of a U, found by sampling its formula (never typed).
const lowOf = (fn) => {
  let b = [0, Infinity];
  for (let i = -800; i <= 800; i++) { const x = i / 100, y = fn(x); if (y < b[1] - 1e-12) b = [x, y]; }
  return [Math.round(b[0] * 100) / 100, Math.round(b[1] * 100) / 100];
};
const num = (v) => (v < 0 ? MINUS : '') + String(Math.abs(v));
const idOf = (x, y) => `pt-${String(x).replace('-', 'm')}-${String(y).replace('-', 'm')}`;
const LOW_F = lowOf(sq);
function moved(k, tone, id, xs) {
  const fn = (x) => sq(x + k), low = lowOf(fn), dx = low[0] - LOW_F[0];
  const src = `y = (x ${k < 0 ? MINUS : '+'} ${Math.abs(k)})${SQ}`;
  return { k, fn, low, dx, tone, id, src, pt: idOf(low[0], low[1]), xs, ink: `var(--sim-series-${tone}-ink, var(--sim-series-${tone}))` };
}
const GR = moved(-1, 2, 'graph-r', [1, 2]);
const GL = moved(2, 4, 'graph-l', [-1, -2]);
const XR = [-4.4, 4.4], YR = [-1.5, 6.4], YTOP = 5, SIDE_W = 452;
/** The x range of a U with lowest point at x = xl, drawn up to YTOP. */
const span = (xl) => [xl - Math.sqrt(YTOP), xl + Math.sqrt(YTOP)];
const FOCUS_IDS = ['graph-f', 'graph-r', 'pt-1-0', 'graph-l', 'pt-m2-0', 'moves'];

const f1 = (v) => v.toFixed(1);
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';
const IT = (s) => `<tspan style="font-style:italic">${s}</tspan>`;
const pop = (d, inner) => (d == null ? inner : `<g class="spl-pop" style="--d:${d.toFixed(2)}s">${inner}</g>`);
const fade = (d, inner) => (d == null ? inner : `<g class="spl-in" style="--d:${d.toFixed(2)}s">${inner}</g>`);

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

function dot(f, x, y, ink, lit) {
  const p = f.toPx(x, y), r = 8;
  let s = `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${r + 6}" style="fill:${ink};opacity:0.2"/>`;
  if (lit) s += `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${r + 9}" style="fill:none;stroke:var(--sim-accent);stroke-width:3"/>`;
  return s + `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${r}" style="fill:${ink};stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
}

/** Move arrows from (x, x^2) on the old graph to (x + dx, x^2) on the moved one (width 5, real heads). */
function moveArrows(f, g) {
  let svg = '';
  const pts = [];
  for (const x of g.xs) {
    const y = sq(x), y2 = g.fn(x + g.dx);
    if (Math.abs(y2 - y) > 1e-9) continue;   // the target must be on the moved graph
    const p = f.toPx(x, y), q = f.toPx(x + g.dx, y), L = Math.hypot(q.x - p.x, q.y - p.y);
    if (L < 20) continue;
    const ux = (q.x - p.x) / L, uy = (q.y - p.y) / L, s0 = { x: p.x + ux * 10, y: p.y + uy * 10 }, e = { x: q.x - ux * 11, y: q.y - uy * 11 };
    const hs = 16, bx = e.x - ux * hs, by = e.y - uy * hs, d = `M${f1(s0.x)} ${f1(s0.y)}L${f1(bx + ux * 2)} ${f1(by + uy * 2)}`;
    svg += `<path d="${d}" style="fill:none;stroke:var(--sim-bg-surface);stroke-width:9;stroke-linecap:round"/>`;
    svg += `<path d="${d}" style="fill:none;stroke:${g.ink};stroke-width:5;stroke-linecap:round"/>`;
    svg += `<path d="M${f1(e.x)} ${f1(e.y)}L${f1(bx - uy * hs * 0.6)} ${f1(by + ux * hs * 0.6)}L${f1(bx + uy * hs * 0.6)} ${f1(by - ux * hs * 0.6)}Z" style="fill:${g.ink};stroke:var(--sim-bg-surface);stroke-width:1.5;paint-order:stroke"/>`;
  }
  return { svg, pts };
}

function chip(x, y, w, rows, o = {}) {
  const pad = 12, lh = rows.map((r) => r.size * 1.4), h = lh.reduce((s, v) => s + v, 0) + pad * 1.2;
  let s = `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.rim ?? 'var(--sim-label-muted)'};stroke-width:2"/>`;
  let cy = y + pad * 0.6;
  rows.forEach((r, i) => {
    cy += lh[i];
    const tx = o.center ? x + w / 2 : x + pad + 4;
    s += `<text x="${f1(tx)}" y="${f1(cy - r.size * 0.3)}" text-anchor="${o.center ? 'middle' : 'start'}" style="fill:${r.col ?? 'var(--sim-label)'};font-size:${r.size}px;font-weight:700;white-space:pre">${r.body}</text>`;
  });
  return { svg: s, h };
}

export class ShiftSideScene extends SvgScene {
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.phone.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.phone.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Coordinate plane on graph paper. Beat 1: the graph of y = x squared, faint, and the graph of y = (x - 1) squared, the same U moved 1 unit right; arrows show points moving 1 unit right; its lowest point is (1, 0); k = -1. Beat 2: the graph of y = (x + 2) squared, the U moved 2 units left; lowest point (-2, 0). Beat 3: both moved graphs with y = x squared between them and all the move arrows; the rule: for y = f(x + k), k greater than 0 moves the graph left, k less than 0 moves it right.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return st.portrait ? FRAME.phone.STAGE : FRAME.side.STAGE; }

  _frame(st) {
    const rect = st.portrait ? { x: 0, y: 0, w: st.W, h: 400 } : { x: 0, y: 0, w: SIDE_W, h: FRAME.side.STAGE };
    return uPlane(st, rect, XR, YR, { x: st.portrait ? 2 : 1, y: 2 });
  }

  _strip(st, f) {
    return st.portrait ? { x: 14, y: f.bottom + 2, w: st.W - 28 } : { x: SIDE_W + 8, y: 130, w: st.W - SIDE_W - 14 };
  }

  /** An equation tag above the end of an arm (end x = ex at YTOP; side -1 left arm, 1 right arm), inside the plot:
   *  its bottom 26 px above the arm's end (clear of the arrowhead), centred on the end, clamped into the plot. */
  _eqTag(f, size, src, ink, ex, side) {
    const m = mathSvg(0, 0, src, { size }), e = f.toPx(ex, YTOP);
    const lo = f.plot.x + 6, hi = f.plot.x + f.plot.w - 6 - m.w;
    const x = Math.min(hi, Math.max(lo, e.x - m.w / 2 + side * 6));
    const base = e.y - 26 - (m.h + m.top);
    return mathSvg(x, base, src, { size, col: ink, halo: true }).svg;
  }

  /** The lowest point's tag on the x-axis: under the number row, centred under the point. */
  _ptTag(f, size, P) {
    const s = `(${num(P[0])}, ${num(P[1])})`, c = f.toPx(P[0], P[1]), w = textWidth(s, size);
    const y = f.oy + f.size + 16 + size * 0.85;
    // Centred under the point, but never across the y-axis (12 px clear of it).
    let x = c.x;
    if (c.x > f.ox) x = Math.max(x, f.ox + 12 + w / 2); else x = Math.min(x, f.ox - 12 - w / 2);
    return `<text x="${f1(x)}" y="${f1(y)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${size}px;font-weight:700;white-space:pre;${HALO}">${esc(s)}</text>`;
  }

  _kChip(st, S, g, size) {
    const body = `${IT('k')} = ${num(g.k)}`;
    const w = st.portrait ? textWidth(`k = ${num(g.k)}`, size) + 40 : S.w;
    const x = st.portrait ? (st.W - w) / 2 : S.x;
    return chip(x, S.y, w, [{ body, size, col: g.ink }], { rim: g.ink, center: true }).svg;
  }

  _ruleChip(st, S, size) {
    const k = IT('k');
    if (st.portrait) {
      const m = mathSvg(0, 0, 'y = f(x + k)', { size });
      const line2 = `${k} &gt; 0: left     ${k} &lt; 0: right`;
      const h = size * 2.9 + 10;
      let s = `<rect x="${f1(S.x)}" y="${f1(S.y)}" width="${f1(S.w)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:var(--sim-label-muted);stroke-width:2"/>`;
      s += mathSvg(st.W / 2 - m.w / 2, S.y + size * 1.25, 'y = f(x + k)', { size }).svg;
      s += `<text x="${f1(st.W / 2)}" y="${f1(S.y + size * 2.55)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${size}px;font-weight:700;white-space:pre">${line2}</text>`;
      return s;
    }
    const pad = 14, h = size * 4.6 + pad;
    let s = `<rect x="${f1(S.x)}" y="${f1(S.y)}" width="${f1(S.w)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:var(--sim-label-muted);stroke-width:2"/>`;
    s += mathSvg(S.x + pad, S.y + pad + size * 0.95, 'y = f(x + k)', { size }).svg;
    s += `<text x="${f1(S.x + pad)}" y="${f1(S.y + pad + size * 2.5)}" style="fill:${GL.ink};font-size:${size}px;font-weight:700;white-space:pre">${k} &gt; 0: left</text>`;
    s += `<text x="${f1(S.x + pad)}" y="${f1(S.y + pad + size * 3.85)}" style="fill:${GR.ink};font-size:${size}px;font-weight:700;white-space:pre">${k} &lt; 0: right</text>`;
    return s;
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const at = (d) => (fr == null ? null : fr + d);
    const P = st.portrait, T = textOf(st), f = this._frame(st), S = this._strip(st, f);
    const tag = P ? T.tag : 26;
    const gs = step === 0 ? [GR] : step === 1 ? [GL] : [GR, GL];
    // Axis numbers under a lit lowest point on the x-axis step aside; O stays (the points sit away from it).
    // Numbers under a lowest point or under a drawn curve step aside (both axes).
    const lows = gs.map((g) => g.low[0]);
    const near = [[sq, ...span(LOW_F[0])], ...gs.map((g) => [g.fn, ...span(g.low[0])])].flatMap(([fn, a, b]) => {
      const out = [];
      for (let x = a; x <= b; x += 0.02) out.push(f.toPx(x, fn(x)));
      return out;
    });
    const hide = (v, ax, b) => (ax === 'x' && lows.some((l) => Math.abs(l - v) < 1e-9))
      || near.some((p) => p.x > b.x - 6 && p.x < b.x + b.w + 6 && p.y > b.y - 6 && p.y < b.y + b.h + 6);
    let svg = plane(f, { hideNumbers: hide, yLabel: '', xLabel: '' }) + yLetter(f);
    const arr = gs.map((g) => moveArrows(f, g));

    // The old graph, faint; its tag above the end of its free arm (b1 left, b2 right; b3 none: both ends taken).
    const [fa, fb] = span(LOW_F[0]);
    let body = graph(f, sq, { faint: true, from: fa, to: fb });
    if (step < 2) {
      const side = step === 0 ? -1 : 1;
      body += `<g style="opacity:0.8">${this._eqTag(f, tag, 'y = x' + SQ, 'var(--sim-series-1-ink, var(--sim-series-1))', side < 0 ? fa : fb, side)}</g>`;
    }
    svg += narr('graph-f', body);
    // Moved graphs: slide in from the old one on arrival; tag above the end of the outer arm.
    gs.forEach((g) => {
      const [a, b] = span(g.low[0]);
      const curve = graph(f, g.fn, { tone: g.tone, from: a, to: b });
      const slide = step < 2 && fr != null
        ? `<g class="spl-shift" style="--d:${f1(at(0.3))}s;--dur:${MOTION.shift}s;--sx:${f1(-g.dx * f.ux)}px;--sy:0px">${curve}</g>` : curve;
      const out = g.dx > 0 ? 1 : -1;
      const kc = step === 0 ? fade(at(0.1), this._kChip(st, S, g, P ? tag : 30)) : '';
      svg += narr(g.id, slide + fade(at(1.3), this._eqTag(f, tag, g.src, g.ink, out > 0 ? b : a, out)) + kc);
    });

    // Move arrows (after the moved graph lands) and the lit lowest points.
    if (step < 2) {
      const g = gs[0];
      svg += narr('moves', fade(at(0.3 + MOTION.shift), arr[0].svg));
      svg += narr(g.pt, pop(at(1.7), dot(f, g.low[0], g.low[1], g.ink, true) + this._ptTag(f, tag, g.low)));
    } else {
      gs.forEach((g) => { svg += dot(f, g.low[0], g.low[1], g.ink, false); });
      svg += narr('moves', fade(at(0.3), arr[0].svg) + fade(at(0.7), arr[1].svg) + fade(at(1.1), this._ruleChip(st, S, P ? tag : 28)));
    }
    return { svg };
  }

  testState() {
    return { right: { k: GR.k, low: GR.low, dx: GR.dx }, left: { k: GL.k, low: GL.low, dx: GL.dx }, focus: FOCUS_IDS };
  }
}
