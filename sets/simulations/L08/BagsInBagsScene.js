/**
 * BagsInBagsScene - L08 "sets as bags you can open" (blk-l08-s06, 3 beats). One big flat bag, the hero.
 *   b0 the chips choose {a} or {a, {a}}: the bag is open, its members inside, the count under it.
 *   b1 the chips choose the empty set or {empty set}: an empty bag inside a bag is one member.
 *   b2 six claims: each chip shows the thing on the left, the bag on the right, and the answer.
 * A tap on the bag closes or opens it. Nothing here has a face: a bag is evidence.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { tapLight } from 'simulations/base/kit/TapLight.js';
import { esc } from 'simulations/base/SimUi.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const IN = '∈', SUB = '⊆', EMPTY = '∅';
// A set is a list of items. An item is a string (a plain member) or an array (a smaller bag).
const BAGS = {
  a: { label: '{a}', items: ['a'] },
  n: { label: '{a, {a}}', items: ['a', ['a']] },
  e: { label: EMPTY, items: [] },
  ee: { label: `{${EMPTY}}`, items: [[]] },
};
const CLAIMS = {
  c1: { left: ['2'], lit: [0], bag: { label: '{2}', items: ['2'] }, ok: true, why: '2 is in the bag' },
  c2: { left: [['2']], lit: [], bag: { label: '{2}', items: ['2'] }, ok: false, why: 'The bag holds 2, not a bag' },
  c3: { left: [['2']], lit: [0], bag: { label: '{2}', items: ['2'] }, ok: true, why: 'Every item on the left is in the bag' },
  c4: { left: [['2']], lit: [0], bag: { label: '{{2}}', items: [['2']] }, ok: true, why: 'The bag holds that smaller bag' },
  c5: { left: [[]], lit: [], bag: { label: '{1, 2, 3}', items: ['1', '2', '3'] }, ok: true, why: 'Nothing on the left can be missing' },
  c6: { left: [[]], lit: [], bag: { label: '{1, 2, 3}', items: ['1', '2', '3'] }, ok: false, why: 'No empty bag among 1, 2, 3' },
};
const STAGES = [
  { head: 'Open the bag', lit: 'a', chips: [
    { id: 'a', label: '{a}', say: 'the set holding a', targets: ['a'], tone: 1 },
    { id: 'n', label: '{a, {a}}', say: 'the set holding a and the set holding a', targets: ['n'], tone: 1 },
  ] },
  { head: 'An empty bag inside a bag', lit: 'ee', chips: [
    { id: 'e', label: EMPTY, say: 'the empty set', targets: ['e'], tone: 5 },
    { id: 'ee', label: `{${EMPTY}}`, say: 'the set holding the empty set', targets: ['ee'], tone: 5 },
  ] },
  { head: 'Look in the bag', lit: 'c1', chips: [
    { id: 'c1', label: `2 ${IN} {2}`, say: '2 is an element of the set holding 2', targets: ['c1'], tone: 1 },
    { id: 'c2', label: `{2} ${IN} {2}`, say: 'the set holding 2 is an element of the set holding 2', targets: ['c2'], tone: 1 },
    { id: 'c4', label: `{2} ${IN} {{2}}`, say: 'the set holding 2 is an element of the set holding that set', targets: ['c4'], tone: 1 },
    { id: 'c3', label: `{2} ${SUB} {2}`, say: 'the set holding 2 is a subset of itself', targets: ['c3'], tone: 4 },
    { id: 'c5', label: `${EMPTY} ${SUB} {1, 2, 3}`, say: 'the empty set is a subset of the set 1, 2, 3', targets: ['c5'], tone: 4 },
    { id: 'c6', label: `${EMPTY} ${IN} {1, 2, 3}`, say: 'the empty set is an element of the set 1, 2, 3', targets: ['c6'], tone: 1 },
  ] },
];

const BODY = 'M58 34 C24 56 10 104 16 150 C22 196 58 216 100 216 C142 216 178 196 184 150 C190 104 176 56 142 34 Z';
const CSS = `
.bb { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-1); padding: var(--sim-space-2) var(--sim-space-3) 0; box-sizing: border-box; }
.bb-head { text-align: center; font: 700 var(--sim-text-xl)/1.15 'Sim Math', var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.bb-stage { display: flex; align-items: center; justify-content: center; gap: var(--sim-space-3); width: 100%; min-height: 228px; }
.bb-bag { --w: 206px; position: relative; flex: none; width: var(--w); height: calc(var(--w) * 1.08); appearance: none; background: none; border: 0; padding: 0; margin: 0; cursor: pointer; display: block; }
.bb-bag--small { --w: 92px; cursor: default; }
.bb-svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.bb-body { fill: color-mix(in oklab, var(--bb-c) 16%, var(--sim-bg-surface)); stroke: var(--bb-c); stroke-width: 5; stroke-linejoin: round; }
.bb-neck { fill: color-mix(in oklab, var(--bb-c) 38%, var(--sim-bg-surface)); stroke: var(--bb-c); stroke-width: 5; stroke-linejoin: round; }
.bb-mouth { fill: color-mix(in oklab, var(--bb-c) 34%, var(--sim-bg-deep)); }
.bb-in { position: absolute; left: 12%; right: 12%; top: 28%; bottom: 14%; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px; }
.bb-item { display: inline-flex; align-items: center; justify-content: center; min-width: 46px; height: 46px; padding: 0 8px; box-sizing: border-box; border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface); border: calc(2.5px * var(--look-rim)) solid var(--sim-stroke); box-shadow: 0 calc(3px * var(--look-lip)) 0 var(--sim-stroke);
  font: 700 var(--sim-text-xl)/1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.bb-bag--small .bb-item { min-width: 28px; height: 28px; padding: 0 4px; font-size: var(--sim-text-md); box-shadow: none; border-width: 2px; }
.bb-item--lit, .bb-bag--lit .bb-body { outline: none; }
.bb-item--lit { background: color-mix(in oklab, var(--sim-series-3) 34%, var(--sim-bg-surface)); border-color: var(--sim-series-3); }
.bb-bag--lit { --bb-c: var(--sim-series-3) !important; }
.bb-none { font: 700 var(--sim-text-md)/1.15 var(--sim-font); color: var(--sim-label-muted); text-align: center; }
.bb-tag { position: absolute; left: 50%; top: 3%; transform: translateX(-50%); white-space: nowrap; padding: 2px 12px; border-radius: var(--look-pill); background: var(--sim-bg-surface);
  border: calc(2.5px * var(--look-rim)) solid var(--bb-c); font: 700 var(--sim-text-lg)/1.2 'Sim Math', var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.bb-bag--small .bb-tag { display: none; }
.bb-side { display: flex; flex-direction: column; align-items: center; gap: 4px; font: 700 var(--sim-text-md)/1.15 var(--sim-font); color: var(--sim-label-muted); }
.bb-leftname { font: 700 var(--sim-text-lg)/1.1 'Sim Math', var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.bb-read { text-align: center; font: 700 var(--sim-text-xl)/1.15 'Sim Math', var(--sim-font-display, var(--sim-font)); color: var(--sim-label); min-height: 28px; }
.bb-true { display: inline-block; padding: 0 10px; margin-right: 6px; border-radius: var(--look-pill); background: var(--bb-v); color: var(--bb-vi); }
.bb-in-anim { animation: bb-pop 0.42s var(--look-spring) both; }
@keyframes bb-pop { from { opacity: 0; scale: 0.5; } to { opacity: 1; scale: 1; } }
.bb-bag:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; border-radius: var(--sim-radius-lg); }
.sim-dom-root--portrait .bb { padding: var(--sim-space-2) var(--sim-space-2) 0; }
.sim-dom-root--portrait .bb-head, .sim-dom-root--portrait .bb-read { font-size: var(--sim-text-lg); }
.sim-dom-root--portrait .bb-bag:not(.bb-bag--small) { --w: 220px; }
.sim-dom-root--portrait .bb-stage { min-height: 240px; gap: var(--sim-space-1); }
.sim-dom-root--portrait .bb-bag--small { --w: 84px; }
@media (prefers-reduced-motion: reduce) { .bb-in-anim { animation: none; } }
`;

const bagSvg = (open) => `<svg class="bb-svg" viewBox="0 0 200 216" aria-hidden="true"><path class="bb-body" d="${BODY}"/>`
  + (open ? '<ellipse class="bb-mouth" cx="100" cy="36" rx="46" ry="10"/>' : '<path class="bb-neck" d="M62 36 L52 12 H148 L138 36 Z"/>') + '</svg>';

/** A bag as markup. lit: indices of items to light. A small bag is always open and shows its items. */
function bagHtml(items, o = {}) {
  const inner = items.map((it, i) => {
    const lit = o.lit?.includes(i);
    if (Array.isArray(it)) return bagHtml(it, { small: true, tone: o.tone, lit: lit ? [0] : [], litBag: lit });
    return `<span class="bb-item${lit ? ' bb-item--lit' : ''}">${esc(it)}</span>`;
  }).join('');
  const body = o.open === false ? '' : `<span class="bb-in">${inner || (o.small ? '' : '<span class="bb-none">nothing inside</span>')}</span>`;
  const cls = `bb-bag${o.small ? ' bb-bag--small' : ''}${o.litBag ? ' bb-bag--lit' : ''}`;
  const style = `--bb-c:var(--sim-series-${o.tone ?? 1})`;
  const svg = bagSvg(o.open !== false);
  if (o.small) return `<span class="${cls}" style="${style}">${svg}${body}</span>`;
  return `<button type="button" class="${cls} bb-in-anim" data-bag aria-pressed="${o.open !== false}" aria-label="Bag ${esc(o.label ?? '')}: tap to open or close" style="${style}">${svg}${body}<span class="bb-tag">${esc(o.label ?? '')}</span></button>`;
}

