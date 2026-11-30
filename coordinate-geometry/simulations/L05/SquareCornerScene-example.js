/**
 * SquareCornerSceneExample - blk-l05-s06 "Find k for a right angle: worked" (3 beats). SvgScene + kit SimPlaneSvg +
 * shared/CoordCast. Standalone (no subclass). Plane 0..7 by 0..7 (equal units). The working lives in the slide
 * text; the board shows the picture and ONE chip that ticks through the key results.
 *   b0 l1: y = 2x - 1 (slope 2); A(1, 5); B on the dashed line x = 5 as "B(5, k)". Chip "m_1 = 2", "k = ?".
 *   b1 a marker runs down x = 5 and stops at (5, k) with k computed from A and m2 = -1/m1; the line l2 through A and
 *      B draws in; the step triangle A -> B (run 4, rise -2, from the drawn points). Chip ticks "m_2 = -1/2", then
 *      "k = 3".
 *   b2 the right-angle mark where l1 and l2 meet (computed: (2.6, 4.2)); B ringed; chip "2 x (-1/2) = -1" with a tick.
 * Landscape: the plane on the left, the chip on the right. Portrait: the plane on top, the chip under it.
 * data-narr: l1 ptA ptB chip l2 work check. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { lineSvg, mathSvg, fmtCoord, textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, stepTri, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const XR = [0, 7], YR = [0, 7];
const M1 = 2, C1 = -1;                         // l1: y = 2x - 1
const A = [1, 5], BX = 5;
const M2 = -1 / M1;                            // perpendicular slope
const K = A[1] + M2 * (BX - A[0]);             // k from the slope A -> B: 3
const B = [BX, K];
const C2 = A[1] - M2 * A[0];                   // l2: y = M2 x + C2
const MEET = (() => { const x = (C2 - C1) / (M1 - M2); return [x, M1 * x + C1]; })();
const PROD = M1 * M2;
const TIMES = String.fromCharCode(0xd7);
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';
const ink = (t) => (typeof t === 'number' ? `var(--sim-series-${t}-ink, var(--sim-series-${t}))` : `var(--sim-${t})`);
/** A fraction source with a real minus in front when negative: -1/2 -> '-{1/2}'. */
const frac = (v) => (v === Math.round(v) ? fmtCoord(v) : `${v < 0 ? '-' : ''}{1/${Math.round(1 / Math.abs(v))}}`);

const TICK = (x, y, r) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" style="fill:var(--sim-good)"/>`
  + `<path d="M${n1(x - r * 0.45)} ${n1(y + r * 0.02)}L${n1(x - r * 0.1)} ${n1(y + r * 0.38)}L${n1(x + r * 0.5)} ${n1(y - r * 0.36)}" style="fill:none;stroke:var(--sim-bg-surface);stroke-width:${n1(r * 0.28)};stroke-linecap:round;stroke-linejoin:round"/>`;

/** The line y = a x + b clipped to the plot as a px segment (or null). */
function clip(f, a, b) {
  const pts = [];
  for (const x of [f.x0, f.x1]) { const y = a * x + b; if (y >= f.y0 - 1e-9 && y <= f.y1 + 1e-9) pts.push([x, y]); }
  for (const y of [f.y0, f.y1]) { const x = (y - b) / a; if (x > f.x0 + 1e-9 && x < f.x1 - 1e-9) pts.push([x, y]); }
  if (pts.length < 2) return null;
  pts.sort((p, q) => p[0] - q[0]);
  return [f.toPx(...pts[0]), f.toPx(...pts[pts.length - 1])];
}

/**
 * One chip: rows of parts (maths sources) on one card centred at (cx, cy); part (r, i) writes in at delays[r][i]
 * when fresh. o = { size, tick (a tick icon first), fresh, delays, lit }.
 */
