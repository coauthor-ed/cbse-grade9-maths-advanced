/**
 * MissingPointScene - blk-l04-s07 "Find a missing coordinate: worked" (3 beats). SvgScene + kit SimPlaneSvg +
 * shared/CoordCast. Plane 0..11 by 0..12 (equal units). A line with slope 2 through A(x, 1), B(4, 7), C(6, y).
 * The working lives in the slide text; the board shows the guides, one triangle and one chip.
 *   b0 B(4, 7) fixed; the slope-2 line dashed through B; the guide y = 1 tagged "A is on y = 1" / "x = ?" and the
 *      guide x = 6 tagged "C is on x = 6" / "y = ?" (no point drawn off the line); the given m = 2 on a chip.
 *   b1 One chip "6/(4 - x) = 2", then "x = 1" (computed); a marker runs along y = 1 and stops at (1, 1) where it
 *      meets the line; the step triangle A -> (4, 1) -> B draws in: run 3, rise 6.
 *   b2 C rises along x = 6 to (6, 11); the step triangle A -> (6, 1) -> C: run 5, rise 10; the check chip
 *      "10/5 = 2" with a tick.
 * Every number is computed: x from (yB - yA)/(xB - x) = m, y from (y - yB)/(xC - xB) = m.
 * Landscape: the plane fills the stage height, the chip beside it. Portrait (380 x 520): the plane on top, the chip under it.
 * data-narr: ptA ptB ptC work check. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { lineSvg, lineThroughSvg, mathSvg, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, stepTri, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const XR = [0, 11], YR = [0, 12];
const SLOPE = 2;
const B = [4, 7];
const YA = 1, XC = 6;
// Solve the two slope equations (what the slide's working does on paper).
const XA = B[0] - (B[1] - YA) / SLOPE;          // (7 - 1)/(4 - x) = 2  ->  x = 1
const YC = B[1] + SLOPE * (XC - B[0]);          // (y - 7)/(6 - 4) = 2  ->  y = 11
const A = [XA, YA], C = [XC, YC];
const START_A = 9, START_C = YA;                // where the marker starts on y = 1; where C starts on x = 6
const LINE = { a: SLOPE, b: B[1] - SLOPE * B[0] };
const n1 = (v) => (Math.round(v * 10) / 10).toString();

const TICK = (x, y, r) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" style="fill:var(--sim-good)"/>`
  + `<path d="M${n1(x - r * 0.45)} ${n1(y + r * 0.02)}L${n1(x - r * 0.1)} ${n1(y + r * 0.38)}L${n1(x + r * 0.5)} ${n1(y - r * 0.36)}" style="fill:none;stroke:var(--sim-bg-surface);stroke-width:${n1(r * 0.28)};stroke-linecap:round;stroke-linejoin:round"/>`;

/** One chip that ticks through: parts side by side on one card centred at (cx, cy); part i > 0 writes in at delays[i]. */
function tickChip(cx, cy, parts, o) {
  const size = o.size, gap = size * 0.28;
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
    const m = mathSvg(x, base, s, { size, col: o.col ?? (o.tick ? 'var(--sim-good)' : 'var(--sim-label)') });
    svg += i > 0 && o.fresh ? `<g class="cc-in" style="--d:${o.delays[i]}s">${m.svg}</g>` : m.svg;
    x += m.w + gap;
  });
  return { svg, box: b };
}

const CSS = `
svg .mp-slide { animation: mp-slide 0.8s ease-in-out both; animation-delay: var(--d, 0s); }
@keyframes mp-slide { from { transform: translate(var(--fx, 0px), var(--fy, 0px)); } to { transform: none; } }
@media (prefers-reduced-motion: reduce) { svg .mp-slide { animation: none; } }
`;