const plural = (n) => `${n} ${n === 1 ? 'member' : 'members'}`;

export class BagsInBagsScene extends withBeats(DomSimulation) {
  static WIDTH = 660;
  static HEIGHT = 470;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 560;
  static FIT = true;
  static BEAT_STEP_MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'One large open bag with its members inside, some of them smaller bags. Chips choose a set, or a claim about a bag.';
  static CONTROLS = [];

  tl = tapLight({ label: 'Sets and claims', chips: STAGES[0].chips, onChange: () => { this._shut = false; this.show(); } });

  async setup() {
    this._shut = false;
    await super.setup();
    this.render({ css: PHONE_TARGETS + SIM_LOOK_DOM_CSS + CSS, rootClass: 'sl-backdrop sl-backdrop--grid', html: '<div class="bb" data-bb></div>' });
    applyToneInks(this.root);
    this._bbClick = (e) => { if (e.target?.closest?.('[data-bag]')) { this._shut = !this._shut; this.show(); } };
    this.root.addEventListener('click', this._bbClick);
    this.tl.mount(this.root, this);
    this.onStep(this.stepIndex ?? 0);
  }

  destroy() { this.root?.removeEventListener?.('click', this._bbClick); this.tl.destroy(); super.destroy(); }

  onStep(step) {
    const S = STAGES[step];
    this._shut = false;
    this.tl.set({ chips: S.chips, lit: S.lit, disabled: false });
    this.show();
  }

