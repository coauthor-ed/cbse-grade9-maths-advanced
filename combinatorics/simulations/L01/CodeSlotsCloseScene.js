/**
 * CodeSlotsCloseScene - blk-l01-s08, the close: the tree of a 4-digit code cannot be drawn, four slots can.
 *   0 the tree grows dim and runs off both sides on purpose, then the four empty slots land
 *   1 a question mark lands under each slot. No count, no total.
 * Focus id: slots. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const N = 10, R = 4;
// The frame's margin round the stage: the tree runs to the paper's edge.
const PAD = 16;
const DIGITS = Array.from({ length: N }, (_, i) => i);
const EDGE = 'var(--sim-label-muted)';
const MAP = [0, 1].map((idx) => [{ idx, dwellMs: null }]);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;
const faint = (svg, op) => `<g style="opacity:${op}">${svg}</g>`;

export class CodeSlotsCloseScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  // Shown as one beat, the slide still gets the whole picture.
  static BEAT_MAPS = { 1: [MAP[1]], 2: MAP };
  static ARIA_LABEL = 'The start of a tree for a 4-digit code runs off the page. Below it stand four empty slots, each with a question mark for its number of options. Tap to see it grow again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), P = F.phone;
    const size = P ? 76 : 108, top = P ? 322 : 222;
    const row = C.slots(F.cx, top, Array(R).fill({}), { f: F, size, gap: P ? 12 : 22 });
    const asked = this.stepIndex === 1, land = asked ? null : m;
    const slots = row.pts.map((p, i) => {
      const well = C.pop(C.slots(p.x, top, [{ narr: `slot-${i}` }], { f: F, size }).svg, land, { d: 1.35 + i * 0.16 });
      const mark = asked ? C.label(p.x, top + size + (P ? 56 : 62), '?', { size: P ? 46 : 52, num: true }) : '';
      return well + (asked ? C.pop(mark, m, { d: 0.15 + i * 0.2 }) : '');
    }).join('');
    return { svg: this._tree(F, land, top - (P ? 30 : 22)) + named('slots', slots) };
  }

  /** Three levels of the tree, cut by the frame: ten, a hundred, then only the start of a thousand. */
  _tree(F, m, floor) {
    const P = F.phone, W = F.W, r = P ? 15 : 19, pitch = P ? 34 : 51;
    const root = { x: F.cx, y: P ? 24 : 14 };
    const first = DIGITS.map((v) => ({ v, x: F.cx + (v - (N - 1) / 2) * pitch, y: P ? 106 : 74 }));
    const y2 = P ? 230 : 160, wide = W * 2.1;
    const ends = DIGITS.flatMap((a) => DIGITS.map((b) => ({ a, x: F.cx + ((a * N + b - (N * N - 1) / 2) / (N * N - 1)) * wide, y: y2 })));
    const line = (a, b) => `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
    const trunk = first.map((p) => C.drawn(line(root, { x: p.x, y: p.y - r }), EDGE, 3, m, { d: 0.1, dur: 0.45 })).join('');
    const second = first.map((p) => C.drawn(ends.filter((e) => e.a === p.v).map((e) => line({ x: p.x, y: p.y + r }, e)).join(''), EDGE, 1.8, m, { d: 0.6, dur: 0.5 })).join('');
    const third = ends.map((e) => [-1, 0, 1].map((k) => line(e, { x: e.x + (e.x - F.cx) * 0.16 + k * 7, y: floor })).join('')).join('');
    const leaves = C.appear(C.drawn(third, EDGE, 1, null), m, { d: 1.05, dur: 0.4 });
    const tiles = first.map((p) => C.pop(C.token(p.x, p.y, p.v, { r }).svg, m, { d: 0.3 + p.v * 0.03 })).join('');
    const knots = C.appear(ends.map((e) => `<circle cx="${e.x.toFixed(1)}" cy="${e.y}" r="2.2" style="fill:${EDGE}"/>`).join(''), m, { d: 1.05, dur: 0.3 });
    const dot = `<circle cx="${root.x}" cy="${root.y}" r="7" style="fill:${EDGE}"/>`;
    // Its own window: the tree is cut at both sides, never squeezed to fit.
    return `<svg x="${-PAD}" y="0" width="${W + 2 * PAD}" height="${floor}" viewBox="${-PAD} 0 ${W + 2 * PAD} ${floor}" overflow="hidden">`
      + faint(dot + trunk + second + knots, 0.38) + faint(leaves, 0.2) + faint(tiles, 0.6) + '</svg>';
  }

  testState() { return { step: this.stepIndex, slots: R }; }
}
