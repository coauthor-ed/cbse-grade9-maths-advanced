/**
 * DistanceScene-question - predict setup for blk-l02-s01 "How far from the x-axis?" (role setup, one view).
 * SvgScene + kit SimPlaneSvg + shared/CoordCast. Plane about -7..7 by -2..6 (equal units; landscape widens x).
 *   The point P(-3, 5) plotted with its tag (ptP); the x-axis lit as a soft accent band with the tag "x-axis"
 *   (xaxis). No guides, no distances, no tint: nothing that gives the answer away.
 * Frame: a short wide frame for the predict host (460 x 300); portrait 380 x 360 for a phone.
 * data-narr: ptP xaxis. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { COORD_CAST_CSS, planeFor, plane, pointChip, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }]];
const P = { x: -3, y: 5 };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';

export class DistanceSceneQuestion extends SvgScene {
  static WIDTH = 460;
  static HEIGHT = 300;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 360;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 1: MAP };
  static ARIA_LABEL = 'The coordinate plane on graph paper with the x-axis, the y-axis and the origin O. The point P(-3, 5) is plotted to the left of the y-axis and above the x-axis. The x-axis is shaded. How far is P from the x-axis?';

  css() { return COORD_CAST_CSS; }

  stageHeight(st) { return st.portrait ? 336 : 276; }

  frame(st) {
    return planeFor(st, [-5, 5], [-2, 6], { h: 276, ph: 336, fit: 'widen', tick: { side: 24, phone: 22 } });
  }

  paint(st) {
    const f = this.frame(st), T = f.text;
    const fresh = this.arrivalStep() === 0;
    let svg = plane(f);

    // The x-axis lit: a soft accent band along it and its name at the right end, above the axis.
    const x0 = f.plot.x, x1 = f.plot.x + f.plot.w, y = f.oy;
    const band = `<path d="M${n1(x0)} ${n1(y)}H${n1(x1)}" style="fill:none;stroke:var(--sim-accent);stroke-width:14;stroke-linecap:round;opacity:0.35"/>`
      + `<text x="${n1(x1 - 6)}" y="${n1(y - 16)}" text-anchor="end" style="fill:var(--sim-accent);font-size:${T.label}px;font-weight:800;${HALO}">x-axis</text>`;
    svg += narr('xaxis', band, fresh ? { cls: 'cc-in', delay: 0.3 } : {});

    // The point P with its pair (x in the x tone, y in the y tone).
    svg += pointChip(f, 'P', P.x, P.y, { place: st.portrait ? 'n' : 'w', r: 10, narr: 'ptP', ...(fresh ? { cls: 'cc-pop', delay: 0.1 } : {}) }).svg;
    return { svg };
  }

  testState() {
    return { view: 0, P: [P.x, P.y], xaxisLit: true, guides: false, distances: false };
  }
}
