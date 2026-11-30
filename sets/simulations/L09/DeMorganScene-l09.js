/**
 * DeMorganScene-l09 - blk-l09-s04. The second law on numbers the learner picks: New set swaps the chips.
 * Left: everything outside the overlap. Right: the stripes of A' and B', all of both kept. Slide together.
 *
 * Base chain: extends SvgScene, via ../L03/DeMorganBase.js
 */
import { DeMorganBase } from '../L03/DeMorganBase.js';

const U = '\u222a', I = '\u2229', PR = '\u2032';
const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const L = `(A ${I} B)${PR}`, R = `A${PR} ${U} B${PR}`;
const SETS = [
  { 1: [2, 7], 3: [1], 2: [6, 8, 9], 0: [3, 4, 5] },
  { 1: [1, 2], 3: [3, 4], 2: [5, 6], 0: [7, 8] },
  { 1: [1], 3: [2], 2: [3, 4], 0: [5, 6] },
];
const countOf = (s) => (s[1].length + s[2].length + s[0].length);

export class DeMorganSceneL09 extends DeMorganBase {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Two Venn diagrams with number chips and a New set button. The left shades everything outside the overlap of rings A and B. '
    + 'The right lays stripes over A prime and B prime, keeps all of both, and slides onto the left: the shaded parts match on any set.';

  _setIndex = 0;

  sizeNote() { return `${countOf(SETS[this._setIndex])} numbers`; }

  configure() {
    return {
      chips: () => SETS[this._setIndex], chipKey: () => `set${this._setIndex}`, chipR: 16, gap: 6,
      result: "(A&B)'", inner: 'A&B',
      law: { left: L, right: R, list: () => `the same ${this.sizeNote()}` },
      tap: [
        { id: 'l', label: L, say: 'A intersection B, prime', targets: ['left'], tone: 3 },
        { id: 'ap', label: `A${PR}`, say: 'A prime', targets: ['ap'], tone: 1 },
        { id: 'bp', label: `B${PR}`, say: 'B prime', targets: ['bp'], tone: 4 },
        { id: 'r', label: R, say: 'A prime union B prime', targets: ['right'], tone: 3 },
      ],
      beats: [
        { title: 'The second law', left: 'none', right: 'none', capL: () => L, capR: () => R },
        { title: 'Left side first', left: 'result', right: 'none', capL: () => `${L}: ${this.sizeNote()}`, capR: () => R },
        { title: 'Keep both', left: 'result', right: 'result', slide: 'button', capL: () => `${L}: ${this.sizeNote()}`, capR: () => `${R}: ${this.sizeNote()}` },
      ],
    };
  }

  extraHead() { return '<button type="button" class="dm-go" data-dm="newset">New set</button>'; }

  onAct(id) {
    if (id === 'newset') {
      this._setIndex = (this._setIndex + 1) % SETS.length;
      this._slid = false;
      this._sliding = false;
      this._fresh = null;
      this.repaint();
      return;
    }
    super.onAct(id);
  }

  testState() { return { ...super.testState(), setIndex: this._setIndex }; }
}
