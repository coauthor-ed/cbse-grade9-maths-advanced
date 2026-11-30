/**
 * FuzzyRingScene-judges - L06 s01. Meera and Arjun place eight classmates in a ring labelled good at maths: Farah and
 * Rohan stand on the line. The label switch swaps in scored above 80 in the unit test: every mark is on paper, both
 * lists hold the same four names, and nobody stands on the line.
 *   beat 0 both lists; beat 1 the two disputed lit; beat 2 the rule, switch in the learner's hands; beat 3 the rule.
 * Base chain: extends SvgScene, via ../L05/FuzzyRingBase.js
 */
import { flowChoiceHtml } from 'simulations/base/kit/SimFlowDom.js';
import { FuzzyRingBase } from '../L05/FuzzyRingBase.js';
import { setChoice } from '../L04/LitRegions.js';

const CLASS = [['Aarav', 92], ['Diya', 78], ['Farah', 95], ['Ishaan', 64], ['Kabir', 83], ['Neel', 71], ['Priya', 85], ['Rohan', 58]];
const ABOVE = CLASS.flatMap(([, m], i) => (m > 80 ? [i] : []));

export class FuzzyRingSceneJudges extends FuzzyRingBase {
  static BEAT_STEP_MAP = [0, 1, 2, 3].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'A ring and eight classmates. With the label good at maths, Meera and Arjun disagree about Farah and Rohan, who stand on the ring line. With the label scored above 80, both lists hold the same four names.';
  static HEIGHT = 444;
  static PORTRAIT_HEIGHT = 570;
  static NAMES = CLASS.map(([n]) => n);
  static JUDGES = ['Meera', 'Arjun'];
  static IN = [[0, 1, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6]];
  static HEADS = ['Good at maths?', 'Two names in doubt', 'Scored above 80', 'Well-defined'];

  moreControls() {
    return flowChoiceHtml({ action: 'label', label: 'Ring label', value: 'fuzzy',
      options: [{ value: 'fuzzy', label: 'good at maths' }, { value: 'rule', label: 'above 80' }] });
  }

  onAction(a, v) {
    if (a === 'label') {
      this._rule = v === 'rule';
      setChoice(this.root, 'label', v);
      this.repaint();
      if (this._rule && this.stepIndex === 2 && !this._found) { this._found = true; this.celebrate(); }
      return;
    }
    super.onAction(a, v);
  }

  beat(step) {
    this._rule = step >= 2;
    if (this._ctl) {
      setChoice(this.root, 'label', this._rule ? 'rule' : 'fuzzy');
      const c = [...(this._ctl.querySelectorAll?.('.sflow-choice') ?? [])][1];
      if (c) c.hidden = step < 2;
    }
  }

  labelNow() { return this._rule ? 'scored above 80 in the unit test' : 'students who are good at maths'; }
  lists() { return this._rule ? [new Set(ABOVE), new Set(ABOVE)] : super.lists(); }
  nameOf(i) { return this._rule ? `${CLASS[i][0]} ${CLASS[i][1]}` : CLASS[i][0]; }
  litDisputed(step) { return step === 1; }

  lineFor(step, P) {
    if (this._rule) return [`both lists: the same ${ABOVE.length} names`, 'good'];
    return super.lineFor(step, P);
  }
}
