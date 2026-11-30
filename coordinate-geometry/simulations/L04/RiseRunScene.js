/**
 * RiseRunScene - blk-l04-s03 "Rise over run" (3 beats). SvgScene + kit SimPlaneSvg + shared/CoordCast.
 * Plane 0..10 by 0..6 (equal units), the same two lines as the predict setup: P from (0, 0) to (8, 4) (series-1),
 * Q from (6, 2) to (8, 4) (series-2).
 *   b0 Step triangles: under P (corner (8, 0)), run 8 and rise 4; above Q (corner (6, 4)), rise 2 and run 2.
 *      Labels clear of every line: P's rise right of x = 8; Q's rise left of x = 6, Q's run above y = 4.
 *      The legs draw in, run then rise; the numbers pop.
 *   b1 Readouts computed from the drawn ends: P m = 4/8 = 1/2, Q m = 2/2 = 1; Q's card lit (the steeper line).
 *   b2 P's legs relabelled Delta y (rise) and Delta x (run); P's card reads m = rise/run = Delta y/Delta x; Q dims.
 * Portrait: the plane 0..10 by 0..10 on top (fills the phone stage), the two cards under it (b0: the rise and run of each line).
 * data-narr: riseP runP riseQ runQ mP mQ dy dx. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, stepTri, slopeReadout, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const LINES = {
  P: { from: [0, 0], to: [8, 4], tone: TONE.line1 },
  Q: { from: [6, 2], to: [8, 4], tone: TONE.line2 },
};
const riseOf = (L) => L.to[1] - L.from[1];
const runOf = (L) => L.to[0] - L.from[0];
const n1 = (v) => (Math.round(v * 10) / 10).toString();
// Portrait y range top: the extra paper above the lines keeps the plane the biggest thing on a phone.
const YP = 10;

export class RiseRunScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper, x from 0 to 10, y from 0 to 6. Line P goes from (0, 0) to (8, 4): its step triangle has run 8 and rise 4. Line Q goes from (6, 2) to (8, 4): run 2 and rise 2. Slope is rise divided by run: P gives 4 over 8, which is one half; Q gives 2 over 2, which is 1, so Q is steeper. The rise is Delta y, the change in y; the run is Delta x, the change in x.';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  /** The label states the y range the orientation draws (landscape 0..6, portrait 0..YP); the picture is unchanged. */
  repaint() {
    super.repaint();
    const svg = this.sv?.wrap.querySelector('.sv-main');
    if (svg) svg.setAttribute('aria-label', this.constructor.ARIA_LABEL.replace('y from 0 to 6', `y from 0 to ${this.sv.portrait ? YP : 6}`));
  }

  /** Portrait: a taller y range (0..YP) so the plane fills the phone stage (no empty band); landscape 0..6 as approved. */
  frame(st) { return planeFor(st, [0, 10], [0, st.portrait ? YP : 6], { labelEvery: 2 }); }

  /** A line segment with its two end dots and its name. */
  seg(f, name, L, o = {}) {
    const a = f.toPx(...L.from), b = f.toPx(...L.to), c = `var(--sim-series-${L.tone})`;
    let svg = `<path d="M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}" style="fill:none;stroke:${c};stroke-width:6;stroke-linecap:round"/>`;
    for (const p of [a, b]) svg += `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="7" style="fill:${c};stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
    const t = f.toPx(...o.nameAt), size = f.text.label + 4;
    svg += `<text x="${n1(t.x)}" y="${n1(t.y + size * 0.36)}" text-anchor="middle" style="fill:var(--sim-series-${L.tone}-ink, ${c});font-size:${size}px;stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke">${name}</text>`;
    return narr(null, svg, { dim: o.dim });
  }

  paint(st) {
    const P = st.portrait, v = this.view, f = this.frame(st), T = f.text;
    const fresh = this.arrivalStep() === v;
    const rs = P ? 24 : 30;   // readout size
    let svg = plane(f);
    // b2: only P's triangle and card stay full; Q and its card dim.
    const qDim = v === 2;
    svg += this.seg(f, 'P', LINES.P, { nameAt: [2.2, 1.75] });
    svg += this.seg(f, 'Q', LINES.Q, { nameAt: [5.35, 1.9], dim: qDim });

    // Step triangles, legs computed from the segment ends.
    const lp = v === 2 ? { run: 'Delta x', rise: 'Delta y' } : 'num';
    svg += stepTri(f, LINES.P.from, LINES.P.to, {
      labels: lp, runAt: [4, 0.55], size: T.label,
      draw: fresh && v !== 1 ? 0.1 : undefined,
      narr: v === 2 ? { run: 'dx', rise: 'dy' } : { run: 'runP', rise: 'riseP' },
    }).svg;
    svg += stepTri(f, LINES.Q.from, LINES.Q.to, {
      riseFirst: true, runAt: [7, 4.45], riseAt: [5.6, 3.55], size: T.label, dim: qDim,
      draw: fresh && v === 0 ? 1.1 : undefined,
      narr: { run: 'runQ', rise: 'riseQ' },
    }).svg;

    // Readouts (b1, b2): landscape on the empty paper above the lines; portrait in a row under the plane.
    const pP = P ? { x: 14, y: f.bottom + 44 } : { ...f.toPx(0.35, 5.15) };
    const pQ = P ? { x: st.W - 14, y: f.bottom + 44 } : { ...f.toPx(9.9, 5.15) };
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const tP = TONE.line1, tQ = TONE.line2;
    if (v === 0) {
      if (P) {
        // Portrait: the slide's numbers beside the picture, one line each.
        svg += slopeReadout(pP.x, pP.y, 0, 1, { src: `P: rise ${riseOf(LINES.P)}, run ${runOf(LINES.P)}`, size: 20, tone: tP, ...pop(2.1) }).svg;
        svg += slopeReadout(pQ.x, pQ.y + 50, 0, 1, { src: `Q: rise ${riseOf(LINES.Q)}, run ${runOf(LINES.Q)}`, size: 20, tone: tQ, anchor: 'end', ...pop(2.3) }).svg;
      }
    } else if (v === 1) {
      svg += slopeReadout(pP.x, pP.y, riseOf(LINES.P), runOf(LINES.P), { size: rs, tone: tP, narr: 'mP', ...pop(0.2) }).svg;
      svg += slopeReadout(pQ.x, pQ.y, riseOf(LINES.Q), runOf(LINES.Q), { size: rs, tone: tQ, anchor: 'end', lit: true, narr: 'mQ', ...pop(0.9) }).svg;
    } else {
      svg += slopeReadout(pP.x, pP.y, 0, 1, { src: 'm = {rise/run} = {Delta y/Delta x}', size: rs, tone: tP, lit: true, narr: 'mP', ...pop(0.3) }).svg;
      svg += slopeReadout(pQ.x, pQ.y, riseOf(LINES.Q), runOf(LINES.Q), { size: rs, tone: tQ, anchor: 'end', dim: true, narr: 'mQ' }).svg;
    }
    return { svg };
  }

  testState() {
    const m = (L) => riseOf(L) / runOf(L);
    return { view: this.view, mP: m(LINES.P), mQ: m(LINES.Q), steeper: m(LINES.Q) > m(LINES.P) ? 'Q' : 'P', riseP: fmtCoord(riseOf(LINES.P)), runP: fmtCoord(runOf(LINES.P)) };
  }
}
