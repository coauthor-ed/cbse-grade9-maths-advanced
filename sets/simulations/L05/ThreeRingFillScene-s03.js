/**
 * ThreeRingFillScene-s03 - L05 s03. The certificates, filled from the middle out; the figure follows the text.
 *   beat 0  ring totals only, 70 against 56: 14 extra names
 *   beat 1  the middle holds 4; four students arrive, each takes three names: 4 x 3 = 12 names for 4 students
 *   beat 2  three pair dials and named cases; the pair regions must add to 6, however they split
 *   beat 3  the formula, three chips: each shows how often the sum so far counts each region
 * Base chain: extends SvgScene, via ./ThreeRingFillBase.js
 */
import { flowChoiceHtml, bindFlow } from 'simulations/base/kit/SimFlowDom.js';
import { ThreeRingFillBase, TIMES, PAIRS, SINGLES } from './ThreeRingFillBase.js';
import { RING_INK, setChoice } from '../L04/LitRegions.js';

const UNI = '\u222a', INT = '\u2229', MIN = '\u2212', X = '\u00d7';
const RINGS = [{ id: 'A', label: 'A origami' }, { id: 'B', label: 'B music' }, { id: 'C', label: 'C fine arts' }];
const COUNT = { a: 17, b: 28, c: 25, mid: 4, base: 56 };
const INSIDE = ['1', '2', '4', '3', '5', '6', '7'];
const CHIPS = [
  { id: 'sum', label: 'n(A) + n(B) + n(C)', say: 'the three ring counts', targets: INSIDE },
  { id: 'bracket', label: `${MIN} [pairs]`, say: 'minus the bracket of pair counts', targets: ['3', '5', '6', '7'] },
  { id: 'triple', label: `+ n(A ${INT} B ${INT} C)`, say: 'plus n of A intersection B intersection C', targets: ['7'] },
];
const CASES = [
  { value: '0,0,0', label: 'no pairs' }, { value: '5,5,4', label: '14 in pairs' },
  { value: '2,2,2', label: '2, 2, 2' }, { value: '1,2,3', label: '1, 2, 3' },
];
const HEAD = ['56 students, 70 names', '4 students, 12 names', 'Set the pair regions', 'The fill, written down'];
const DIALS = [['ab', 'A and B'], ['bc', 'B and C'], ['ac', 'A and C']];
const CSS = `
.tr-students { display: flex; justify-content: center; gap: var(--sim-space-2); width: 100%; }
.tr-st { position: relative; flex: 1 1 0; min-width: 0; max-width: 112px; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 6px 2px 8px; background: var(--sim-bg-surface);
  border: 2px solid var(--sim-stroke); border-radius: var(--sim-radius-md); box-shadow: 0 3px 0 var(--sim-stroke); animation: tr-up .4s cubic-bezier(.2, 1.5, .4, 1) both; animation-delay: calc(var(--i) * .14s); }
.tr-st svg { width: 26px; height: 26px; display: block; color: var(--sim-label); }
.tr-marks { display: flex; gap: 2px; }
.tr-marks i { font: 700 var(--sim-text-sm)/1 var(--sim-font); font-style: normal; width: 20px; height: 20px; line-height: 20px; text-align: center; border-radius: 6px; color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  animation: tr-up .3s cubic-bezier(.2, 1.5, .4, 1) both; animation-delay: calc(var(--i) * .14s + .3s + var(--j) * .12s); }
@keyframes tr-up { from { transform: translateY(10px) scale(.6); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .tr-st, .tr-marks i { animation: none; } }
.tr-dials { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--sim-space-2); width: 100%; }
.tr-dial { display: grid; grid-template-columns: 44px minmax(0, 1fr) 44px; align-items: center; text-align: center; gap: 0; }
.tr-dial span { grid-column: 1 / -1; font: 700 var(--sim-text-sm)/1.2 var(--sim-font); color: var(--sim-label); }
.tr-dial b { font-family: var(--sim-font-display, var(--sim-font)); font-size: var(--sim-text-xl); font-weight: 600; color: var(--sim-label); }
.tr-dial button { min-height: 44px; font: 800 var(--sim-text-lg)/1 var(--sim-font); color: var(--sim-label); background: var(--sim-bg-surface); border: 2px solid var(--sim-stroke); border-radius: var(--sim-radius-md); box-shadow: 0 3px 0 var(--sim-stroke); cursor: pointer; }
.tr-dial button:active { transform: translateY(3px); box-shadow: none; }
.tr-dial button:disabled { opacity: 0.4; cursor: default; }
.svs.say-side:not(.sim-dom-root--portrait) .tr-dials { grid-template-columns: minmax(0, 1fr); gap: var(--sim-space-1); }
.svs.say-side:not(.sim-dom-root--portrait) .tr-dial { grid-template-columns: minmax(0, 1fr) 44px 34px 44px; }
.svs.say-side:not(.sim-dom-root--portrait) .tr-dial span { grid-column: 1; text-align: left; }
.svs.say-side:not(.sim-dom-root--portrait) .tr-students { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
`;
const BUST = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="6" r="4.4" fill="currentColor"/><path d="M1.8 20 A8.2 8.2 0 0 1 18.2 20 Z" fill="currentColor"/></svg>';

export class ThreeRingFillSceneS03 extends ThreeRingFillBase {
  static RINGS = RINGS;
  static COUNT = COUNT;
  static HEIGHT = 446;
  static PORTRAIT_HEIGHT = 640;
  static ARIA_LABEL = 'Three certificate rings in a box of 56 students: origami 17, music 28, fine arts 25. Four students are in the middle, each counted three times. Three dials set the pair regions, and the eight regions hold 56 only when the pairs add to 6.';

