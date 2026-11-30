/**
 * DeMorganScene-intersection - blk-l03-s06. The second form of the law on twelve numbers. Left: the overlap,
 * then everything outside it. Right: the stripes of A' and B', all of both kept. Slide together.
 *
 * Base chain: extends SvgScene, via ./DeMorganBase.js
 */
import { DeMorganBase } from './DeMorganBase.js';

const U = '\u222a', I = '\u2229', PR = '\u2032';
const MAP = [0, 1, 2, 3].map((i) => [{ idx: i, dwellMs: null }]);
const L = `(A ${I} B)${PR}`, R = `A${PR} ${U} B${PR}`;

export class DeMorganSceneIntersection extends DeMorganBase {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Two Venn diagrams of twelve numbers. The left shades everything outside the overlap of rings A and B: ten numbers. '
    + 'The right lays stripes over A prime and B prime, keeps all of both, and slides onto the left: the two shaded parts match.';

  configure() {
    return {
      chips: { 1: [1, 5, 8], 3: [3, 9], 2: [2, 4, 7, 13], 0: [6, 11, 15] }, chipR: 15, gap: 5,
      result: "(A&B)'", inner: 'A&B',
      law: { left: L, right: R, list: () => 'the same 10 numbers' },
      tap: [
        { id: 'i', label: `A ${I} B`, say: 'A intersection B', targets: ['inner'], tone: 5 },
        { id: 'l', label: L, say: 'A intersection B, prime', targets: ['left'], tone: 3 },
        { id: 'ap', label: `A${PR}`, say: 'A prime', targets: ['ap'], tone: 1 },
        { id: 'bp', label: `B${PR}`, say: 'B prime', targets: ['bp'], tone: 4 },
        { id: 'r', label: R, say: 'A prime union B prime', targets: ['right'], tone: 3 },
      ],
      beats: [
        { title: 'The overlap', left: 'inner', right: 'none', capL: () => `A ${I} B = {3, 9}`, capR: () => 'Right side: next' },
        { title: 'Outside the overlap', left: 'result', right: 'none', capL: () => `${L}: 10 numbers`, capR: () => 'Right side: next' },
        { title: 'Keep both', left: 'result', right: 'result', slide: 'button', capL: () => `${L}: 10 numbers`, capR: () => `${R}: 10 numbers` },
        { title: 'They match', left: 'result', right: 'result', slide: 'done', capL: () => `${L}: 10 numbers` },
      ],
    };
  }
}
