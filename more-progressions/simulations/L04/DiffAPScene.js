/**
 * DiffAPScene - L04 blk-l04-s08 (1 beat). An AP in the method of differences.
 *   b0 the table of 4, 7, 10, 13: first differences 3, 3, 3, second differences 0, 0 (rows pop in turn, the 0 row ringed);
 *      tags b = 4, a = 3, d = 0; the hero t_n = 4 + 3(n - 1), 4 in the term colour and 3 in the first-difference colour.
 * Cast: DiffKit diffTable, ProgKit mathText. Paints from its own state. ProgKit colours only. ASCII only.
 */
import { DiffBase } from './DiffBase.js';
import { mathText } from '../shared/ProgKit.js';
import { diffTable } from '../shared/DiffKit.js';

const MAIN = [[{ idx: 0, dwellMs: null }]];
const ROWS = [[4, 7, 10, 13], [3, 3, 3], [0, 0]];

export class DiffAPScene extends DiffBase {
  static RUN = [2.4];
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 1: MAIN };
  static ARIA_LABEL = 'The AP 4, 7, 10, 13. First differences 3, 3, 3. Second differences 0, 0, so d = 0. With b = 4 and a = 3 the formula gives t_n = 4 + 3(n - 1).';

  paintView(v, k) {
    const { W, P, add } = k;
    add(diffTable(ROWS, {
      ...(P ? { cx: 200, y: 40, size: 30, colW: 68, dy: 62 } : { cx: 300, y: 78, size: 40, colW: 96, dy: 86 }),
      tags: true, ring: [2], delay: (r, i) => k.d(0.2 + r * 0.5 + i * 0.1),
    }));
    add(mathText(P ? W / 2 - 16 : W / 2 - 20, P ? 222 : 372, 't_n = {term:4} + {d1:3}(n - 1)', { size: P ? 42 : 60, ...k.fade(1.8) }));
  }
}
