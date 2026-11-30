/**
 * SquareCornerScene - blk-l05-s04 "Perpendicular lines" (3 beats). SvgScene + kit SimPlaneSvg + shared/CoordCast.
 * Plane -3..6 by -2..6 (portrait -2..6), equal units (so a turned triangle is a true right-angle turn).
 * The meeting point M(2, 2). l1 through M and (3, 4): slope 2.
 *   b0 l1 (lineA) and its step triangle M -> (3, 2) -> (3, 4): run 1, rise 2 (triA); readout m_1 = 2/1 = 2.
 *   b1 The triangle turns 90 deg anticlockwise about M (0.6 s): its corners are the old ones turned, (x, y) -> (-y, x)
 *      about M, so M -> (2, 3) -> (0, 3): rise 1, run -2. The first triangle stays as a faint ghost. l2 through M and
 *      (0, 3) draws in (lineB); readout m_2 = 1/(-2) = -1/2, computed from the turned corners.
 *   b2 The right-angle mark at M (corner), below the crossing, clear of both triangles (which dim); the chip
 *      "2 x (-1/2) = -1" computed from the two readouts.
 * Landscape: the plane on the left, the readouts on the right. Portrait: the plane on top, the readouts under it.
 * data-narr: lineA triA lineB triB corner product. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { lineThroughSvg, pointSvg, mathSvg, slopeSvg, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, stepTri, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MP = [2, 2], A1 = [3, 4];
// Turn a point 90 deg anticlockwise about M: (dx, dy) -> (-dy, dx).
const turn = (P) => [MP[0] - (P[1] - MP[1]), MP[1] + (P[0] - MP[0])];
const CORNER_A = [A1[0], MP[1]];             // the first triangle's right-angle corner (3, 2)
const B1 = turn(A1), CORNER_B = turn(CORNER_A); // (0, 3) and (2, 3)
const TIMES = String.fromCharCode(0xd7), MINUS = String.fromCharCode(0x2212);
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
/** rise / run as maths source, reduced: '2', '-{1/2}'. */
const fracSrc = (rise, run) => {
  const s = Math.sign(rise) * Math.sign(run), g = gcd(rise, run), n = Math.abs(rise) / g, d = Math.abs(run) / g;
  return (s < 0 ? MINUS : '') + (d === 1 ? String(n) : `{${n}/${d}}`);
};

