/**
 * DiffTableScene - L04 blk-l04-s03 (predict, role setup) and blk-l04-s04 (3 beats). The method of differences on 3, 4, 9, 18, 31.
 *   setup the terms 3, 4, 9, 18, 31, a dots gap and a dashed '?' for t_8. No differences, no answer.
 *   b0 the terms in a row (label 'terms').
 *   b1 the first differences 1, 5, 9, 13 appear one by one, each centred between its two terms, with two subtraction strokes;
 *      the worked line 4 - 3 = 1.
 *   b2 the second differences 4, 4, 4 appear under the first differences (terms dimmed); the row of equal numbers ringed.
 * Cast: DiffKit diffTable. Every view paints from its own state. ProgKit colours only. ASCII only.
 */
import { DiffBase } from './DiffBase.js';
import { mathText } from '../shared/ProgKit.js';
import { diffTable } from '../shared/DiffKit.js';

const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const SETUP = 3;
const T = [3, 4, 9, 18, 31], D1 = [1, 5, 9, 13], D2 = [4, 4, 4];
const STEP = 0.45;

export class DiffTableScene extends DiffBase {
  static RUN = [0.9, 0.3 + 3 * STEP + 0.5, 0.3 + 2 * STEP + 0.9, 0];
  static SETUP = SETUP;
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 3: MAIN, [Number.MAX_SAFE_INTEGER]: [[{ idx: SETUP, dwellMs: null }]] };
  static ARIA_LABEL = 'The terms 3, 4, 9, 18, 31 in a row. Under each gap, between its two terms, the difference: 1, 5, 9, 13 (4 - 3 = 1). Under those, the second differences 4, 4, 4: a row of equal numbers, so the table is complete.';

  /** Table geometry for this orientation. */
  geo(P) {
    return P
      ? { x: 100, y: 52, size: 28, colW: 62, dy: 68, labels: [null, '1st', '2nd'] }
      : { x: 162, y: 118, size: 40, colW: 82, dy: 96, labels: ['terms', '1st\ndifferences', '2nd\ndifferences'] };
  }

  paintView(v, k) {
    const { W, P, add } = k;
    if (v === SETUP) {
      // The question's start: five terms, a gap, the 8th term unknown.
      add(diffTable([[...T, '...', '?']], {
        cx: W / 2, y: P ? 150 : 230, size: P ? 28 : 40, colW: P ? 52 : 74, hidden: [[0, 6]], above: { '0,6': 't_8' },
      }));
      return;
    }
    const g = this.geo(P);
    const rows = v === 0 ? [T] : v === 1 ? [T, D1] : [T, D1, D2];
    const base = { x: g.x, y: g.y, size: g.size, colW: g.colW, dy: g.dy, labels: g.labels };
    if (v === 0) {
      add(diffTable(rows, { ...base, delay: (r, i) => k.d(0.1 + i * 0.12) }));
      return;
    }
    if (v === 1) {
      add(diffTable(rows, { ...base, links: { 1: true }, delay: (r, i) => (r === 1 ? k.d(0.3 + i * STEP) : null) }));
      // The first one worked out.
      add(mathText(P ? W / 2 - 30 : W / 2 - 20, P ? 250 : 410, '{term:4} - {term:3} = {d1:1}', { size: P ? 36 : 46, ...k.fade(0.3) }));
      return;
    }
    add(diffTable(rows, { ...base, links: { 2: true }, dimRows: [0], ring: [2], narr: (r) => ['terms', 'diffs-1', 'diffs-2'][r], delay: (r, i) => (r === 2 ? k.d(0.3 + i * STEP) : null) }));
  }
}