  show() {
    const host = this.root?.querySelector?.('[data-bb]');
    if (!host) return;
    const step = this.stepIndex ?? 0, S = STAGES[step], id = this.tl.chip()?.id ?? S.lit;
    let stage, read;
    if (step < 2) {
      const b = BAGS[id];
      stage = bagHtml(b.items, { label: b.label, open: !this._shut, tone: step === 0 ? 1 : 5 });
      read = this._shut ? 'Tap the bag to open it' : plural(b.items.length);
    } else {
      const C = CLAIMS[id];
      const litItems = id === 'c1' || id === 'c3' ? [0] : id === 'c4' ? [0] : [];
      const leftBag = id === 'c1' ? `<span class="bb-item bb-item--lit">2</span>` : bagHtml(C.left[0], { small: true, tone: 4, lit: id === 'c3' ? [0] : [], litBag: id === 'c4' });
      const side = `<span class="bb-side">${leftBag}<span class="bb-leftname">${{ c1: '2', c5: EMPTY, c6: EMPTY }[id] ?? '{2}'}</span></span>`;
      stage = side + bagHtml(C.bag.items, { label: C.bag.label, tone: 1, lit: litItems, open: !this._shut });
      const v = C.ok ? 3 : 5;
      read = `<span class="bb-true" style="--bb-v:var(--sim-series-${v});--bb-vi:var(--sim-ink-on-${v})">${C.ok ? 'true' : 'false'}</span>${C.why}`;
    }
    host.innerHTML = `<div class="bb-head">${S.head}</div><div class="bb-stage">${stage}</div><div class="bb-read">${read}</div>`;
    applyToneInks(this.root);
    this.relayout();
  }

  testState() { return { stage: this.stepIndex ?? 0, lit: this.tl.chip()?.id ?? '', shut: this._shut }; }
}
