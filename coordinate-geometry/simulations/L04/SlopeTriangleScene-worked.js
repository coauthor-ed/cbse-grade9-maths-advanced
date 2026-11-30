/**
 * SlopeTriangleSceneWorked - blk-l04-s01 "Slope from two points: worked" (3 beats). SvgScene + kit SimPlaneSvg +
 * shared/CoordCast. Standalone (no subclass). Plane -5..5 by -4..6 (equal units), P(-1, 5) first, Q(3, -3) second.
 * The working lives in the slide text; the board shows the triangle and one chip, never the working lines.
 *   b0 P and Q with their tags, the line through them; a quiet "first / second" card names P(x_1, y_1) and Q(x_2, y_2).
 *   b1 The step triangle from P to Q draws in (run 4, rise -8, from the drawn points: the big thing); one chip
 *      ticks through the substitution: "m = -8/4", then "= -2" (computed).
 *   b2 The triangle redrawn the other way, from Q to P (run -4, rise 8); the check chip "8/-4 = -2" with a tick;
 *      the line is tagged "falls".
 * Landscape: the plane fills the stage height on the left, the chip beside it. Portrait: the plane on top, the chip under it.
 * data-narr: ptP ptQ work check. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { lineThroughSvg, mathSvg, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, stepTri, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const P = [-1, 5], Q = [3, -3];
const XR = [-5, 5], YR = [-4, 6];
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const RISE = Q[1] - P[1], RUN = Q[0] - P[0];
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const M = RISE / RUN;
// The check, points the other way round (Q first): computed.
const RISE2 = P[1] - Q[1], RUN2 = P[0] - Q[0], M2 = RISE2 / RUN2;

const TICK = (x, y, r) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" style="fill:var(--sim-good)"/>`
  + `<path d="M${n1(x - r * 0.45)} ${n1(y + r * 0.02)}L${n1(x - r * 0.1)} ${n1(y + r * 0.38)}L${n1(x + r * 0.5)} ${n1(y - r * 0.36)}" style="fill:none;stroke:var(--sim-bg-surface);stroke-width:${n1(r * 0.28)};stroke-linecap:round;stroke-linejoin:round"/>`;

/**
 * One chip that ticks through: parts (maths sources) side by side on one card centred at (cx, cy); part i > 0
 * writes in at delays[i] when fresh. o = { size, tick (a tick icon first), fresh, delays, lit }.
 */
function tickChip(cx, cy, parts, o) {
  const size = o.size, gap = size * 0.28;
  const ms = parts.map((s) => mathSvg(0, 0, s, { size }));
  const tw = o.tick ? size * 1.1 : 0;
  const W = tw + ms.reduce((s, m) => s + m.w, 0) + gap * (parts.length - 1);
  const top = Math.min(...ms.map((m) => m.top)), bot = Math.max(...ms.map((m) => m.bottom));
  const base = cy - (top + bot) / 2;
  const pad = size * 0.4;
  const b = { x: cx - W / 2 - pad, y: base + top - pad * 0.7, w: W + 2 * pad, h: bot - top + pad * 1.4 };
  let svg = `<rect x="${n1(b.x)}" y="${n1(b.y)}" width="${n1(b.w)}" height="${n1(b.h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${o.lit ? 4 : 2.5}"/>`;
  let x = cx - W / 2;
  if (o.tick) { svg += TICK(x + size * 0.42, cy, size * 0.42); x += tw; }
  parts.forEach((s, i) => {
    const m = mathSvg(x, base, s, { size, col: o.tick ? 'var(--sim-good)' : 'var(--sim-label)' });
    svg += i > 0 && o.fresh ? `<g class="cc-in" style="--d:${o.delays[i]}s">${m.svg}</g>` : m.svg;
    x += m.w + gap;
  });
  return { svg, box: b };
}

