/**
 * SlopeTriangleScene - blk-l04-s05 "The same slope anywhere on the line" (3 beats). SvgScene + kit SimPlaneSvg +
 * shared/CoordCast. Plane 0..10 by 0..6 (equal units), the line y = x/2 + 1.
 *   b0 A(2, 2) and B(6, 4) on the line, the step triangle A -> (6, 2) -> B (run 4, rise 2), readout m = 2/4 = 1/2.
 *   b1 Second triangle C(0, 1) -> (8, 1) -> D(8, 5) in another tone (dashed legs, series-4), readout m = 4/8 = 1/2.
 *      A and B are draggable along the line (snap to the lattice points on it: x even); the triangle and the
 *      readout follow, always computed from the drawn points (B minus A), and stay 1/2. Keys: arrows move B,
 *      Shift + arrows move A.
 *   b2 A's triangle legs relabelled y_2 - y_1 and x_2 - x_1; readout m = (y_2 - y_1)/(x_2 - x_1) = rise/run of
 *      the current points; C - D dims.
 * Portrait: the plane 0..10 by 0..10 on top (fills the phone stage), the cards under it, the status line on the paper above the line.
 * data-narr: triAB triCD mAB mCD legY legX. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { lineSvg, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, stepTri, slopeReadout } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
// The line y = M x + K; lattice points on it inside the plane: x = 0, 2, ..., 10.
const M = 1 / 2, K = 1;
const yOf = (x) => M * x + K;
const XS = [0, 2, 4, 6, 8, 10];
const START = { A: 2, B: 6 };
const C = [0, 1], D = [8, 5];
const TRI2 = TONE.tri2;
const n1 = (v) => (Math.round(v * 10) / 10).toString();
// Portrait y range top: the extra paper above the line keeps the plane the biggest thing on a phone.
const YP = 10;

export class SlopeTriangleScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static DRAGGABLE = true;
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper, x from 0 to 10, y from 0 to 6, with the line y = x/2 + 1. Points A(2, 2) and B(6, 4) on the line and the right triangle between them: rise 2, run 4, slope 2/4 = 1/2. A second triangle from C(0, 1) to D(8, 5): rise 4, run 8, slope 4/8 = 1/2 again. Drag A or B along the line, or use the arrow keys (Shift moves A): the slope stays 1/2. For A(x1, y1) and B(x2, y2) the rise is y2 - y1 and the run is x2 - x1.';

  async setup() {
    this.pts = { ...START };
    this.grab = null;
    await super.setup();
    if (!this.root.hasAttribute('tabindex')) this.root.setAttribute('tabindex', '0');
    this._key = (e) => {
      if ((this.stepIndex ?? 0) < 1) return;
      const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      if (this.moveTo(e.shiftKey ? 'A' : 'B', this.pts[e.shiftKey ? 'A' : 'B'] + 2 * d)) this.repaint();
    };
    this.root.addEventListener('keydown', this._key);
  }

  destroy() {
    this.root?.removeEventListener('keydown', this._key);
    super.destroy();
  }

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  enter() {
    this.grab = null;
    if ((this.stepIndex ?? 0) === 0) this.pts = { ...START };
  }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  /** The label states the y range the orientation draws (landscape 0..6, portrait 0..YP); the picture is unchanged. */
  repaint() {
    super.repaint();
    const svg = this.sv?.wrap.querySelector('.sv-main');
    if (svg) svg.setAttribute('aria-label', this.constructor.ARIA_LABEL.replace('y from 0 to 6', `y from 0 to ${this.sv.portrait ? YP : 6}`));
  }

  /** Portrait: a taller y range (0..YP) so the plane fills the phone stage (no empty band); landscape 0..6 as approved. */
  frame(st) { return planeFor(st, [0, 10], [0, st.portrait ? YP : 6], { labelEvery: 2 }); }

  /** Move point k to the lattice x nearest x (on the line, inside the plane, never onto the other point). */
  moveTo(k, x) {
    const other = this.pts[k === 'A' ? 'B' : 'A'];
    const nx = XS.reduce((b, v) => (Math.abs(v - x) < Math.abs(b - x) ? v : b), XS[0]);
    if (nx === other || nx === this.pts[k]) return false;
    this.pts[k] = nx;
    return true;
  }

  pointerDown(p) {
    if (this.view < 1 || !this._f) return false;
    let best = null;
    for (const k of ['A', 'B']) {
      const q = this._f.toPx(this.pts[k], yOf(this.pts[k]));
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < 34 && (!best || d < best.d)) best = { k, d };
    }
    if (!best) return false;
    this.grab = best.k;
    return true;
  }

  pointerMove(p) {
    if (!this.grab || !this._f) return false;
    return this.moveTo(this.grab, this._f.toData(p.x, p.y).x);
  }

  pointerUp() { this.grab = null; }

  paint(st) {
    const P = st.portrait, v = this.view, f = this.frame(st), T = f.text;
    this._f = f;
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const rs = P ? 24 : 28;
    const xa = this.pts.A, xb = this.pts.B, A = [xa, yOf(xa)], B = [xb, yOf(xb)];
    let svg = plane(f);
    svg += lineSvg(f, M, K, { tone: TONE.line1, width: 5 });

    // b1, b2: the C - D triangle in another tone (dashed legs), dimmed in b2.
    if (v >= 1) {
      svg += stepTri(f, C, D, {
        legTone: { run: TRI2, rise: TRI2 }, tint: TRI2, dash: true, size: T.label, dim: v === 2, labels: v === 2 ? false : 'num',
        runAt: [5, 0.45], narr: { tri: 'triCD' }, ...pop(0.1),
      }).svg;
      svg += pointChip(f, 'C', ...C, { tone: TRI2, place: 'se', coords: !P, dim: v === 2, ...pop(0.1) }).svg;
      svg += pointChip(f, 'D', ...D, { tone: TRI2, place: 'nw', coords: !P, dim: v === 2, avoid: [{ a: M, b: K }], ...pop(0.2) }).svg;
    }
    // A - B triangle, legs from the current points (B minus A); b2 relabels the legs.
    const up = xb > xa;
    const tri = stepTri(f, up ? A : B, up ? B : A, {
      labels: v === 2 ? 'diff' : 'num', size: T.label,
      draw: fresh && v !== 1 ? 0.1 : undefined,
      narr: { tri: 'triAB', run: v === 2 ? 'legX' : null, rise: v === 2 ? 'legY' : null },
    });
    svg += tri.svg;
    const avoid = [{ a: M, b: K }, ...tri.boxes];
    const drag = v >= 1;
    // Portrait: names only on the plane (one unit is about 30 px there; the coordinates are on the cards and in the text).
    const pa = pointChip(f, 'A', ...A, { drag, lit: this.grab === 'A', avoid, coords: !P, place: xa >= 2 && xa < xb ? 'nw' : undefined });
    const pb = pointChip(f, 'B', ...B, { drag, lit: this.grab === 'B', avoid: [...avoid, pa.box], coords: !P });
    svg += pa.svg + pb.svg;

    // Readouts: landscape stacked on the empty paper upper left; portrait in a row under the plane.
    const rise = B[1] - A[1], run = B[0] - A[0];
    const at1 = P ? { x: 14, y: f.bottom + 44 } : f.toPx(0.35, 5.25);
    const at2 = P ? { x: st.W - 14, y: f.bottom + 44 } : f.toPx(0.35, 3.8);
    const rd = v === 2
      ? { src: `m = {y_2 - y_1/x_2 - x_1} = {${fmtCoord(rise)}/${fmtCoord(run)}}` }
      : {};
    svg += slopeReadout(at1.x, at1.y, rise, run, { size: rs, narr: 'mAB', lit: v === 0 || v === 2, ...rd, ...pop(v === 0 ? 1.2 : 0.2) }).svg;
    if (v >= 1) svg += slopeReadout(at2.x, at2.y, D[1] - C[1], D[0] - C[0], { size: rs, tone: TRI2, anchor: P ? 'end' : 'start', narr: 'mCD', dim: v === 2, lit: v === 1, ...pop(0.6) }).svg;

    // Status line (b1): what to do.
    if (v === 1) {
      // On the empty paper: landscape lower right, portrait at the top of the taller plane (the slot under it holds the cards).
      const sp = P ? f.toPx(5, 9) : f.toPx(9.9, 0.42);
      svg += `<text x="${n1(sp.x)}" y="${n1(sp.y + 7)}" text-anchor="${P ? 'middle' : 'end'}" style="fill:var(--sim-label-muted);font-size:${T.small}px;stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke">Drag A or B</text>`;
    }
    return { svg };
  }

  testState() {
    const xa = this.pts.A, xb = this.pts.B;
    const rise = yOf(xb) - yOf(xa), run = xb - xa;
    return { view: this.view, A: [xa, yOf(xa)], B: [xb, yOf(xb)], slope: rise / run, onLine: [xa, xb].every((x) => XS.includes(x)), slopeCD: (D[1] - C[1]) / (D[0] - C[0]) };
  }
}