export class SquareCornerScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper. Line l1 of slope 2 passes through M(2, 2): its step triangle has run 1 and rise 2. The triangle turns through a right angle about M. The run of 1 becomes a rise of 1, and the rise of 2 becomes a run of 2 to the left, so the new line l2 has slope 1/(-2) = -1/2. The lines meet at a right angle, and 2 \u00d7 (-1/2) = -1.';

  css() {
    return COORD_CAST_CSS + `
svg .sc-turn { transform-box: view-box; animation: sc-turn 0.6s ease-in-out both, sc-out 0.25s linear both; animation-delay: var(--d, 0s), calc(var(--d, 0s) + 0.65s); }
@keyframes sc-turn { from { transform: none; } to { transform: rotate(-90deg); } }
@keyframes sc-out { from { opacity: 1; } to { opacity: 0; } }
svg .sc-show { animation: sc-show 0.25s linear both; animation-delay: var(--d, 0s); }
@keyframes sc-show { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { svg .sc-turn { display: none; } svg .sc-show { animation: none; } }
`;
  }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, st.portrait ? [-2, 6] : [-3, 6], [-2, 6], { alignX: 0, labelEvery: 2, tick: { side: 24, phone: 22 } });
  }

  slot(st, f) {
    if (st.portrait) return { cx: st.W / 2, top: f.bottom, bot: CAST_SIZE.PORTRAIT_STAGE, por: true };
    const left = f.plot.x + f.plot.w + f.arrow + 40;
    return { cx: (left + st.W - 6) / 2, left, top: f.plot.y, bot: f.plot.y + f.plot.h, por: false };
  }

  paint(st) {
    const v = this.view, f = this.frame(st), T = f.text, S = this.slot(st, f), por = S.por;
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const ls = por ? 24 : 28;
    // The run "1" of the first triangle sits on y = 2: the y tick number 2 is left of the axis, clear. Hide x 2
    // (M's drop would not cross it; kept clean under the right-angle mark).
    let svg = plane(f, { hideNumbers: { x: [2] } });

    // Slopes, computed from the triangles' corners.
    const riseA = A1[1] - MP[1], runA = A1[0] - MP[0];
    const riseB = B1[1] - MP[1], runB = B1[0] - MP[0];
    const m1 = riseA / runA, m2 = riseB / runB;

    // l1 and its triangle (b1, b2: the triangle is a ghost).
    const lineName = (P, Q, name, tone, x, dy) => {
      const y = P[1] + ((Q[1] - P[1]) / (Q[0] - P[0])) * (x - P[0]), p = f.toPx(x, y);
      return mathSvg(p.x + 12, p.y + dy, name, { size: ls, tone, anchor: 'start' }).svg;
    };
    svg += narr('lineA', lineThroughSvg(f, MP, A1, { tone: TONE.line1, width: v === 0 ? 6 : 5 }) + lineName(MP, A1, 'l_1', TONE.line1, por ? 3.6 : 3.7, 10));
    svg += narr('triA', stepTri(f, MP, A1, { labels: v === 0 ? 'num' : false, size: ls, draw: fresh && v === 0 ? 0.3 : undefined }).svg, { dim: v >= 1 });

    if (v >= 1) {
      // The turning copy (arrival only): the first triangle's legs rotating about M, then fading out.
      if (fresh && v === 1) {
        const m = f.toPx(...MP);
        const copy = stepTri(f, MP, A1, { labels: false, size: ls }).svg;
        svg += `<g class="sc-turn" style="transform-origin:${n1(m.x)}px ${n1(m.y)}px;--d:0.25s">${copy}</g>`;
      }
      const show = (d) => (fresh && v === 1 ? { cls: 'sc-show', delay: d } : {});
      // The turned triangle at rest: M -> (2, 3) -> (0, 3), rise first (corner above M).
      svg += narr('triB', stepTri(f, MP, B1, { riseFirst: true, labels: v === 1 ? 'signed' : false, size: ls, riseAt: [1.6, 2.62] }).svg, { dim: v === 2, ...show(0.85) });
      svg += narr('lineB', lineThroughSvg(f, MP, B1, { tone: TONE.line2, width: v === 1 ? 6 : 5 }) + lineName(MP, B1, 'l_2', TONE.line2, por ? -1.6 : -2.4, -14), show(1.0));
    }
    // b2: the right-angle mark at M, in the sector below the crossing (between -u1 and -u2).
    if (v === 2) {
      const unit = (P) => { const dx = P[0] - MP[0], dy = P[1] - MP[1], d = Math.hypot(dx, dy); return [dx / d, dy / d]; };
      const u1 = unit(A1).map((c) => -c), u2 = unit(B1).map((c) => -c), s = 0.55;
      const a = f.toPx(MP[0] + s * u1[0], MP[1] + s * u1[1]);
      const c = f.toPx(MP[0] + s * (u1[0] + u2[0]), MP[1] + s * (u1[1] + u2[1]));
      const b = f.toPx(MP[0] + s * u2[0], MP[1] + s * u2[1]);
      const mark = `<path d="M${n1(a.x)} ${n1(a.y)}L${n1(c.x)} ${n1(c.y)}L${n1(b.x)} ${n1(b.y)}" style="fill:none;stroke:var(--sim-accent);stroke-width:5;stroke-linejoin:round;stroke-linecap:round"/>`;
      svg += narr('corner', mark, pop(0.2));
    }
    svg += pointSvg(f, ...MP, { tone: 'accent', r: 9 });

    // The slot: m_1 (b0 on), m_2 (b1 on), the product chip (b2).
    const rs = por ? 24 : 30;
    const card = (m, lit) => {
      const pad = 12;
      return `<rect x="${n1(m.box.x - pad)}" y="${n1(m.box.y - pad / 2)}" width="${n1(m.box.w + 2 * pad)}" height="${n1(m.box.h + pad)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${lit ? 4 : 2.5}"/>`;
    };
    const ro = (x, y, rise, run, lead, tone, lit) => {
      const m = slopeSvg(x, y, rise, run, { lead, size: rs, tone, anchor: 'middle' });
      return card(m, lit) + m.svg;
    };
    const y1 = por ? S.top + 44 : S.top + 60, y2 = por ? S.top + 44 : S.top + 150;
    const x1 = por ? (v === 0 ? S.cx : st.W * 0.215) : S.cx, x2 = por ? st.W * 0.74 : S.cx;
    // Portrait b2: the product chip takes the readouts' place (the slot under the plane is about 120 px).
    if (!(por && v === 2)) svg += narr('lineA', ro(x1, y1, riseA, runA, 'm_1 =', TONE.line1, v === 0));
    if (v >= 1 && !(por && v === 2)) svg += narr('lineB', ro(x2, y2, riseB, runB, 'm_2 =', TONE.line2, v === 1), v === 1 ? pop(1.1) : {});
    if (v === 2) {
      const src = `${fracSrc(riseA, runA)} ${TIMES} (${fracSrc(riseB, runB)}) = ${fmtCoord(m1 * m2)}`;
      const ps = por ? 30 : 30, py = por ? S.top + 48 : S.top + 250;
      const m = mathSvg(S.cx, py, src, { size: ps, anchor: 'middle' });
      svg += narr('product', card(m, true) + m.svg, pop(0.6));
      svg += narr(null, mathSvg(S.cx, m.bottom + (por ? 34 : 32), 'm_1 m_2 = -1', { size: por ? 22 : 22, anchor: 'middle', col: 'var(--sim-label-muted)' }).svg, pop(1.0));
    } else if (v === 0) {
      // What to look at: one status line.
      const sy = por ? S.top + 112 : S.top + 150;
      svg += `<text x="${n1(S.cx)}" y="${n1(sy)}" text-anchor="middle" style="fill:var(--sim-label-muted);font-size:${por ? 21 : 22}px;font-weight:600;${HALO}">run 1, rise 2</text>`;
    }
    return { svg };
  }

  testState() {
    const m1 = (A1[1] - MP[1]) / (A1[0] - MP[0]), m2 = (B1[1] - MP[1]) / (B1[0] - MP[0]);
    return { view: this.view, M: MP, l1: [MP, A1], turned: [MP, CORNER_B, B1], m1, m2, product: m1 * m2 };
  }
}
