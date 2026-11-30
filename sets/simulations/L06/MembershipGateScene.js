/**
 * MembershipGateScene - L06 s03. The six letters of BANANA queue at a gate that asks one question: is this letter
 * already in the set? B, A, N go in; the repeats are turned away and the count stops at 3.
 *   beat 0  nothing has moved; the learner presses the gate
 *   beat 1  three letters through
 *   beat 2  all six; chips A in the set, E not in the set
 *   beat 3  the three orders of {1, 2, 3} are one set
 * State comes from the beat: presses 0, 3, 6, 6. Base chain: withBeats(DomSimulation).
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { SIM_LOOK_DOM_CSS, burst } from 'simulations/base/kit/SimLookDom.js';
import { tapLight, TAP_LIGHT_CSS } from 'simulations/base/kit/TapLight.js';
import { SAY_CSS } from '../L04/LitRegions.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const LETTERS = ['B', 'A', 'N', 'A', 'N', 'A'];
const JOINS = [true, true, true, false, false, false];
const ORDERS = ['{1, 2, 3}', '{3, 2, 1}', '{1, 3, 2}'];
const IN = '\u2208', NOT = '\u2209';
const CHIPS = [
  { id: 'in', label: `A ${IN} {B, A, N}`, say: 'A belongs to the set', targets: ['in'] },
  { id: 'out', label: `E ${NOT} {B, A, N}`, say: 'E does not belong to the set', targets: ['out'] },
];
const HEAD = ['Press the gate', 'Three letters in', 'Repeats add nothing', 'Order does not matter'];

const CSS = SIM_LOOK_DOM_CSS + SAY_CSS + `
.mg { display: flex; flex-direction: column; gap: var(--sim-space-2); }
.mg-head { text-align: center; }
.mg-q, .mg-tiles { display: flex; justify-content: center; align-items: center; flex-wrap: wrap; gap: var(--sim-space-2); min-height: 52px; }
.mg-t { display: inline-flex; align-items: center; justify-content: center; width: 46px; height: 46px; font: 600 26px/1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label);
  background: var(--sim-bg-surface); border: 3px solid var(--sim-stroke); border-radius: var(--sim-radius-md); box-shadow: 0 3px 0 var(--sim-stroke); }
.mg-t[data-new="1"] { animation: mg-in .42s cubic-bezier(.2, 1.5, .4, 1) both; }
.mg-t[data-gone="1"] { opacity: 0.22; box-shadow: none; }
.mg-t[data-next="1"] { border-color: var(--sim-accent); }
.mg-t[data-lit="1"] { border-color: var(--sim-good); background: color-mix(in oklab, var(--sim-good) 24%, var(--sim-bg-surface)); border-width: 4px; }
.mg-t[data-bad="1"] { border-style: dashed; border-color: var(--sim-error); }
.mg-t--sm { width: 38px; height: 38px; font-size: 20px; }
@keyframes mg-in { from { transform: translateY(-14px) scale(.5); opacity: 0; } }
.mg-gate { display: flex; align-items: center; justify-content: center; gap: var(--sim-space-3); width: 100%; min-height: 96px; padding: var(--sim-space-3); cursor: pointer; font: 600 var(--sim-text-xl)/1.2 var(--sim-font-display, var(--sim-font));
  color: var(--sim-label); background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-surface)); border: 4px solid var(--sim-accent); border-bottom-width: 9px; border-radius: 26px 26px var(--sim-radius-md) var(--sim-radius-md); }
.mg-gate:active { transform: translateY(3px); border-bottom-width: 6px; }
.mg-gate:disabled { cursor: default; opacity: 0.75; }
.mg-gate:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.mg-set { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-1); padding: var(--sim-space-3); background: var(--sim-bg-surface); border: 3px solid var(--sim-stroke); border-radius: var(--sim-radius-lg); box-shadow: 0 4px 0 var(--sim-stroke); }
.mg-brace { font: 600 34px/1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.mg-count { font: 600 var(--sim-text-lg)/1.2 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.mg-away { display: flex; align-items: center; justify-content: center; gap: var(--sim-space-2); min-height: 40px; font: 700 var(--sim-text-sm)/1.2 var(--sim-font); color: var(--sim-label); }
.mg-orders { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: var(--sim-space-2); padding: var(--sim-space-3); }
.mg-o { font: 600 var(--sim-text-xl)/1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); padding: var(--sim-space-2) var(--sim-space-3); background: var(--sim-bg-surface); border: 3px solid var(--sim-stroke); border-radius: var(--sim-radius-md); box-shadow: 0 3px 0 var(--sim-stroke); animation: mg-in .42s cubic-bezier(.2, 1.5, .4, 1) both; animation-delay: calc(var(--i) * .12s); }
.mg-eq { font: 600 var(--sim-text-xl)/1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
@media (prefers-reduced-motion: reduce) { .mg-t, .mg-o { animation: none !important; } }
`;

export class MembershipGateScene extends withBeats(DomSimulation) {
  static WIDTH = 640;
  static HEIGHT = 500;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 540;
  static FIT = true;
  static CONTROLS = [];
  static BEAT_STEP_MAP = [0, 1, 2, 3].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'The six letters of BANANA queue at a gate that asks whether each letter is already in the set. B, A and N go in; the repeats are turned away, so the set has 3 elements.';

  tl = tapLight({ label: 'Membership', chips: CHIPS, onChange: () => this.draw() });

  async setup() {
    await super.setup();
    this.render({ css: PHONE_TARGETS + CSS + TAP_LIGHT_CSS, rootClass: 'sl-backdrop' });
    const box = document.createElement('div');
    box.className = 'mg';
    this.root.appendChild(box);
    const mk = (cls, tag = 'div') => { const e = document.createElement(tag); e.className = cls; box.appendChild(e); return e; };
    this._els = { head: mk('mg-head'), q: mk('mg-q'), gate: mk('mg-gate', 'button'), set: mk('mg-set'), away: mk('mg-away'), orders: mk('mg-orders'), line: mk('say-line'), tl: mk('say-tl') };
    this._els.gate.type = 'button';
    this._els.gate.textContent = 'Is this letter already in the set?';
    this._els.gate.addEventListener('click', () => this.press());
    this.tl.mount(this._els.tl, this);
    this.onStep(this.stepIndex ?? 0);
  }

  destroy() { this.tl.destroy(); super.destroy(); }

  onStep(step) {
    if (!this._els) return;
    const s = Math.max(0, Math.min(3, step));
    this._n = [0, 3, 6, 6][s];
    this._say = '';
    this.tl.set({ chips: CHIPS, lit: null });
    this.draw();
    this.refit?.();
  }

  press() {
    if (this._n >= LETTERS.length) return;
    const i = this._n++, l = LETTERS[i];
    this._say = JOINS[i] ? `${l} is new: it goes in` : `${l} is already in: turned away`;
    this.draw(i);
    if (this._n === LETTERS.length && (this.stepIndex ?? 0) === 0 && !this._found) { this._found = true; burst(this._els.set, 0); }
  }

  draw(fresh = -1) {
    const E = this._els, step = this.stepIndex ?? 0, n = this._n ?? 0, lock = this.tl.chip()?.id;
    E.head.innerHTML = `<span class="sim-tag">${HEAD[step]}</span>`;
    E.q.innerHTML = LETTERS.map((l, i) => `<span class="mg-t" data-gone="${i < n ? 1 : ''}" data-next="${i === n ? 1 : ''}">${l}</span>`).join('');
    const orders = step === 3;
    E.q.hidden = orders; E.gate.hidden = orders || step === 2; E.orders.hidden = !orders;
    E.gate.disabled = n >= LETTERS.length;
    E.tl.hidden = step !== 2;
    const inSet = LETTERS.map((l, i) => (i < n && JOINS[i] ? [l, i] : null)).filter(Boolean);
    const tiles = inSet.map(([l, i]) => `<span class="mg-t" data-new="${i === fresh ? 1 : ''}" data-lit="${lock === 'in' && l === 'A' ? 1 : ''}">${l}</span>`).join('');
    const bad = lock === 'out' ? '<span class="mg-t" data-bad="1">E</span>' : '';
    E.set.innerHTML = `<div class="mg-tiles"><span class="mg-brace">{</span>${tiles}<span class="mg-brace">}</span>${bad}</div><div class="mg-count">${inSet.length} element${inSet.length === 1 ? '' : 's'}</div>`;
    const away = LETTERS.map((l, i) => (i < n && !JOINS[i] ? `<span class="mg-t mg-t--sm" data-new="${i === fresh ? 1 : ''}">${l}</span>` : '')).join('');
    E.away.innerHTML = orders || !away ? '' : `turned away ${away}`;
    E.away.hidden = orders;
    if (orders) E.orders.innerHTML = ORDERS.map((o, i) => `${i ? '<span class="mg-eq">=</span>' : ''}<span class="mg-o" style="--i:${i}">${o}</span>`).join('');
    E.line.textContent = lock === 'in' ? 'A is in the set' : lock === 'out' ? 'E is not one of the letters' : orders ? 'Same elements, same set' : this._say || (n >= 6 ? '6 letters, 3 elements' : step === 0 ? 'press the gate' : 'press for the next letter');
  }

  testState() { return { stage: this.stepIndex, presses: this._n, line: this._els?.line.textContent ?? '' }; }
}