function tickChip(cx, cy, rows, o) {
  const size = o.size, gap = size * 0.28, lh = size * 1.75;
  const lay = rows.map((parts) => {
    const ms = parts.map((s) => mathSvg(0, 0, s, { size }));
    return { parts, ms, w: ms.reduce((s, m) => s + m.w, 0) + gap * (parts.length - 1) };
  });
  const tw = o.tick ? size * 1.1 : 0;
  const W = tw + Math.max(...lay.map((l) => l.w)), H = lh * rows.length;
  const pad = size * 0.45;
  const b = { x: cx - W / 2 - pad, y: cy - H / 2 - pad * 0.4, w: W + 2 * pad, h: H + pad * 0.8 };
  let svg = `<rect x="${n1(b.x)}" y="${n1(b.y)}" width="${n1(b.w)}" height="${n1(b.h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${o.lit ? 4 : 2.5}"/>`;
  lay.forEach((l, r) => {
    const rc = cy - H / 2 + lh * (r + 0.5);
    let x = cx - W / 2;
    if (o.tick) { svg += TICK(x + size * 0.42, rc, size * 0.42); x += tw; }
    l.ms.forEach((m0, i) => {
      const base = rc - (m0.top + m0.bottom) / 2;
      const m = mathSvg(x, base, l.parts[i], { size, col: o.tick ? 'var(--sim-good)' : 'var(--sim-label)' });
      const d = o.delays?.[r]?.[i];
      svg += o.fresh && d != null ? `<g class="cc-in" style="--d:${d}s">${m.svg}</g>` : m.svg;
      x += m0.w + gap;
    });
  });
  return { svg, box: b };
}

