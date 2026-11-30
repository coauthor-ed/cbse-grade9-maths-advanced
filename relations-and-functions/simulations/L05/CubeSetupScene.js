/**
 * CubeSetupScene - blk-l05-s02 predict SETUP "The cube function" (one static picture, no answer shown).
 * Left: a small plane x -3..3, y -1..9 with the square curve y = x^2 (computed) and its range band [0, inf)
 * on the y-axis (tone 3, filled dot at 0, arrow up), titled "f(x) = x^2" with "range = [0, inf)" (square).
 * Right: an empty plane x -3..3, y -9..9 titled "f(x) = x^3" (plane).
 * Nothing of the cube graph, no point, no band, no tick, no verdict.
 * UNEQUAL units (scene-local uFrame, as GraphGalleryScene tileFrame): x and y units set separately, numbers true
 * values, no heavy grid (major 1000). Side 680 x 420: two planes side by side, each about 47% of the width, cube
 * x unit about 2.8x its y unit, cube y numbers every 3, square every 2. Phone 380 x 520: side by side kept, each
 * plane as wide as its column (x numbers every 2).
 * data-narr: square, plane.
 * Narration focus ids: square plane
 * Completion: none (setup picture, no learner action).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { planeFrame, textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, FRAME, textOf, stageFor, plane, graph, band, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }]];
const SQ = '\u00b2', CUBE = '\u00b3', INF = '\u221e';
const sq = (x) => x * x;
const SXR = [-3, 3], SYR = [-1, 9];
const CXR = [-3, 3], CYR = [-9, 9];
const STOP = 8.6, SXTOP = Math.sqrt(STOP);
// Range of the square: its lowest value (at x = 0) up without end.
const SLOW = sq(0);
const FOCUS_IDS = ['square', 'plane'];

const f1 = (v) => v.toFixed(1);
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';
const SM = (s) => `<tspan style="font-family:'Sim Math', var(--sim-font), sans-serif">${s}</tspan>`;
const INK1 = 'var(--sim-series-1-ink, var(--sim-series-1))';
const INK3 = 'var(--sim-series-3-ink, var(--sim-series-3))';
const fName = (p) => `<tspan style="font-style:italic">f</tspan>(<tspan style="font-style:italic">x</tspan>) = <tspan style="font-style:italic">x</tspan>${p}`;

function txt(x, y, body, o = {}) {
  return `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${o.anchor ?? 'middle'}" style="fill:${o.col ?? 'var(--sim-label)'};font-size:${o.size}px;font-weight:${o.weight ?? 700};white-space:pre;${HALO}">${body}</text>`;
}

/** Unequal-unit frame (scene-local; the kit planeFor is equal-unit). The y letter is drawn beside the arrow tip. */
function uFrame(rect, xr, yr, size, le) {
  const arrow = 16;
  const pad = { l: arrow + 8, r: arrow + 12 + textWidth('x', size), t: arrow + 8, b: arrow + 8 };
  const f = planeFrame(rect, xr, yr, { size, pad, labelEvery: 1 });
  const [x0, x1] = xr, [y0, y1] = yr;
  const plot = { x: rect.x + pad.l, y: rect.y + pad.t, w: rect.w - pad.l - pad.r, h: rect.h - pad.t - pad.b };
  const ux = plot.w / (x1 - x0), uy = plot.h / (y1 - y0);
  const px = (x) => plot.x + (x - x0) * ux, py = (y) => plot.y + (y1 - y) * uy;
  const vx = (X) => x0 + (X - plot.x) / ux, vy = (Y) => y1 - (Y - plot.y) / uy;
  Object.assign(f, {
    plot, ux, uy, unit: Math.min(ux, uy), px, py, vx, vy,
    toPx: (x, y) => ({ x: px(x), y: py(y) }), toData: (X, Y) => ({ x: vx(X), y: vy(Y) }),
    ox: px(Math.min(Math.max(0, x0), x1)), oy: py(Math.min(Math.max(0, y0), y1)),
    labelEvery: le, major: 1000, bottom: plot.y + plot.h + arrow + 6,
  });
  return f;
}
/** Plane + its y letter right of the arrow tip. */
function planeY(f) {
  return plane(f, { originLabel: null, yLabel: '' })
    + `<text x="${f1(f.ox + 12)}" y="${f1(f.plot.y - f.arrow + f.size * 0.45)}" style="fill:var(--sim-label);font-size:${f.size}px;font-weight:700;font-style:italic">y</text>`;
}

export class CubeSetupScene extends SvgScene {
  static hostRole = 'setup';
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.phone.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.phone.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Two coordinate planes on graph paper. The left one shows the U-shaped graph of f(x) = x squared with its range band from 0 upwards on the y-axis: range = [0, infinity). The right one, x from -3 to 3 and y from -9 to 9, is empty, with only the name f(x) = x cubed.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return stageFor(st); }

  paint(st) {
    const P = st.portrait, T = textOf(st), H = stageFor(st), tk = T.tick;
    let svg = '';
    const ranBody = `range = [${SLOW}, ${SM(INF)})`;
    if (!P) {
      // Left 2..320: title + range line, the square plane under them; right 344..652 the cube plane, titled.
      const sz = 30, rs = 28, top = 88;
      const L = { x: 2, y: top, w: 318, h: H - top }, R = { x: 344, y: top, w: 308, h: H - top };
      const sf = uFrame(L, SXR, SYR, tk, { x: 1, y: 2 });
      let sqs = txt(sf.ox, 30, fName(SQ), { size: sz, col: INK1 });
      sqs += txt(sf.ox, 72, ranBody, { size: rs, col: INK3 });
      sqs += planeY(sf);
      sqs += band(sf, [SLOW, Infinity], 'y');
      sqs += graph(sf, sq, { from: -SXTOP, to: SXTOP });
      svg += narr('square', sqs);
      const cf = uFrame(R, CXR, CYR, tk, { x: 1, y: 3 });
      let pl = txt(cf.ox, 30, fName(CUBE), { size: sz, col: INK1 });
      pl += planeY(cf);
      svg += narr('plane', pl);
    } else {
      // Phone: two columns 190 wide.
      const sz = T.tag, CW = st.W / 2;
      const sf = uFrame({ x: 0, y: 36, w: CW, h: 270 }, SXR, SYR, tk, { x: 2, y: 2 });
      let sqs = txt(sf.ox, 26, fName(SQ), { size: sz, col: INK1 });
      sqs += planeY(sf);
      sqs += band(sf, [SLOW, Infinity], 'y');
      sqs += graph(sf, sq, { from: -SXTOP, to: SXTOP });
      const ry = sf.bottom + 8;
      sqs += txt(CW / 2, ry + sz, 'range =', { size: sz, col: INK3 });
      sqs += txt(CW / 2, ry + sz * 2.6, `[${SLOW}, ${SM(INF)})`, { size: sz + 2, col: INK3 });
      svg += narr('square', sqs);
      const cf = uFrame({ x: CW, y: 36, w: CW, h: H - 36 }, CXR, CYR, tk, { x: 2, y: 3 });
      let pl = txt(cf.ox, 26, fName(CUBE), { size: sz, col: INK1 });
      pl += planeY(cf);
      svg += narr('plane', pl);
    }
    return { svg };
  }

  testState() { return { squareRange: [SLOW, Infinity], focus: FOCUS_IDS }; }
}
