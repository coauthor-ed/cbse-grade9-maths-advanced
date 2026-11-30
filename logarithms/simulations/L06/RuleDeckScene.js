/**
 * RuleDeckScene - L06 s06 (blk-l06-s06, explain, 3 beats).
 *
 * Six rule cards in two rows of three, and a conditions strip under them. A card's face shows its rule;
 * a tap turns it (one CSS turn) to its back, the rule on a small ruler, and a second tap turns it back.
 * Backs: product, two hops end to end (steps add); quotient, a hop forward and a hop back (steps subtract);
 * power, k equal hops; log_a 1 = 0, a marker at step 0; log_a a = 1, a marker at step 1; change of base,
 * a times-2 ruler over a times-4 ruler, aligned at 1. The pictures carry no words: each back has an HTML caption.
 * Beat 0: the deck (deck). Beat 1: the top row edged (card-product, card-quotient, card-power).
 * Beat 2: the bottom row edged and the conditions strip turns over (card-one, card-base, card-swap, conditions).
 * The conditions text is not in the DOM before beat 2. Colours are tokens only. ASCII only.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { simTag } from 'simulations/base/SimUi.js';
import { SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';

const LG = (b) => `<span class="rd-nw">log<sub class="sim-sub">${b}</sub></span>`;
const NW = (t) => `<span class="rd-nw">${t}</span>`;
const COND_TEXT = 'a > 0, a \u2260 1, M, N > 0';
const MINUS = '\u2212', TIMES = '\u00d7';

// ---- ruler pictures (viewBox 0 0 160 64, no text) -----------------------------------------------
const RY = 46, RX0 = 14, RX1 = 146;
const sx = (k, n) => RX0 + (k / n) * (RX1 - RX0);
const T = (tone) => `var(--sim-series-${tone})`;
function ruler(n, tone, y = RY, x1 = RX1) {
  let s = `<line x1="${RX0 - 6}" y1="${y}" x2="${x1 + 6}" y2="${y}" stroke="${T(tone)}" stroke-width="5" stroke-linecap="round"/>`;
  for (let k = 0; k <= n; k++) {
    const x = RX0 + (k / n) * (x1 - RX0);
    s += `<line x1="${x.toFixed(1)}" y1="${y - 7}" x2="${x.toFixed(1)}" y2="${y + 7}" stroke="var(--sim-label)" stroke-width="3" stroke-linecap="round"/>`;
  }
  return s;
}
/** A hop arc from step a to step b on an n-step ruler, with an arrowhead at b. */
function hop(a, b, n, tone, lift = 26, y = RY) {
  const xa = sx(a, n), xb = sx(b, n), d = Math.sign(b - a), top = y - 8 - lift * 2;
  const ay = y - 8;
  return `<path d="M${xa.toFixed(1)} ${ay}Q${((xa + xb) / 2).toFixed(1)} ${top} ${xb.toFixed(1)} ${ay}" fill="none" stroke="${tone}" stroke-width="4" stroke-linecap="round"/>`
    + `<path d="M${(xb - d * 1).toFixed(1)} ${ay + 1}l${-d * 10} -9l${d * 1} 12z" fill="${tone}"/>`;
}
const marker = (x, tone) => `<circle cx="${x.toFixed(1)}" cy="${RY}" r="8" fill="${tone}" stroke="var(--sim-bg-surface)" stroke-width="3"/>`;

const PICTURES = {
  product: ruler(5, 1) + hop(0, 2, 5, 'var(--sim-label)', 15) + hop(2, 5, 5, 'var(--sim-accent)', 18),
  quotient: ruler(5, 3) + hop(0, 5, 5, 'var(--sim-label)', 18) + hop(5, 2, 5, 'var(--sim-accent)', 9),
  power: ruler(6, 4) + hop(0, 2, 6, 'var(--sim-accent)', 12) + hop(2, 4, 6, 'var(--sim-accent)', 12) + hop(4, 6, 6, 'var(--sim-accent)', 12),
  one: ruler(4, 7) + marker(sx(0, 4), 'var(--sim-accent)'),
  base: ruler(4, 5) + marker(sx(1, 4), 'var(--sim-accent)'),
  // a times-2 ruler (steps 0..4) over a times-4 ruler (steps 0..2): one x4 step is two x2 steps
  swap: ruler(4, 8, 18) + ruler(2, 6, 50) +
    `<line x1="${RX0}" y1="18" x2="${RX0}" y2="50" stroke="var(--sim-label-muted)" stroke-width="2" stroke-dasharray="4 4"/>` +
    `<line x1="${sx(2, 4)}" y1="18" x2="${sx(2, 4)}" y2="50" stroke="var(--sim-accent)" stroke-width="3" stroke-dasharray="4 4"/>`,
};