  moreCss() { return CSS; }
  stageHeight(st) { return st.portrait ? 326 : 352; }

  mountControls(host) {
    host.innerHTML = '<div class="tr-students" hidden></div><div class="tr-dials" hidden>'
      + DIALS.map(([id, label]) => `<div class="tr-dial"><span>${label}</span><button type="button" data-d="${id}" data-s="-1" aria-label="${label} less">${MIN}</button><b data-v="${id}">0</b><button type="button" data-d="${id}" data-s="1" aria-label="${label} more">+</button></div>`).join('')
      + '</div>' + flowChoiceHtml({ action: 'case', label: 'Named cases', options: CASES, value: '' }).replace('sflow-choice"', 'sflow-choice sflow-choice--2"');
    this._students = host.querySelector('.tr-students');
    this._dials = host.querySelector('.tr-dials');
    this._choice = host.querySelector('.sflow-choice');
    if (!this._students || !this._dials || !this._choice) this._students = this._dials = this._choice = null;
    host.addEventListener('click', (e) => {
      const b = e.target.closest?.('[data-d]');
      if (b) this.nudge(b.dataset.d, Number(b.dataset.s));
    });
    bindFlow(this.root, { action: (a, v) => {
      if (a !== 'case') return;
      const [ab, bc, ac] = v.split(',').map(Number);
      this._dial = { ab, bc, ac };
      this.dialled();
    } });
  }

  nudge(id, s) {
    const d = { ...this._dial, [id]: this._dial[id] + s };
    const C = COUNT;
    const ok = d[id] >= 0 && C.a - d.ab - d.ac - C.mid >= 0 && C.b - d.ab - d.bc - C.mid >= 0 && C.c - d.ac - d.bc - C.mid >= 0;
    if (!ok) return;
    this._dial = d;
    this.dialled();
  }

  dialled() {
    const v = this.values();
    this.repaint();
    if (this.stepIndex === 2 && v.pairs === 6 && !this._found) { this._found = true; const a = this.spec(this.sv).region(7).anchor; this.celebrate(a.x, a.y); }
  }

  beat(step) {
    this._dial = step === 3 ? { ab: 2, bc: 2, ac: 2 } : { ab: 0, bc: 0, ac: 0 };
    if (this._ctl) this._ctl.hidden = step === 0 || step === 3;
    if (!this._students) return;
    this._students.hidden = step !== 1;
    this._dials.hidden = step !== 2;
    this._choice.hidden = step !== 2;
    if (step === 1) {
      this._students.innerHTML = [0, 1, 2, 3].map((i) => `<div class="tr-st" style="--i:${i}">${BUST}<div class="tr-marks">${['A', 'B', 'C'].map((l, j) => `<i style="--j:${j};background:${RING_INK[j + 1]};color:var(--sim-bg-surface)">${l}</i>`).join('')}</div></div>`).join('');
    }
  }

  chipsAt(step) { return step === 3 ? CHIPS : null; }
  lit(step) { return step === 1 ? [7] : step === 2 ? PAIRS : []; }
  headText(step) { return HEAD[step]; }

  shown(step) {
    if (step === 0) return [];
    if (step === 1) return [7];
    return [1, 2, 4, 3, 5, 6, 7, 0];
  }

  pills(step, v) {
    const c = this.tl.chip();
    if (step === 2 && v[0] < 0) { const { [0]: _, ...rest } = super.pills(step, v); return rest; }
    if (c) {
      const t = TIMES[c.id], out = {};
      for (const m of SINGLES) out[m] = `${t[1]}x`;
      for (const m of PAIRS) out[m] = `${t[2]}x`;
      out[7] = `${t[3]}x`;
      return out;
    }
    return super.pills(step, v);
  }

  line(step, v) {
    const c = this.tl.chip();
    if (step === 0) return `17 + 28 + 25 = 70<small>70 ${MIN} 56 = 14 extra names</small>`;
    if (step === 1) return `4 ${X} 3 = 12 names<small>2 extra each: 4 ${X} 2 = 8 of the 14</small>`;
    if (step === 2) {
      const bad = v.inside !== 56;
      if (this._line) { if (bad) this._line.dataset.tone = 'bad'; else this._line.dataset.tone = 'good'; }
      return `${v.inside} placed, 56 needed<small>pair regions add to ${v.pairs}</small>`;
    }
    if (this._line) delete this._line.dataset.tone;
    if (c?.id === 'sum') return '70<small>singles once, pairs twice, the middle 3 times</small>';
    if (c?.id === 'bracket') return `70 ${MIN} 18 = 52<small>the middle is now counted 0 times</small>`;
    if (c?.id === 'triple') return `52 + 4 = 56<small>every region counted once</small>`;
    return `70 ${MIN} 18 + 4 = 56<small>bracket: 6 + 3 ${X} 4 = 18</small>`;
  }

  afterPaint(step) {
    if (step !== 2 || !this._dials) return;
    for (const [id] of DIALS) { const e = this._dials.querySelector(`[data-v="${id}"]`); if (e) e.textContent = String(this._dial[id]); }
    setChoice(this.root, 'case', `${this._dial.ab},${this._dial.bc},${this._dial.ac}`);
  }

  paint(st) {
    if (this._ctl) this._ctl.dataset.portrait = st.portrait ? '1' : '';
    return super.paint(st);
  }

  testState() { const v = this.values(); return { stage: this.stepIndex, inside: v.inside, pairs: v.pairs, singles: v.singles, lit: this.tl.lit() }; }
}