export class SlopeTriangleSceneWorked extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper, x from -5 to 5, y from -4 to 6. The line through P(-1, 5) and Q(3, -3). P is the first point and Q the second. The step triangle from P to Q has run 4 and rise -8: the line goes down 8 units while it goes 4 across, so m = -8 / 4 = -2. The other way round, from Q to P: run -4 and rise 8, and 8 / -4 = -2, the same slope. The line falls from left to right.';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, XR, YR, { alignX: 0, labelEvery: 2 });
  }

  paint(st) {
    const PT = st.portrait, v = this.view, f = this.frame(st), T = f.text;
    const fresh = this.arrivalStep() === v;
    let svg = plane(f);
    svg += lineThroughSvg(f, P, Q, { tone: TONE.line1, width: 5 });

    // b1: the step triangle from P to Q (corner (3, 5)); b2: from Q to P (corner (-1, -3)). Legs from the drawn points.
    let boxes = [], tri = '';
    const ls = T.label + 6;
    if (v === 1) {
      const t = stepTri(f, P, Q, { labels: 'signed', size: ls, draw: fresh ? 0.3 : undefined });
      tri = t.svg; boxes = t.boxes;
    } else if (v === 2) {
      const t = stepTri(f, Q, P, { labels: 'signed', size: ls, draw: fresh ? 0.3 : undefined });
      tri = t.svg; boxes = t.boxes;
    }
    const avoid = [{ P, Q }, ...boxes];
    const ts = T.label;
    const coords = v === 0;
    const pp = pointChip(f, 'P', ...P, { narr: 'ptP', avoid, place: 'w', size: ts, coords });
    const pq = pointChip(f, 'Q', ...Q, { narr: 'ptQ', avoid: [...avoid, pp.box], place: v === 1 ? 'w' : 'e', size: ts, coords });

    // The chip: right of the plane (landscape) or under it (portrait).
    const colX = f.plot.x + f.plot.w + f.arrow + 24;
    const cx = PT ? st.W / 2 : (colX + st.W - 10) / 2;
    const cy = PT ? f.bottom + 46 : f.plot.y + f.plot.h * 0.42;
    const cs = PT ? 30 : 34;
    if (v === 0) {
      // Which point is which: names only, so the slide's working can call them x_1, y_1 and x_2, y_2.
      const size = PT ? 21 : 24, col = 'var(--sim-label-muted)';
      const r1 = mathSvg(cx, cy - size * 0.5, 'first: P(x_1, y_1)', { size, col, anchor: 'middle' });
      const r2 = mathSvg(cx, cy + size * 1.4, 'second: Q(x_2, y_2)', { size, col, anchor: 'middle' });
      svg += r1.svg + r2.svg;
      svg += pp.svg + pq.svg;
    } else if (v === 1) {
      const chip = tickChip(cx, cy, [`m = {${RISE}/${RUN}}`, `= ${fmtCoord(M)}`], { size: cs, fresh, delays: [0, 2.4] });
      const c = fresh ? `<g class="cc-pop" style="--d:1.6s">${chip.svg}</g>` : chip.svg;
      svg += narr('work', tri + c);
      svg += pp.svg + pq.svg;
    } else {
      const chip = tickChip(cx, cy, [`{${RISE2}/${RUN2}}`, `= ${fmtCoord(M2)}`], { size: cs, tick: true, fresh, delays: [0, 2.3], lit: true });
      const c = fresh ? `<g class="cc-pop" style="--d:1.5s">${chip.svg}</g>` : chip.svg;
      svg += tri + narr('check', c);
      svg += pp.svg + pq.svg;
      // The line falls from left to right: on the empty paper right of the line's upper part.
      const t = f.toPx(2.4, 3.6);
      svg += narr(null, `<text x="${n1(t.x)}" y="${n1(t.y)}" text-anchor="middle" style="fill:var(--sim-series-${TONE.line1}-ink, var(--sim-series-${TONE.line1}));font-size:${T.label + 2}px;font-weight:800;stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke">falls</text>`,
        fresh ? { cls: 'cc-pop', delay: 3.0 } : {});
    }
    return { svg };
  }

  testState() {
    const g = gcd(RISE, RUN);
    return { view: this.view, P, Q, rise: RISE, run: RUN, m: M, mReduced: `${RISE / g}/${RUN / g}`, check: M2, checkRise: RISE2, checkRun: RUN2 };
  }
}
