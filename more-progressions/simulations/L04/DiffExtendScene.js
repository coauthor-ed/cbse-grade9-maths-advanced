/**
 * DiffExtendScene - L04 blk-l04-s05 (2 beats). Extend the table of 3, 4, 9, 18, 31 to the 8th term by working back up.
 *   b0 the full table; the new second differences 4, 4, 4 appear (dashed extra cells), then the new first differences 17, 21, 25,
 *      each from the one before and the 4 under it (add arrows); the terms 6 to 8 wait as dashed '?'. Worked line 13 + 4 = 17.
 *      Lit: the second differences, 13 and the new first differences; terms dimmed.
 *   b1 the terms 48, 69, 94 appear by adding up (31 + 17, 48 + 21, 69 + 25; add arrows); 94 (t_8) ringed; t_8 = 94 the hero.
 *      Lit: 31, the new first differences and the new terms; the rest dimmed.
 * Cast: DiffKit diffTable. Every beat paints from its own state. ProgKit colours only. ASCII only.
 */
import { DiffBase } from './DiffBase.js';
import { mathText } from '../shared/ProgKit.js';
import { diffTable } from '../shared/DiffKit.js';

const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const ROWS = [[3, 4, 9, 18, 31, 48, 69, 94], [1, 5, 9, 13, 17, 21, 25], [4, 4, 4, 4, 4, 4]];
const EXTRA = { 0: [5, 6, 7], 1: [4, 5, 6], 2: [3, 4, 5] };
const STEP = 0.4;

export class DiffExtendScene extends DiffBase {
  static RUN = [0.2 + STEP + 3 * STEP + 0.5, 0.3 + 3 * STEP + 0.5];
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 2: MAIN };
  static ARIA_LABEL = 'The table of 3, 4, 9, 18, 31 extended. The second differences stay 4, so the next first differences are 13 + 4 = 17, then 21, then 25. Adding back up, the next terms are 31 + 17 = 48, 48 + 21 = 69 and 69 + 25 = 94: the 8th term is 94.';

  geo(P) {
    return P ? { cx: 188, y: 62, size: 26, colW: 45, cellW: 38, dy: 58 } : { cx: 280, y: 92, size: 32, colW: 66, dy: 84 };
  }

  paintView(v, k) {
    const { W, P, add } = k;
    const g = this.geo(P);
    if (v === 0) {
      // The three new 4s together, then the first differences they make.
      const t2 = () => 0.2, t1 = (i) => 0.2 + STEP + (i - 4) * STEP;
      add(diffTable(ROWS, {
        ...g, extra: EXTRA, hidden: { 0: [5, 6, 7] },
        lit: (r, i) => r === 2 || (r === 1 && i >= 3), adds: { 1: [4, 5, 6] },
        delay: (r, i) => (r === 2 && i >= 3 ? k.d(t2(i)) : r === 1 && i >= 4 ? k.d(t1(i)) : null),
      }));
      add(mathText(P ? W / 2 - 34 : W / 2 - 30, P ? 246 : 380, '{d1:13} + {d2:4} = {d1:17}', { size: P ? 36 : 48, ...k.fade(0.2 + STEP) }));
      return;
    }
    const t0 = (i) => 0.3 + (i - 5) * STEP;
    add(diffTable(ROWS, {
      ...g, extra: EXTRA, hero: [[0, 7]], above: { '0,7': 't_8' },
      lit: (r, i) => (r === 0 && i >= 4) || (r === 1 && i >= 4), adds: { 0: [5, 6, 7] },
      delay: (r, i) => (r === 0 && i >= 5 ? k.d(t0(i)) : null),
    }));
    add(mathText(P ? W / 2 - 34 : W / 2 - 30, P ? 246 : 380, 't_8 = {term:94}', { size: P ? 44 : 60, ...k.fade(0.3 + 3 * STEP) }));
  }
}
