/**
 * DeMorganScene-union - blk-l03-s05. Rahul's list on the left, (A u B)'; Priya's two shadings on the right.
 * The stripes meet on 3, 4 and 5; Slide together puts her part on his. The slide names the rule.
 *
 * Base chain: extends SvgScene, via ./DeMorganBase.js
 */
import { DeMorganBase } from './DeMorganBase.js';

const U = '\u222a', I = '\u2229', PR = '\u2032';
const MAP = [0, 1, 2, 3].map((i) => [{ idx: i, dwellMs: null }]);
const L = `(A ${U} B)${PR}`, R = `A${PR} ${I} B${PR}`;

export class DeMorganSceneUnion extends DeMorganBase {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Two Venn diagrams of the numbers 1 to 9. The left shades everything outside rings A and B: 3, 4 and 5. '
    + 'The right lays stripes over A prime and over B prime, keeps where they meet, and slides onto the left: the two shaded parts match.';

  configure() {
    return {
      chips: { 1: [2, 7], 3: [1], 2: [6, 8, 9], 0: [3, 4, 5] }, chipR: 16, gap: 6,
      result: "(A|B)'",
      law: { left: L, right: R, list: () => '{3, 4, 5}' },
      tap: [
        { id: 'l', label: L, say: 'A union B, prime', targets: ['left'], tone: 3 },
        { id: 'ap', label: `A${PR}`, say: 'A prime', targets: ['ap'], tone: 1 },
        { id: 'bp', label: `B${PR}`, say: 'B prime', targets: ['bp'], tone: 4 },
        { id: 'r', label: R, say: 'A prime intersection B prime', targets: ['right'], tone: 3 },
      ],
      beats: [
        { title: 'Rahul: outside both rings', left: 'result', right: 'none', capL: () => `${L} = {3, 4, 5}`, capR: () => 'Priya: next' },
        { title: 'Priya: two shadings', left: 'result', right: 'stripes', capL: () => `${L} = {3, 4, 5}`, capR: () => `A${PR}, then B${PR}` },
        { title: 'Where both meet', left: 'result', right: 'result', hero: true, slide: 'button', capL: () => `${L} = {3, 4, 5}`, capR: () => `${R} = {3, 4, 5}` },
        { title: 'They match', left: 'result', right: 'result', slide: 'done', capL: () => `${L} = {3, 4, 5}` },
      ],
    };
  }
}