export class SquareCornerSceneExample extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper, x and y from 0 to 7. Line l1 is y = 2x - 1, slope 2. A(1, 5), and B(5, k) somewhere on the dashed line x = 5. For a right angle the slope of l2 must be -1/2. Going from A to B, 4 units across, the line falls 2 units, so k = 5 - 2 = 3 and B is (5, 3). Line l2 through A and B meets l1 at a right angle, and 2 times -1/2 = -1.';

  css() {
    return COORD_CAST_CSS + `
svg .sx-run { animation: sx-run 1.2s ease-in-out both; animation-delay: var(--d, 0s); }
@keyframes sx-run { from { transform: translateY(var(--dy, 0px)); } to { transform: none; } }
@media (prefers-reduced-motion: reduce) { svg .sx-run { animation: none; } }
`;
  }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, XR, YR, { tick: { side: 24, phone: 22 }, alignX: 0 });
  }

  paint(st) {
    const v = this.view, f = this.frame(st), por = st.portrait, T = f.text;
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const ts = T.label;
    let svg = plane(f);

    // The dashed line x = 5, where B must be.
    const g0 = f.toPx(BX, f.y0), g1 = f.toPx(BX, f.y1);
    svg += narr(null, `<path d="M${n1(g0.x)} ${n1(g0.y)}V${n1(g1.y)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:3;stroke-dasharray:10 8"/>`, { dim: v === 2 });

    // l1: y = 2x - 1, tagged near its top end.
    const lt = f.toPx((f.y1 - 0.5 - C1) / M1, f.y1 - 0.5);
    svg += narr('l1', lineSvg(f, M1, C1, { tone: TONE.line1, width: 5 })
      + mathSvg(lt.x - 14, lt.y + ts * 0.3, 'l_1', { size: ts + 2, tone: TONE.line1, anchor: 'end', halo: true }).svg);

    // l2 through A and B (b1 draws it in, after the marker lands), with the step triangle A -> B.
    if (v >= 1) {
      const e = clip(f, M2, C2), dr = fresh && v === 1;
      const path = `<path${dr ? ' class="cc-draw" pathLength="1"' : ''} d="M${n1(e[0].x)} ${n1(e[0].y)}L${n1(e[1].x)} ${n1(e[1].y)}" style="fill:none;stroke:var(--sim-series-${TONE.line2});stroke-width:5;stroke-linecap:round${dr ? ';--d:1.5s;--dur:0.8s' : ''}"/>`;
      const l2t = f.toPx(f.x1 - 0.35, M2 * (f.x1 - 0.35) + C2);
      const lab = mathSvg(l2t.x, l2t.y + ts + 8, 'l_2', { size: ts + 2, tone: TONE.line2, anchor: 'end', halo: true }).svg;
      svg += narr('l2', path + (dr ? `<g class="cc-pop" style="--d:2.2s">${lab}</g>` : lab));
      if (v === 1) {
        svg += narr('work', stepTri(f, A, B, { labels: 'signed', size: ts, riseAt: [BX - 0.45, (A[1] + K) / 2 + 0.25], draw: fresh ? 2.4 : undefined }).svg);
      }
    }

    // b2: the right-angle mark where l1 and l2 meet (directions along l1 up and along l2 toward B; equal units).
    if (v === 2) {
      const c = f.toPx(...MEET), s = por ? 15 : 18;
      const u = { x: 1 / Math.hypot(1, M1), y: -M1 / Math.hypot(1, M1) }, w = { x: 1 / Math.hypot(1, M2), y: -M2 / Math.hypot(1, M2) };
      const p1 = { x: c.x + u.x * s, y: c.y + u.y * s }, p2 = { x: p1.x + w.x * s, y: p1.y + w.y * s }, p3 = { x: c.x + w.x * s, y: c.y + w.y * s };
      svg += narr('check', `<path d="M${n1(p1.x)} ${n1(p1.y)}L${n1(p2.x)} ${n1(p2.y)}L${n1(p3.x)} ${n1(p3.y)}" style="fill:none;stroke:var(--sim-accent);stroke-width:5;stroke-linejoin:round;stroke-linecap:round"/>`, pop(0.3));
    }

    // A, then B.
    const pa = pointChip(f, 'A', ...A, { narr: 'ptA', place: 'n', avoid: [{ a: M1, b: C1 }, { a: M2, b: C2 }], coords: true, size: ts });
    svg += pa.svg;
    if (v === 0) {
      // B unknown: "B(5, k)" at the top of the dashed line, an open ring.
      const b = f.toPx(BX, f.y1 - 0.6);
      svg += narr('ptB', `<circle cx="${n1(b.x)}" cy="${n1(b.y)}" r="9" style="fill:var(--sim-bg-surface);stroke:var(--sim-accent);stroke-width:3.5;stroke-dasharray:5 4"/>`
        + `<text x="${n1(b.x + 16)}" y="${n1(b.y + ts * 0.35)}" text-anchor="start" style="font-size:${ts}px;font-weight:800;${HALO}"><tspan style="fill:var(--sim-accent)">B(</tspan><tspan style="fill:${ink(TONE.x)}">${BX}</tspan><tspan style="fill:var(--sim-accent)">, </tspan><tspan style="fill:${ink(TONE.y)};font-style:italic">k</tspan><tspan style="fill:var(--sim-accent)">)</tspan></text>`, pop(0.4));
    } else {
      // The marker runs down x = 5 from the top and stops at (5, k).
      const run = fresh && v === 1;
      const dy = f.toPx(BX, f.y1 - 0.6).y - f.toPx(...B).y;
      const pb = pointChip(f, 'B', ...B, { place: 'e', avoid: [{ a: M2, b: C2 }], size: ts, r: 9, lit: v === 2 });
      const dot = pointChip(f, null, ...B, { coords: false, r: 9, lit: v === 2 }).svg;
      const ring = v === 2 ? (() => { const p = f.toPx(...B); return `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="17" style="fill:none;stroke:var(--sim-accent);stroke-width:3.5"/>`; })() : '';
      svg += narr(v === 2 ? 'check' : 'ptB', (run ? `<g class="sx-run" style="--dy:${n1(dy)}px;--d:0.2s">${dot}</g><g class="cc-pop" style="--d:1.4s">${pb.svg}</g>` : pb.svg) + ring);
    }

    // The ONE chip: right of the plane (landscape) or under it (portrait).
    const colX = f.plot.x + f.plot.w + f.arrow + 24;
    const cx = por ? st.W / 2 : (colX + st.W - 8) / 2;
    const cy = por ? (f.bottom + CAST_SIZE.PORTRAIT_STAGE) / 2 - 2 : f.plot.y + f.plot.h * 0.45;
    const cs = por ? 28 : 30;
    let chip;
    if (v === 0) {
      chip = tickChip(cx, cy, [[`m_1 = ${fmtCoord(M1)}`], ['k = ?']], { size: cs, fresh, delays: [[0], [0.9]] });
      svg += narr('chip', chip.svg, pop(0.8));
    } else if (v === 1) {
      chip = tickChip(cx, cy, [[`m_2 = ${frac(M2)}`], [`k = ${fmtCoord(K)}`]], { size: cs, fresh, delays: [[0.3], [3.0]], lit: true });
      svg += narr('chip', chip.svg);
    } else {
      const src = `${fmtCoord(M1)} ${TIMES} (${frac(M2)}) = ${fmtCoord(PROD)}`;
      const size = Math.min(cs, (por ? st.W - 40 : st.W - 8 - colX) / (textWidth(src.replace(/[{}]/g, ''), 1) * 0.86 + 1.6));
      chip = tickChip(cx, cy, [[src]], { size, tick: true, fresh, lit: true });
      svg += narr('check', chip.svg, pop(1.0));
    }
    return { svg };
  }

  testState() {
    return { view: this.view, A, B, k: K, m1: M1, m2: M2, product: PROD, meet: MEET, slopeAB: (B[1] - A[1]) / (B[0] - A[0]) };
  }
}
