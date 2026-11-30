/**
 * InterceptFormScene - blk-l07-s06 "Intercept form" (3 beats). SvgScene + kit SimPlaneSvg + shared/CoordCast.
 * Standalone (InterceptFormScene-worked no longer subclasses it). Plane -2..5 by -2..5 (equal units).
 * The line cuts the x-axis at A(3, 0) and the y-axis at B(0, 2): a = 3, b = 2.
 *   b0 The line writes in; its cuts tagged "(a, 0)" and "(0, b)" (ptA, ptB), the axis pieces O to A (x tone) and
 *      O to B (y tone) drawn thick over the axes. No triangle fill (no beat names one).
 *      Chip "x/a + y/b = 1" (form).
 *   b1 The tags become (3, 0) and (0, 2); the chip ticks "x/3 + y/2 = 1", then "2x + 3y - 6 = 0" (both computed
 *      from a and b: multiply by ab) (eq).
 *   b2 The first line and chip dim. A line through O, y = -x (thruO), O ringed; a line parallel to the x-axis,
 *      y = 4 (parax); each crossed with "through O" / "parallel to x-axis".
 * Landscape: the plane on the left, the chip on the right. Portrait: the plane on top, the chip under it.
 * data-narr: line ptA ptB form eq thruO parax. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { mathSvg, placeTag } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const XR = [-2, 5], YR = [-2, 5];
const A = 3, B = 2;                         // intercepts
const SL = -B / A, YC = B;                  // y = -(b/a) x + b, through (a, 0) and (0, b)
const PA = [A, 0], PB = [0, B];
const THRU = { a: -1, b: 0 };               // y = -x: through O
const PARY = 4;                             // y = 4: parallel to the x-axis
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const ink = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };

/** The line y = a x + b clipped to the plot, as a px segment. */
function clip(f, a, b) {
  const pts = [];
  for (const x of [f.x0, f.x1]) { const y = a * x + b; if (y >= f.y0 - 1e-9 && y <= f.y1 + 1e-9) pts.push([x, y]); }
  if (a !== 0) for (const y of [f.y0, f.y1]) { const x = (y - b) / a; if (x > f.x0 + 1e-9 && x < f.x1 - 1e-9) pts.push([x, y]); }
  pts.sort((p, q) => p[0] - q[0]);
  return [f.toPx(...pts[0]), f.toPx(...pts[pts.length - 1])];
}
function segPath(e, tone, w, draw) {
  return `<path${draw != null ? ' class="cc-draw" pathLength="1"' : ''} d="M${n1(e[0].x)} ${n1(e[0].y)}L${n1(e[1].x)} ${n1(e[1].y)}" style="fill:none;stroke:var(--sim-series-${tone});stroke-width:${w};stroke-linecap:round${draw != null ? `;--d:${draw}s;--dur:0.8s` : ''}"/>`;
}

/** A crossed tag: a cross in the bad tone, then the words, starting at (x, y) (baseline). */
function crossTag(x, y, words, size) {
  const r = size * 0.32, cx = x + r, cy = y - size * 0.34;
  const cross = `<path d="M${n1(cx - r)} ${n1(cy - r)}L${n1(cx + r)} ${n1(cy + r)}M${n1(cx + r)} ${n1(cy - r)}L${n1(cx - r)} ${n1(cy + r)}" style="fill:none;stroke:var(--sim-bad);stroke-width:4.5;stroke-linecap:round"/>`;
  return cross + `<text x="${n1(x + 2 * r + size * 0.3)}" y="${n1(y)}" style="fill:var(--sim-label);font-size:${size}px;font-weight:800;${HALO}">${words}</text>`;
}

/**
 * One chip: rows of maths on one card centred at (cx, cy). rows [{ parts: [src], delay, col }]; a row writes in at
 * its delay when o.fresh. o = { size, col, lit }.
 */
function stackChip(cx, cy, rows, o) {
  const size = o.size, gap = size * 0.7, vgap = size * 0.42, pad = size * 0.45;
  const rs = rows.map((r) => {
    const ms = r.parts.map((s) => mathSvg(0, 0, s, { size }));
    return { r, w: ms.reduce((s, m) => s + m.w, 0) + gap * (ms.length - 1), top: Math.min(...ms.map((m) => m.top)), bot: Math.max(...ms.map((m) => m.bottom)) };
  });
  const H = rs.reduce((s, q) => s + q.bot - q.top, 0) + vgap * (rs.length - 1);
  const W = Math.max(...rs.map((q) => q.w));
  const b = { x: cx - W / 2 - pad, y: cy - H / 2 - pad * 0.8, w: W + 2 * pad, h: H + pad * 1.6 };
  let svg = `<rect x="${n1(b.x)}" y="${n1(b.y)}" width="${n1(b.w)}" height="${n1(b.h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${o.lit ? 4 : 2.5}"/>`;
  let y = cy - H / 2;
  rs.forEach((q) => {
    const base = y - q.top;
    let x = cx - q.w / 2, row = '';
    q.r.parts.forEach((s) => { const m = mathSvg(x, base, s, { size, col: q.r.col ?? o.col ?? 'var(--sim-label)' }); row += m.svg; x += m.w + gap; });
    svg += o.fresh && q.r.delay != null ? `<g class="cc-in" style="--d:${q.r.delay}s">${row}</g>` : row;
    y += q.bot - q.top + vgap;
  });
  return { svg, box: b };
}

