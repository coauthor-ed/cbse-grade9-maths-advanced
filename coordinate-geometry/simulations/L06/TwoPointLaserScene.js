/**
 * TwoPointLaserScene - blk-l06-s06 "A line through two points: worked" (3 beats). SvgScene + kit SimPlaneSvg +
 * shared/CoordCast. Standalone. Plane -5..4 by -2..8 (equal units). P(-2, 7), Q(2, -1).
 * The working lives in the slide text; the board shows the picture and ONE chip that ticks through the results.
 *   b0 P and Q with their tags (ptP, ptQ); the chip waits: "m = ?", "c = ?", "y = mx + c".
 *   b1 The step triangle from P to Q draws in (run 4, rise -8, from the drawn points) (tri); the chip ticks
 *      "m = -2", "c = 3", "y = -2x + 3" (all computed) (work); then the line draws in through P and Q (line).
 * Q's tag sits right-below Q, clear of the line and the -2 tick (drawn here, not by placeTag).
 *   b2 Q ringed with a tick left of it (check); (0, 3) ringed and tagged (yint); the chip "y = -2x + 3" with a tick (eqn).
 * Landscape: the plane on the left, the chip on the right. Portrait: the plane on top, the chip under it.
 * data-narr: ptP ptQ tri work line check yint eqn. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { mathSvg, fmtCoord, textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, stepTri, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const P = [-2, 7], Q = [2, -1];
const XR = [-5, 4], YR = [-2, 8];
const RISE = Q[1] - P[1], RUN = Q[0] - P[0];
const M = RISE / RUN;                 // -2
const C = P[1] - M * P[0];            // 3: P is on the line
const YI = [0, C];
const n1 = (v) => (Math.round(v * 10) / 10).toString();

/** "y = -2x + 3" from m and c (maths source; '-' becomes the real minus). */
const eqSrc = (m, c) => `y = ${m === 1 ? '' : m === -1 ? '-' : fmtCoord(m)}x ${c < 0 ? '-' : '+'} ${fmtCoord(Math.abs(c))}`;

const TICK = (x, y, r) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" style="fill:var(--sim-good)"/>`
  + `<path d="M${n1(x - r * 0.45)} ${n1(y + r * 0.02)}L${n1(x - r * 0.1)} ${n1(y + r * 0.38)}L${n1(x + r * 0.5)} ${n1(y - r * 0.36)}" style="fill:none;stroke:var(--sim-bg-surface);stroke-width:${n1(r * 0.28)};stroke-linecap:round;stroke-linejoin:round"/>`;

/** The line y = a x + b clipped to the plot, as a px segment. */
function clip(f, a, b) {
  const pts = [];
  for (const x of [f.x0, f.x1]) { const y = a * x + b; if (y >= f.y0 - 1e-9 && y <= f.y1 + 1e-9) pts.push([x, y]); }
  for (const y of [f.y0, f.y1]) { const x = (y - b) / a; if (x > f.x0 + 1e-9 && x < f.x1 - 1e-9) pts.push([x, y]); }
  pts.sort((p, q) => p[0] - q[0]);
  return [f.toPx(...pts[0]), f.toPx(...pts[pts.length - 1])];
}

/**
 * One chip: rows of maths on one card centred at (cx, cy). rows [{ parts: [src], delay }]; a row writes in at
 * its delay when o.fresh. o = { size, col, tick (a tick before row 0), lit }.
 */
