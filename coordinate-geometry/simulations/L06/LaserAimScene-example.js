/**
 * LaserAimSceneExample - blk-l06-s04 "A line from its slope and one point: worked" (3 beats). SvgScene + kit
 * SimPlaneSvg + shared/CoordCast. Standalone (no subclass). Plane -2..6 (portrait -3..6) by -6..5 (equal units). A(2, 1), slope 3.
 * The working lives in the slide text; the board shows the picture and ONE chip that ticks through the key results.
 *   b0 A(2, 1) (ptA); a small step triangle from A (above the line: rise 3 up from A, then run 1), shows the slope-3 direction. Chip "m = 3".
 *   b1 The line through A with slope 3 draws in; the chip ticks "c = -5" then "y = 3x - 5" (c = y_A - 3 x_A, computed).
 *   b2 (0, -5) ringed (yint); A ringed with a tick (check); the chip "y = 3x - 5" with a tick.
 * Landscape: the plane on the left, the chip on the right. Portrait: the plane on top, the chip under it.
 * data-narr: ptA dir line work yint check. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { interceptSvg, mathSvg, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, stepTri, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const A = [2, 1], M = 3;
const C = A[1] - M * A[0];                // c = 1 - 6 = -5
const yOf = (x) => M * x + C;
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const col = (t) => (typeof t === 'number' ? `var(--sim-series-${t})` : `var(--sim-${t})`);
const sgn = (v) => (v < 0 ? '-' : '+');
const EQ = `y = ${M}x ${sgn(C)} ${Math.abs(C)}`;

const TICK = (x, y, r) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" style="fill:var(--sim-good)"/>`
  + `<path d="M${n1(x - r * 0.45)} ${n1(y + r * 0.02)}L${n1(x - r * 0.1)} ${n1(y + r * 0.38)}L${n1(x + r * 0.5)} ${n1(y - r * 0.36)}" style="fill:none;stroke:var(--sim-bg-surface);stroke-width:${n1(r * 0.28)};stroke-linecap:round;stroke-linejoin:round"/>`;

/** The part of y = m x + c inside the frame, as two data points. */
function clipLine(f, m, c) {
  const pts = [];
  const push = (x, y) => { if (x >= f.x0 - 1e-9 && x <= f.x1 + 1e-9 && y >= f.y0 - 1e-9 && y <= f.y1 + 1e-9) pts.push([x, y]); };
  push(f.x0, m * f.x0 + c); push(f.x1, m * f.x1 + c);
  if (m) { push((f.y0 - c) / m, f.y0); push((f.y1 - c) / m, f.y1); }
  pts.sort((a, b) => a[0] - b[0]);
  return [pts[0], pts[pts.length - 1]];
}

/** One chip: maths parts side by side on one card centred at (cx, cy); part i > 0 writes in at delays[i] when fresh. */
function tickChip(cx, cy, parts, o) {
  const size = o.size, gap = size * 0.5;
  const ms = parts.map((s) => mathSvg(0, 0, s, { size }));
  const tw = o.tick ? size * 1.1 : 0;
  const W = tw + ms.reduce((s, m) => s + m.w, 0) + gap * (parts.length - 1);
  const top = Math.min(...ms.map((m) => m.top)), bot = Math.max(...ms.map((m) => m.bottom));
  const base = cy - (top + bot) / 2, pad = size * 0.4;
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

export class LaserAimSceneExample extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper, x from -2 to 4, y from -6 to 5. The point A(2, 1) and a small step triangle from A: run 1, rise 3, the slope 3. The line y = 3x + c passes through A, so 1 = 3(2) + c and c = -5: the line is y = 3x - 5. It cuts the y-axis at (0, -5), and at x = 2 it gives y = 1, so it passes through A.';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, st.portrait ? [-3, 6] : [-2, 6], [-6, 5], { alignX: st.portrait ? 0.5 : 0, labelEvery: 2, tick: { side: 24, phone: 22 }, ph: 392 });
  }

  paint(st) {
    const PT = st.portrait, v = this.view, f = this.frame(st);
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const ls = PT ? 22 : 26;
    // A sits over x tick 2 (its tag carries 2); the line leaves the plane over y tick -6.
    let svg = plane(f, { hideNumbers: { x: [2], y: [-6] } });

    // b1, b2: the line y = 3x - 5 (computed c), drawing in on b1's arrival.
    const avoid = [];
    if (v >= 1) {
      const [P, Q] = clipLine(f, M, C), a = f.toPx(...P), b = f.toPx(...Q), anim = fresh && v === 1;
      svg += narr('line', `<path${anim ? ' class="cc-draw" pathLength="1"' : ''} d="M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}" style="fill:none;stroke:${col(TONE.line1)};stroke-width:5;stroke-linecap:round${anim ? ';--d:0.1s;--dur:0.8s' : ''}"/>`);
      avoid.push({ a: M, b: C });
    }
    // The slope-3 direction from A: run 1, rise 3 (dims once the line is drawn).
    const t = stepTri(f, A, [A[0] + 1, A[1] + M], { riseFirst: true, labels: v === 0 ? 'num' : false, size: ls, draw: fresh && v === 0 ? 0.3 : undefined, dim: v >= 1 });
    svg += narr('dir', t.svg);
    avoid.push(...t.boxes);

    // b2: the y-intercept ring.
    const ring = {};
    if (v === 2) svg += narr('yint', interceptSvg(f, C, { size: ls, avoid, out: ring }), pop(0.2));
    const pa = pointChip(f, 'A', ...A, { size: ls, lit: v === 2, place: 'e', avoid: [...avoid, ring.box].filter(Boolean), narr: 'ptA' });
    svg += pa.svg;
    if (v === 2) {
      // A ringed with a tick: the line passes through it.
      const p = f.toPx(...A);
      svg += narr('check', `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="17" style="fill:none;stroke:var(--sim-good);stroke-width:4"/>` + TICK(p.x - 34, p.y, 13), pop(0.8));
    }

    // The chip: right of the plane (landscape) or under it (portrait).
    const colX = f.plot.x + f.plot.w + f.arrow + 30;
    const cx = PT ? st.W / 2 : (colX + st.W - 8) / 2;
    const cy = PT ? f.bottom + 44 : f.plot.y + f.plot.h * 0.42;
    const cs = PT ? 30 : 34;
    let chip;
    if (v === 0) chip = tickChip(cx, cy, [`m = ${M}`], { size: cs });
    else if (v === 1) chip = tickChip(cx, cy, [`c = ${fmtCoord(C)}`, EQ], { size: cs - (PT ? 4 : 2), fresh, delays: [0, 1.0] });
    else chip = tickChip(cx, cy, [EQ], { size: cs, tick: true, lit: true });
    svg += narr(v === 2 ? 'checkEq' : 'work', chip.svg, v === 0 ? {} : pop(v === 1 ? 0.6 : 0.4));
    return { svg };
  }

  testState() {
    return { view: this.view, A, m: M, c: C, eq: EQ, yint: [0, C], aOnLine: yOf(A[0]) === A[1] };
  }
}
