/**
 * CaveLevelScene - blk-l02-s02 "Four quadrants" (3 beats). SvgScene + kit SimPlaneSvg + shared/CoordCast.
 * The coordinate plane on graph paper, both axes full. Side panel: y -6..6, x widened to fill the width
 * (equal units). Phone: x -6..6, y -8..8 (the plane fills the tall frame).
 *   b0 the two axes cut the plane into four parts: the parts tinted, I and III in one tint, II and IV in another
 *      (quads). No numerals yet.
 *   b1 the numerals I, II, III, IV pop in that order (numerals); an arc round O draws in anticlockwise from I
 *      to IV with an arrowhead (turn).
 *   b2 a sign pair under each numeral: (+, +) s1, (-, +) s2, (-, -) s3, (+, -) s4; the first sign in the x tone,
 *      the second in the y tone. Each sign is computed from a point of that quadrant. The arc dims.
 * data-narr: quads numerals turn s1 s2 s3 s4. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { quadrantsSvg } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MINUS = '\u2212';
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const ink = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';
// Each quadrant: its numeral, a sample point (the signs are read from it), and the numeral's centre.
const QUADS = [
  { n: 'I', id: 's1', pt: [1, 1], at: [4, 4] },
  { n: 'II', id: 's2', pt: [-1, 1], at: [-4, 4] },
  { n: 'III', id: 's3', pt: [-1, -1], at: [-4, -4] },
  { n: 'IV', id: 's4', pt: [1, -1], at: [4, -4] },
];
const sign = (v) => (v > 0 ? '+' : v < 0 ? MINUS : '0');

/** The sign pair "(+, -)" centred at (cx, cy) px: first sign in the x ink, second in the y ink. */
function signPair(cx, cy, pt, size) {
  const L = 'var(--sim-label)';
  return `<text x="${n1(cx)}" y="${n1(cy + size * 0.36)}" text-anchor="middle" style="font-size:${size}px;font-weight:700;${HALO}">`
    + `<tspan style="fill:${L}">(</tspan><tspan style="fill:${ink(TONE.x)}">${sign(pt[0])}</tspan>`
    + `<tspan style="fill:${L}">, </tspan><tspan style="fill:${ink(TONE.y)}">${sign(pt[1])}</tspan><tspan style="fill:${L}">)</tspan></text>`;
}

/** The anticlockwise arc round O, radius r units, from angle a0 to a1 (degrees, maths sense), with a head. */
function turnSvg(f, r, a0, a1, o = {}) {
  const O = f.toPx(0, 0), R = r * f.unit, rad = (d) => (d * Math.PI) / 180;
  const pt = (d) => ({ x: O.x + R * Math.cos(rad(d)), y: O.y - R * Math.sin(rad(d)) });
  const s = pt(a0), e = pt(a1 - 7), tip = pt(a1);
  const large = a1 - a0 > 180 ? 1 : 0;
  const c = 'var(--sim-accent)';
  // Head: along the tangent at the tip (anticlockwise on screen: angle increasing).
  const t = rad(a1), ux = -Math.sin(t), uy = -Math.cos(t), nx = -uy, ny = ux, h = 18, w = 11;
  const bx = tip.x - ux * h, by = tip.y - uy * h;
  const head = `<path d="M${n1(tip.x + ux * 2)} ${n1(tip.y + uy * 2)}L${n1(bx + nx * w)} ${n1(by + ny * w)}L${n1(bx - nx * w)} ${n1(by - ny * w)}Z" style="fill:${c};stroke:${c};stroke-width:2;stroke-linejoin:round"/>`;
  const dr = o.draw != null;
  const arc = `<path${dr ? ' class="cc-draw" pathLength="1"' : ''} d="M${n1(s.x)} ${n1(s.y)}A${n1(R)} ${n1(R)} 0 ${large} 0 ${n1(e.x)} ${n1(e.y)}" style="fill:none;stroke:${c};stroke-width:5;stroke-linecap:round${dr ? `;--d:${o.draw}s;--dur:1.2s` : ''}"/>`;
  return arc + (dr ? `<g class="cc-pop" style="--d:${o.draw + 1.1}s">${head}</g>` : head);
}

export class CaveLevelScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'The coordinate plane with the x-axis and the y-axis crossing at the origin O. The two axes cut the plane into four parts, the quadrants. They are numbered I, II, III and IV, starting at the top right and going anticlockwise. In quadrant I a point has coordinates with signs (+, +), in II (-, +), in III (-, -) and in IV (+, -).';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    const tick = { side: 24, phone: 22 };
    return st.portrait
      ? planeFor(st, [-6, 6], [-8, 8], { tick, labelEvery: 2 })
      : planeFor(st, [-6, 6], [-6, 6], { tick, labelEvery: 2, fit: 'widen' });
  }

  paint(st) {
    const v = this.view, f = this.frame(st), por = st.portrait;
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    // Only the -6..6 tick numbers (the widened x range stays plain paper): at most 12 numbers.
    let svg = plane(f, { hideNumbers: (w, ax) => ax === 'x' && Math.abs(w) > 6 });

    // b0: the four parts. Opposite quadrants share a tint so each part reads on its own.
    const tint = quadrantsSvg(f, { tint: ['I', 'III'], numerals: false })
      + quadrantsSvg(f, { tint: ['II', 'IV'], tone: TONE.tri2, numerals: false });
    svg += narr('quads', tint, fresh && v === 0 ? { cls: 'cc-in', delay: 0.1 } : {});

    if (v >= 1) {
      // The numerals, one by one in their order (I first), then the anticlockwise arc.
      const size = por ? 34 : 40;
      let nums = '';
      QUADS.forEach((q, i) => {
        const c = f.toPx(q.at[0], q.at[1]);
        const one = `<text x="${n1(c.x)}" y="${n1(c.y + size * 0.36)}" text-anchor="middle" style="fill:var(--sim-accent);font-size:${size}px;font-weight:700;font-family:serif;${HALO}">${q.n}</text>`;
        nums += fresh && v === 1 ? `<g class="cc-pop" style="--d:${n1(0.2 + i * 0.5)}s">${one}</g>` : one;
      });
      svg += narr('numerals', nums);
      const turn = turnSvg(f, 3, 30, 318, { draw: fresh && v === 1 ? 2.2 : undefined });
      svg += narr('turn', turn, { dim: v === 2 });
    }
    if (v === 2) {
      const size = por ? 26 : 32;
      QUADS.forEach((q, i) => {
        const c = f.toPx(q.at[0], q.at[1]);
        const cy = c.y + (por ? 36 : 44);
        svg += narr(q.id, signPair(c.x, cy, q.pt, size), pop(0.2 + i * 0.5));
      });
    }
    return { svg };
  }

  testState() {
    return {
      view: this.view,
      quadrants: QUADS.map((q) => ({ n: q.n, signs: [sign(q.pt[0]), sign(q.pt[1])], at: q.at })),
      order: QUADS.map((q) => q.n),
    };
  }
}
