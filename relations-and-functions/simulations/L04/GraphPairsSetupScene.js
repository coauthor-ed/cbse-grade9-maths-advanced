/**
 * GraphPairsSetupScene - the predict SETUP for blk-l04-s02 "Two graphs" (poe-predict@1, simulation.role setup).
 * One state (setup scenes get onBeatChange(MAX_SAFE_INTEGER)): two small planes on graph paper, equal units,
 * x 0..5, y 0..5, titled G and H. Side: G left, H right. Phone: G on top, H under it (380 x 640 frame).
 *   G = {(1, 2), (2, 4), (3, 1), (4, 3)}; H = {(1, 1), (2, 3), (2, 1), (4, 2)} (2 has two images in H).
 * Plain dots only, both in tone 1: no vertical line, no ring, no tick, no tag, no verdict word, no tint that
 * hints (the card asks how "no element has two images" shows on a graph; blk-l04-s03 answers).
 * The dots are plotted from the pair lists; nothing is typed twice.
 * data-narr: graph-g graph-h (each the whole small plane with its title); points pt-<x>-<y> inside each
 * (ns g- / h-: g-pt-1-2 ...).
 * Narration focus ids: graph-g graph-h
 * Completion: none (a predict setup; the scene only shows the two graphs).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { pointSvg } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, FRAME, textOf, stageFor, planeFor, plane, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }]];
const G = [[1, 2], [2, 4], [3, 1], [4, 3]];
const H = [[1, 1], [2, 3], [2, 1], [4, 2]];
const XR = [0, 5], YR = [0, 5];
const FOCUS_IDS = ['graph-g', 'graph-h'];
const INK = 'var(--sim-label)';
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const ptId = ([x, y]) => 'pt-' + String(x).replace('-', 'm') + '-' + String(y).replace('-', 'm');

function title(x, y, s, size) {
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="middle" style="fill:${INK};font-size:${size}px;font-weight:800;font-style:italic;stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round">${s}</text>`;
}

export class GraphPairsSetupScene extends SvgScene {
  static hostRole = 'setup';
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.stacked.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.stacked.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Two small coordinate planes on graph paper. The left one, titled G, shows the points (1, 2), (2, 4), (3, 1) and (4, 3). The right one, titled H, shows the points (1, 1), (2, 3), (2, 1) and (4, 2).';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return stageFor(st, 'stacked'); }

  /** The frames of the two planes and where their titles sit. */
  _frames(st) {
    const T = textOf(st), ts = st.portrait ? 28 : 34;
    if (st.portrait) {
      const half = stageFor(st, 'stacked') / 2;
      return [0, 1].map((i) => {
        const top = i * half + ts + 2;
        const f = planeFor(st, XR, YR, { top, ph: half - ts - 2, alignX: 0.5 });
        return { f, tx: f.plot.x + f.plot.w / 2, ty: top - 4, ts, T };
      });
    }
    const half = st.W / 2, top = ts + 8;
    return [0, 1].map((i) => {
      const f = planeFor(st, XR, YR, { left: i * half + 4, right: (1 - i) * half + 4, top, alignX: 0.5 });
      return { f, tx: f.plot.x + f.plot.w / 2, ty: top - 6, ts, T };
    });
  }

  _graph(fr, name, pts, ns) {
    const { f } = fr;
    let svg = plane(f) + title(fr.tx, fr.ty, name, fr.ts);
    svg += pts.map((P) => narr(ns + ptId(P), pointSvg(f, P[0], P[1], { tone: 1, r: 7, lit: true }))).join('');
    return svg;
  }

  paint(st) {
    const [fg, fh] = this._frames(st);
    const svg = narr('graph-g', this._graph(fg, 'G', G, 'g-')) + narr('graph-h', this._graph(fh, 'H', H, 'h-'));
    return { svg };
  }

  testState() { return { G, H, focus: FOCUS_IDS }; }
}
