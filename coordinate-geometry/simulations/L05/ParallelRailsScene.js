/**
 * ParallelRailsScene - blk-l05-s03 "Different slopes always meet" (2 beats). SvgScene + kit SimPlaneSvg + shared/CoordCast.
 * Plane -4..8 by -2..9, equal units. l1 through (0, 1) and (2, 2): slope 1/2, fixed.
 * l2 through (0, 4) and the end point E(4, k): the learner drags E up and down the line x = 4 (whole units, 0..8),
 * so the slope of l2 is (k - 4)/4: quarters, simple fractions. The meeting point of l1 and l2 is solved from the
 * two lines (x = (b2 - b1)/(m1 - m2)) and drawn with its coordinates; off the page: an arrow on l1 at the edge
 * and the coordinates in the status line; equal slopes: "no meeting point".
 *   b0 l1 fixed (fixed), l2 with the end E to drag (handle), start slope -1/2: they meet at (3, 2.5) (meet).
 *   b1 E walks to slope 1/2, one unit every 0.55 s (the meeting point moves off the grid: there is no meeting point); the
 *      3-unit gap at x = 0 marked and the status "l2 higher, same slope" (higher). The drag stays.
 * Keys: Up / Down move E. Landscape: the plane on the left, the readouts on the right; portrait: under the plane.
 * data-narr: fixed handle meet higher. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { lineThroughSvg, pointSvg, mathSvg, slopeSvg, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const L1 = { P: [0, 1], Q: [2, 2] };
const P2 = [0, 4], EX = 4, KMIN = 0, KMAX = 8, K0 = 2, KPAR = 6;
const slopeOf = (P, Q) => (Q[1] - P[1]) / (Q[0] - P[0]);
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const r2 = (v) => Math.round(v * 100) / 100;
const col = (t) => `var(--sim-series-${t})`;
const ink = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';

function txt(x, y, text, size, c, anchor = 'middle', weight = 800) {
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}" style="fill:${c};font-size:${size}px;font-weight:${weight};${HALO}">${text}</text>`;
}

function cardRect(cx, cy, w, h, o = {}) {
  return `<rect x="${n1(cx - w / 2)}" y="${n1(cy - h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${o.lit ? 4 : 2.5}"/>`;
}

/** The meeting point of l1 and l2 (E at height k): { x, y } or null when the slopes are equal. */
function meetOf(k) {
  const m1 = slopeOf(L1.P, L1.Q), b1 = L1.P[1] - m1 * L1.P[0];
  const m2 = slopeOf(P2, [EX, k]), b2 = P2[1] - m2 * P2[0];
  if (Math.abs(m1 - m2) < 1e-12) return null;
  const x = (b2 - b1) / (m1 - m2);
  return { x: r2(x), y: r2(m1 * x + b1) };
}

