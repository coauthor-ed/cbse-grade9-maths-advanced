/**
 * ModulusShiftScene - blk-l06-s05 "Moving the modulus graph" (3 beats). SvgScene + shared/RelCast plane parts.
 * y = |x|, y = |x| + 1 and y = |x| - 1 are computed in code (Math.abs): each moved graph's lowest point is found
 * by sampling its formula, the move dy is that lowest y minus the lowest y of y = |x|, the move arrows run from
 * (x, |x|) on the old graph to (x, |x| + dy) on the moved one, and the range chips come from the lowest points.
 * Plane side x -4.5..4.5, y -1.5..5 (equal units, graph paper, f.major 1000), chips in the right column;
 * phone x -3.5..3.5, y -2..5, chips under the plane. O label hidden (the arms of y = |x| - 1 cross its place).
 * y numbers (every 2) are drawn right of the y-axis so the range lanes left of it run clear of them.
 * Equation tags lie along the right arms, inside the plane: y = |x| + 1 on the inner side of its arm, y = |x| on
 * its own dashed arm (the arm broken under it: the middle V has no open side), y = |x| - 1 on the outer side.
 *   b1 (STEP both) y = |x| (graph-f, tone 1, dashed: the original) draws; y = |x| + 1 (graph-up, series 2) slides
 *      up from it, then y = |x| - 1 (graph-down, series 4) slides down; each with its equation tag; from the point
 *      (-2, 2) of y = |x| one move arrow up to (-2, 3) and one down to (-2, 1) (moves, on the left arms, clear of
 *      the tags). Axis numbers 1 and -1 hidden under the corners.
 *   b2 (STEP ranges) two thin lanes left of the y-axis (clear of the rings): ran-up [1, inf) (filled dot at 1,
 *      arrow up, series 2) and ran-down [-1, inf) (filled dot at -1, arrow up, series 4); the lowest points (0, 1)
 *      and (0, -1) ringed; chips "range = [1, inf)" and "range = [-1, inf)" in each graph's colour.
 *   b3 (STEP domain) dom-band: a thin lane just under the x-axis (between ticks and numbers), arrows both ways;
 *      chip "domain = all real numbers".
 * data-narr: graph-f, graph-up, graph-down, moves, ran-up, ran-down, dom-band.
 * Narration focus ids: graph-f graph-up graph-down ran-up ran-down dom-band.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { mathSvg } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, FRAME, MOTION, textOf, arriving, planeFor, plane, graph, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MINUS = '\u2212', INF = '\u221e';
const fx = (x) => Math.abs(x);
// The lowest point of a V, found by sampling its formula (never typed).
const lowOf = (fn) => {
  let b = [0, Infinity];
  for (let i = -800; i <= 800; i++) { const x = i / 100, y = fn(x); if (y < b[1] - 1e-12) b = [x, y]; }
  return [Math.round(b[0] * 100) / 100, Math.round(b[1] * 100) / 100];
};
const num = (v) => (v < 0 ? MINUS : '') + String(Math.abs(v));
const LOW_F = lowOf(fx);
function moved(c, tone, id, ranId, ax) {
  const fn = (x) => fx(x) + c, low = lowOf(fn), dy = low[1] - LOW_F[1];
  const src = `y = |x| ${c < 0 ? MINUS : '+'} ${Math.abs(c)}`;
  return { c, fn, low, dy, tone, id, ranId, ax, src, ink: `var(--sim-series-${tone}-ink, var(--sim-series-${tone}))` };
}
const GU = moved(1, 2, 'graph-up', 'ran-up', -2);
const GD = moved(-1, 4, 'graph-down', 'ran-down', -2);
const FOCUS_IDS = ['graph-f', 'graph-up', 'graph-down', 'moves', 'ran-up', 'ran-down', 'dom-band'];

const SM = (s) => `<tspan style="font-family:'Sim Math', var(--sim-font), sans-serif">${s}</tspan>`;
const f1 = (v) => v.toFixed(1);
const pop = (d, inner) => (d == null ? inner : `<g class="spl-pop" style="--d:${d.toFixed(2)}s">${inner}</g>`);
const fade = (d, inner) => (d == null ? inner : `<g class="spl-in" style="--d:${d.toFixed(2)}s">${inner}</g>`);
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';

/** A filled lowest point with a pale ring and an accent ring; a paper disc under it covers the tick. */
const RING = 16;
function ringDot(f, x, y, ink) {
  const p = f.toPx(x, y), r = 7;
  return `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${RING}" style="fill:var(--sim-bg-surface)"/>`
    + `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${r + 5}" style="fill:${ink};opacity:0.2"/>`
    + `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${RING}" style="fill:none;stroke:var(--sim-accent);stroke-width:3"/>`
    + `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${r}" style="fill:${ink};stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
}

/** The move arrow from (x, |x|) on the old graph to (x, |x| + dy) on the moved one (its tip on the moved graph). */
function moveArrow(f, g) {
  const x = g.ax, y = fx(x), y2 = y + g.dy;
  if (Math.abs(g.fn(x) - y2) > 1e-9) return '';
  const p = f.toPx(x, y), q = f.toPx(x, y2), L = Math.hypot(q.x - p.x, q.y - p.y);
  const ux = (q.x - p.x) / L, uy = (q.y - p.y) / L, s0 = { x: p.x + ux * 8, y: p.y + uy * 8 }, e = { x: q.x - ux * 4, y: q.y - uy * 4 };
  const hs = 15, bx = e.x - ux * hs, by = e.y - uy * hs;
  return `<path d="M${f1(s0.x)} ${f1(s0.y)}L${f1(bx + ux * 2)} ${f1(by + uy * 2)}" style="fill:none;stroke:${g.ink};stroke-width:4.5;stroke-linecap:round"/>`
    + `<path d="M${f1(e.x)} ${f1(e.y)}L${f1(bx - uy * hs * 0.6)} ${f1(by + ux * hs * 0.6)}L${f1(bx + uy * hs * 0.6)} ${f1(by - ux * hs * 0.6)}Z" style="fill:${g.ink}"/>`;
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

export class ModulusShiftScene extends SvgScene {
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.phone.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.phone.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Coordinate plane on graph paper. Beat 1: the graph of y = |x|, a V with its corner at O, dashed; the graph of y = |x| + 1, the same V moved 1 unit up, and y = |x| - 1, the V moved 1 unit down; arrows show a point moving 1 unit up and a point moving 1 unit down. Beat 2: range bands on the y-axis: the range of y = |x| + 1 is [1, infinity), from its lowest point (0, 1) up; the range of y = |x| - 1 is [-1, infinity), from its lowest point (0, -1) up. Beat 3: the domain band covers the whole x-axis: all three graphs have domain all real numbers.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return st.portrait ? FRAME.phone.STAGE : FRAME.side.STAGE; }

  _frame(st) {
    const f = st.portrait
      ? planeFor(st, [-3.5, 3.5], [-2, 5], { labelEvery: 2, top: 30 })
      : planeFor(st, [-4.5, 4.5], [-1.5, 5], { right: 176, labelEvery: 2, alignX: 0.3 });
    f.major = 1000;
    return f;
  }

  _strip(st, f) {
    return st.portrait ? { x: 14, y: f.bottom - 4, w: st.W - 28 } : { x: st.W - 184, y: 40, w: 176 };
  }

  _rangeChip(st, S, g, y, size) {
    const lo = num(g.low[1]);
    if (st.portrait) {
      return chip(S.x, y, S.w, [{ body: `range = [${lo}, ${SM(INF)})`, size, col: g.ink }], { rim: g.ink });
    }
    return chip(S.x, y, S.w, [{ body: 'range =', size: 28, col: g.ink }, { body: `[${lo}, ${SM(INF)})`, size: 30 }], { rim: g.ink });
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const at = (d) => (fr == null ? null : fr + d);
    const P = st.portrait, T = textOf(st), f = this._frame(st), S = this._strip(st, f);
    const tag = P ? T.tag : 28;
    const gs = [GU, GD];
    // y numbers sit right of the y-axis (the range lanes run left of it); 1 and -1 stay hidden under the corners.
    const hideY = [GU.low[1], GD.low[1]];
    const po = { hideNumbers: (v, ax) => ax === 'y', originLabel: null };
    let svg = plane(f, po) + yNumbers(f, 2, hideY);

    // Equation tags along the right arms, inside the plane: y = |x| + 1 on the inner side of its arm, y = |x| on
    // its own (dashed) arm, broken under the tag, y = |x| - 1 on the outer side of its arm. Each sits beside its
    // own curve only; the move arrows are on the left arms.
    const xsU = P ? [2.3, 2.4, 2.2, 2.1] : [2.6, 2.8, 2.4, 2.2];
    const xsF = P ? [2.6, 2.4, 2.8, 2.2] : [3.1, 2.9, 3.3, 2.7];
    const xsD = P ? [2.4, 2.6, 2.2, 2.8] : [2.9, 3.1, 2.7, 3.3];
    const tu = armTag(f, GU.fn, xsU, GU.src, -1, { size: tag, col: GU.ink });
    const tf = armTag(f, fx, xsF, 'y = |x|', 0, { size: tag, tone: 1 });
    const td = armTag(f, GD.fn, xsD, GD.src, 1, { size: tag, col: GD.ink });
    // The original: dashed tone 1 (the bright copies are the moved ones).
    svg += narr('graph-f', fade(at(0), graph(f, fx, { dash: '12 9', width: 4 })) + fade(step === 0 ? at(0.5) : null, tf));
    const tags = [tu, td];
    gs.forEach((g, i) => {
      const curve = graph(f, g.fn, { tone: g.tone });
      const d0 = 1.2 + i * 1.6;
      const slide = step === 0 && fr != null
        ? `<g class="spl-shift" style="--d:${f1(at(d0))}s;--dur:${MOTION.shift}s;--sx:0px;--sy:${f1(g.dy * f.unit)}px">${curve}</g>` : curve;
      svg += narr(g.id, slide + fade(step === 0 ? at(d0 + MOTION.shift) : null, tags[i]));
    });

    if (step === 0) {
      // Both arrows start from the same point (-2, 2) of y = |x|: 1 unit up to y = |x| + 1, 1 unit down to y = |x| - 1.
      const p0 = f.toPx(GU.ax, fx(GU.ax));
      let mv = fade(at(1.2 + MOTION.shift), `<circle cx="${f1(p0.x)}" cy="${f1(p0.y)}" r="6" style="fill:var(--sim-series-1-ink, var(--sim-series-1));stroke:var(--sim-bg-surface);stroke-width:2"/>`);
      gs.forEach((g, i) => { mv += fade(at(1.2 + i * 1.6 + MOTION.shift), moveArrow(f, g)); });
      svg += narr('moves', mv);
    } else if (step === 1) {
      const size = P ? tag : 28;
      let y = S.y;
      gs.forEach((g, i) => {
        // Two thin lanes left of the y-axis, clear of the rings on the axis.
        const b = lane(f, g.low[1], Infinity, 'y', RING + 10 + 16 * i, g.ink, { draw: at(0.2 + i * 1.4) });
        const c = this._rangeChip(st, S, g, y, size);
        y += c.h + (P ? 8 : 14);
        svg += narr(g.ranId, b + pop(at(0.6 + i * 1.4), ringDot(f, g.low[0], g.low[1], g.ink)) + fade(at(0.4 + i * 1.4), c.svg));
      });
    } else {
      const dc = P
        ? chip(S.x, S.y, S.w, [{ body: 'domain = all real numbers', size: tag, col: 'var(--sim-series-5-ink, var(--sim-series-5))' }])
        : chip(S.x, S.y, S.w, [
          { body: 'domain =', size: 28, col: 'var(--sim-series-5-ink, var(--sim-series-5))' },
          { body: 'all real', size: 27 },
          { body: 'numbers', size: 27 },
        ]);
      // A thin lane just under the x-axis (between the ticks and the numbers), arrows both ways.
      svg += narr('dom-band', lane(f, -Infinity, Infinity, 'x', 9, 'var(--sim-series-5-ink, var(--sim-series-5))', { draw: at(0.2) }) + fade(at(0.4), dc.svg));
    }
    return { svg };
  }

  testState() {
    return { up: { low: GU.low, dy: GU.dy }, down: { low: GD.low, dy: GD.dy }, focus: FOCUS_IDS };
  }
}