export class MissingPointScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper, x from 0 to 11, y from 0 to 12. A line with slope 2 passes through B(4, 7). A is on the line y = 1 with x unknown; C is on the line x = 6 with y unknown. From A to B: 6 / (4 - x) = 2 gives x = 1, so A is (1, 1), where y = 1 meets the line; the step triangle from A to B has run 3 and rise 6. Then C is (6, 11), where x = 6 meets the line. Check from A to C: rise 10, run 5, 10 / 5 = 2.';

  css() { return COORD_CAST_CSS + CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    const f = st.portrait ? planeFor(st, XR, YR, { ph: 372 }) : planeFor(st, XR, YR, { alignX: 0 });
    f.labelEvery = { x: 2, y: 4 };
    return f;
  }

  /** A guide's two-line tag (maths sources) with its left edge at data (x, y): the first line's baseline. */
  guideTag(f, x, y, lines, size, tone) {
    const p = f.toPx(x, y);
    return lines.map((s, i) => mathSvg(p.x, p.y + i * size * 1.3, s, { size, tone, halo: true }).svg).join('');
  }

  /** A known point, arriving by a slide from `from` (data) when `slide` holds seconds. o.under: the tag
   * right of the point, just under y = 1 (between the guide and the x-axis: no line crosses it). */
  arrive(f, name, at, from, slide, o) {
    let chip;
    if (o.under) {
      const p = f.toPx(...at), size = o.size;
      const t = `${name}(${fmtCoord(at[0])}, ${fmtCoord(at[1])})`;
      chip = pointChip(f, null, ...at, { coords: false }).svg
        + `<text x="${n1(p.x + 12)}" y="${n1(p.y + size * 0.98)}" style="fill:var(--sim-accent);font-size:${size}px;stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round">${o.coords === false ? name : t}</text>`;
    } else chip = pointChip(f, name, ...at, o).svg;
    if (slide == null) return chip;
    const p = f.toPx(...at), q = f.toPx(...from);
    return `<g class="mp-slide" style="--fx:${n1(q.x - p.x)}px;--fy:${n1(q.y - p.y)}px;--d:${slide}s">${chip}</g>`;
  }

  paint(st) {
    const PT = st.portrait, v = this.view, f = this.frame(st), T = f.text;
    const fresh = this.arrivalStep() === v;
    const ts = PT ? 20 : 23;             // tags
    const gs = PT ? 19 : 21;             // guide tags
    let svg = plane(f);

    // The guides where A and C must lie (b0 lit; later the used one stays, the other dims).
    const gA = lineSvg(f, 0, YA, { tone: TONE.x, width: 3, dash: '8 7' });
    const gC = lineThroughSvg(f, [XC, 0], [XC, 1], { tone: TONE.y, width: 3, dash: '8 7' });
    if (v === 0) {
      // Tags right of x = 6: A's just above y = 1, C's halfway up x = 6 (clear of the line, which meets x = 6 at y = 11).
      svg += narr('ptA', gA + this.guideTag(f, XC + 0.35, YA + 1.55, ['A is on y = 1', 'x = ?'], gs, TONE.x));
      svg += narr('ptC', gC + this.guideTag(f, XC + 0.35, 6.4, ['C is on x = 6', 'y = ?'], gs, TONE.y));
    } else {
      svg += narr(null, gA, { dim: v === 2 });
      svg += narr(null, gC, { dim: v === 1 });
    }
    // The slope-2 line through B: dashed while A and C are unknown.
    svg += lineSvg(f, LINE.a, LINE.b, { tone: TONE.line1, width: v === 0 ? 4 : 5, dash: v === 0 ? '14 9' : undefined });

    // The chip: right of the plane (landscape) or under it (portrait).
    const colX = f.plot.x + f.plot.w + f.arrow + 40;
    const cx = PT ? st.W / 2 : (colX + st.W - 10) / 2;
    const cy = PT ? f.bottom + 44 : f.plot.y + f.plot.h * 0.42;
    const cs = PT ? 28 : 32;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});

    if (v === 0) {
      svg += pointChip(f, 'B', ...B, { narr: 'ptB', avoid: [LINE], size: ts, place: 'nw' }).svg;
      svg += tickChip(cx, cy, [`m = ${SLOPE}`], { size: cs, col: `var(--sim-series-${TONE.line1}-ink, var(--sim-series-${TONE.line1}))` }).svg;
    } else if (v === 1) {
      // Triangle A -> (4, 1) -> B, drawn in after the marker stops at A.
      const tri = stepTri(f, A, B, { labels: 'num', size: ts + 2, runAt: [3.05, 1.62], draw: fresh ? 1.6 : undefined });
      const pb = pointChip(f, 'B', ...B, { narr: 'ptB', avoid: [LINE, ...tri.boxes], size: ts, place: 'nw', coords: false });
      const pa = this.arrive(f, 'A', A, [START_A, YA], fresh ? 0.7 : null, { size: PT ? 19 : 20, under: true });
      const chip = tickChip(cx, cy, [`{${B[1] - YA}/${B[0]} - x} = ${SLOPE}`, `so x = ${fmtCoord(XA)}`], { size: cs, fresh, delays: [0, 2.8] });
      svg += narr('work', tri.svg + narr(null, chip.svg, pop(0.2)) + narr('ptA', pa));
      svg += pb;
    } else {
      // Triangle A -> (6, 1) -> C, drawn in after C arrives.
      const tri = stepTri(f, A, C, { labels: 'num', size: ts + 2, runAt: [4.2, 1.62], draw: fresh ? 1.1 : undefined });
      const avoid = [LINE, ...tri.boxes];
      svg += tri.svg;
      svg += narr('ptA', this.arrive(f, 'A', A, A, null, { size: PT ? 19 : 20, under: true, coords: false }));
      svg += pointChip(f, 'B', ...B, { narr: 'ptB', size: ts, place: 'nw', avoid, coords: false }).svg;
      svg += narr('ptC', this.arrive(f, 'C', C, [XC, START_C], fresh ? 0.2 : null, { size: ts, place: 'w', avoid }));
      const chip = tickChip(cx, cy, [`{${YC - YA}/${XC - XA}}`, `= ${fmtCoord((YC - YA) / (XC - XA))}`], { size: cs, tick: true, lit: true, fresh, delays: [0, 2.6] });
      svg += narr('check', chip.svg, pop(2.0));
    }
    return { svg };
  }

  testState() {
    return { view: this.view, A, B, C, slopeAB: (B[1] - A[1]) / (B[0] - A[0]), slopeBC: (C[1] - B[1]) / (C[0] - B[0]), slopeAC: (C[1] - A[1]) / (C[0] - A[0]) };
  }
}
