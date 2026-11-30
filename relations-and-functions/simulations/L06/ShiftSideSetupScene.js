/**
 * ShiftSideSetupScene - blk-l06-s02 predict SETUP "Inside the bracket" (one static picture, no answer shown).
 * Plane x -4..4 (data -4.4..4.4 so no number sits under an arrowhead; labels every 1), y -2..6 (labels every 2),
 * scene-local uPlane with x and y units set separately: side plane 452 of 680 (panel 62%), phone full width.
 * Graph paper, f.major 1000, y = x^2 only (computed): the curve, its
 * tag "y = x^2" beside it and its lowest point (0, 0) marked (found by sampling the formula), tag "(0, 0)".
 * Chip column (side: right strip; phone: under the plane): a plain label chip "y = (x - 1)^2" in the label
 * colour. Nothing of the moved graph: no arrow, no second curve, no point at x = 1, no tint that hints.
 * data-narr: graph-f, label.
 * Narration focus ids: graph-f label
 * Completion: none (setup picture, no learner action).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { mathSvg, textWidth, tickBoxes, planeFrame } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, FRAME, textOf, arriving, plane, graph, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }]];
const MINUS = '\u2212', SQ = '\u00b2';
const sq = (x) => x * x;
const lowOf = (fn) => {
  let b = [0, Infinity];
  for (let i = -800; i <= 800; i++) { const x = i / 100, y = fn(x); if (y < b[1] - 1e-12) b = [x, y]; }
  return [Math.round(b[0] * 100) / 100, Math.round(b[1] * 100) / 100];
};
const LOW = lowOf(sq);
const K = -1;
const LABEL = `y = (x ${K < 0 ? MINUS : '+'} ${Math.abs(K)})${SQ}`;
const num = (v) => (v < 0 ? MINUS : '') + String(Math.abs(v));
const FOCUS_IDS = ['graph-f', 'label'];

const f1 = (v) => v.toFixed(1);
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';
const INK1 = 'var(--sim-series-1-ink, var(--sim-series-1))';
const fade = (d, inner) => (d == null ? inner : `<g class="spl-in" style="--d:${d.toFixed(2)}s">${inner}</g>`);
const hits = (a, b, m = 0) => a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;
const boxDist = (b, p) => Math.hypot(Math.max(b.x - p.x, 0, p.x - (b.x + b.w)), Math.max(b.y - p.y, 0, p.y - (b.y + b.h)));

const SIDE_W = 452;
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

function samplePx(f, fn) {
  const out = [];
  for (let x = f.x0; x <= f.x1 + 1e-9; x += 0.03) { const y = fn(x); if (y >= f.y0 - 0.05 && y <= f.y1 + 0.05) out.push(f.toPx(x, y)); }
  return out;
}
function findSpot(f, w0, h, o) {
  const P = o.area ?? f.plot, w = w0 * 1.08 + 4;
  let best = null, bs = Infinity;
  for (let x = P.x + 4; x + w <= P.x + P.w - 4; x += 4) {
    for (let y = P.y + 4; y + h <= P.y + P.h - 4; y += 4) {
      const s = Math.hypot(x + w / 2 - o.pref.x, y + h / 2 - o.pref.y);
      if (s >= bs) continue;
      const b = { x, y, w, h };
      if (o.boxes.some((q) => hits(b, q, 10))) continue;
      let d = Infinity;
      for (const p of o.own) { const v = boxDist(b, p); if (v < d) d = v; }
      if (d < (o.min ?? 10) || d > (o.max ?? 48)) continue;
      if ((o.others ?? []).some((p) => boxDist(b, p) < (o.clear ?? 12))) continue;
      best = b; bs = s;
    }
  }
  if (best) best.x += (w - w0) / 2;
  return best ? { ...best, w: w0 } : { x: o.pref.x - w0 / 2, y: o.pref.y - h / 2, w: w0, h };
}

export class ShiftSideSetupScene extends SvgScene {
  static hostRole = 'setup';
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.phone.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.phone.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Coordinate plane on graph paper with the U-shaped graph of y = x squared; its lowest point (0, 0) is marked. Beside the plane, the equation y = (x - 1) squared.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return st.portrait ? FRAME.phone.STAGE : FRAME.side.STAGE; }

  _frame(st) {
    const rect = st.portrait ? { x: 0, y: 0, w: st.W, h: 400 } : { x: 0, y: 0, w: SIDE_W, h: FRAME.side.STAGE };
    return uPlane(st, rect, [-4.4, 4.4], [-2, 6], { x: st.portrait ? 2 : 1, y: 2 });
  }

  paint(st) {
    const fr = arriving(this, 0) ? 0.2 : null;
    const at = (d) => (fr == null ? null : fr + d);
    const P = st.portrait, T = textOf(st), f = this._frame(st);
    const tag = P ? T.tag : 28;
    const po = { originLabel: null, yLabel: '', xLabel: '' };
    let svg = plane(f, po) + yLetter(f);
    const boxes = tickBoxes(f, po);
    const own = samplePx(f, sq);
    const c = f.toPx(LOW[0], LOW[1]);

    // Lowest point and its tag (below-right of O, clear of the curve).
    const ps = `(${num(LOW[0])}, ${num(LOW[1])})`, pw = textWidth(ps, tag), ph = tag * 0.94;
    const pb = findSpot(f, pw, ph, { own: [c], others: own.filter((p) => Math.hypot(p.x - c.x, p.y - c.y) > 30), boxes, pref: { x: c.x + pw * 0.6, y: c.y + tag * 1.9 }, min: 16, max: 56 });
    // Equation tag beside the right arm, near the top.
    const m = mathSvg(0, 0, 'y = x' + SQ, { size: tag });
    const yAxis = Array.from({ length: 40 }, (_, i) => f.toPx(0, f.y0 + (f.y1 - f.y0) * i / 39));
    const eb = findSpot(f, m.w, m.h, { own, others: yAxis, clear: 8, boxes: boxes.concat([pb]), pref: P ? f.toPx(3.0, 3.0) : f.toPx(3.2, 3.6), min: 10, max: 30 });

    let g = graph(f, sq, { draw: at(0), dur: 1.2 });
    g += fade(at(1.1), mathSvg(eb.x, eb.y - m.top, 'y = x' + SQ, { size: tag, col: INK1, halo: true }).svg);
    let d = `<circle cx="${f1(c.x)}" cy="${f1(c.y)}" r="14" style="fill:${INK1};opacity:0.2"/>`;
    d += `<circle cx="${f1(c.x)}" cy="${f1(c.y)}" r="8" style="fill:${INK1};stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
    d += `<text x="${f1(pb.x + pw / 2)}" y="${f1(pb.y + tag * 0.82)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${tag}px;font-weight:700;white-space:pre;${HALO}">${esc(ps)}</text>`;
    g += fade(at(1.3), d);
    svg += narr('graph-f', g);

    // The label chip: plain, the label colour (no hint).
    const ls = P ? T.tag + 4 : 28, lm = mathSvg(0, 0, LABEL, { size: ls });
    const w = lm.w + (P ? 40 : 28), h = ls * 1.9;
    const x = P ? (st.W - w) / 2 : SIDE_W + 6 + (st.W - SIDE_W - 10 - w) / 2, y = P ? f.bottom + 6 : f.plot.y + f.plot.h / 2 - h / 2;
    let chip = `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:var(--sim-label-muted);stroke-width:2"/>`;
    chip += mathSvg(x + (w - lm.w) / 2, y + h / 2 + ls * 0.34, LABEL, { size: ls, col: 'var(--sim-label)' }).svg;
    svg += narr('label', fade(at(1.6), chip));
    return { svg };
  }

  testState() { return { low: LOW, label: LABEL, focus: FOCUS_IDS }; }
}
