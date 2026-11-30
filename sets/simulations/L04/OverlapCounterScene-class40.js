/**
 * OverlapCounterScene-class40 - L04 s04, Example 20 worked from the outside in.
 *   beat 0: 22, 11, 16 given; the table tennis only region reads ?
 *   beat 1: the union lit: 40 - 16 = 24
 *   beat 2: the ? resolves to 2 and that region lights: 24 - 22 = 2
 *   beat 3: all regions read; the first formula gives n(T) = 13
 * Base chain: extends SvgScene, via ./OverlapCounterBase.js
 */
import { OverlapCounterBase, tagLabelChip, tagRingLine } from './OverlapCounterBase.js';

const UNI = '\u222a', MIN = '\u2212';
const CHIPS = [
  { id: 'n', label: 'neither', say: 'plays neither game', targets: ["(A|B)'"] },
  { id: 'u', label: `n(B ${UNI} T)`, say: 'n of B union T, in a ring', targets: ['A|B'] },
  { id: 'b', label: 'n(B)', say: 'n of B, the badminton ring', targets: ['A'], tone: 1 },
  { id: 't', label: `n(T ${MIN} B)`, say: 'n of T minus B', targets: ['B-A'], tone: 4 },
];
const LIT = [[], ['u'], ['t'], []];
const HEAD = ['A class of 40', 'Inside the rings', 'Table tennis only', 'All four regions'];
const LINE = ['n(T \u2212 B) = ?', `40 ${MIN} 16 = 24`, `24 ${MIN} 22 = 2`, `24 = 22 + n(T) ${MIN} 11, so n(T) = 13`];
const REGION = { 'a-only': 'A-B', 'b-only': 'B-A', both: 'A&B', outside: "(A|B)'" };

export class OverlapCounterSceneClass40 extends OverlapCounterBase {
  static ARIA_LABEL = 'A class of 40: badminton 22, both games 11, neither game 16. Chips light the regions; the rings hold 24, so 2 play table tennis only.';
  static TL_LABEL = 'Parts of the class';
  static HEIGHT = 434;
  static PORTRAIT_HEIGHT = 572;

  constructor(...args) {
    super(...args);
    this.setTotals({ u: 40, a: 22, outside: 16, bDrawn: 13 });
    this.setOverlap(11);
    this.setRegion('b-only', null);
    this.setLook({ aLabel: 'Badminton', bLabel: 'Table tennis', dotR: 7, dotGap: 3, tags: ['a-only', 'both', 'b-only', 'outside'] });
  }

  applyBeat(step) {
    if (step <= 1) this.setRegion('b-only', null); else this.setRegion('b-only', undefined);
    this.beatLit = [];
    this.tl.set({ chips: CHIPS, lit: LIT[step] });
    this.setLine(LINE[step]);
  }

  onChipChange() {
    if (!this.tl.any()) this.beatLit = [];
    this.repaint();
  }

  headText() { return HEAD[this.stepIndex ?? 0]; }

  paint(st) {
    const out = super.paint(st);
    out.svg = tagRingLine(out.svg, this.spec(st), 1, 'ring-b');
    out.over = tagLabelChip(out.over, 'Table tennis', 'ring-b');
    return out;
  }

  /** Until the region is known it holds no discs: the question mark is the whole point. */
  crowdFor(name, C) {
    const v = this.regionValue(name, C);
    return typeof v === 'number' ? v : 0;
  }

  pointerDown(p) {
    const n = this.tapRegion(p);
    if (!n) return false;
    this.beatLit = [REGION[n]];
    this.repaint();
    return false;
  }

  testState() { return { stage: this.stepIndex, counts: this.regionCounts(), lit: this.tl.lit() }; }
}
