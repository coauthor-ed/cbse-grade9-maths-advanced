/**
 * DiffKitShowcaseScene - the DiffKit sample sheet (1 beat): every part once, at rest. Not used by a lesson.
 *   A: 1, 5, 11, 19, 29 with labels, b / a / d tags, subtraction strokes, the equal row ringed.
 *   B: the same table extended by adding back: dashed extra cells, '?' hidden cells, add strokes, the 8th term ringed.
 *   C: the S row on top (1, 6, 17, 36, 65; its differences are the terms) and C(n, k) chips.
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS } from './ProgKit.js';
import { DIFF_KIT_CSS, diffTable, cnkChip } from './DiffKit.js';

const MAP = [[{ idx: 0, dwellMs: null }]];
const T = [[1, 5, 11, 19, 29], [4, 6, 8, 10], [2, 2, 2]];

export class DiffKitShowcaseScene extends SvgScene {
  static WIDTH = 560;
  static HEIGHT = 1000;
  static PORTRAIT_WIDTH = 390;
  static PORTRAIT_HEIGHT = 1000;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 1: MAP };
  static ARIA_LABEL = 'Sample sheet of the difference-table cast: a staggered table with labels and tags, the table extended by adding back, a row of running totals on top, and C(n, k) labels.';

  css() { return PROG_KIT_CSS + DIFF_KIT_CSS; }

  stageHeight() { return 970; }

  paint(st) {
    const W = st.W, P = st.portrait;
    let svg = '', over = '';
    const add = (r) => { svg += r.svg ?? ''; over += r.over ?? ''; };
    // A: labels (landscape) or tags only (phone: 5 terms at 26 px within 380).
    add(diffTable(T, P
      ? { cx: W / 2 + 18, y: 50, size: 26, colW: 62, tags: true, links: { 1: true }, ring: [2] }
      : { x: 214, y: 50, size: 32, colW: 70, labels: ['terms', '1st\ndifferences', '2nd'], tags: true, links: { 1: true, 2: true }, ring: [2] }));
    // B: extended by adding back.
    add(diffTable([[1, 5, 11, 19, 29, 41, 55, 71], [4, 6, 8, 10, 12, 14, 16], [2, 2, 2, 2, 2, 2]], {
      cx: W / 2, y: 330, size: P ? 24 : 28, colW: P ? 46 : 64,
      extra: { 0: [5, 6, 7], 1: [4, 5, 6], 2: [3, 4, 5] }, hidden: [[0, 6]], hero: [[0, 7]], adds: { 0: [5, 7], 1: [4] },
      dim: { 2: [0, 1, 2] }, above: { '0,7': 't_8' },
    }));
    // C: the S row on top.
    add(diffTable([[1, 5, 11, 19, 29]], { cx: W / 2 + (P ? 14 : -10), y: 620, size: P ? 26 : 30, colW: P ? 62 : 72, sumRow: [1, 6, 17, 36, 65], sumTag: 'S', tags: ['t'], lit: (r, i) => r < 0 || i > 0 }));
    add(cnkChip(4, 2, { x: W / 2, y: 740, value: 6, size: P ? 28 : 32 }));
    add(cnkChip('n - 1', 1, { x: W / 2, y: 810, value: 'n - 1', size: P ? 28 : 32, tone: 'd1' }));
    add(cnkChip('n - 1', 2, { x: W / 2, y: 895, value: '{(n - 1)(n - 2)}/{2}', size: P ? 28 : 32, tone: 'd2' }));
    return { svg, over };
  }
}
