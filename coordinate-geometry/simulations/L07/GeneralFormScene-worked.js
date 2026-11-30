/**
 * GeneralFormSceneWorked - blk-l07-s04 "Slope and intercepts from A, B and C" (3 beats, worked: picture + ONE chip).
 * SvgScene + kit SimPlaneSvg + shared/CoordCast. Standalone. The line of s03, 2x + 3y - 6 = 0 (A = 2, B = 3, C = -6),
 * on the same plane -2..6 by -3..5. The algebra lives in the slide text; the board shows the line and one chip.
 *   b0 The line; the chip "y = -(A/B)x - C/B" (rearr).
 *   b1 Letter tags on the picture: "m = -A/B" at the step triangle (m), "-C/B" at the y-axis cut (yi), "-C/A" at the
 *      x-axis cut (xi); the chip stays, quiet.
 *   b2 The tags tick to numbers computed from A, B and C: -2/3, 2, 3; the chip becomes "y = -2/3 x + 2" with a tick
 *      (check).
 * Landscape: the plane on the left, the chip on the right. Portrait: the plane on top, the chip under it.
 * data-narr: rearr m yi xi check. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { lineThroughSvg, mathSvg } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, stepTri, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const A = 2, B = 3, C = -6;
const M = -A / B, YIV = -C / B, XIV = -C / A;     // computed: -2/3, 2, 3
const YI = [0, YIV], XI = [XIV, 0];
const XR = [-2, 6], YR = [-3, 5];
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const MINUS = String.fromCharCode(0x2212);
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
/** p / q as maths source, reduced: '2', '-{2/3}'. */
const fracSrc = (p, q) => {
  const s = Math.sign(p) * Math.sign(q), g = gcd(p, q), a = Math.abs(p) / g, b = Math.abs(q) / g;
  return (s < 0 ? MINUS : '') + (b === 1 ? String(a) : `{${a}/${b}}`);
};

const TICK = (x, y, r) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" style="fill:var(--sim-good)"/>`
  + `<path d="M${n1(x - r * 0.45)} ${n1(y + r * 0.02)}L${n1(x - r * 0.1)} ${n1(y + r * 0.38)}L${n1(x + r * 0.5)} ${n1(y - r * 0.36)}" style="fill:none;stroke:var(--sim-bg-surface);stroke-width:${n1(r * 0.28)};stroke-linecap:round;stroke-linejoin:round"/>`;

/** A card behind a box. */
function card(b, lit, pad = 12) {
  return `<rect x="${n1(b.x - pad)}" y="${n1(b.y - pad * 0.6)}" width="${n1(b.w + 2 * pad)}" height="${n1(b.h + pad * 1.2)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${lit ? 4 : 2.5}"/>`;
}

/** One maths tag on a small card, centred at px (x, y). */
function tag(x, y, src, size, col, lit) {
  const m0 = mathSvg(0, 0, src, { size });
  const base = y - (m0.top + m0.bottom) / 2;
  const m = mathSvg(x, base, src, { size, anchor: 'middle', col });
  return { svg: card(m.box, lit, 8) + m.svg, box: m.box };
}

/** The ring on a cut. */
const ringSvg = (f, P) => { const p = f.toPx(P[0], P[1]); return `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="12" style="fill:none;stroke:var(--sim-accent);stroke-width:5"/>`; };

export class GeneralFormSceneWorked extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper, x from -2 to 6, y from -3 to 5, with the line 2x + 3y - 6 = 0. Make y the subject: y = -(A/B)x - C/B. The slope is m = -A/B, the line cuts the y-axis at -C/B and the x-axis at -C/A. With A = 2, B = 3 and C = -6 these are -2/3, 2 and 3, and they match the line: it falls 2 for every 3 across, and cuts the axes at (0, 2) and (3, 0).';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, XR, YR, { alignX: 0, labelEvery: 2, tick: { side: 24, phone: 22 } });
  }

  paint(st) {
    const v = this.view, f = this.frame(st), por = !!st.portrait, T = f.text;
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    let svg = plane(f, { hideNumbers: { x: v >= 1 ? [XIV - 1] : [], y: v >= 1 ? [YIV] : [] } });
    svg += lineThroughSvg(f, YI, XI, { tone: TONE.line1, width: 5 });

    // b1, b2: the triangle (no leg labels), the rings, and the tags (letters, then numbers).
    if (v >= 1) {
      const t = stepTri(f, YI, XI, { labels: false, draw: fresh && v === 1 ? 0.1 : undefined });
      const ts = por ? 22 : 24, num = v === 2;
      const col = 'var(--sim-label)';
      // m: above the run leg, at its middle (the triangle sits above the falling line).
      const pm = f.toPx((YI[0] + XI[0]) / 2, YI[1]);
      const mt = tag(pm.x, pm.y - (por ? 30 : 34), num ? `m = ${fracSrc(-A, B)}` : `m = ${MINUS}{A/B}`, ts, col, num);
      // y-cut: left of the y-axis; x-cut: below the x-axis, left of the ring.
      const py = f.toPx(...YI), px = f.toPx(...XI);
      const yt = tag(py.x - (por ? 44 : 50), py.y, num ? fracSrc(-C, B) : `${MINUS}{C/B}`, ts, col, num);
      const xt = tag(px.x - (por ? 10 : 12), px.y + (por ? 40 : 44), num ? fracSrc(-C, A) : `${MINUS}{C/A}`, ts, col, num);
      const d = (k) => (fresh ? pop(num ? 0.4 + 0.7 * k : 0.6 + 0.7 * k) : {});
      svg += narr('m', t.svg + narr(null, mt.svg, d(0)));
      svg += narr('yi', ringSvg(f, YI) + narr(null, yt.svg, d(1)));
      svg += narr('xi', ringSvg(f, XI) + narr(null, xt.svg, d(2)));
    }

    // The ONE chip.
    const left = f.plot.x + f.plot.w + f.arrow + 26;
    const cx = por ? st.W / 2 : (left + st.W - 8) / 2;
    const cy = por ? f.bottom + 40 : f.plot.y + f.plot.h * 0.42;
    const cs = por ? 28 : 30;
    if (v < 2) {
      const src = `y = ${MINUS}{A/B}x ${MINUS} {C/B}`;
      const m0 = mathSvg(0, 0, src, { size: cs });
      const m = mathSvg(cx, cy - (m0.top + m0.bottom) / 2, src, { size: cs, anchor: 'middle' });
      svg += narr('rearr', card(m.box, v === 0) + m.svg, { dim: v === 1, ...(v === 0 ? pop(0.3) : {}) });
    } else {
      const src = `y = ${fracSrc(-A, B)}x + ${fracSrc(-C, B)}`;
      const m0 = mathSvg(0, 0, src, { size: cs });
      const tw = cs * 1.1, W = tw + m0.w;
      const base = cy - (m0.top + m0.bottom) / 2;
      const m = mathSvg(cx - W / 2 + tw, base, src, { size: cs, col: 'var(--sim-good)' });
      const box = { x: cx - W / 2, y: base + m0.top, w: W, h: m0.bottom - m0.top };
      svg += narr('check', card(box, true) + TICK(cx - W / 2 + cs * 0.42, cy, cs * 0.42) + m.svg, pop(2.4));
    }
    return { svg };
  }

  testState() {
    return { view: this.view, A, B, C, m: M, yint: YIV, xint: XIV, onLine: [YI, XI].every(([x, y]) => A * x + B * y + C === 0) };
  }
}