function stackChip(cx, cy, rows, o) {
  const size = o.size, gap = size * 0.7, vgap = size * 0.42, pad = size * 0.45;
  const tw = o.tick ? size * 1.15 : 0;
  const rs = rows.map((r) => {
    const ms = r.parts.map((s) => mathSvg(0, 0, s, { size }));
    return { r, w: ms.reduce((s, m) => s + m.w, 0) + gap * (ms.length - 1), top: Math.min(...ms.map((m) => m.top)), bot: Math.max(...ms.map((m) => m.bottom)) };
  });
  const H = rs.reduce((s, q) => s + q.bot - q.top, 0) + vgap * (rs.length - 1);
  const W = Math.max(...rs.map((q) => q.w)) + tw;
  const b = { x: cx - W / 2 - pad, y: cy - H / 2 - pad * 0.8, w: W + 2 * pad, h: H + pad * 1.6 };
  let svg = `<rect x="${n1(b.x)}" y="${n1(b.y)}" width="${n1(b.w)}" height="${n1(b.h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${o.lit ? 4 : 2.5}"/>`;
  let y = cy - H / 2;
  rs.forEach((q, i) => {
    const base = y - q.top;
    let x = cx - (q.w + tw) / 2, row = '';
    if (o.tick && i === 0) { row += TICK(x + size * 0.45, base - size * 0.32, size * 0.45); x += tw; }
    q.r.parts.forEach((s) => {
      const m = mathSvg(x, base, s, { size, col: q.r.col ?? o.col ?? 'var(--sim-label)' });
      row += m.svg; x += m.w + gap;
    });
    svg += o.fresh && q.r.delay != null ? `<g class="cc-in" style="--d:${q.r.delay}s">${row}</g>` : row;
    y += q.bot - q.top + vgap;
  });
  return { svg, box: b };
}

