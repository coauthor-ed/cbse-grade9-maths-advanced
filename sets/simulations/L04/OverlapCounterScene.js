/**
 * OverlapCounterScene - L04 s02. The picture that cannot be true, the slider with named cases, and the
 * formula in region colours.
 *   beat 0: y = 46, all 46 inside the 92; 28 grey people teach nothing; line 46 + 46 = 92 placed
 *   beat 1: slider and three named cases: 46 inside (92 placed), y = 0 (138), y = 18 (120)
 *   beat 2: y = 18, both single regions lit, 74 + 28 = 102; the slider stays
 *   beat 3: figure-performed step: the 18 people the two sheets counted twice lose their second disc,
 *           92 + 46 = 138 becomes 92 + 46 - 18 = 120. Formula chips light each term.
 * Base chain: extends SvgScene, via ./OverlapCounterBase.js
 */
import { ease, dur } from 'simulations/base/kit/SimAnim.js';
import { flowChoiceHtml, bindFlow } from 'simulations/base/kit/SimFlowDom.js';
import { OverlapCounterBase } from './OverlapCounterBase.js';
import { lineHtml, setChoice } from './LitRegions.js';

const MAX_Y = 46, FIT = 18, NA = 92, NB = 46, DOUBLE = 1.5;
const UNI = '\u222a', INT = '\u2229', MIN = '\u2212';
const seg = (t, a, len) => Math.max(0, Math.min(1, (t - a) / len));
const CASES = [{ value: '46', label: '46 inside' }, { value: '0', label: 'y = 0' }, { value: '18', label: 'y = 18' }];
const FORMULA = [
  { id: 'u', label: `n(L ${UNI} M)`, say: 'n of L union M, everyone in a ring', targets: ['A|B'] },
  { id: 'l', label: '= n(L)', say: 'n of L, the language ring', targets: ['A'], tone: 1 },
  { id: 'm', label: '+ n(M)', say: 'n of M, the maths ring', targets: ['B'], tone: 4 },
  { id: 'o', label: `${MIN} n(L ${INT} M)`, say: 'minus n of L intersection M, the overlap', targets: ['A&B'] },
];
const HEAD = ['46 inside the 92?', 'Find the overlap', '18 teach both', 'The formula'];

export class OverlapCounterScene extends OverlapCounterBase {
  static ARIA_LABEL = 'A box of 120 volunteers with two rings, 92 teaching a language and 46 teaching maths. A slider sets the overlap y; the three regions and their total follow, and only y = 18 places all 120.';
  static TL_LABEL = 'Terms of the formula';
  static HEIGHT = 434;
  static PORTRAIT_HEIGHT = 600;

  constructor(...args) {
    super(...args);
    this.setTotals({ u: 120, a: NA, b: NB });
    this.setOverlap(MAX_Y);
    this.setLook({ aLabel: 'Teach a language', bLabel: 'Teach maths', dotR: 6, dotGap: 2, tags: ['a-only', 'both', 'b-only'] });
  }

  mountControls(host) {
    host.innerHTML = `<label class="say-slider" data-narr="slider"><span>overlap y</span><input type="range" min="0" max="${MAX_Y}" step="1" value="${MAX_Y}" aria-label="overlap y, the number who teach both"><output>y = ${MAX_Y}</output></label>`
      + flowChoiceHtml({ action: 'case', label: 'Named cases', options: CASES, value: '' });
    this._range = host.querySelector('input');
    this._out = host.querySelector('output');
    this._range?.addEventListener('input', () => this.moveTo(Number(this._range.value), 'slider'));
    bindFlow(this.root, { action: (a, v) => { if (a === 'case') this.moveTo(Number(v), 'case'); } });
  }

  applyBeat(step) {
    if (step === 0) this.setOverlap(MAX_Y);
    if (step === 1) this.setOverlap(MAX_Y);
    if (step >= 2) this.setOverlap(FIT);
    this.beatLit = step === 2 ? ['A-B', 'B-A'] : [];
    this.tl.set({ chips: FORMULA, lit: null });
    if (this._ctl) this._ctl.hidden = step === 3 || step === 0;
    if (this._tlBox) this._tlBox.hidden = step !== 3;
    this.syncControls();
    if (step === 3 && dur(DOUBLE) > 0) this.startDouble(); else this._doubling = false;
  }

