/**
 * FourSlopesScene - blk-l04-s06 "Four kinds of line" (3 beats; the book's four panels). SvgScene + kit SimPlaneSvg +
 * shared/CoordCast. Every plane has equal units; every readout is computed from the two drawn points on its line.
 *   b0 Two planes -3..3: y = x with its step triangle from (1, 1) (run 1, rise 1), m = 1; y = -x from (1, -1)
 *      (run 1, rise -1), m = -1. The lines and legs draw in.
 *   b1 Only the two new lines (b0's pair is gone). Two planes -1..4: y = 2 through
 *      (1, 2) and (3, 2), "rise 0", m = 0; x = 3 through (3, 1) and (3, 3), "run 0" and a "divide by 0" tag,
 *      "m undefined".
 *   b2 One plane -3..3 by -4..4: y = -3x and y = 2x through O; the -3 line lit (thicker, its card rimmed,
 *      "steeper"), readouts m = -3/1 = -3 and m = 2/1 = 2.
 * Portrait (380 x 640): planes stacked at full width; b0 readouts sit in each plane's empty quadrant; b1 planes
 *   are -1..5 by -1..3 (flat) and -1..5 by 0..4 (vertical), each readout in a row under its plane.
 * Tick numbers 24 design (20 phone), above the cast's 22 / 18, so they read at the side-panel scale.
 * data-narr: rising falling flat vertical steep gentle. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { lineThroughSvg, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor as castPlaneFor, plane, stepTri, slopeReadout, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MINUS = '\u2212';
const DIV = '\u00f7';
// Each line by two drawn points; rise, run and m come from them.
const L = {
  rising: { P: [1, 1], Q: [2, 2], name: 'y = x', tone: TONE.line1 },
  falling: { P: [1, -1], Q: [2, -2], name: `y = ${MINUS}x`, tone: TONE.line2, riseFirst: true, labelAt: 'start' },
  flat: { P: [1, 2], Q: [3, 2], name: 'y = 2', tone: TONE.line1 },
  vertical: { P: [3, 1], Q: [3, 3], name: 'x = 3', tone: TONE.line2 },
  steep: { P: [0, 0], Q: [1, -3], name: `y = ${MINUS}3x`, tone: TONE.line2 },
  gentle: { P: [0, 0], Q: [1, 2], name: 'y = 2x', tone: TONE.line1 },
};
const riseOf = (l) => l.Q[1] - l.P[1];
const runOf = (l) => l.Q[0] - l.P[0];
/** "m = 1" etc. from the points; run 0 gives "m undefined". */
const mSrc = (l) => (runOf(l) === 0 ? 'm undefined' : `m = ${fmtCoord(riseOf(l) / runOf(l))}`);
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const ink = (t) => (typeof t === 'number' ? `var(--sim-series-${t}-ink, var(--sim-series-${t}))` : `var(--sim-${t})`);