export class TwoPointLaserScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper, x from -5 to 4, y from -2 to 8, with the points P(-2, 7) and Q(2, -1). The step triangle from P to Q has run 4 and rise -8, so m = -8 / 4 = -2. P is on the line, so 7 = -2(-2) + c and c = 3. The line is y = -2x + 3. Check with Q: at x = 2, y = -2(2) + 3 = -1. The line cuts the y-axis at (0, 3).';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, XR, YR, { alignX: 0, labelEvery: 2, tick: { side: 24, phone: 22 } });
  }

  paint(st) {
    const v = this.view, f = this.frame(st), por = st.portrait, T = f.text;
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    // Q's dot (and from b1 the rise leg down x = 2) sit on the x tick "2": cleared in every beat (Q's tag carries the 2).
    let svg = plane(f, { hideNumbers: { x: [Q[0]] } });

    // b1, b2: the step triangle from P to Q (corner (2, 7)), legs from the drawn points.
    const ls = por ? 22 : 26;
    let boxes = [];
    if (v >= 1) {
      const t = stepTri(f, P, Q, { labels: v === 1 ? 'signed' : false, size: ls, runAt: [0.9, 6.35], draw: fresh && v === 1 ? 0.3 : undefined });
      boxes = t.boxes;
      svg += narr('tri', t.svg, { dim: v === 2 });
    }
    // The line, from m and c: draws in at the end of b1 (after the chip), full in b2.
    if (v >= 1) {
      const e = clip(f, M, C), dr = fresh && v === 1;
      svg += narr('line', `<path${dr ? ' class="cc-draw" pathLength="1"' : ''} d="M${n1(e[0].x)} ${n1(e[0].y)}L${n1(e[1].x)} ${n1(e[1].y)}" style="fill:none;stroke:var(--sim-series-${TONE.line1});stroke-width:5;stroke-linecap:round${dr ? ';--d:3.4s;--dur:0.8s' : ''}"/>`);
    }

    // The points: P and Q with their tags; b2 rings Q with a tick and rings (0, 3).
    const ts = T.label;
    const avoid = [{ P, Q }, ...boxes];
    const pp = pointChip(f, 'P', ...P, { narr: 'ptP', avoid, place: 'w', size: ts, r: 9 });
    // Q: dot from the kit, tag drawn right-below of Q, its left edge clear of the line (slope -2 runs down-right).
    const qd = pointChip(f, '', ...Q, { coords: false, size: ts, r: 9 });
    const qp = f.toPx(...Q), qText = `Q(${fmtCoord(Q[0])}, ${fmtCoord(Q[1])})`, qw = textWidth(qText, ts);
    const qBase = qp.y + ts * 0.36 + 23, qBot = qBase + ts * 0.15;
    // The line at the tag's bottom edge is (qBot - qp.y) / |2| px right of Q; keep 9 px clear of its stroke.
    const qLeft = Math.min(qp.x + (qBot - qp.y) / Math.abs(M) + 9, st.W - 4 - qw);
    const qBox = { x: qLeft, y: qBase - ts * 0.82, w: qw, h: ts * 0.97 };
    const ink = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
    const qTag = `<text x="${n1(qLeft)}" y="${n1(qBase)}" text-anchor="start" style="font-size:${ts}px;stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round">`
      + `<tspan style="fill:var(--sim-accent)">Q(</tspan><tspan style="fill:${ink(TONE.x)}">${fmtCoord(Q[0])}</tspan><tspan style="fill:var(--sim-accent)">, </tspan><tspan style="fill:${ink(TONE.y)}">${fmtCoord(Q[1])}</tspan><tspan style="fill:var(--sim-accent)">)</tspan></text>`;
    const pq = { svg: narr('ptQ', qd.svg + qTag), box: qBox };
    this._qBox = qBox;
    svg += pp.svg + pq.svg;
    if (v === 2) {
      const q = f.toPx(...Q);
      svg += narr('check', `<circle cx="${n1(q.x)}" cy="${n1(q.y)}" r="17" style="fill:none;stroke:var(--sim-good);stroke-width:4"/>` + TICK(q.x - 32, q.y, 13), pop(0.3));
      const yi = f.toPx(...YI);
      const tag = pointChip(f, null, ...YI, { place: 'e', avoid: [{ a: M, b: C }, pq.box], size: ts, r: 8 });
      svg += narr('yint', `<circle cx="${n1(yi.x)}" cy="${n1(yi.y)}" r="17" style="fill:none;stroke:var(--sim-accent);stroke-width:4"/>` + tag.svg, pop(1.0));
    }

    // The chip: right of the plane (landscape), under it (portrait).
    const cs = por ? 26 : 32;
    const cx = por ? st.W / 2 : (f.plot.x + f.plot.w + f.arrow + 24 + st.W - 8) / 2;
    const cy = por ? (f.bottom + CAST_SIZE.PORTRAIT_STAGE) / 2 : f.plot.y + f.plot.h * 0.45;
    const mS = `m = ${fmtCoord(M)}`, cS = `c = ${fmtCoord(C)}`, eS = eqSrc(M, C);
    const L1 = `var(--sim-series-${TONE.line1}-ink, var(--sim-series-${TONE.line1}))`;
    if (v === 0) {
      const mute = 'var(--sim-label-muted)';
      const rows = por ? [{ parts: ['m = ?', 'c = ?'] }, { parts: ['y = mx + c'] }] : [{ parts: ['m = ?'] }, { parts: ['c = ?'] }, { parts: ['y = mx + c'] }];
      svg += narr('work', stackChip(cx, cy, rows, { size: cs, col: mute }).svg);
    } else if (v === 1) {
      const rows = por
        ? [{ parts: [mS, cS], delay: 1.6 }, { parts: [eS], delay: 2.8, col: L1 }]
        : [{ parts: [mS], delay: 1.6 }, { parts: [cS], delay: 2.4 }, { parts: [eS], delay: 3.2, col: L1 }];
      svg += narr('work', stackChip(cx, cy, rows, { size: cs, fresh, lit: true }).svg, pop(1.3));
    } else {
      svg += narr('eqn', stackChip(cx, cy, [{ parts: [eS], col: 'var(--sim-good)' }], { size: cs + 2, tick: true, lit: true }).svg, pop(1.6));
    }
    return { svg };
  }

  testState() {
    return { view: this.view, P, Q, rise: RISE, run: RUN, m: M, c: C, yint: YI, qOnLine: Math.abs(M * Q[0] + C - Q[1]) < 1e-9, qTag: this._qBox };
  }
}