export class ParallelRailsScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static DRAGGABLE = true;
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static ARIA_LABEL = 'Graph paper with line l1 of slope 1/2 through (0, 1), fixed, and line l2 through (0, 4). Drag the end of l2, or use the Up and Down arrow keys, to change its slope. While the slopes differ, the two lines meet, and the meeting point is shown with its coordinates. When the slope of l2 is 1/2 too, the meeting point moves off the grid: there is no meeting point; the lines are parallel. l2 is 3 units higher, but not steeper.';

  async setup() {
    this.k = K0;
    this.grab = false;
    await super.setup();
    if (!this.root.hasAttribute('tabindex')) this.root.setAttribute('tabindex', '0');
    this._key = (e) => {
      const d = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      this.walking = false;
      if (this.setK(this.k + d)) this.repaint();
    };
    this.root.addEventListener('keydown', this._key);
  }

  destroy() {
    this.root?.removeEventListener('keydown', this._key);
    super.destroy();
  }

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 1); }

  enter(step) {
    this.grab = false;
    this.walking = false;
    if ((step ?? 0) === 0) { this.k = K0; return; }
    // b1: E walks to slope 1/2, one unit at a time.
    this.walking = true;
    const walk = () => {
      if (!this.walking || this.k === KPAR) { this.walking = false; return; }
      this.setK(this.k + Math.sign(KPAR - this.k));
      this.repaint();
      this.after(0.55, walk);
    };
    this.after(0.6, walk);
  }

  setK(k) {
    const nk = Math.max(KMIN, Math.min(KMAX, Math.round(k)));
    if (nk === this.k) return false;
    this.k = nk;
    return true;
  }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, [-4, 8], [-2, 9], { alignX: 0, labelEvery: 2, tick: { side: 24, phone: 22 } });
  }

  slot(st, f) {
    if (st.portrait) return { cx: st.W / 2, top: f.bottom, bot: CAST_SIZE.PORTRAIT_STAGE, por: true };
    const left = f.plot.x + f.plot.w + f.arrow + 40;
    return { cx: (left + st.W - 6) / 2, left, top: f.plot.y, bot: f.plot.y + f.plot.h, por: false };
  }

  pointerDown(p) {
    if (!this._f) return false;
    const q = this._f.toPx(EX, this.k);
    if (Math.hypot(q.x - p.x, q.y - p.y) > 36) return false;
    this.grab = true;
    this.walking = false;
    return true;
  }

  pointerMove(p) {
    if (!this.grab || !this._f) return false;
    return this.setK(this._f.toData(p.x, p.y).y);
  }

  pointerUp() { this.grab = false; }

  paint(st) {
    const v = this.view, f = this.frame(st), T = f.text, S = this.slot(st, f), por = S.por;
    this._f = f;
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const E = [EX, this.k], m1 = slopeOf(L1.P, L1.Q), m2 = slopeOf(P2, E), M = meetOf(this.k);
    const par = !M, ls = por ? 24 : 28;
    // (0, 4) and the 3-unit gap sit on the y-axis left side numbers 2 and 4: those go.
    let svg = plane(f, { hideNumbers: { y: [2, 4] } });

    // b1 at equal slopes: the 3-unit gap on the y-axis (thick over it), "3" on the right of the axis.
    if (v === 1 && par) {
      const a = f.toPx(0, L1.P[1]), b = f.toPx(0, P2[1]), c = col(TONE.y);
      let g = `<path d="M${n1(a.x)} ${n1(a.y - 9)}V${n1(b.y + 9)}" style="fill:none;stroke:${c};stroke-width:7;stroke-linecap:round"/>`;
      g += `<path d="M${n1(a.x - 9)} ${n1(a.y - 9)}H${n1(a.x + 9)}M${n1(b.x - 9)} ${n1(b.y + 9)}H${n1(b.x + 9)}" style="fill:none;stroke:${c};stroke-width:4;stroke-linecap:round"/>`;
      g += txt(a.x + 14, (a.y + b.y) / 2 + ls * 0.35, fmtCoord(P2[1] - L1.P[1]), ls, ink(TONE.y), 'start');
      svg += narr('higher', g, { cls: 'cc-pop', delay: 0.1 });
    }

    // l1 (fixed) and l2 (through (0, 4) and E).
    const lab = (P, Q, name, tone, up, at) => {
      const yOf = (x) => P[1] + slopeOf(P, Q) * (x - P[0]);
      const ok = (x) => yOf(x) >= f.y0 + 0.5 && yOf(x) <= f.y1 - 0.8;
      const x = [...(at ?? []), f.x1 - 0.8].find(ok), y = x == null ? 0 : yOf(x);
      if (x == null) return '';
      const p = f.toPx(x, y), m = mathSvg(p.x, up ? p.y - 16 : p.y + 40, name, { size: ls, tone, anchor: 'middle' });
      labBoxes.push(m.box);
      return m.svg;
    };
    const labBoxes = [];
    svg += narr('fixed', lineThroughSvg(f, L1.P, L1.Q, { tone: TONE.line1, width: 5 }) + lab(L1.P, L1.Q, 'l_1', TONE.line1, false));
    svg += lineThroughSvg(f, P2, E, { tone: TONE.line2, width: 5 }) + lab(P2, E, 'l_2', TONE.line2, true, [EX + 2.8, EX + 1.2]);
    svg += pointChip(f, '', ...P2, { tone: TONE.line2, place: 'w', size: T.label, r: 7 }).svg;

    // The meeting point (on the page) or an arrow on l1 at the edge (off the page).
    let status = '', statusNarr = 'meet';
    if (M) {
      const on = M.x >= f.x0 && M.x <= f.x1 && M.y >= f.y0 && M.y <= f.y1;
      if (on) {
        svg += pointChip(f, '', M.x, M.y, { r: 10, lit: true, size: T.label, place: 'n', avoid: labBoxes, narr: 'meet' }).svg;
        status = 'The lines meet';
      } else {
        const dir = M.x > 0 ? 1 : -1, xe = dir > 0 ? f.x1 - 0.4 : f.x0 + 0.4;
        const p = f.toPx(xe, m1 * xe + L1.P[1]), q = f.toPx(xe + dir, m1 * (xe + dir) + L1.P[1]);
        const d = Math.hypot(q.x - p.x, q.y - p.y), ux = (q.x - p.x) / d, uy = (q.y - p.y) / d, s = 20;
        const tip = { x: p.x + ux * 6, y: p.y + uy * 6 };
        const a = `<path d="M${n1(tip.x)} ${n1(tip.y)}L${n1(tip.x - ux * s - uy * s * 0.6)} ${n1(tip.y - uy * s + ux * s * 0.6)}L${n1(tip.x - ux * s + uy * s * 0.6)} ${n1(tip.y - uy * s - ux * s * 0.6)}Z" style="fill:var(--sim-accent);stroke:var(--sim-accent);stroke-width:2;stroke-linejoin:round"/>`;
        svg += narr('meet', a);
        status = [`Meet at (${fmtCoord(M.x)}, ${fmtCoord(M.y)}),`, 'off the page'];
      }
    } else {
      status = 'No meeting point';
    }

    // The handle E: a draggable dot with a grab halo.
    svg += narr('handle', pointSvg(f, ...E, { tone: TONE.line2, r: 10, lit: this.grab, drag: true }));

    // The slot: m_1 (fixed), m_2 (live, from (0, 4) and E), the status.
    const rs = por ? 26 : 30;
    const avail = por ? st.W * 0.6 : st.W - 8 - S.left;
    const rd = (x, y, P, Q, lead, tone, o = {}) => {
      // The widest readout ("m_2 = -2/4 = -1/2") shrinks to fit its column, never under 22 px.
      let size = rs, m;
      do { m = slopeSvg(x, y, Q[1] - P[1], Q[0] - P[0], { lead, size, tone, anchor: 'middle' }); size -= 1; } while (m.box.w + 24 > avail && size >= 22);
      return narr(o.narr, cardRect(m.box.x + m.box.w / 2, m.box.y + m.box.h / 2, m.box.w + 24, m.box.h + 12, { lit: o.lit }) + m.svg);
    };
    const lit2 = v === 1 && par;
    if (por) {
      const y = S.top + 46;
      svg += rd(st.W * 0.2, y, L1.P, L1.Q, 'm_1 =', TONE.line1, { narr: 'fixed', lit: lit2 });
      svg += rd(st.W * 0.65, y, P2, E, 'm_2 =', TONE.line2, { narr: 'handle', lit: lit2 });
    } else {
      svg += rd(S.cx, S.top + 56, L1.P, L1.Q, 'm_1 =', TONE.line1, { narr: 'fixed', lit: lit2 });
      svg += rd(S.cx, S.top + 140, P2, E, 'm_2 =', TONE.line2, { narr: 'handle', lit: lit2 });
    }
    const ss = por ? 21 : 24, sy = por ? S.top + 110 : S.top + 214;
    if (lit2) {
      const hy = por ? S.top + 112 : S.top + 222;
      svg += narr('higher', txt(S.cx, hy, 'parallel', por ? 28 : 32, 'var(--sim-label)')
        + (por ? mathSvg(S.cx, hy + 30, 'l_2 higher, same slope', { size: ss, anchor: 'middle', col: 'var(--sim-label-muted)' }).svg
          : mathSvg(S.cx, hy + 38, 'l_2 higher,', { size: ss, anchor: 'middle', col: 'var(--sim-label-muted)' }).svg
            + txt(S.cx, hy + 74, 'same slope', ss, 'var(--sim-label-muted)', 'middle', 600)), pop(0.2));
    } else {
      // Status words wrap to two lines in the narrow column.
      const parts = Array.isArray(status) ? (por ? [status.join(' ')] : status) : [status];
      svg += narr(statusNarr, parts.map((t, i) => txt(S.cx, sy + i * (ss + 8), t, ss, M ? 'var(--sim-label)' : 'var(--sim-label-muted)', 'middle', 700)).join(''));
      if (v === 0) svg += mathSvg(S.cx, por ? S.top + 146 : S.bot - 10, 'Drag the end of l_2', { size: ss, anchor: 'middle', col: 'var(--sim-label-muted)' }).svg;
    }
    return { svg };
  }

  testState() {
    const E = [EX, this.k], M = meetOf(this.k);
    return { view: this.view, k: this.k, m1: slopeOf(L1.P, L1.Q), m2: slopeOf(P2, E), meet: M, parallel: !M, walking: !!this.walking };
  }
}