export class InterceptFormScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper, x from -2 to 5, y from -2 to 5. A line cuts the x-axis at (a, 0) and the y-axis at (0, b); its equation is x/a + y/b = 1. Here a = 3 and b = 2: x/3 + y/2 = 1, and multiplying by 6 gives 2x + 3y - 6 = 0. A line through O, y = -x, and a line parallel to the x-axis, y = 4, cannot be written in intercept form.';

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
    // The cuts sit on tick numbers 3 (x) and 2 (y): cleared; the tags carry them.
    let svg = plane(f, { hideNumbers: { x: [A, -1], y: v === 2 ? [B, PARY, -1] : [B, -1] } });

    // The first line and the axis pieces a (x tone) and b (y tone).
    const O = f.toPx(0, 0), Ap = f.toPx(...PA), Bp = f.toPx(...PB);
    const legs = `<path d="M${n1(O.x)} ${n1(O.y)}H${n1(Ap.x)}" style="fill:none;stroke:var(--sim-series-${TONE.x});stroke-width:7;stroke-linecap:round"/>`
      + `<path d="M${n1(O.x)} ${n1(O.y)}V${n1(Bp.y)}" style="fill:none;stroke:var(--sim-series-${TONE.y});stroke-width:7;stroke-linecap:round"/>`;
    const dim1 = v === 2;
    svg += narr(null, legs, { dim: dim1 });
    svg += narr('line', segPath(clip(f, SL, YC), TONE.line1, 5, fresh && v === 0 ? 0.2 : undefined), { dim: dim1 });

    // The cuts: "(a, 0)" / "(0, b)" (b0), then the numbers.
    const avoid = [{ a: SL, b: YC }];
    if (v === 0) {
      const tag = (P, place, parts, id, d) => {
        const text = parts.map((p) => p[0]).join('');
        const at = placeTag(f, f.toPx(...P), text, { place, avoid, size: ts + 2, r: 11 });
        const body = parts.map(([s, c]) => `<tspan style="fill:${c}">${s}</tspan>`).join('');
        const dot = `<circle cx="${n1(f.toPx(...P).x)}" cy="${n1(f.toPx(...P).y)}" r="9" style="fill:var(--sim-accent);stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
        return narr(id, dot + `<text x="${n1(at.x)}" y="${n1(at.y)}" text-anchor="middle" style="font-size:${ts + 2}px;font-weight:800;font-style:normal;${HALO}">${body}</text>`, pop(d));
      };
      const L = 'var(--sim-label)';
      svg += tag(PA, 'ne', [['(', L], ['a', ink(TONE.x)], [', 0)', L]], 'ptA', 0.9);
      svg += tag(PB, 'ne', [['(0, ', L], ['b', ink(TONE.y)], [')', L]], 'ptB', 1.3);
    } else {
      svg += pointChip(f, null, ...PA, { narr: 'ptA', place: 'ne', avoid, size: ts, r: 9, dim: dim1 }).svg;
      svg += pointChip(f, null, ...PB, { narr: 'ptB', place: 'ne', avoid, size: ts, r: 9, dim: dim1 }).svg;
    }

    // b2: the two lines the form cannot hold.
    if (v === 2) {
      const sz = por ? 20 : 23;
      const ring = `<circle cx="${n1(O.x)}" cy="${n1(O.y)}" r="15" style="fill:none;stroke:var(--sim-accent);stroke-width:4"/>`;
      const tp = f.toPx(2.05, -1.45);
      svg += narr('thruO', segPath(clip(f, THRU.a, THRU.b), TONE.line2, 5) + ring + crossTag(tp.x, tp.y + sz * 0.35, 'through O', sz), pop(0.2));
      const hp = f.toPx(0.35, PARY - 0.62);
      svg += narr('parax', segPath(clip(f, 0, PARY), TONE.tri2, 5) + crossTag(hp.x, hp.y + sz * 0.35, 'parallel to x-axis', sz), pop(1.0));
    }

    // The chip: right of the plane (landscape), under it (portrait).
    const cs = por ? 26 : 30;
    const cx = por ? st.W / 2 : (f.plot.x + f.plot.w + f.arrow + 24 + st.W - 8) / 2;
    const cy = por ? (f.bottom + CAST_SIZE.PORTRAIT_STAGE) / 2 : f.plot.y + f.plot.h * 0.42;
    // Multiply x/a + y/b = 1 by ab: b x + a y - ab = 0 (reduced by the common factor).
    const g = gcd(gcd(B, A), A * B), cxA = B / g, cyA = A / g, c0 = (A * B) / g;
    const genS = `${cxA === 1 ? '' : cxA}x + ${cyA === 1 ? '' : cyA}y - ${c0} = 0`;
    const L1 = ink(TONE.line1);
    if (v === 0) {
      svg += narr('form', stackChip(cx, cy, [{ parts: ['{x/a} + {y/b} = 1'] }], { size: cs + 2, lit: true }).svg, pop(1.7));
    } else {
      const rows = [{ parts: [`{x/${A}} + {y/${B}} = 1`], delay: 0.5 }, { parts: [genS], delay: 1.6, col: L1 }];
      svg += narr('eq', stackChip(cx, cy, rows, { size: cs, fresh: fresh && v === 1, lit: v === 1 }).svg, { dim: v === 2, ...(v === 1 ? pop(0.2) : {}) });
    }
    return { svg };
  }

  testState() {
    return { view: this.view, a: A, b: B, cuts: [PA, PB], onLine: [PA, PB].every(([x, y]) => Math.abs(x / A + y / B - 1) < 1e-9), thruO: THRU, parallelY: PARY };
  }
}
