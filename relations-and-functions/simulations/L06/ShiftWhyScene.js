/**
 * ShiftWhyScene - blk-l06-s04 "Why it moves right: worked" (3 beats). SvgScene + shared/RelCast plane parts.
 * f(x) = x^2 and g(x) = f(x - 1) = (x - 1)^2 computed in code; every pair, value, arrow and the check come from them.
 * Plane x -2.8..4.8 (labels -2, 2, 4), y -0.5..5.2 (labels 2, 4; the curves stop at 4.5 with arrowheads, the strip
 * above holds the b3 check tag), scene-local uPlane with x and y units set separately (side plane 470 of 680, x unit
 * about 53, y unit about 65; phone full width). O hidden (the dot at (0, 0) marks it). y = x^2 faint, y = (x - 1)^2
 * bright (tone 2), both drawn at rest in every beat; tags inside the plane: "y = x^2" left of its left arm, low;
 * "y = (x - 1)^2" right of its right arm, low (the open side).
 *   b1 (STEP working) ONE chip that ticks through x = 1, 2, 3 (0.9 s each, rests on 3): "x = 1: (1 - 1)^2 = 0" ...;
 *      with each tick a dot on (x - 1)^2 at (x, value), a dot on x^2 at (x - 1, value) and a short arrow right
 *      between them. Cold landing: chip on x = 3, all three pairs and arrows at rest.
 *   b2 (STEP moves) the three move arrows (0, 0)->(1, 0), (1, 1)->(2, 1), (2, 4)->(3, 4) lit together (thicker),
 *      tag "1 unit" / "right" right of the middle arrow's head, clear of the arm. The (0, 0) pair lies on the
 *      x-axis: its arrow runs along y = 0 between the two dots over a paper halo (O hidden).
 *   b3 (STEP check) the pair (-2, 4) on x^2 and (-1, 4) on (x - 1)^2 lit with the arrow between them, tag "(-1, 4)"
 *      in the strip above the arm ends (inside the plane) and a small tick; the three earlier pairs dimmed.
 * Side 680 x 440: plane left (69% of the width), chip column right. Phone 380 x 520: plane full width, chip under it.
 * data-narr: graph-f, graph-g, chip, pairs, moves, check.
 * Narration focus ids: chip moves check.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { textWidth, fmtCoord, planeFrame } from 'simulations/base/kit/SimPlaneSvg.js';
import { tickIcon } from 'simulations/base/kit/SimPlaneCast.js';
import { REL_CAST_CSS, textOf, arriving, plane, graph, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const SQ = '\u00b2', MINUS = '\u2212';
const SH = 1;                                   // the move: g(x) = f(x - SH)
const fx = (x) => x * x;
const gx = (x) => fx(x - SH);
const XR = [-2.8, 4.8], YR = [-0.5, 5.2];
const TOP = 4.5;                                // the curves stop here (arrowheads); the strip above holds a tag
const SIDE_W = 470;
const TICK_XS = [1, 2, 3];                      // the worked x values of the slide
// Each pair: the point of x^2 at (x - SH, v) and the point of (x - 1)^2 at (x, v), same v (checked in code).
const PAIRS = TICK_XS.map((x) => ({ x, v: gx(x), src: [x - SH, fx(x - SH)], dst: [x, gx(x)] }));
const CX = -1;                                  // the check: x = -1
const CHECK = { x: CX, v: gx(CX), src: [CX - SH, fx(CX - SH)], dst: [CX, gx(CX)] };
const FOCUS_IDS = ['chip', 'moves', 'check'];
const TICK_S = 0.9;

const num = (v) => (v < 0 ? MINUS : '') + fmtCoord(Math.abs(v));
const f1 = (v) => v.toFixed(1);
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';
const INK1 = 'var(--sim-series-1-ink, var(--sim-series-1))';
const INK2 = 'var(--sim-series-2-ink, var(--sim-series-2))';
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

function txt(x, y, body, o = {}) {
  return `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${o.anchor ?? 'middle'}" style="fill:${o.col ?? 'var(--sim-label)'};font-size:${o.size}px;font-weight:${o.weight ?? 700};white-space:pre;${HALO}">${body}</text>`;
}
/** A plane point: filled dot with a pale ring in its graph's tone. */
function dot(f, P, tone, o = {}) {
  const p = f.toPx(P[0], P[1]), r = 6.5, c = `var(--sim-series-${tone})`;
  let s = `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r + 5)}" style="fill:${c};opacity:${o.faint ? 0.16 : 0.24}"/>`;
  if (o.lit) s += `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r + 8)}" style="fill:none;stroke:var(--sim-accent);stroke-width:3"/>`;
  s += `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r)}" style="fill:${c};stroke:var(--sim-bg-surface);stroke-width:2.5;opacity:${o.faint ? 0.75 : 1}"/>`;
  return s;
}
/** The move arrow of a pair: from the old point's centre (under its dot) to just before the new point, over a
 *  paper halo (on the x-axis it covers the axis line between the two dots). Same length and direction for every pair. */
