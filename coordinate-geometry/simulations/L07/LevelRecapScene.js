/**
 * LevelRecapScene - blk-l07-s10, the chapter close (3 beats). SvgScene + kit SimPlaneSvg + shared/CoordCast.
 * One plane, x -4..5 by -3..5, equal units. Nothing but the coordinate plane: no game art, no character.
 *   b0 (pt)    P(4, 3) with its two parts drawn from O: the x part along the x-axis (tone 5), then the y part up
 *              to P (tone 3), each labelled with its signed value. Drag P (or arrow keys): the parts and the
 *              chip "P(x, y)" follow. P never sits on an axis (the drag skips 0), so it is always in a quadrant.
 *   b1 (quads) Quadrant numerals I-IV; P's quadrant tinted and its numeral lit, the status line "(+, +): I"
 *              from P's signs. P stays (dim), still draggable.
 *      (slope) The line 2x + 3y - 6 = 0 and its step triangle from (0, 2) to (3, 0): run 3, rise -2; the
 *              readout m = -2/3 computed from the two points.
 *   b2 (line)  The same line, lit, its axis cuts tagged (3, 0) and (0, 2), no tick numbers; three chips, one per form, every
 *              number in them computed from A = 2, B = 3, C = -6: general, slope-intercept, intercept.
 * Landscape: plane left, slot right. Portrait: plane on top, slot under it.
 * data-narr: pt quads slope line. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { lineThroughSvg, mathSvg, quadrantsSvg, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, stepTri, slopeReadout, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const XR = [-4, 5], YR = [-3, 5];
const START = [4, 3];
// The line Ax + By + C = 0 and its two axis cuts (the slope triangle runs between them).
const LA = 2, LB = 3, LC = -6;
const CUT_Y = [0, -LC / LB], CUT_X = [-LC / LA, 0];
const MINUS = String.fromCharCode(0x2212);
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
/** p / q as maths source, reduced, sign in front: '2', '-{2/3}'. */
const fracSrc = (p, q) => {
  const s = Math.sign(p) * Math.sign(q), g = gcd(p, q), n = Math.abs(p) / g, d = Math.abs(q) / g;
  return (s < 0 ? '-' : '') + (d === 1 ? String(n) : `{${n}/${d}}`);
};
/** ' + 6' / ' - 6' (a signed term after another term). */
const term = (v, sym = '') => `${v < 0 ? ' - ' : ' + '}${Math.abs(v) === 1 && sym ? '' : Math.abs(v)}${sym}`;
const quadOf = (x, y) => (x > 0 ? (y > 0 ? 'I' : 'IV') : (y > 0 ? 'II' : 'III'));

export class LevelRecapScene extends SvgScene {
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
  static ARIA_LABEL = 'Graph paper with the x-axis, the y-axis and the origin O. The point P(4, 3): 4 units along the x-axis, then 3 units up. Drag P, or use the arrow keys, to move it. Next, the four quadrants I to IV; the signs of P\'s coordinates name its quadrant. The line 2x + 3y - 6 = 0 cuts the axes at (3, 0) and (0, 2); its step triangle has run 3 and rise -2, so its slope is -2/3. Last, the same line in three forms: 2x + 3y - 6 = 0, y = -2/3 x + 2, and x/3 + y/2 = 1.';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  async setup() {
    this.P = [...START];
    this.grab = false;
    await super.setup();
    if (!this.root.hasAttribute('tabindex')) this.root.setAttribute('tabindex', '0');
    this._key = (e) => {
      if (this.view > 1) return;
      const k = e.key, dx = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0, dy = k === 'ArrowUp' ? 1 : k === 'ArrowDown' ? -1 : 0;
      if (!dx && !dy) return;
      e.preventDefault();
      if (this.nudge(dx, dy)) this.repaint();
    };
    this.root.addEventListener('keydown', this._key);
  }

  destroy() {
    this.root?.removeEventListener('keydown', this._key);
    super.destroy();
  }

