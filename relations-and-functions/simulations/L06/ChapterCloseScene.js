/**
 * ChapterCloseScene - blk-l06-s09 "The chapter in three lines" (3 beats, chapter close). SvgScene + shared/RelCast.
 * One picture per beat. Everything shown is computed: A x B from A and B, f a subset of it, the function test by
 * kit faults()/isFunction(), y = |x| and y = |x| + 1 from Math.abs, the move dy from the two lowest points, the
 * range chip from the lowest point of y = |x|. Side frame 680 x 420; phone 380 x 640 (stacked: two diagrams in b3).
 *   b1 (STEP chain) left: A x B as a 3 x 3 grid of its 9 pair chips (pairs; row = first element), text 30
 *      design px side / 23 phone; the 3 pairs of f light and the other 6 dim by tone (opacity 0.62, same size)
 *      (relation); right: the arrow diagram A = {1, 2, 3} -> B = {4, 5, 6} with the arrows of
 *      f = {(1, 4), (2, 5), (3, 5)} (relation); then every element of A gets a soft accent ring (function).
 *      Phone: the grid on top, the diagram under it.
 *   b2 (STEP graphs) plane x -3.5..3.5 (phone -3..3), y -1.5..4.5 on graph paper (side: unequal units, uFrame,
 *      plane about 72% of the width); y numbers every 2 right of the y-axis; y = |x| with its points at
 *      x = -2..2 (graph), the domain lane just under the whole x-axis + chip (dom), the range lane [0, inf) left
 *      of the y-axis + chip (ran), then y = |x| + 1 slides up from it in series 2 with 2 move arrows up 1
 *      (moved); the original turns faint. Tags along the right arms inside the plane: "y = |x| + 1" on the
 *      inner side of its arm, "y = |x|" on the outer side of its arm.
 *   b3 (STEP house) two arrow diagrams (side by side; phone stacked; ns 'h-' / 's-'): students {a, b, c, d} ->
 *      houses {H1, H2}, one arrow each, status word "function" (row-house); students -> teams {p, q, r} with
 *      a -> p, a -> q, b -> r, c -> q, d none: a's two arrows lit, d plain then a soft warning ring, status
 *      word "relation" (row-sport). Words "students" / "houses" / "teams" under the ovals.
 * data-narr: pairs relation function graph dom ran moved row-house row-sport (+ kit ids pair-<i>, oval-a/b,
 *   a-<v>, b-<v>, ar-<a>-<b>, ars-<a>; prefixed h- / s- in b3).
 * Narration focus ids: pairs relation function graph dom ran moved row-house row-sport.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { mathSvg, textWidth, planeFrame } from 'simulations/base/kit/SimPlaneSvg.js';
import { elId, arId, isFunction, faults } from 'simulations/base/kit/SimMapSvg.js';
import {
  REL_CAST_CSS, FRAME, MOTION, textOf, arriving, mapFor, planeFor, plane, graph, narr,
} from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MINUS = '\u2212', INF = '\u221e', TIMES = '\u00d7';
const FOCUS_IDS = ['pairs', 'relation', 'function', 'graph', 'dom', 'ran', 'moved', 'row-house', 'row-sport'];

// b1: A, B, A x B (computed) and f, a subset of it.
const A1 = [1, 2, 3], B1 = [4, 5, 6];
const PROD = A1.flatMap((a) => B1.map((b) => [a, b]));
const F1 = [[1, 4], [2, 5], [3, 5]];
const F_IDX = F1.map(([a, b]) => PROD.findIndex((p) => p[0] === a && p[1] === b));
const F_IS_FN = isFunction(A1, F1);

// b2: y = |x| and y = |x| + 1.
const fx = (x) => Math.abs(x);
const lowOf = (fn) => {
  let b = [0, Infinity];
  for (let i = -800; i <= 800; i++) { const x = i / 100, y = fn(x); if (y < b[1] - 1e-12) b = [x, y]; }
  return [Math.round(b[0] * 100) / 100, Math.round(b[1] * 100) / 100];
};
const C2 = 1;
const gx = (x) => fx(x) + C2;
const LOW_F = lowOf(fx), LOW_G = lowOf(gx), DY = LOW_G[1] - LOW_F[1];
const MOVE_X = [-2, 2];
const DOTS_X = [-2, -1, 0, 1, 2];
const G_INK = 'var(--sim-series-2-ink, var(--sim-series-2))';
const DOM_INK = 'var(--sim-series-5-ink, var(--sim-series-5))';
const RAN_INK = 'var(--sim-series-3-ink, var(--sim-series-3))';
const num = (v) => (v < 0 ? MINUS : '') + String(Math.abs(v));

// b3: student -> house (one each) and student -> team (a two, d none).
const STU = ['a', 'b', 'c', 'd'], HOUSE = ['H1', 'H2'], TEAM = ['p', 'q', 'r'];
const P_HOUSE = STU.map((s, i) => [s, HOUSE[i % 2]]);
const P_SPORT = [['a', 'p'], ['a', 'q'], ['b', 'r'], ['c', 'q']];
const SPORT_F = faults(STU, P_SPORT);
const status = (A, pairs) => (isFunction(A, pairs) ? 'function' : 'relation');

const SM = (s) => `<tspan style="font-family:'Sim Math', var(--sim-font), sans-serif">${s}</tspan>`;
const f1 = (v) => v.toFixed(1);
const pop = (d, inner) => (d == null ? inner : `<g class="spl-pop" style="--d:${d.toFixed(2)}s">${inner}</g>`);
const fade = (d, inner) => (d == null ? inner : `<g class="spl-in" style="--d:${d.toFixed(2)}s">${inner}</g>`);
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';

const CSS = `
svg .cc-dim { opacity: 0.62; animation: cc-dim 0.5s ease both; animation-delay: var(--d, 0s); }
@keyframes cc-dim { from { opacity: 1; } to { opacity: 0.62; } }
svg .cc-out { opacity: 0; animation: cc-out 0.5s ease both; animation-delay: var(--d, 0s); }
@keyframes cc-out { from { opacity: 1; } to { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { svg .cc-dim, svg .cc-out { animation: none; } }
`;

/** A plane frame with its own x and y units (o.uy: a fixed y unit, else the rect height; capped at o.cap * ux). */
function uFrame(rect, xr, yr, size, o = {}) {
  const arrow = 16;
  const pad = { l: arrow + 8, r: arrow + 12 + textWidth('x', size), t: arrow + 8 + size, b: arrow + 8 };
  const f = planeFrame(rect, xr, yr, { size, pad, labelEvery: 1 });
  const [x0, x1] = xr, [y0, y1] = yr;
  const aw = rect.w - pad.l - pad.r, ah = rect.h - pad.t - pad.b;
  const ux = aw / (x1 - x0);
  const uy = Math.min(ah / (y1 - y0), o.uy ?? Infinity, (o.cap ?? Infinity) * ux);
  const plot = { x: rect.x + pad.l, y: rect.y + pad.t + (ah - uy * (y1 - y0)) / 2, w: aw, h: uy * (y1 - y0) };
  const px = (x) => plot.x + (x - x0) * ux, py = (y) => plot.y + (y1 - y) * uy;
  const vx = (X) => x0 + (X - plot.x) / ux, vy = (Y) => y1 - (Y - plot.y) / uy;
  Object.assign(f, {
    plot, ux, uy, unit: Math.min(ux, uy), px, py, vx, vy,
    toPx: (x, y) => ({ x: px(x), y: py(y) }), toData: (X, Y) => ({ x: vx(X), y: vy(Y) }),
    ox: px(Math.min(Math.max(0, x0), x1)), oy: py(Math.min(Math.max(0, y0), y1)),
    labelEvery: { x: o.ex ?? 1, y: o.ey ?? 1 }, major: 1000, bottom: plot.y + plot.h + arrow + 8,
  });
  f.text = { tick: size };
  return f;
}