function moveArrow(f, pr, o = {}) {
  const a = f.toPx(pr.src[0], pr.src[1]), b = f.toPx(pr.dst[0], pr.dst[1]);
  const w = o.w ?? 4, hs = Math.max(14, w * 3.2);
  const y = a.y, x0 = a.x, tip = b.x - 12, d = `M${f1(x0)} ${f1(y)}H${f1(tip - hs + 2)}`;
  return `<path d="${d}" style="fill:none;stroke:var(--sim-bg-surface);stroke-width:${w + 5};stroke-linecap:round"/>`
    + `<path d="${d}" style="fill:none;stroke:var(--sim-accent);stroke-width:${w};stroke-linecap:round"/>`
    + `<path d="M${f1(tip)} ${f1(y)}L${f1(tip - hs)} ${f1(y - hs * 0.55)}L${f1(tip - hs)} ${f1(y + hs * 0.55)}Z" style="fill:var(--sim-accent)"/>`;
}
/** Chip box with rows [{ body, plain, size, col }]. */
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

export class ShiftWhyScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 440;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper with y = x squared drawn faint and y = (x - 1) squared drawn bright. At x = 1, 2, 3 the new graph has the values 0, 1, 4, the values x squared has at x = 0, 1, 2: arrows 1 unit long point right from (0, 0) to (1, 0), (1, 1) to (2, 1) and (2, 4) to (3, 4). Check: (-1, 4) on the new graph matches (-2, 4) on x squared, one unit to the left.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return st.portrait ? 496 : 416; }

  _frame(st) {
    const rect = st.portrait ? { x: 0, y: 0, w: st.W, h: 436 } : { x: 0, y: 0, w: SIDE_W, h: 416 };
    return uPlane(st, rect, XR, YR, { x: 2, y: 2 });
  }

  /** The chip rows for tick i (side: two rows; phone: one row). Computed from g. */
  _chipRows(st, i) {
    const x = TICK_XS[i], v = gx(x), size = st.portrait ? textOf(st).tag : 27;
    const head = `${IT('x')} = ${num(x)}:`, headP = `x = ${num(x)}:`;
    const work = `(${num(x)} ${MINUS} ${SH})${SQ} = ${num(v)}`;
    if (st.portrait) return [{ body: `${head} ${work}`, plain: `${headP} ${work}`, size }];
    return [{ body: head, plain: headP, size: 28, col: 'var(--sim-accent)' }, { body: work, plain: work, size }];
  }

  _chip(st, f, fr) {
    const P = st.portrait;
    const rowsAll = TICK_XS.map((_, i) => this._chipRows(st, i));
    const w = Math.max(...rowsAll.map((rows) => Math.max(...rows.map((r) => textWidth(r.plain, r.size))))) + 24;
    const x = P ? (st.W - w) / 2 : st.W - 6 - w, y = P ? f.bottom + 6 : 14;
    let s = '';
    rowsAll.forEach((rows, i) => {
      const c = chip(x, y, rows, { w }).svg;
      const last = i === rowsAll.length - 1;
      if (fr == null) { if (last) s += c; return; }
      const d = fr + TICK_S * i;
      s += last ? fade(d, c) : `<g class="spl-flash" style="--d:${d.toFixed(2)}s;--dur:${TICK_S}s">${c}</g>`;
    });
    return s;
  }

  /** Equation tags inside the plane, low down on the open side: x^2 left of its left arm, (x - 1)^2 right of its
   *  right arm, 12 px off the arm at the tag's top. */
  _tags(st, f) {
    const P = st.portrait, size = P ? 20 : 26;
    const topAt = (yb) => f.vy(f.py(yb) - size * 0.78);
    const yf = 0.45, ax = -Math.sqrt(topAt(yf));
    const tf = txt(f.px(ax) - 12, f.py(yf), `${IT('y')} = ${IT('x')}${SQ}`, { size, anchor: 'end', col: INK1 });
    const yg = 0.22, gxr = SH + Math.sqrt(topAt(yg));
    const tg = txt(f.px(gxr) + 12, f.py(yg), `${IT('y')} = (${IT('x')} ${MINUS} ${SH})${SQ}`, { size, anchor: 'start', col: INK2 });
    return { tf, tg };
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const at = (d) => (fr == null ? null : fr + d);
    const P = st.portrait, T = textOf(st), f = this._frame(st);
    // Numbers under a drawn curve step aside (the arms cross the y-axis near its numbers).
    const near = [[fx, -Math.sqrt(TOP), Math.sqrt(TOP)], [gx, SH - Math.sqrt(TOP), SH + Math.sqrt(TOP)]].flatMap(([fn, a, b]) => {
      const out = [];
      for (let x = a; x <= b; x += 0.02) out.push(f.toPx(x, fn(x)));
      return out;
    });
    const hide = (v, ax, b) => near.some((p) => p.x > b.x - 6 && p.x < b.x + b.w + 6 && p.y > b.y - 6 && p.y < b.y + b.h + 6);
    let svg = plane(f, { originLabel: null, yLabel: '', xLabel: '', hideNumbers: hide }) + yLetter(f);
    const { tf, tg } = this._tags(st, f);
    const xf = Math.sqrt(TOP), xg = Math.sqrt(TOP);
    svg += narr('graph-f', `<g style="opacity:0.55">${graph(f, fx, { from: -xf, to: xf, faint: true, width: 5 })}</g>` + tf);
    svg += narr('graph-g', graph(f, gx, { from: SH - xg, to: SH + xg, tone: 2 }) + tg);

    let pairs = '', moves = '';
    if (step === 0) {
      PAIRS.forEach((pr, i) => {
        const d = at(TICK_S * i);
        pairs += pop(d, dot(f, pr.src, 1, { faint: true }) + dot(f, pr.dst, 2));
        moves += fade(d == null ? null : d + 0.25, moveArrow(f, pr, { w: 3.5 }));
      });
      svg += narr('moves', moves);
      svg += narr('pairs', pairs);
      svg += narr('chip', this._chip(st, f, fr));
    } else if (step === 1) {
      PAIRS.forEach((pr) => { pairs += dot(f, pr.src, 1, { faint: true }) + dot(f, pr.dst, 2); moves += moveArrow(f, pr, { w: 5 }); });
      // "1 unit right" beside the middle arrow: two lines right of its new point, clear of the arm (which runs
      // up-right from the point) and above the (x - 1)^2 tag.
      const mid = PAIRS[Math.floor(PAIRS.length / 2)], m = f.toPx(mid.dst[0], mid.dst[1]);
      const ts = P ? T.tag : 26, wx = m.x + (P ? 26 : 32), wy = m.y - (P ? 26 : 30);
      const words = txt(wx, wy, `${SH} unit`, { size: ts, anchor: 'start', col: 'var(--sim-accent)' })
        + txt(wx, wy + ts * 1.2, 'right', { size: ts, anchor: 'start', col: 'var(--sim-accent)' });
      svg += narr('moves', pop(at(0.1), moves) + fade(at(0.4), words));
      svg += narr('pairs', pairs);
    } else {
      PAIRS.forEach((pr) => { pairs += dot(f, pr.src, 1, { faint: true }) + dot(f, pr.dst, 2); moves += moveArrow(f, pr, { w: 3.5 }); });
      svg += narr('moves', moves, { dim: true });
      svg += narr('pairs', pairs, { dim: true });
      // The check pair: arrow, both points (the new one lit), tag above the arrow, small tick after it.
      const a = f.toPx(CHECK.src[0], CHECK.src[1]), b = f.toPx(CHECK.dst[0], CHECK.dst[1]);
      const ts = P ? T.tag : 28, label = `(${num(CHECK.dst[0])}, ${num(CHECK.dst[1])})`;
      // Tag over the point, above the ends of both arms (the arms run up-left from the pair, 1 unit apart, so
      // there is no room beside the point between them); the tick follows it, clear of the y letter.
      const tw = textWidth(label, ts), ty = f.py(TOP) - 14;
      const tx = b.x + 4 - tw;
      let g = moveArrow(f, CHECK, { w: 5 }) + dot(f, CHECK.src, 1, { faint: true }) + dot(f, CHECK.dst, 2, { lit: true });
      g += txt(tx, ty, esc(label), { size: ts, anchor: 'start' });
      g += tickIcon(tx + tw + ts * 0.5, ty - ts * 0.34, ts * 0.4);
      svg += narr('check', pop(at(0.1), g));
    }
    return { svg };
  }

  testState() {
    return { pairs: PAIRS, check: CHECK, focus: FOCUS_IDS };
  }
}
