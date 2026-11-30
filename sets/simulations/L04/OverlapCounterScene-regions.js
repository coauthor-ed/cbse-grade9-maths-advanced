/**
 * OverlapCounterScene-regions - L04 s03: the same rings at y = 18, the book's four formulas as chips.
 *   beat 0: lens 18, all chips free
 *   beat 1: n(L - M) lit, 92 - 18 = 74
 *   beat 2: the outside lit, 120 - 120 = 0; the desk switch adds 10 to the box and 10 to the outside
 *   beat 3: both single regions lit, 92 + 46 - 2 x 18 = 102
 * Tap a region goes the other way: figure to symbol. Base chain: extends SvgScene, via ./OverlapCounterBase.js
 */
import { flowChoiceHtml, bindFlow } from 'simulations/base/kit/SimFlowDom.js';
import { tagLabelChip, OverlapCounterBase } from './OverlapCounterBase.js';
import { setChoice } from './LitRegions.js';

const UNI = '\u222a', INT = '\u2229', MIN = '\u2212', P = '\u2032', X = '\u00d7';
const CHIPS = [
  { id: 'u', label: `n(L ${UNI} M)`, say: 'n of L union M', targets: ['A|B'] },
  { id: 'l', label: `n(L ${MIN} M)`, say: 'n of L minus M', targets: ['A-B'], tone: 1 },
  { id: 'n', label: `n(L${P} ${INT} M${P})`, say: 'n of L complement intersection M complement', targets: ["(A|B)'"] },
  { id: 'e', label: 'exactly one', say: 'exactly one ring', targets: ['(A-B)|(B-A)'] },
];
const LIT = [[], ['l'], ['n'], ['e']];
const HEAD = ['The overlap is 18', 'Only in the language ring', 'Outside both rings', 'In exactly one ring'];
const REGION = { 'a-only': 'A-B', 'b-only': 'B-A', both: 'A&B', outside: "(A|B)'" };

export class OverlapCounterSceneRegions extends OverlapCounterBase {
  static ARIA_LABEL = 'Two rings for 120 volunteers: 92 teach a language, 46 teach maths, 18 teach both. Four formula chips light what each one counts, and a switch adds ten people who taught nothing.';
  static HEIGHT = 510;
  static PORTRAIT_HEIGHT = 560;

  constructor(...args) {
    super(...args);
    this._desk = false;
    this.setTotals({ u: 120, a: 92, b: 46 });
    this.setOverlap(18);
    this.setLook({ aLabel: 'Teach a language', bLabel: 'Teach maths', dotR: 5.5, dotGap: 2, tags: ['a-only', 'both', 'b-only', 'outside'] });
  }

  stageHeight(st) { return st.portrait ? 290 : 300; }

  mountControls(host) {
    host.innerHTML = flowChoiceHtml({ action: 'desk', label: '10 at the registration desk', value: 'off',
      options: [{ value: 'off', label: 'No desk' }, { value: 'on', label: '10 at the desk' }] });
    host.querySelector('.sflow-choice')?.setAttribute('data-narr', 'switch');
    bindFlow(this.root, { action: (a, v) => {
      if (a !== 'desk') return;
      this._desk = v === 'on';
      this.setBoxGrow(this._desk);
      setChoice(this.root, 'desk', v);
      this.repaint();
    } });
  }

  applyBeat(step) {
    this._tap = null;
    this._desk = false;
    this.setBoxGrow(false);
    this.tl.set({ chips: CHIPS, lit: LIT[step] });
    this.beatLit = [];
    if (this._ctl) { this._ctl.dataset.off = step === 2 ? '' : '1'; setChoice(this.root, 'desk', 'off'); }
  }

  onChipChange() { this._tap = null; this.repaint(); }

  headText() { return HEAD[this.stepIndex ?? 0]; }

  paint(st) {
    const out = super.paint(st), C = this.regionCounts(), lock = this.tl.chip()?.id;
    if (this._tap) {
      const say = { 'a-only': `n(L ${MIN} M) = 92 ${MIN} 18 = 74`, 'b-only': `n(M ${MIN} L) = 46 ${MIN} 18 = 28`, both: `n(L ${INT} M) = 18`, outside: `outside: ${C.outside}` }[this._tap];
      this.setLine(say);
    } else if (lock === 'u') this.setLine('92 + 46 ' + MIN + ' 18 = 120');
    else if (lock === 'l') this.setLine(`92 ${MIN} 18 = 74`);
    else if (lock === 'n') this.setLine(`${C.u} ${MIN} 120 = ${C.outside}`);
    else if (lock === 'e') this.setLine(`92 + 46 ${MIN} 2 ${X} 18 = 102`);
    else this.setLine('tap a formula or a region');
    // Focus: the three counts the prose reads off the picture.
    out.over = tagLabelChip(out.over, String(C['a-only']), 'count-l');
    out.over = tagLabelChip(out.over, String(C['b-only']), 'count-m');
    out.over = tagLabelChip(out.over, String(C.outside), 'count-out');
    return out;
  }

  pointerDown(p) {
    const n = this.tapRegion(p);
    if (!n) return false;
    this._tap = n;
    this.beatLit = [REGION[n]];
    this.repaint();
    return false;
  }

  testState() { return { stage: this.stepIndex, desk: this._desk, counts: this.regionCounts(), lit: this.tl.lit(), line: this._s.lineHtml }; }
}
