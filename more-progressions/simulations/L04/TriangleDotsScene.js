/**
 * TriangleDotsScene - L04 blk-l04-s02 (2 beats). Triangular numbers as dot triangles.
 *   b0 dot triangles of 1, 3, 6, 10, 15 side by side, counts under each; the new bottom row of each triangle (the dots it
 *      adds to the triangle before) in a lighter tint.
 *   b1 the triangles over a staggered table: 1, 3, 6, 10, 15; differences 2, 3, 4, 5 (each between its two terms); second
 *      differences 1, 1, 1 ringed. The new rows turn the first-difference colour: the new row of triangle n has n dots.
 * Machinery: DotGrowBase (L04). Cast: SimDots triangleRows, DiffKit diffTable. ASCII only.
 */
import { DotGrowBase } from './DotGrowBase.js';
import { triangleRows } from 'simulations/base/kit/SimDots.js';

export class TriangleDotsScene extends DotGrowBase {
  static TERMS = [1, 3, 6, 10, 15];
  static D1 = [2, 3, 4, 5];
  static D2 = [1, 1, 1];
  static ARIA_LABEL = 'Dots in triangles: 1, 3, 6, 10 and 15 dots. Each triangle is the one before plus a new bottom row of 2, 3, 4, then 5 dots. In a table, the differences are 2, 3, 4, 5 and the second differences are 1, 1, 1, all equal.';

  parts(n) {
    const all = triangleRows(n, { align: 'center' });
    return n === 1 ? { old: all, add: [] } : { old: all.filter((c) => c.r < n - 1), add: all.filter((c) => c.r === n - 1) };
  }
}