  enter() { this.grab = false; }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, XR, YR, { alignX: 0, labelEvery: 2, right: st.portrait ? 0 : 250, tick: { side: 24, phone: 22 } });
  }

  slot(st, f) {
    if (st.portrait) return { cx: st.W / 2, top: f.bottom, bot: CAST_SIZE.PORTRAIT_STAGE, por: true };
    const left = f.plot.x + f.plot.w + f.arrow + 26;
    return { cx: (left + st.W - 6) / 2, left, top: f.plot.y, bot: f.plot.y + f.plot.h, por: false };
  }

  /** Keep P inside x -3..4, y -2..4 and off both axes (a 0 is skipped). */
  clampP(x, y) {
    const c = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v)));
    let nx = c(x, XR[0] + 1, XR[1] - 1), ny = c(y, YR[0] + 1, YR[1] - 1);
    if (nx === 0) nx = this.P[0] || 1;
    if (ny === 0) ny = this.P[1] || 1;
    return [nx, ny];
  }

  nudge(dx, dy) {
    let [x, y] = this.P;
    x += dx; y += dy;
    if (x === 0) x += dx;
    if (y === 0) y += dy;
    const n = this.clampP(x, y);
    if (n[0] === this.P[0] && n[1] === this.P[1]) return false;
    this.P = n;
    return true;
  }

  pointerDown(p) {
    if (this.view > 1 || !this._f) return false;
    const q = this._f.toPx(...this.P);
    if (Math.hypot(q.x - p.x, q.y - p.y) > 36) return false;
    this.grab = true;
    return true;
  }

  pointerMove(p) {
    if (!this.grab || !this._f) return false;
    const d = this._f.toData(p.x, p.y);
    const n = this.clampP(Math.round(d.x) === 0 ? this.P[0] : d.x, Math.round(d.y) === 0 ? this.P[1] : d.y);
    if (n[0] === this.P[0] && n[1] === this.P[1]) return false;
    this.P = n;
    return true;
  }

  pointerUp() { this.grab = false; }

  paint(st) {
    const v = this.view, f = this.frame(st), T = f.text, S = this.slot(st, f), por = S.por;
    this._f = f;
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const ls = por ? 22 : 26;
    const [px, py] = this.P;
    // The line crosses the y-axis at (0, 2) and passes over the x tick 4: clear both numbers.
    // b2 shows no tick numbers (the numeric bar): the cut tags and the three form chips carry the numbers.
    let svg = v === 2 ? plane(f, { numbers: false }) : plane(f, { hideNumbers: { x: [4], y: [CUT_Y[1]] } });

    // b1: the quadrant numerals, P's quadrant tinted.
    const q = quadOf(px, py);
    if (v === 1) {
      svg += quadrantsSvg(f, {
        tint: [q], lit: [q], size: por ? 34 : 40,
        at: { I: [1.5, 4], II: [-2.4, 1], III: [-2.4, -1.8], IV: [1.6, -1.8] },
        narr: { I: 'quads', II: 'quads', III: 'quads', IV: 'quads' },
      });
    }

    // The line (b1 under the slope triangle, b2 lit with its two axis cuts).
    if (v >= 1) {
      const ln = lineThroughSvg(f, CUT_Y, CUT_X, { tone: TONE.line1, width: v === 2 ? 6 : 5 });
      if (v === 1) {
        svg += narr('slope', ln + stepTri(f, CUT_Y, CUT_X, { labels: 'signed', size: ls, riseAt: [CUT_X[0] + 0.45, 1], runAt: [1.5, CUT_Y[1] + 0.5], draw: fresh ? 0.4 : undefined }).svg);
      } else {
        // The two axis cuts, tagged: (3, 0) above the x-axis right of the cut, (0, 2) under the line, left of the y-axis.
        const dots = pointChip(f, '', ...CUT_X, { tone: TONE.line1, r: 8, size: ls, place: 'ne' }).svg
          + pointChip(f, '', ...CUT_Y, { tone: TONE.line1, r: 8, size: ls, place: 'sw' }).svg;
        svg += narr('line', ln + dots);
      }
    }

    // P and its two parts from O (b0 lit, b1 dim, b2 gone).
    if (v <= 1) {
      const parts = stepTri(f, [0, 0], [px, py], {
        labels: v === 0 ? 'signed' : false, tint: false, size: ls, width: 6,
        runAt: [px / 2, 0.5], riseAt: [px + (px > 0 ? 0.42 : -0.42), py / 2],
        draw: fresh && v === 0 ? 0.2 : undefined,
      }).svg;
      const dot = pointChip(f, 'P', px, py, { coords: false, drag: true, lit: this.grab, size: ls + 2, place: py > 0 ? (px > 0 ? 'ne' : 'nw') : (px > 0 ? 'se' : 'sw') }).svg;
      svg += narr('pt', parts + dot, { dim: v === 1 });
    }

    // The slot.
    const lab = (x, y, text, size) => `<text x="${n1(x)}" y="${n1(y)}" text-anchor="middle" style="fill:var(--sim-label-muted);font-size:${size}px;font-weight:600;${HALO}">${text}</text>`;
    const card = (m, lit) => {
      const pad = 12;
      return `<rect x="${n1(m.box.x - pad)}" y="${n1(m.box.y - pad / 2)}" width="${n1(m.box.w + 2 * pad)}" height="${n1(m.box.h + pad)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${lit ? 4 : 2.5}"/>`;
    };
    if (v === 0) {
      // The chip P(x, y): x in the x tone, y in the y tone.
      const y0 = por ? S.top + 50 : S.top + 120;
      svg += narr('pt', this.pChip(S.cx, y0, px, py, por ? 34 : 38, card));
      svg += lab(S.cx, por ? S.top + 118 : S.top + 200, 'drag P', por ? 21 : 22);
    } else if (v === 1) {
      const rise = CUT_X[1] - CUT_Y[1], run = CUT_X[0] - CUT_Y[0];
      const rs = por ? 26 : 30;
      const sx = por ? st.W * 0.28 : S.cx, sy = por ? S.top + 46 : S.top + 70;
      svg += slopeReadout(sx, sy, rise, run, { size: rs, tone: TONE.line1, anchor: 'middle', lit: true, narr: 'slope', ...pop(1.4) }).svg;
      const sg = (v) => (v > 0 ? '+' : MINUS);
      const qx = por ? st.W * 0.74 : S.cx, qy = por ? S.top + 56 : S.top + 210;
      svg += narr('quads', `<text x="${n1(qx)}" y="${n1(qy)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${por ? 26 : 30}px;font-weight:700;${HALO}">(${sg(px)}, ${sg(py)}): ${q}</text>`);
      svg += lab(qx, qy + (por ? 34 : 38), 'quadrant', por ? 20 : 22);
      svg += lab(por ? st.W / 2 : S.cx, por ? S.top + 132 : S.top + 300, 'drag P', por ? 20 : 22);
    } else {
      // Three forms, every number from A, B, C.
      const c = -LC / LB, a = -LC / LA, b = -LC / LB;
      const forms = [
        [`${LA}x${term(LB, 'y')}${term(LC)} = 0`, 'general form'],
        [`y = ${fracSrc(-LA, LB)}x${term(c)}`, 'slope-intercept form'],
        [`{x/${fmtCoord(a)}} + {y/${fmtCoord(b)}} = 1`, 'intercept form'],
      ];
      if (por) {
        // Phone: the general form on one row, the other two side by side under it.
        const at = [[S.cx, S.top + 30], [st.W * 0.27, S.top + 104], [st.W * 0.74, S.top + 104]];
        forms.forEach(([src], i) => {
          const mm = mathSvg(at[i][0], at[i][1], src, { size: 24, anchor: 'middle', tone: TONE.line1 });
          svg += narr('line', card(mm, false) + mm.svg, pop(0.3 + 0.6 * i));
        });
      } else {
        forms.forEach(([src, name], i) => {
          const y = S.top + 44 + i * 112;
          const mm = mathSvg(S.cx, y, src, { size: 28, anchor: 'middle', tone: TONE.line1 });
          svg += narr('line', card(mm, false) + mm.svg + lab(S.cx, mm.bottom + 30, name, 20), pop(0.3 + 0.6 * i));
        });
      }
    }
    return { svg };
  }

  /** The chip "P(x, y)" on a card: x in the x tone, y in the y tone. */
  pChip(cx, y, px, py, size, card) {
    const xs = fmtCoord(px), ys = fmtCoord(py);
    const w = size * 0.6 * (5 + xs.length + ys.length), h = size * 1.25;
    const box = { x: cx - w / 2, y: y - size * 0.95, w, h };
    const ink = (n) => `var(--sim-series-${n}-ink, var(--sim-series-${n}))`;
    return card({ box }, true)
      + `<text x="${n1(cx)}" y="${n1(y)}" text-anchor="middle" style="font-size:${size}px;font-weight:700;fill:var(--sim-label)">P(<tspan style="fill:${ink(TONE.x)}">${xs}</tspan>, <tspan style="fill:${ink(TONE.y)}">${ys}</tspan>)</text>`;
  }

  testState() {
    const rise = CUT_X[1] - CUT_Y[1], run = CUT_X[0] - CUT_Y[0];
    const onLine = (p) => Math.abs(LA * p[0] + LB * p[1] + LC) < 1e-9;
    return {
      view: this.view, P: [...this.P], quadrant: quadOf(...this.P), cuts: [CUT_X, CUT_Y], cutsOnLine: onLine(CUT_X) && onLine(CUT_Y),
      slope: rise / run, m: -LA / LB, c: -LC / LB, a: -LC / LA, b: -LC / LB,
    };
  }
}