const RULES = [
  { id: 'product', narr: 'card-product', tone: 1, name: 'Product rule', lhs: `${LG('a')}(M ${TIMES} N)`, rhs: `= ${NW(`${LG('a')} M`)} + ${NW(`${LG('a')} N`)}`,
    cap: 'two hops end to end: steps add' },
  { id: 'quotient', narr: 'card-quotient', tone: 3, name: 'Quotient rule', lhs: `${LG('a')}(M / N)`, rhs: `= ${NW(`${LG('a')} M`)} ${MINUS} ${NW(`${LG('a')} N`)}`,
    cap: 'a hop back: steps subtract' },
  { id: 'power', narr: 'card-power', tone: 4, name: 'Power rule', lhs: `${LG('a')} M<sup class="sim-sup">k</sup>`, rhs: `= k ${LG('a')} M`,
    cap: 'k equal hops' },
  { id: 'one', narr: 'card-one', tone: 7, name: 'Log of 1', lhs: `${LG('a')} 1`, rhs: '= 0', cap: '1 sits at step 0' },
  { id: 'base', narr: 'card-base', tone: 5, name: 'Log of the base', lhs: `${LG('a')} a`, rhs: '= 1', cap: 'the base sits at step 1' },
  {
    id: 'swap', narr: 'card-swap', tone: 8, name: 'Change of base', lhs: `${LG('a')} M =`,
    rhs: `<span class="sim-frac" role="math" aria-label="log b of M over log b of a"><span class="sim-frac__n">${LG('b')} M</span><span class="sim-frac__d">${LG('b')} a</span></span>`,
    cap: 'one x4 step is two x2 steps',
  },
];

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

const CSS = `
.rd-box { display: flex; flex-direction: column; gap: 10px; }
.rd-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.rd-card { perspective: 900px; border: 0; padding: 0; background: none; cursor: pointer; font: inherit; color: inherit; text-align: center; }
.rd-cond { cursor: default; }
.rd-inner { display: grid; transition: transform 0.5s cubic-bezier(0.2, 0.85, 0.25, 1.12); transform-style: preserve-3d; }
.rd-card[data-flipped="1"] .rd-inner { transform: rotateY(180deg); }
/* the hidden face is not painted, so the two faces never overlap */
.rd-front { visibility: visible; transition: visibility 0s 0s; }
.rd-card[data-flipped="1"] .rd-front { visibility: hidden; transition: visibility 0s 0.25s; }
.rd-back { visibility: hidden; transition: visibility 0s 0.25s; }
.rd-card[data-flipped="1"] .rd-back { visibility: visible; transition: visibility 0s 0.25s; }
.rd-face { grid-area: 1 / 1; backface-visibility: hidden; -webkit-backface-visibility: hidden; min-height: 128px; padding: 8px 8px;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
  background: color-mix(in oklab, var(--rd-tone) 13%, var(--sim-bg-surface)); }
.rd-back { transform: rotateY(180deg); }
.rd-name { font: 800 17px var(--sim-font); color: var(--sim-label-muted); line-height: 1.15; }
.rd-hint { font: 700 17px var(--sim-font); color: var(--sim-label-muted); line-height: 1.15; }
.rd-cap { font: 700 17px var(--sim-font); color: var(--sim-label); line-height: 1.2; }
.rd-math { font: 700 21px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); line-height: 1.45; }
.rd-math .sim-sub, .rd-math .sim-sup { font-size: max(0.72em, 17px); }
.rd-math .sim-frac { font-size: 21px; vertical-align: middle; }
.rd-math .sim-frac .sim-sub { line-height: 1; vertical-align: -0.25em; }
.rd-math .sim-frac__n, .rd-math .sim-frac__d { line-height: 1.35; }
.rd-nw { white-space: nowrap; }
.rd-pic { width: 100%; max-width: 168px; height: auto; display: block; }
.rd-low { display: flex; align-items: center; gap: 12px; }
.rd-low .rd-cond { flex: 1 1 auto; min-width: 0; }
.rd-cond .rd-face { min-height: 58px; flex-direction: row; gap: 14px; background: color-mix(in oklab, var(--sim-label-muted) 12%, var(--sim-bg-surface)); }
.rd-cond-text { font: 700 21px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap; }
.rd-side { flex: 0 0 auto; display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
.rd-note { font: 700 17px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
/* the tag keeps its place while hidden, so turning the last card never changes the fitted height */
.rd-verdict { visibility: hidden; }
.rd-verdict.is-on { visibility: visible; }
.rd-verdict .sim-tag { font-size: 17px; }
.sim-ui[data-step="1"] .rd-top .rd-face, .sim-ui[data-step="2"] .rd-bot .rd-face { border-color: var(--sim-accent); }
.sim-dom-root--portrait .rd-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.sim-dom-root--portrait .rd-low { flex-direction: column; align-items: stretch; }
.sim-dom-root--portrait .rd-cond .rd-face { flex-direction: column; gap: 4px; }
.sim-dom-root--portrait .rd-side { align-items: center; }
@media (prefers-reduced-motion: reduce) { .rd-inner { transition: none; } }
`;

