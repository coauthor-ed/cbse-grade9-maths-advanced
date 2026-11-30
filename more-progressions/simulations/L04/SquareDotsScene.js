/**
 * SquareDotsScene - L04 blk-l04-s01 (2 beats). Square numbers as dot squares.
 *   b0 dot squares of 1, 4, 9, 16, 25 side by side, counts under each; the new L-shaped border of each square (the dots it
 *      adds to the square before) in a lighter tint.
 *   b1 the squares over a staggered table: 1, 4, 9, 16, 25; differences 3, 5, 7, 9 (each between its two terms); second
 *      differences 2, 2, 2 ringed. The L borders turn the first-difference colour: border n has 2n - 1 dots = the difference.
 * Machinery: DotGrowBase (L04). Cast: SimDots rect + lLayer, DiffKit diffTable. ASCII only.
 */
import { DotGrowBase } from './DotGrowBase.js';
import { rect, lLayer } from 'simulations/base/kit/SimDots.js';

export class SquareDotsScene extends DotGrowBase {
  static TERMS = [1, 4, 9, 16, 25];
  static D1 = [3, 5, 7, 9];
  static D2 = [2, 2, 2];
  static NARR = { list: 'list' };
  static ARIA_LABEL = 'Dots in squares: 1, 4, 9, 16 and 25 dots. Each square is the one before plus an L-shaped border of 3, 5, 7, then 9 dots. In a table, the differences between neighbouring terms are 3, 5, 7, 9 and the second differences are 2, 2, 2, all equal.';

  parts(n) {
    return n === 1 ? { old: rect(1, 1), add: [] } : { old: rect(n - 1, n - 1), add: lLayer(n) };
  }
}
