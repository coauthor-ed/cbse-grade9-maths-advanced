/**
 * InterceptFormSceneWorked - blk-l07-s07 "Intercepts of opposite sign: worked" (3 beats). SvgScene + kit SimPlaneSvg +
 * shared/CoordCast. Standalone (no longer a subclass of InterceptFormScene). Plane -5..3 by -1..6 (equal units).
 * The working lives in the slide text; the board shows the picture and ONE chip that ticks through the results.
 *   b0 The point (2, 5) (ptP); the chip waits with the form "x/a + y/b = 1".
 *   b1 The chip ticks "b = -a", "x - y = a", "a = -3" (a computed from the point: a = x - y) (work); then the
 *      line x - y = -3 draws in through (2, 5) (line).
 *   b2 (-3, 0) ringed (xint) and (0, 3) ringed (yint), each with its axis piece from O tagged "3" (equal size,
 *      x tone and y tone) over the soft cut-off triangle; (2, 5) on the line with a tick; the chip "2 - 5 = -3"
 *      with a tick (chk).
 * Landscape: the plane on the left, the chip on the right. Portrait: the plane on top, the chip under it.
 * data-narr: ptP work line xint yint chk. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { mathSvg, fmtCoord, cutTriangleSvg } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const XR = [-5, 3], YR = [-1, 6];
const P = [2, 5];
const A = P[0] - P[1];                  // x - y = a through P: a = -3
const B = -A;                           // b = -a: 3
const SL = -B / A, YC = B;              // y = x + 3
const XI = [A, 0], YI = [0, B];
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const ink = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const MINUS = String.fromCharCode(0x2212);
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';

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
 * One chip: rows of maths on one card centred at (cx, cy). rows [{ parts: [src], delay, col }]; a row writes in at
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
    q.r.parts.forEach((s) => { const m = mathSvg(x, base, s, { size, col: q.r.col ?? o.col ?? 'var(--sim-label)' }); row += m.svg; x += m.w + gap; });
    svg += o.fresh && q.r.delay != null ? `<g class="cc-in" style="--d:${q.r.delay}s">${row}</g>` : row;
    y += q.bot - q.top + vgap;
  });
  return { svg, box: b };
}

export class InterceptFormSceneWorked extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper, x from -5 to 3, y from -1 to 6, with the point (2, 5). The intercepts are equal in size and opposite in sign, so b = -a, and x/a + y/(-a) = 1 becomes x - y = a. The point (2, 5) gives 2 - 5 = a, so a = -3 and the line is x - y = -3. It cuts the x-axis at (-3, 0) and the y-axis at (0, 3): both 3 units from O, on opposite sides.';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, XR, YR, { alignX: 0, tick: { side: 24, phone: 22 } });
  }

  paint(st) {
    const v = this.view, f = this.frame(st), por = st.portrait, T = f.text;
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const ts = T.label;
    // b2: the cuts sit on tick numbers -3 (x) and 3 (y): cleared; the tags carry them.
    let svg = plane(f, { hideNumbers: v === 2 ? { x: [A, -1], y: [B, -1] } : { x: [-1], y: [-1] } });

    // b2: the cut-off triangle and the two axis pieces, each tagged with its length.
    if (v === 2) {
      const O = f.toPx(0, 0), X = f.toPx(...XI), Y = f.toPx(...YI), ls = por ? 24 : 28;
      svg += cutTriangleSvg(f, { a: SL, b: YC }, { tone: TONE.cut });
      const lab = (at, s, t) => { const p = f.toPx(...at); return `<text x="${n1(p.x)}" y="${n1(p.y + ls * 0.36)}" text-anchor="middle" style="fill:${ink(t)};font-size:${ls}px;font-weight:800;${HALO}">${s}</text>`; };
      const ring = (p) => `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="16" style="fill:none;stroke:var(--sim-accent);stroke-width:4"/>`;
      const xTag = pointChip(f, null, ...XI, { place: 'nw', avoid: [{ a: SL, b: YC }], size: ts, r: 9 });
      const yTag = pointChip(f, null, ...YI, { place: 'e', avoid: [{ a: SL, b: YC }, xTag.box], size: ts, r: 9 });
      svg += narr('xint', `<path d="M${n1(O.x)} ${n1(O.y)}H${n1(X.x)}" style="fill:none;stroke:var(--sim-series-${TONE.x});stroke-width:7;stroke-linecap:round"/>`
        + lab([XI[0] / 2, 0.42], fmtCoord(Math.abs(XI[0])), TONE.x) + ring(X) + xTag.svg, pop(0.2));
      svg += narr('yint', `<path d="M${n1(O.x)} ${n1(O.y)}V${n1(Y.y)}" style="fill:none;stroke:var(--sim-series-${TONE.y});stroke-width:7;stroke-linecap:round"/>`
        + lab([0.42, YI[1] / 2], fmtCoord(Math.abs(YI[1])), TONE.y) + ring(Y) + yTag.svg, pop(1.0));
    }

    // b1, b2: the line x - y = a (y = x + 3), drawing in at the end of b1.
    if (v >= 1) {
      const e = clip(f, SL, YC), dr = fresh && v === 1;
      svg += narr('line', `<path${dr ? ' class="cc-draw" pathLength="1"' : ''} d="M${n1(e[0].x)} ${n1(e[0].y)}L${n1(e[1].x)} ${n1(e[1].y)}" style="fill:none;stroke:var(--sim-series-${TONE.line1});stroke-width:5;stroke-linecap:round${dr ? ';--d:2.7s;--dur:0.8s' : ''}"/>`);
    }

    // The point (2, 5); b2 adds a tick (on the line).
    const pp = pointChip(f, null, ...P, { narr: 'ptP', place: 'nw', avoid: [{ a: SL, b: YC }], size: ts, r: 9 });
    svg += pp.svg;
    if (v === 2) { const p = f.toPx(...P); svg += narr('onLine', TICK(p.x + 30, p.y + 14, 13), pop(1.6)); }

    // The chip: right of the plane (landscape), under it (portrait).
    const cs = por ? 26 : 30;
    const cx = por ? st.W / 2 : (f.plot.x + f.plot.w + f.arrow + 24 + st.W - 8) / 2;
    const cy = por ? (f.bottom + CAST_SIZE.PORTRAIT_STAGE) / 2 : f.plot.y + f.plot.h * 0.45;
    if (v === 0) {
      svg += narr('form', stackChip(cx, cy, [{ parts: ['{x/a} + {y/b} = 1'] }], { size: cs + 2, col: 'var(--sim-label-muted)' }).svg);
    } else if (v === 1) {
      const r1 = `b = ${MINUS}a`, r2 = 'x - y = a', r3 = `a = ${fmtCoord(A)}`;
      const rows = por
        ? [{ parts: [r1, r2], delay: 0.5 }, { parts: [r3], delay: 1.7, col: ink(TONE.x) }]
        : [{ parts: [r1], delay: 0.5 }, { parts: [r2], delay: 1.3 }, { parts: [r3], delay: 2.1, col: ink(TONE.x) }];
      svg += narr('work', stackChip(cx, cy, rows, { size: cs, fresh, lit: true }).svg, pop(0.2));
    } else {
      const src = `${fmtCoord(P[0])} - ${fmtCoord(P[1])} = ${fmtCoord(A)}`;
      svg += narr('chk', stackChip(cx, cy, [{ parts: [src], col: 'var(--sim-good)' }], { size: cs + 2, tick: true, lit: true }).svg, pop(1.8));
    }
    return { svg };
  }

  testState() {
    return { view: this.view, P, a: A, b: B, xint: XI, yint: YI, pOnLine: Math.abs(P[0] - P[1] - A) < 1e-9, equalSize: Math.abs(XI[0]) === Math.abs(YI[1]) };
  }
}