export class RuleDeckScene extends withBeats(DomSimulation) {
  static WIDTH = 680;
  static HEIGHT = 432; // initial hint: FIT measures
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 656;
  static FIT = true;
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [
    [{ idx: 0, dwellMs: null }], // the deck, all face down
    [{ idx: 1, dwellMs: null }], // the top row edged
    [{ idx: 2, dwellMs: null }], // the bottom row edged, the conditions turn over
  ];
  static ARIA_LABEL =
    'A deck of six logarithm rule cards in two rows of three: product, quotient and power on top; ' +
    'log of 1, log of the base and change of base below; and a conditions strip under them. ' +
    'Each card shows its rule. Tap a card to turn it over and see the rule on a small ruler: ' +
    'steps add, steps subtract, k equal hops, 1 at step 0, the base at step 1, and two aligned rulers.';
  static CONTROLS = [];

  async setup() {
    this._flipped = RULES.map(() => false);
    this._cards = [];
    this._condUp = false;
    await super.setup();
    this.render({ css: SIM_LOOK_DOM_CSS + CSS, rootClass: 'sl-backdrop' });
    this.root.appendChild(this._build());
    this.onStep(this.stepIndex ?? 0);
  }

  _build() {
    const box = el('div', 'rd-box');
    const grid = el('div', 'rd-grid');
    grid.dataset.narr = 'deck';
    RULES.forEach((r, i) => grid.appendChild(this._ruleCard(r, i)));
    this._grid = grid;
    box.appendChild(grid);

    const low = el('div', 'rd-low');
    const cond = el('div', 'rd-card rd-cond');
    cond.dataset.flipped = '0';
    cond.dataset.narr = 'conditions';
    const inner = el('div', 'rd-inner');
    const front = el('div', 'rd-face rd-front sim-card');
    front.append(el('span', 'rd-name', 'conditions'), el('span', 'rd-hint', 'turn over last'));
    const back = el('div', 'rd-face rd-back sim-card sim-card--accent');
    back.appendChild(el('span', 'rd-name', 'every rule needs'));
    this._condText = el('span', 'rd-cond-text', '');
    back.appendChild(this._condText);
    inner.append(front, back);
    cond.appendChild(inner);
    this._cond = cond;
    const side = el('div', 'rd-side');
    side.appendChild(el('div', 'rd-note', 'tap a card to turn it'));
    const verdict = el('div', 'rd-verdict');
    verdict.innerHTML = simTag('all six face up', { accent: true });
    this._verdict = verdict;
    side.appendChild(verdict);
    low.append(cond, side);
    box.appendChild(low);
    return box;
  }

  _ruleCard(r, i) {
    const b = el('button', 'rd-card rd-rule ' + (i < 3 ? 'rd-top' : 'rd-bot'));
    b.type = 'button';
    b.id = `rd-${r.id}`;
    b.dataset.flipped = '0';
    b.dataset.rule = r.id;
    b.dataset.narr = r.narr;
    b.style.setProperty('--rd-tone', `var(--sim-series-${r.tone})`);
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-label', `${r.name} card, rule side up`);
    const inner = el('div', 'rd-inner');
    const front = el('div', 'rd-face rd-front sim-card');
    const math = el('div', 'rd-math');
    math.innerHTML = `<div>${r.lhs}</div><div>${r.rhs}</div>`;
    front.append(el('span', 'rd-name', r.name), math, el('span', 'rd-hint', 'tap to turn'));
    const back = el('div', 'rd-face rd-back sim-card');
    back.setAttribute('aria-hidden', 'true');
    const pic = el('div');
    pic.innerHTML = `<svg class="rd-pic" viewBox="0 0 160 64" role="img" aria-label="${r.name} on a ruler: ${r.cap}">${PICTURES[r.id]}</svg>`;
    back.append(el('span', 'rd-name', r.name), pic, el('span', 'rd-cap', r.cap));
    inner.append(front, back);
    b.appendChild(inner);
    b.addEventListener('click', () => this._flip(i));
    this._cards[i] = { b, front, back, r };
    return b;
  }

  _flip(i) {
    const c = this._cards[i];
    if (!c) return;
    const up = !this._flipped[i];
    this._flipped[i] = up;
    c.b.dataset.flipped = up ? '1' : '0';
    c.b.setAttribute('aria-pressed', up ? 'true' : 'false');
    c.b.setAttribute('aria-label', `${c.r.name} card, ${up ? 'ruler side up: ' + c.r.cap : 'rule side up'}`);
    c.back.setAttribute('aria-hidden', up ? 'false' : 'true');
    c.front.setAttribute('aria-hidden', up ? 'true' : 'false');
    if (this._verdict) this._verdict.classList.toggle('is-on', this._flipped.every(Boolean));
  }

  // withBeats sets this.stepIndex and root.dataset.step, then calls onStep.
  onStep(step) {
    this._condUp = step >= 2;
    if (this._cond) this._cond.dataset.flipped = this._condUp ? '1' : '0';
    if (this._condText) this._condText.textContent = this._condUp ? COND_TEXT : '';
    this.refit?.();
  }

  testState() {
    return {
      stage: this.stepIndex ?? 0,
      flipped: this._flipped.slice(),
      condUp: this._condUp,
      condText: this._condText?.textContent ?? '',
      names: RULES.map((r) => r.name),
    };
  }

  destroy() {
    this._cards = [];
    this._cond = null;
    this._condText = null;
    this._grid = null;
    this._verdict = null;
    super.destroy();
  }
}