  startDouble() {
    this._doubling = true;
    this.play(DOUBLE);
    this.after?.(DOUBLE + 0.1, () => { if (this._doubling) { this._doubling = false; this.live?.clear(); this.repaint(); } });
  }

  syncControls() {
    const y = this.overlapY();
    if (this._range && this._out) { this._range.value = String(y); this._out.textContent = `y = ${y}`; }
    if (this._ctl) setChoice(this.root, 'case', y === MAX_Y ? '46' : y === 0 ? '0' : y === FIT ? '18' : '');
  }

  moveTo(y, how) {
    this.setOverlap(Math.max(0, Math.min(MAX_Y, y)));
    this.syncControls();
    this.repaint();
    // The find: the learner reached the one overlap that places everybody.
    if (y === FIT && this.stepIndex === 1 && !this._found) { this._found = true; const a = this.spec(this.sv).region(3)?.anchor; this.celebrate(a?.x, a?.y); }
  }

  onChipChange() {
    if (this.stepIndex === 3 && this.tl.has('A&B') && dur(DOUBLE) > 0) { this.clockReset?.(); this.startDouble(); }
    this.repaint();
  }

  headText() { return HEAD[this.stepIndex ?? 0]; }

  crowdFor(name, C) {
    if (name === 'outside') return Math.max(0, C.outside ?? 0);
    return super.crowdFor(name, C);
  }

  paint(st) {
    const out = super.paint(st);
    const step = this.stepIndex ?? 0, C = this.regionCounts(), y = this.overlapY();
    const sum = C['a-only'] + C.both + C['b-only'];
    const terms = `${C['a-only']} + ${C.both} + ${C['b-only']}`;
    if (step === 3) this.setLine(this._doubling ? `${NA} + ${NB} = ${NA + NB}` : lineHtml([{ t: String(NA), ring: 1 }, ' + ', { t: String(NB), ring: 2 }, ` ${MIN} ${y} = 120`]));
    else if (step === 2 && y === FIT) this.setLine(`${terms} = 120<small>exactly one: 74 + 28 = 102</small>`, 'good');
    else if (sum === 120) this.setLine(`${terms} = 120 placed`, 'good');
    else if (sum < 120) this.setLine(`${terms} = ${sum}<small>${120 - sum} volunteers teach nothing?</small>`, 'bad');
    else this.setLine(`${terms} = ${sum}<small>${sum - 120} too many for the 120</small>`, 'bad');
    return out;
  }

  /** The second disc of each of the 18 lifts off and leaves: each of them is one person. */
  animate(st, t) {
    if (!this._doubling) return;
    const V = this.spec(st), pts = this.crowd(V, 3, FIT), r = pts[0]?.r ?? 4;
    const end = { x: st.W - 44, y: st.H - 44 };
    pts.forEach((p, i) => {
      const u = ease.smooth(seg(t, 0.45 + i * 0.022, 0.6));
      const e = this.live.shape(`dbl${i}`, 'circle');
      this.live.attrs(e, { cx: (p.x + 3 + (end.x - p.x) * u).toFixed(1), cy: (p.y - 3 + (end.y - p.y) * u).toFixed(1), r: r.toFixed(1), opacity: (1 - seg(t, 1.2, 0.3)).toFixed(2) });
      this.live.css(e, { fill: 'var(--sim-series-4)' });
    });
    if (t >= DOUBLE - 0.02) { this._doubling = false; this.live.clear(); this.repaint(); }
  }

  pointerDown(p) {
    if ((this.stepIndex ?? 0) >= 2) return false;
    const n = this.tapRegion(p);
    if (!n) return false;
    const e = { 'a-only': 'A-B', both: 'A&B', 'b-only': 'B-A', outside: "(A|B)'" }[n];
    this.beatLit = this.beatLit[0] === e ? [] : [e];
    this.repaint();
    return false;
  }

  testState() { return { stage: this.stepIndex, y: this.overlapY(), counts: this.regionCounts(), lit: this.tl.lit() }; }
}