function text(x, y, s, size, fill, anchor = 'middle') {
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}" style="fill:${fill};font-size:${size}px;font-weight:800;stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round">${s}</text>`;
}
/** The line through l's points; it draws in when `draw` (seconds) is given. */
function lineOf(f, l, o = {}) {
  let svg = lineThroughSvg(f, l.P, l.Q, { tone: l.tone, width: o.width ?? 5, label: o.label === false ? undefined : l.name, size: o.size, avoid: o.avoid, out: o.out, labelAt: l.labelAt });
  if (o.draw != null) svg = svg.replace('<path d="', '<path class="cc-draw" pathLength="1" d="').replace('style="fill:none;', `style="--d:${o.draw}s;--dur:0.7s;fill:none;`);
  return svg;
}
const PH_H = 640, PH_STAGE = 616;
/** Tick numbers 24 side, 20 phone (CoordCast planeFor o.tick). */
const TICK = { side: 24, phone: 20 };
const planeFor = (st, xr, yr, o = {}) => castPlaneFor(st, xr, yr, { ...o, tick: TICK });
function dot(f, p, tone) {
  const q = f.toPx(...p);
  return `<circle cx="${n1(q.x)}" cy="${n1(q.y)}" r="8" style="fill:var(--sim-series-${tone});stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
}

export class FourSlopesScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = PH_H;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Four kinds of line, each on its own graph paper. y = x rises: from (1, 1) its step triangle has run 1 and rise 1, slope 1. y = -x falls: run 1 and rise -1, slope -1. y = 2 is horizontal: rise 0, slope 0. x = 3 is vertical: run 0, and we cannot divide by 0, so its slope is undefined. Then y = -3x and y = 2x through O: slope -3 is steeper than slope 2, because 3 is bigger than 2.';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? PH_STAGE : CAST_SIZE.STAGE; }

  /** One panel of b0: plane -3..3, the line, its step triangle, the readout. */
  signPanel(st, key, o) {
    const l = L[key], f = planeFor(st, [-3, 3], [-3, 3], o.frame), T = f.text;
    let svg = plane(f);
    const tri = stepTri(f, l.P, l.Q, { riseFirst: l.riseFirst, labels: 'signed', size: T.label, draw: o.fresh ? o.delay + 0.6 : undefined });
    const at = o.atData ? f.toPx(...o.atData) : o.at;
    const ro = slopeReadout(at.x, at.y, 0, 1, { src: mSrc(l), size: o.rs, tone: l.tone, anchor: o.anchor ?? 'middle', ...(o.fresh ? { cls: 'cc-pop', delay: o.delay + 1.7 } : {}) });
    // The line's name keeps clear of its triangle tags, the readout and O (a box of about a unit round it).
    const O = f.toPx(0, 0), u = f.unit * 0.7;
    svg += lineOf(f, l, { size: T.label, draw: o.fresh ? o.delay : undefined, avoid: [...tri.boxes, ro.box, { x: O.x - u, y: O.y - u, w: 2 * u, h: 2 * u }] });
    svg += tri.svg + ro.svg;
    return narr(key, svg, { dim: o.dim });
  }

  /** b1's flat and vertical panels: plane -1..4, the line, its two points, the tags, the readout. */
  specialPanel(st, key, o) {
    const l = L[key], f = planeFor(st, o.xr ?? [-1, 4], o.yr ?? [-1, 4], o.frame), T = f.text;
    const fresh = o.fresh, pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    // The flat line lies along y = 2: clear that tick number so the line does not cross it.
    let svg = plane(f, runOf(l) !== 0 ? { hideNumbers: { y: [l.P[1]] } } : {});
    svg += lineOf(f, l, { size: T.label, draw: fresh ? o.delay : undefined, avoid: [{ P: l.P, Q: l.Q }] });
    svg += dot(f, l.P, l.tone) + dot(f, l.Q, l.tone);
    const ts = T.label;
    if (runOf(l) !== 0) {
      // Flat: the rise is 0 between the two points.
      const m = f.toPx((l.P[0] + l.Q[0]) / 2, l.P[1]);
      svg += narr(null, text(m.x, m.y + ts * 1.25, `rise 0`, ts, ink(TONE.rise)), pop(o.delay + 0.7));
    } else {
      // Vertical: the run is 0; dividing by it is the problem.
      const m = f.toPx(l.P[0], (l.P[1] + l.Q[1]) / 2);
      svg += narr(null, text(m.x - 14, m.y + ts * 0.36, 'run 0', ts, ink(TONE.run), 'end'), pop(o.delay + 0.7));
      // The divide-by-0 chip under the run 0 tag, left of the line.
      const gx = m.x - 14 - ts * 2.4, gy = m.y + ts * 1.0;
      const g = `<rect x="${n1(gx)}" y="${n1(gy)}" width="${n1(ts * 2.4)}" height="${n1(ts * 1.6)}" rx="10" style="fill:var(--sim-bg-surface);stroke:var(--sim-bad);stroke-width:3"/>`
        + text(gx + ts * 1.2, gy + ts * 0.8 + ts * 0.36, `${DIV} 0`, ts, 'var(--sim-bad)');
      svg += narr(null, g, pop(o.delay + 1.0));
    }
    // Portrait: the readout sits in a row under its plane (o.below), so the plane takes the full width.
    const at = o.below ? { x: st.W / 2, y: f.bottom + o.rs * 0.95 } : o.at;
    svg += slopeReadout(at.x, at.y, riseOf(l), runOf(l), { src: mSrc(l), size: o.rs, tone: l.tone, anchor: o.anchor ?? 'middle', ...pop(o.delay + 1.3) }).svg;
    return narr(key, svg);
  }

  paint(st) {
    const P = st.portrait, v = this.view, W = st.W, H = this.stageHeight(st);
    const fresh = this.arrivalStep() === v;
    let svg = '';
    if (v === 0) {
      if (P) {
        // Stacked, full width; each readout in its plane's empty quadrant (II for y = x, I for y = -x).
        const half = H / 2, rs = 24;
        for (const [i, key] of ['rising', 'falling'].entries()) {
          svg += this.signPanel(st, key, { frame: { top: i * half, ph: half - 4, labelEvery: 2 }, atData: [i ? 2.92 : -2.92, 1.75], anchor: i ? 'end' : 'start', rs, fresh, delay: 0.1 + i * 0.9 });
        }
      } else {
        const rs = 28;
        for (const [i, key] of ['rising', 'falling'].entries()) {
          svg += this.signPanel(st, key, { frame: { left: i * W / 2, right: (1 - i) * W / 2, top: 64, h: H, labelEvery: 2 }, at: { x: W / 4 + i * W / 2, y: 46 }, rs, fresh, delay: 0.1 + i * 0.9 });
        }
      }
    } else if (v === 1) {
      if (P) {
        // Full width, 6 x 4 units each (about 46 px a unit); the readout in a row under each plane.
        const half = H / 2, rs = 24;
        const yr = { flat: [-1, 3], vertical: [0, 4] };
        for (const [i, key] of ['flat', 'vertical'].entries()) {
          svg += this.specialPanel(st, key, { frame: { top: i * half, ph: half - 44, labelEvery: 2 }, xr: [-1, 5], yr: yr[key], below: true, rs, fresh, delay: 0.1 + i * 1.2 });
        }
      } else {
        const x0 = 0, pw = W / 2;
        for (const [i, key] of ['flat', 'vertical'].entries()) {
          svg += this.specialPanel(st, key, { frame: { left: x0 + i * pw, right: W - x0 - (i + 1) * pw, top: 64, h: H, labelEvery: 2 }, at: { x: x0 + pw / 2 + i * pw, y: 46 }, rs: 28, fresh, delay: 0.1 + i * 1.2 });
        }
      }
    } else {
      const f = P
        ? planeFor(st, [-3, 3], [-4, 4], { ph: H - 110, labelEvery: 2 })
        : planeFor(st, [-3, 3], [-4, 4], { right: 230, alignX: 0.35, labelEvery: 2 });
      const T = f.text, pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
      svg += plane(f);
      const rs = P ? 24 : 30;
      const lg = lineOf(f, L.gentle, { size: T.label, width: 5, draw: fresh ? 0.1 : undefined, avoid: [{ P: L.steep.P, Q: L.steep.Q }], out: this._lab = {} });
      const ls = lineOf(f, L.steep, { size: T.label, width: 8, draw: fresh ? 0.6 : undefined, avoid: [{ P: L.gentle.P, Q: L.gentle.Q }, ...(this._lab.box ? [this._lab.box] : [])] });
      const gx = P ? W - 14 : W - 214, sx = P ? 14 : W - 214;
      const sy = P ? f.bottom + 46 : f.toPx(0, 2.6).y, gy = P ? f.bottom + 46 : f.toPx(0, -1.2).y;
      const cs = slopeReadout(sx, sy, riseOf(L.steep), runOf(L.steep), { size: rs, tone: L.steep.tone, lit: true, anchor: 'start' });
      const cg = slopeReadout(gx, gy, riseOf(L.gentle), runOf(L.gentle), { size: rs, tone: L.gentle.tone, anchor: P ? 'end' : 'start' });
      const tag = text(cs.box.x + cs.box.w / 2, cs.box.y + cs.box.h + T.label * 1.15, 'steeper', T.label, 'var(--sim-accent)');
      svg += narr('gentle', lg + narr(null, cg.svg, pop(1.2)));
      svg += narr('steep', ls + narr(null, cs.svg + tag, pop(1.5)));
    }
    return { svg };
  }

  testState() {
    const m = (l) => (runOf(l) === 0 ? null : riseOf(l) / runOf(l));
    return { view: this.view, m: Object.fromEntries(Object.entries(L).map(([k, l]) => [k, m(l)])), steeper: Math.abs(m(L.steep)) > Math.abs(m(L.gentle)) ? 'steep' : 'gentle' };
  }
}