/** A move arrow from (x, |x|) to (x, |x| + dy); its tip must lie on the moved graph. */
function moveArrow(f, x) {
  const y = fx(x), y2 = y + DY;
  if (Math.abs(gx(x) - y2) > 1e-9) return '';
  const p = f.toPx(x, y), q = f.toPx(x, y2), L = Math.hypot(q.x - p.x, q.y - p.y);
  const ux = (q.x - p.x) / L, uy = (q.y - p.y) / L, s0 = { x: p.x + ux * 2, y: p.y + uy * 2 }, e = { x: q.x - ux * 3, y: q.y - uy * 3 };
  const hs = 14, bx = e.x - ux * hs, by = e.y - uy * hs;
  return `<path d="M${f1(s0.x)} ${f1(s0.y)}L${f1(bx + ux * 2)} ${f1(by + uy * 2)}" style="fill:none;stroke:${G_INK};stroke-width:4.5;stroke-linecap:round"/>`
    + `<path d="M${f1(e.x)} ${f1(e.y)}L${f1(bx - uy * hs * 0.55)} ${f1(by + ux * hs * 0.55)}L${f1(bx + uy * hs * 0.55)} ${f1(by - ux * hs * 0.55)}Z" style="fill:${G_INK}"/>`;
}

/**
 * A thin lane beside an axis (domain: off px under the x-axis; range: off px left of the y-axis): filled dot at a
 * finite end (included), an arrowhead at an infinite end (goes on).
 */
