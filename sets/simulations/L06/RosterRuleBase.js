/**
 * RosterRuleBase - the shared card of L06's three roster and rule scenes. The hero is a big card that shows a
 * set's writings. Under it, a TapLight row of candidates: a tap runs that candidate through the rule's test, one
 * line, pass or fail. Candidates that fail are in the row on purpose.
 *
 * A mount sets static BEATS: one entry per beat:
 *   { head, cards: [{ name, html, tag }], chips: [{ id, html | label, say, test, pass }], cases, line }
 *   cards  the writings shown; html is trusted scene markup (fracHtml, rootHtml)
 *   chips  candidates; test is the text of the test; pass true or false
 *   line   the line when no chip is lit
 *   cases  optional: [{ value, label }] a list/rule or case switch: the beat's cards(value) gives the cards
 * Base class: DomSimulation via withBeats.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';
import { tapLight, TAP_LIGHT_CSS } from 'simulations/base/kit/TapLight.js';
import { flowChoiceHtml, bindFlow } from 'simulations/base/kit/SimFlowDom.js';
import { esc } from 'simulations/base/SimUi.js';
import { SAY_CSS, setChoice } from '../L04/LitRegions.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const CSS = SIM_LOOK_DOM_CSS + SAY_CSS + `
.rr { display: flex; flex-direction: column; gap: var(--sim-space-2); min-height: 0; }
.rr-head { text-align: center; }
.rr-cards { display: grid; gap: var(--sim-space-3); grid-template-columns: minmax(0, 1fr); }
.rr-card { position: relative; min-height: 132px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--sim-space-2); text-align: center;
  padding: var(--sim-space-4) var(--sim-space-3); background: var(--sim-bg-surface); border: 3px solid var(--sim-stroke); border-radius: var(--sim-radius-lg);
  box-shadow: 0 4px 0 var(--sim-stroke); animation: rr-in .4s cubic-bezier(.2, 1.4, .4, 1) both; animation-delay: calc(var(--i, 0) * .1s); }
.rr-w { font-family: var(--sim-font-display, var(--sim-font)), 'Sim Math', var(--sim-font); font-weight: 600; font-size: 34px; line-height: 1.25; color: var(--sim-label); overflow-wrap: anywhere; }
.rr-w--long { font-size: var(--sim-text-xl); }
.rr-w .sim-frac { font-size: 0.8em; }
.rr-tag { font: 700 var(--sim-text-sm)/1.2 var(--sim-font); color: var(--sim-label-muted); }
.rr-bar { color: var(--sim-accent); }
.rr-dots { color: var(--sim-accent); }
@keyframes rr-in { from { transform: scale(.92) translateY(8px); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .rr-card { animation: none; } }
`;

export class RosterRuleBase extends withBeats(DomSimulation) {
  static WIDTH = 680;
  static HEIGHT = 470;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 560;
  static FIT = true;
  static CONTROLS = [];
  static BEATS = [];

  tl = tapLight({ label: 'Test a candidate', chips: [], onChange: () => this.show() });

  async setup() {
    await super.setup();
    this.render({ css: PHONE_TARGETS + CSS + TAP_LIGHT_CSS, rootClass: 'sl-backdrop' });
    const box = document.createElement('div');
    box.className = 'rr';
    this.root.appendChild(box);
    const mk = (cls) => { const e = document.createElement('div'); e.className = cls; box.appendChild(e); return e; };
    this._head = mk('rr-head');
    this._cards = mk('rr-cards');
    this._line = mk('say-line');
    this._ctl = mk('say-ctl');
    this._tlBox = mk('say-tl');
    this.tl.mount(this._tlBox, this);
    bindFlow(this.root, { action: (a, v) => {
      if (a !== 'case') return;
      this._case = v;
      setChoice(this.root, 'case', v);
      this.tl.reset();
      this.draw();
      this.onCase?.(v);
    } });
    this.onStep(this.stepIndex ?? 0);
  }

  destroy() { this.tl.destroy(); super.destroy(); }

  beat() { return this.constructor.BEATS[this.stepIndex ?? 0] ?? this.constructor.BEATS[0]; }

  onStep() {
    if (!this._cards) return;
    const b = this.beat();
    this._case = b.cases ? b.cases[0].value : null;
    this._head.innerHTML = `<span class="sim-tag">${esc(b.head)}</span>`;
    this._ctl.innerHTML = b.cases ? flowChoiceHtml({ action: 'case', label: 'Show', options: b.cases, value: this._case }) : '';
    this._ctl.hidden = !b.cases;
    this.draw();
    this.refit?.();
  }

  draw() {
    const b = this.beat();
    const cards = b.casesCards ? b.casesCards[this._case] : b.cards;
    const chips = (b.casesChips ? b.casesChips[this._case] : b.chips) ?? [];
    this._cards.style.gridTemplateColumns = !this._isPortrait && cards.length > 1 ? `repeat(${cards.length}, minmax(0, 1fr))` : '';
    this._cards.innerHTML = cards.map((c, i) => `<div class="rr-card"${c.narr ? ` data-narr="${c.narr}"` : ""} style="--i:${i}"><div class="rr-w${c.long ? ' rr-w--long' : ''}">${c.html}</div>${c.tag ? `<div class="rr-tag">${esc(c.tag)}</div>` : ''}</div>`).join('');
    this._tlBox.hidden = !chips.length;
    this.tl.set({ chips: chips.map((c) => ({ ...c, targets: [c.id], tone: undefined })), lit: null });
    this.show();
  }

  show() {
    const b = this.beat(), c = this.tl.chip();
    if (c) {
      this._line.innerHTML = esc(c.test);
      this._line.dataset.tone = c.pass ? 'good' : 'bad';
    } else {
      this._line.innerHTML = (b.casesLine ? b.casesLine[this._case] : b.line) ?? '';
      delete this._line.dataset.tone;
    }
  }

  testState() { return { stage: this.stepIndex, cards: this._cards?.textContent ?? '', lit: this.tl.lit(), line: this._line?.textContent ?? '' }; }
}

/** The bar and the dots, in one colour, so "such that" is findable in every writing. */
export const BAR = '<span class="rr-bar"> | </span>';
export const DOTS = '<span class="rr-dots">...</span>';