function lane(f, lo, hi, axis, off, ink, o = {}) {
  const X = axis === 'x', hl = 15, hw = 7.5;
  const a = Number.isFinite(lo) ? lo : (X ? f.x0 : f.y0), b = Number.isFinite(hi) ? hi : (X ? f.x1 : f.y1);
  const at = (v) => (X ? { x: f.px(v), y: f.oy + off } : { x: f.ox - off, y: f.py(v) });
  const p = at(a), q = at(b), L = Math.hypot(q.x - p.x, q.y - p.y), u = { x: (q.x - p.x) / L, y: (q.y - p.y) / L };
  const head = (tip, d) => {
    const bx = tip.x - d.x * hl, by = tip.y - d.y * hl;
    return `<path d="M${f1(tip.x)} ${f1(tip.y)}L${f1(bx - d.y * hw)} ${f1(by + d.x * hw)}L${f1(bx + d.y * hw)} ${f1(by - d.x * hw)}Z" style="fill:${ink}"/>`;
  };
  const s0 = Number.isFinite(lo) ? p : { x: p.x + u.x * (hl - 2), y: p.y + u.y * (hl - 2) };
  const s1 = Number.isFinite(hi) ? q : { x: q.x - u.x * (hl - 2), y: q.y - u.y * (hl - 2) };
  let s = `<path d="M${f1(s0.x)} ${f1(s0.y)}L${f1(s1.x)} ${f1(s1.y)}" style="fill:none;stroke:${ink};stroke-width:5;stroke-linecap:butt"/>`;
  if (!Number.isFinite(lo)) s += head(p, { x: -u.x, y: -u.y });
  if (!Number.isFinite(hi)) s += head(q, u);
  [[lo, p], [hi, q]].forEach(([v, c]) => {
    if (Number.isFinite(v)) s += `<circle cx="${f1(c.x)}" cy="${f1(c.y)}" r="7" style="fill:${ink};stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
  });
  return o.draw == null ? s : `<g class="spl-in" style="--d:${o.draw.toFixed(2)}s">${s}</g>`;
}

/** y-axis numbers drawn right of the axis (the range lanes run left of it), every e; none in hide or on an arrowhead. */
function yNumbers(f, e, hide) {
  const size = f.size;
  let svg = '';
  for (let v = Math.ceil(f.y0 / e) * e; v <= f.y1 + 1e-9; v += e) {
    if (Math.abs(v) < 1e-9 || hide.some((h) => Math.abs(h - v) < 1e-9) || f.py(v) < f.plot.y + size * 0.5) continue;
    if (f.py(v) - f.oy < size + 10 && v < 0) continue;   // in the band of the x numbers
    svg += `<text x="${f1(f.ox + 9)}" y="${f1(f.py(v) + size * 0.36)}" style="fill:var(--sim-label-muted);font-size:${size}px;${HALO}">${num(v)}</text>`;
  }
  return svg;
}

/**
 * An equation tag set along an arm of its own V (rotated to the arm), side 1: off the arm on the outer (lower
 * right) side, -1: on the inner side, 0: on the arm itself with the arm broken under it (paper knock-out).
 * The arm point is the first of xs whose tag stays inside the plot and clear of the x-axis.
 */
function armTag(f, fn, xs, src, side, o) {
  const m = mathSvg(0, 0, src, { size: o.size });
  const ux = f.px(1) - f.px(0), uy = f.py(0) - f.py(1), L = Math.hypot(ux, uy);
  const ang = Math.atan2(-uy, ux) * 180 / Math.PI, n = { x: uy / L, y: ux / L };
  const d = { x: ux / L, y: -uy / L }, off = side * (m.h / 2 + 12);
  for (const xa of xs) {
    const P = f.toPx(xa, fn(xa)), c = { x: P.x + n.x * off, y: P.y + n.y * off };
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ x: c.x + d.x * i * m.w / 2 + n.x * j * m.h / 2, y: c.y + d.y * i * m.w / 2 + n.y * j * m.h / 2 }));
    const ok = corners.every((q) => q.x > f.plot.x + 4 && q.x < f.plot.x + f.plot.w - 4 && q.y > f.plot.y + 4 && q.y < f.oy - 12);
    if (!ok && xa !== xs[xs.length - 1]) continue;
    const ko = side === 0 ? `<rect x="${f1(-m.w / 2 - 8)}" y="${f1(-m.h / 2 - 3)}" width="${f1(m.w + 16)}" height="${f1(m.h + 6)}" rx="8" style="fill:var(--sim-bg-surface)"/>` : '';
    const body = mathSvg(-m.w / 2, -m.h / 2 - m.top, src, o.tone != null ? { size: o.size, tone: o.tone, halo: true } : { size: o.size, col: o.col, halo: true }).svg;
    return `<g transform="translate(${f1(c.x)} ${f1(c.y)}) rotate(${f1(ang)})">${ko}${body}</g>`;
  }
  return '';
}

function chip(x, y, w, rows, o = {}) {
  const pad = 12, lh = rows.map((r) => r.size * 1.4), h = lh.reduce((s, v) => s + v, 0) + pad * 1.2;
  let s = `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.rim ?? 'var(--sim-label-muted)'};stroke-width:2"/>`;
  let cy = y + pad * 0.6;
  rows.forEach((r, i) => {
    cy += lh[i];
    s += `<text x="${f1(x + pad + 4)}" y="${f1(cy - r.size * 0.3)}" style="fill:${r.col ?? 'var(--sim-label)'};font-size:${r.size}px;font-weight:700;white-space:pre">${r.body}</text>`;
  });
  return { svg: s, h };
}

/** Wrap the kit's arrow run (data-narr ars-*) in one group with the given ids. */
function wrapArrows(svg, ids) {
  const i = svg.indexOf('<g data-narr="ars-');
  if (i < 0) return svg;
  const rest = svg.slice(i);
  const j = rest.search(/<g data-narr="[ab]-/);
  if (j < 0) return svg;
  return svg.slice(0, i) + `<g data-narr="${ids}">` + rest.slice(0, j) + '</g>' + rest.slice(j);
}

export class ChapterCloseScene extends SvgScene {
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.stacked.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.stacked.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Beat 1: the cartesian product A x B of A = {1, 2, 3} and B = {4, 5, 6}, nine ordered pairs; the three pairs (1, 4), (2, 5), (3, 5) are lit: they form a relation f, drawn as an arrow diagram from A to B; every element of A has exactly one arrow, so f is a function. Beat 2: the graph of y = |x| on graph paper, its domain band along the whole x-axis, its range band [0, infinity) on the y-axis, and the graph of y = |x| + 1, the same V moved 1 unit up. Beat 3: two arrow diagrams. Students a, b, c, d to houses H1, H2, one arrow each: a function. Students to sports teams p, q, r: a goes to p and q, b to r, c to q, d to none: only a relation.';

  css() { return REL_CAST_CSS + CSS; }

  stageHeight(st) { return st.portrait ? FRAME.stacked.STAGE : FRAME.side.STAGE; }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const at = (d) => (fr == null ? null : fr + d);
    if (step === 0) return { svg: this._chain(st, at) };
    if (step === 1) return { svg: this._graphs(st, at) };
    return { svg: this._house(st, at) };
  }

  // -- b1: A x B, the relation f in it, f as a function --------------------------------------------------
  _chain(st, at) {
    const P = st.portrait, stage = this.stageHeight(st);
    // A x B as a 3 x 3 grid of pair chips (row = first element, column = second element): large text; the 6 pairs
    // outside f dim by tone (muted rim, lower opacity), never by size.
    let size = P ? 23 : 30;
    const gw = P ? st.W - 40 : 338;
    let cw = textWidth('(1, 4)', size) + size * 0.7, gx = size * 0.4;
    if (cw * 3 + gx * 2 > gw) { size = Math.max(P ? 21 : 27, size * gw / (cw * 3 + gx * 2)); cw = textWidth('(1, 4)', size) + size * 0.7; gx = size * 0.4; }
    const chipH = size * 1.5, gy = size * 0.42, headH = size * 1.7;
    const rw = cw * 3 + gx * 2, rh = chipH * 3 + gy * 2;
    const rx = P ? (st.W - rw) / 2 : 14;
    const ry = P ? 16 + headH : Math.round((stage - rh - headH) / 2 + headH);
    const dimAt = at(0.7), boxes = [];
    let rs = '';
    PROD.forEach(([a, v], i) => {
      const bx = { x: rx + (i % 3) * (cw + gx), y: ry + Math.floor(i / 3) * (chipH + gy), w: cw, h: chipH };
      boxes.push(bx);
      const g = `<rect x="${f1(bx.x)}" y="${f1(bx.y)}" width="${f1(cw)}" height="${f1(chipH)}" rx="${f1(size * 0.32)}" style="fill:var(--sim-bg-surface);stroke:var(--sim-stroke);stroke-width:2"/>`
        + `<text x="${f1(bx.x + cw / 2)}" y="${f1(bx.y + chipH / 2 + size * 0.35)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${size}px;font-weight:700;white-space:pre">(${a}, ${v})</text>`;
      const inner = pop(at(0.08 * i), g);
      const dim = F_IDX.includes(i) ? '' : (dimAt == null ? ' style="opacity:0.62"' : ` class="cc-dim" style="--d:${dimAt.toFixed(2)}s"`);
      rs += `<g data-narr="pair-${i}"${dim}>${inner}</g>`;
    });
    const head = `<text x="${f1(rx)}" y="${f1(ry - size * 0.6)}" style="fill:var(--sim-label);font-size:${size}px;font-weight:800">A ${TIMES} B</text>`;
    let svg = `<g data-narr="pairs">${fade(at(0), head)}${rs}</g>`;
    const r = { boxes };
    // f's pairs, lit over the grid (relation).
    let lit = '';
    F_IDX.forEach((i) => {
      const bb = r.boxes[i], [a, v] = PROD[i];
      lit += `<rect x="${f1(bb.x)}" y="${f1(bb.y)}" width="${f1(bb.w)}" height="${f1(bb.h)}" rx="${f1(size * 0.32)}" style="fill:color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));stroke:var(--sim-accent);stroke-width:3.5"/>`
        + `<text x="${f1(bb.x + bb.w / 2)}" y="${f1(bb.y + bb.h / 2 + size * 0.35)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${size}px;font-weight:700;white-space:pre">(${a}, ${v})</text>`;
    });
    svg += `<g data-narr="relation">${fade(at(0.7), lit)}</g>`;
    // The arrow diagram of f.
    const box = P ? { x: 0, y: ry + rh + 20, w: st.W, h: stage - (ry + rh + 20) } : { x: rx + rw + 12, y: 0, w: st.W - rx - rw - 12, h: stage };
    // Arrival paced so the arrows and rings have landed by about 2.5 s.
    const mapAt = 0.75, each1 = 0.32;
    const m = mapFor(st, A1, B1, F1, { box, draw: at(mapAt), each: each1 });
    svg += wrapArrows(m.svg, 'relation function');
    // Every element of A: a soft ring with its one arrow (function), only when f passes the test.
    if (F_IS_FN) {
      let rings = '';
      A1.forEach((a, i) => {
        const it = m.L.el(elId('a', a)), rr = Math.max(it.w / 2 + m.L.size * 0.38, m.L.size * 0.8) + 4;
        rings += pop(at(mapAt + (F1.length - 0.2) * each1 + 0.05 + i * 0.08), `<circle cx="${f1(it.x)}" cy="${f1(it.y)}" r="${f1(rr)}" style="fill:none;stroke:var(--sim-accent);stroke-width:3.5"/>`);
      });
      svg += `<g data-narr="function">${rings}</g>`;
    }
    return svg;
  }

  // -- b2: the graph, its domain and range, and a moved copy ------------------------------------------------
  _frame(st) {
    const f = st.portrait
      ? planeFor(st, [-3, 3], [-1.5, 4.5], { labelEvery: 2, top: 30 })
      : uFrame({ x: 0, y: 0, w: st.W - 192, h: FRAME.side.STAGE }, [-3.5, 3.5], [-1.5, 4.5], textOf(st).tick, { ex: 2, ey: 2 });
    f.major = 1000;
    return f;
  }

  _graphs(st, at) {
    const P = st.portrait, T = textOf(st), f = this._frame(st);
    const tag = P ? T.tag : 28;
    // y numbers (every 2) right of the y-axis: the range lane runs left of it.
    const po = { hideNumbers: (v, ax) => ax === 'y', originLabel: null };
    let svg = plane(f, po) + yNumbers(f, 2, [LOW_G[1]]);
    const S = P ? { x: 14, y: f.bottom + 6, w: st.W - 28 } : { x: st.W - 184, y: 40, w: 176 };

    // Equation tags along the right arms, inside the plane: y = |x| + 1 on the inner (open) side of its arm,
    // y = |x| on the outer (open) side of its arm, each beside its own curve only (the move arrows sit between).
    const tg = armTag(f, gx, P ? [1.9, 1.7, 2.1, 1.5] : [2.3, 2.4, 2.2, 2.0], 'y = |x| + 1', -1, { size: tag, col: G_INK });
    const tf = armTag(f, fx, P ? [2.4, 2.6, 2.2, 2.0] : [2.5, 2.7, 2.3, 2.1], 'y = |x|', 1, { size: tag, tone: 1 });
    // The graph of y = |x|: its points at whole x, then the curve; solid until the moved copy lands, then faint (kit dash with pathLength 1 draws solid).
    const tMove = 1.9;
    let dots = '';
    DOTS_X.forEach((x, i) => {
      const p = f.toPx(x, fx(x));
      dots += pop(at(0.05 + i * 0.1), `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="11" style="fill:var(--sim-series-1);opacity:0.22"/>`
        + `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="6.5" style="fill:var(--sim-series-1-ink, var(--sim-series-1));stroke:var(--sim-bg-surface);stroke-width:2"/>`);
    });
    const solid = at(0) == null ? '' : `<g class="cc-out" style="--d:${f1(at(tMove + MOTION.shift))}s">${graph(f, fx, { draw: at(0.5) })}</g>`;
    const dashed = at(0) == null ? graph(f, fx, { faint: true })
      : `<g class="spl-in" style="--d:${f1(at(tMove + MOTION.shift))}s">${graph(f, fx, { faint: true })}</g>`;
    svg += narr('graph', dashed + solid + dots + fade(at(0.9), tf));

    // Domain: the whole x-axis. Range: from the lowest point up, left of the y-axis.
    const domChip = P
      ? chip(S.x, S.y, S.w, [{ body: 'domain = all real numbers', size: tag, col: DOM_INK }], { rim: DOM_INK })
      : chip(S.x, S.y, S.w, [{ body: 'domain =', size: 28, col: DOM_INK }, { body: 'all real', size: 27 }, { body: 'numbers', size: 27 }], { rim: DOM_INK });
    svg += narr('dom', lane(f, -Infinity, Infinity, 'x', 9, DOM_INK, { draw: at(1.0) }) + fade(at(1.1), domChip.svg));
    const ry = S.y + domChip.h + (P ? 8 : 14);
    const lo = num(LOW_F[1]);
    const ranChip = P
      ? chip(S.x, ry, S.w, [{ body: `range = [${lo}, ${SM(INF)})`, size: tag, col: RAN_INK }], { rim: RAN_INK })
      : chip(S.x, ry, S.w, [{ body: 'range =', size: 28, col: RAN_INK }, { body: `[${lo}, ${SM(INF)})`, size: 30 }], { rim: RAN_INK });
    const rb = lane(f, LOW_F[1], Infinity, 'y', 26, RAN_INK, { draw: at(1.4) });
    svg += narr('ran', rb + fade(at(1.5), ranChip.svg));

    // The moved copy y = |x| + 1 slides up from y = |x|; then the move arrows.
    const curve = graph(f, gx, { tone: 2 });
    const slide = at(0) != null ? `<g class="spl-shift" style="--d:${f1(at(tMove))}s;--dur:${MOTION.shift}s;--sx:0px;--sy:${f1(DY * (f.uy ?? f.unit))}px">${curve}</g>` : curve;
    let mv = '';
    MOVE_X.forEach((x, i) => { mv += fade(at(tMove + MOTION.shift + 0.1 + i * 0.2), moveArrow(f, x)); });
    svg += narr('moved', slide + mv + fade(at(tMove + MOTION.shift), tg));
    return svg;
  }

  // -- b3: student -> house (function) and student -> team (relation) --------------------------------------
  _house(st, at) {
    const P = st.portrait, T = textOf(st), stage = this.stageHeight(st);
    const ws = P ? T.label : 26, tagS = P ? 24 : 28;
    const rows = [
      { id: 'row-house', ns: 'h-', B: HOUSE, pairs: P_HOUSE, words: ['students', 'houses'], o: {} },
      { id: 'row-sport', ns: 's-', B: TEAM, pairs: P_SPORT, words: ['students', 'teams'],
        o: { lit: SPORT_F.manyImages.flatMap((a) => P_SPORT.filter((p) => p[0] === a).map((p) => arId(p[0], p[1]))).concat(SPORT_F.manyImages.map((a) => elId('a', a))) } },
    ];
    let svg = '';
    if (!P) svg += `<line x1="${f1(st.W / 2)}" y1="24" x2="${f1(st.W / 2)}" y2="${f1(stage - 16)}" style="stroke:var(--sim-stroke);stroke-width:2;stroke-dasharray:4 8;opacity:0.7"/>`;
    rows.forEach((R, k) => {
      const half = P ? { x: 0, y: k * stage / 2, w: st.W, h: stage / 2 } : { x: k * st.W / 2, y: 0, w: st.W / 2, h: stage };
      const top = tagS * 1.5, bot = ws * 1.6;
      const box = { x: half.x + (P ? 30 : 6), y: half.y + top, w: half.w - (P ? 60 : 12), h: half.h - top - bot };
      // Arrival paced so both rows (arrows, ring, status words) have landed by about 2.5 s.
      const d0 = k * 0.7, each = 0.28;
      const m = mapFor(st, STU, R.B, R.pairs, { box, names: false, draw: at(d0), each, ...R.o, ns: R.ns });
      let g = m.svg;
      // Words under the ovals.
      [m.L.a, m.L.b].forEach((S, j) => {
        g += `<text x="${f1(S.cx)}" y="${f1(S.cy + S.ry + ws * 1.15)}" text-anchor="middle" style="fill:var(--sim-label-muted);font-size:${ws}px;font-weight:700;${HALO}">${R.words[j]}</text>`;
      });
      // A no-image student: a soft warning ring once the arrows are in.
      const fl = faults(STU, R.pairs);
      fl.noImage.forEach((a) => {
        const it = m.L.el(elId('a', a)), rr = Math.max(it.w / 2 + m.L.size * 0.38, m.L.size * 0.8) + 4;
        g += pop(at(d0 + R.pairs.length * each + 0.1), `<circle cx="${f1(it.x)}" cy="${f1(it.y)}" r="${f1(rr)}" style="fill:none;stroke:var(--sim-warning);stroke-width:3.5"/>`);
      });
      // Status word over the row, computed by the function test.
      const word = status(STU, R.pairs), col = word === 'function' ? 'var(--sim-accent)' : 'var(--sim-label)';
      g += fade(at(d0 + R.pairs.length * each), `<text x="${f1(half.x + half.w / 2)}" y="${f1(half.y + tagS * 1.05)}" text-anchor="middle" style="fill:${col};font-size:${tagS}px;font-weight:800;${HALO}">${word}</text>`);
      svg += `<g data-narr="${R.id}">${g}</g>`;
    });
    return svg;
  }

  testState() {
    return {
      focus: FOCUS_IDS, product: PROD.length, f: F1, fIsFunction: F_IS_FN, dy: DY, low: LOW_F, lowMoved: LOW_G,
      house: status(STU, P_HOUSE), sport: status(STU, P_SPORT), sportFaults: SPORT_F,
    };
  }
}
