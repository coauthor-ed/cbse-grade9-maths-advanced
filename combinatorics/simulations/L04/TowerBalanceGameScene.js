/**
 * TowerBalanceGameScene - blk-l04-s10, the "weigh the tower" mini-game (beat-less mount).
 *
 * A pan balance with a card on each pan. The LEFT pan holds the round's fraction card
 * (n! over (n - 2)! and friends) with the shared tail drawn as a tappable chip; the RIGHT
 * pan holds the target card. The learner taps the tail chip, sets the unknown on a
 * stepper, and presses Weigh. The pans rest level only when the cancelled product at the
 * unknown the learner chose really equals the target, so a tipped pan is always a true
 * statement about the arithmetic and never a scoring quirk.
 *
 * The four rounds (the lesson's own cuts, and the slide answers):
 *   1  n!/(n - 2)!   = 56    tail (n - 2)!   n = 8   -> 8 x 7
 *   2  n!/(n - 3)!   = 120   tail (n - 3)!   n = 6   -> 6 x 5 x 4
 *   3  (n + 1)!/(n - 1)! = 90 tail (n - 1)!  n = 9   -> 10 x 9
 *   4  x/6!          = 1/4! + 1/5!   the tail 6! multiplies the whole equation through
 *                                          x = 36  -> 6!/4! + 6!/5! = 30 + 6
 *
 * Rules this file keeps:
 *   - the evaluated left value is NEVER printed before a Weigh: the cancel and the
 *     unevaluated product are the learner's work;
 *   - a tipped rest shows the true left value BESIDE the learner's own product line, so
 *     the gap is visible, and the round stays open (retries are free);
 *   - a level rest locks the round; four level rests end the game with confetti;
 *   - checkObjective() returns null until every round rests level, so the host never pays
 *     XP after round 1.
 *
 * Colours: var(--sim-*) tokens only. The balance is SVG inside the DOM panel; there is no
 * frame loop and no timer (the beam eases with a CSS transition).
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { balanceTilt } from 'simulations/base/kit/SimBalance.js';
import { burst, noteLineHtml } from 'simulations/base/kit/SimLookDom.js';

const NS = 'http://www.w3.org/2000/svg';
const ROUND_COUNT = 4;

// The rounds. `factors` are the surviving factors once the tail is cancelled; `target`
// is the number the cancelled product must reach.
const ROUNDS = [
  {
    num: 'n!', den: '(n - 2)!', tail: '(n - 2)!',
    unknown: 'n', min: 2, max: 15,
    factors: (v) => [v, v - 1],
    target: 56, targetText: '56',
    tiltScale: 12,
  },
  {
    num: 'n!', den: '(n - 3)!', tail: '(n - 3)!',
    unknown: 'n', min: 2, max: 15,
    factors: (v) => [v, v - 1, v - 2],
    target: 120, targetText: '120',
    tiltScale: 16,
  },
  {
    num: '(n + 1)!', den: '(n - 1)!', tail: '(n - 1)!',
    unknown: 'n', min: 2, max: 15,
    factors: (v) => [v + 1, v],
    target: 90, targetText: '90',
    tiltScale: 12,
  },
  {
    num: 'x', den: '6!', tail: '6!',
    unknown: 'x', min: 2, max: 40,
    factors: (v) => [v],
    target: 36, targetText: '1/4! + 1/5!',
    // Round 4 has no product to cancel: the tail 6! multiplies the whole equation
    // through, and what survives is 6!/4! + 6!/5! on the right-hand side.
    product: '6!/4! + 6!/5!',
    tiltScale: 4,
  },
];

// The balance drawing, in its own SVG user units (viewBox 380 x 236).
const VW = 380;
const VH = 236;
const PIVOT_X = 190;
const PIVOT_Y = 58;
const END_L = 96;
const END_R = 284;
const CARD_TOP = 92;
const CARD_W = 128;
const CARD_H = 96;
const RIGHT_CARD_H = 68;
const TILT_MAX = 0.19;

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function svgEl(tag, attrs) {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  return n;
}

// The symbolic form of the cancelled product, before any number is chosen.
// Rounds 1-3 keep the surviving factors; round 4 multiplies the whole
// equation through by 6! and keeps the sum on the right.
const SYMBOLIC = [
  'n x (n - 1)',
  'n x (n - 1) x (n - 2)',
  '(n + 1) x n',
  'x = 6!/4! + 6!/5!',
];

// One muted line at the foot of the scene: what the balance is really doing.
const NOTE = [
  { text: 'A schematic balance: the pans weigh the cancelled product, not the fractions.' },
];

const CSS = `
.tbg-app { display: flex; flex-direction: column; gap: var(--sim-space-3); }
.tbg-head { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sim-space-2); }
.tbg-obj { color: var(--sim-label-muted); font-size: var(--sim-text-md); }
.tbg-scale { width: 100%; max-width: 440px; margin: 0 auto; display: block; }
.tbg-panel { display: flex; flex-direction: column; gap: var(--sim-space-2); }
.tbg-line { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sim-space-2); }
.tbg-line__label { color: var(--sim-label-muted); font-size: var(--sim-text-sm); }
.tbg-product { font-size: var(--sim-text-lg); font-weight: 700; color: var(--sim-label); }
.tbg-detail { margin: 0; font-size: var(--sim-text-md); color: var(--sim-label); }
.tbg-hint { color: var(--sim-label-muted); }
.tbg-step { display: inline-flex; align-items: center; gap: var(--sim-space-1); padding: var(--sim-space-1) var(--sim-space-2); border: 2px solid var(--sim-stroke); border-radius: var(--sim-radius-pill); background: var(--sim-bg-cell); }
.tbg-step__label { font-weight: 700; color: var(--sim-label); }
.tbg-step__field { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 3.4em; height: 1.7em; }
.tbg-step__field .sim-q { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); pointer-events: none; }
.tbg-step__input { width: 100%; font-size: var(--sim-text-md); text-align: center; color: var(--sim-label); background: transparent; border: none; appearance: textfield; -moz-appearance: textfield; }
.tbg-step__input::-webkit-outer-spin-button, .tbg-step__input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
.tbg-step__btn { font: inherit; font-size: var(--sim-text-md); line-height: 1; width: 2em; height: 2em; border-radius: var(--sim-radius-pill); border: 2px solid var(--sim-stroke); background: var(--sim-bg-surface); color: var(--sim-label); cursor: pointer; }
.tbg-btn { font: inherit; font-size: var(--sim-text-md); font-weight: 600; padding: var(--sim-space-2) var(--sim-space-4); border-radius: var(--sim-radius-pill); border: 2px solid var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface)); color: var(--sim-label); cursor: pointer; }
.tbg-btn[disabled] { opacity: .5; cursor: default; }
.tbg-btn--solved { background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface)); border-color: var(--sim-good); }
.tbg-btn--solved[disabled] { opacity: 1; }
.tbg-ok { color: var(--sim-good); }
.tbg-warn { color: var(--sim-warning); }
.tbg-svg { width: 100%; height: auto; display: block; }
.tbg-base, .tbg-pillar, .tbg-beam__bar { fill: var(--sim-stroke); }
.tbg-pivot { fill: var(--sim-bg-surface); stroke: var(--sim-stroke); stroke-width: 2; }
.tbg-string { stroke: var(--sim-stroke); stroke-width: 3; }
.tbg-tray { stroke: var(--sim-stroke); stroke-width: 3; fill: none; }
.tbg-pan--heavy .tbg-tray { stroke: var(--sim-warning); stroke-width: 4.5; }
.tbg-card { fill: var(--sim-bg-surface); stroke: var(--sim-stroke); stroke-width: 2; }
.tbg-card--left { fill: color-mix(in oklab, var(--sim-series-1) 10%, var(--sim-bg-surface)); }
.tbg-card--right { fill: color-mix(in oklab, var(--sim-series-2) 10%, var(--sim-bg-surface)); }
.tbg-num, .tbg-target, .tbg-chip__text { fill: var(--sim-label); text-anchor: middle; dominant-baseline: central; }
.tbg-num { font-size: 22px; font-weight: 600; }
.tbg-target { font-size: 26px; font-weight: 700; }
.tbg-target--long { font-size: 16px; font-weight: 600; }
.tbg-chip__text { font-size: 17px; }
.tbg-bar { stroke: var(--sim-label); stroke-width: 2; }
.tbg-chip { cursor: pointer; }
.tbg-chip__box { fill: color-mix(in oklab, var(--sim-series-1) 16%, var(--sim-bg-surface)); stroke: var(--sim-series-1); stroke-width: 2; }
.tbg-chip--done { cursor: default; }
.tbg-chip--done .tbg-chip__box { fill: var(--sim-bg-cell); stroke: var(--sim-label-muted); stroke-dasharray: 6 5; }
.tbg-chip--done .tbg-chip__text { fill: var(--sim-label); }
.tbg-strike { display: none; stroke: var(--sim-accent); stroke-width: 3; }
.tbg-chip--done .tbg-strike { display: inline; }
.tbg-glow { fill: url(#tbgGlow); }
.tbg-hub__cap { fill: var(--sim-stroke); stroke: var(--sim-bg-surface); stroke-width: 2; }
.tbg-eye { fill: var(--sim-label); }
.tbg-mouth { fill: none; stroke: var(--sim-label); stroke-width: 2.4; stroke-linecap: round; }
.tbg-mouth--worry { display: none; }
.tbg-hub--worry .tbg-mouth--smile { display: none; }
.tbg-hub--worry .tbg-mouth--worry { display: inline; }
`;

// The string that hangs a pan from its beam end, and the tray the card sits on.
const STRUT = 110;
const TRAY_HALF = 52;
const TILT_FLOOR = 0.055;   // any tip shows at least about 3 degrees

function nowMs() {
  return Date.now();
}

export class TowerBalanceGameScene extends withChallenge(DomSimulation) {
  static WIDTH = 680;
  static HEIGHT = 620;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 690;
  static ARIA_LABEL =
    'A two-pan balance. The left pan holds a fraction card whose shared tail can be cancelled with a tap, the right '
    + 'pan holds the target card. Set the unknown on the stepper and press Weigh: the pans rest level only when the '
    + 'cancelled product really equals the target.';
  static OBJECTIVE = {
    prompt: {
      en: 'Cancel the shared tail, set the unknown, and weigh. The pans rest level only when the cancelled product '
        + 'really equals the target.',
    },
  };
  // The game is decided by the pans, not by a score: pass/fail, so the engine's
  // numeric tolerance is never used.
  static SCORING = { mode: 'accuracy', tolerance: 0, maxAttempts: Infinity };
  static CONTROLS = [];

  constructor(container, config) {
    super(container, config);
    this._round = 0;        // the round on the balance now
    this._value = null;     // the learner's unknown, null while it is still "?"
    this._cancelled = false; // the shared tail has been struck
    this._locked = false;   // the round rests level and waits for the next one
    this._levelCount = 0;   // rounds that have rested level so far
    this._solved = false;   // all four rounds have rested level
    this._deg = 0;          // the beam's angle in degrees
    this._balTween = null;  // the running tilt tween
    this._balTimer = null;
    this._last = null;      // { level, left, right } of the last weigh
  }

  /* ------------------------------------------------------------------ mount */

  async setup() {
    await super.setup();
    this.render({ css: CSS, rootClass: 'sl-backdrop' });
    this._app = el('div', 'tbg-app');
    this.root.appendChild(this._app);
    this._buildHead();
    this._buildScale();
    this._buildPanel();
    const note = el('div', 'tbg-note');
    note.innerHTML = noteLineHtml(NOTE);
    this._app.appendChild(note);
    this._openRound(0);
  }

  _buildHead() {
    const head = el('div', 'tbg-head');
    this._roundTag = el('span', 'sim-tag', 'Round 1 of 4');
    this._statusTag = el('span', 'sim-tag', 'not weighed yet');
    this._statusTag.id = 'tbg-status';
    head.appendChild(this._roundTag);
    head.appendChild(this._statusTag);
    head.appendChild(el('span', 'tbg-obj', 'Cancel the shared tail, set the unknown, then weigh.'));
    this._obj = head.lastChild;
    this._app.appendChild(head);
  }

  // The balance: a stand, a beam that turns about its pivot, a string and a tray
  // under each end, and a card on each tray.
  _buildScale() {
    const svg = svgEl('svg', {
      class: 'tbg-svg tbg-scale', viewBox: `0 0 ${VW} ${VH}`, role: 'img',
      'aria-label': 'a two-pan balance, the fraction card on the left pan and the target on the right',
    });
    // A soft glow behind the balance, so the scale stands on a lit ground
    // instead of floating on a bare field.
    const defs = svgEl('defs', {});
    const glow = svgEl('radialGradient', { id: 'tbgGlow', cx: '50%', cy: '46%', r: '60%' });
    glow.appendChild(svgEl('stop', { offset: '0', style: 'stop-color: var(--sim-accent); stop-opacity: .16' }));
    glow.appendChild(svgEl('stop', { offset: '1', style: 'stop-color: var(--sim-accent); stop-opacity: 0' }));
    defs.appendChild(glow);
    svg.appendChild(defs);
    svg.appendChild(svgEl('ellipse', { class: 'tbg-glow', cx: PIVOT_X, cy: 116, rx: 176, ry: 108 }));
    svg.appendChild(svgEl('rect', { class: 'tbg-base', x: 138, y: 206, width: 104, height: 16, rx: 8 }));
    svg.appendChild(svgEl('rect', { class: 'tbg-pillar', x: 182, y: PIVOT_Y, width: 16, height: 150, rx: 6 }));
    this._beam = svgEl('g', { class: 'tbg-beam' });
    // Two arms out of a round hub, the way the kit's balance is drawn: the hub
    // cap covers the arms' inner ends at every tilt, so nothing ever pokes out.
    this._beam.appendChild(svgEl('rect', { class: 'tbg-beam__bar', x: 92, y: 52, width: 84, height: 12, rx: 6 }));
    this._beam.appendChild(svgEl('rect', { class: 'tbg-beam__bar', x: 204, y: 52, width: 84, height: 12, rx: 6 }));
    svg.appendChild(this._beam);
    // The hub is the scale's face: a cap with two eyes and a mouth, as the kit
    // puts a face on a balance pivot. It smiles until a weigh tips the pans.
    this._hub = svgEl('g', { class: 'tbg-hub' });
    this._hub.appendChild(svgEl('circle', { class: 'tbg-hub__cap', cx: PIVOT_X, cy: PIVOT_Y, r: 17 }));
    this._hub.appendChild(svgEl('ellipse', { class: 'tbg-eye', cx: PIVOT_X - 6, cy: PIVOT_Y - 4, rx: 3.4, ry: 4.2 }));
    this._hub.appendChild(svgEl('ellipse', { class: 'tbg-eye', cx: PIVOT_X + 6, cy: PIVOT_Y - 4, rx: 3.4, ry: 4.2 }));
    this._hub.appendChild(svgEl('path', { class: 'tbg-mouth tbg-mouth--smile', d: `M ${PIVOT_X - 5.5} ${PIVOT_Y + 6} Q ${PIVOT_X} ${PIVOT_Y + 11} ${PIVOT_X + 5.5} ${PIVOT_Y + 6}` }));
    this._hub.appendChild(svgEl('path', { class: 'tbg-mouth tbg-mouth--worry', d: `M ${PIVOT_X - 5.5} ${PIVOT_Y + 10} Q ${PIVOT_X} ${PIVOT_Y + 5.5} ${PIVOT_X + 5.5} ${PIVOT_Y + 10}` }));
    svg.appendChild(this._hub);
    this._strL = svgEl('line', { class: 'tbg-string' });
    this._strR = svgEl('line', { class: 'tbg-string' });
    svg.appendChild(this._strL);
    svg.appendChild(this._strR);
    this._panL = this._makePan();
    this._panR = this._makePan();
    svg.appendChild(this._panL);
    svg.appendChild(this._panR);
    this._svg = svg;
    this._app.appendChild(svg);
  }

  _makePan() {
    const g = svgEl('g', { class: 'tbg-pan' });
    g.appendChild(svgEl('path', { class: 'tbg-tray', d: `M ${-TRAY_HALF} 0 L ${-TRAY_HALF + 12} 13 L ${TRAY_HALF - 12} 13 L ${TRAY_HALF} 0` }));
    return g;
  }

  /* ------------------------------------------------------------------ panel */

  _buildPanel() {
    const panel = el('div', 'sim-card tbg-panel');

    const line = el('div', 'tbg-line');
    line.appendChild(el('span', 'tbg-line__label', 'cancelled product'));
    this._product = el('span', 'tbg-product', '');
    this._product.id = 'product';
    line.appendChild(this._product);
    this._hint = el('span', 'tbg-hint', 'tap the tail chip on the card to cancel it');
    line.appendChild(this._hint);
    panel.appendChild(line);

    const row = el('div', 'tbg-line');
    const step = el('div', 'tbg-step');
    this._stepLabel = el('span', 'tbg-step__label', 'n');
    step.appendChild(this._stepLabel);
    this._down = this._stepButton('−', 'down', 'one less');
    step.appendChild(this._down);
    const field = el('span', 'tbg-step__field');
    this._input = el('input', 'tbg-step__input');
    this._input.id = 'unknown';
    this._input.type = 'number';
    this._input.setAttribute('aria-label', 'the unknown on the balance');
    this._input.addEventListener('input', () => this._onValue());
    this._input.addEventListener('change', () => this._onValue());
    field.appendChild(this._input);
    this._q = el('span', 'sim-q', '?');
    field.appendChild(this._q);
    step.appendChild(field);
    this._up = this._stepButton('+', 'up', 'one more');
    step.appendChild(this._up);
    row.appendChild(step);

    this._weighBtn = el('button', 'tbg-btn', 'Weigh');
    this._weighBtn.type = 'button';
    this._weighBtn.setAttribute('data-region', 'weigh');
    this._weighBtn.addEventListener('click', () => this._weigh());
    row.appendChild(this._weighBtn);
    panel.appendChild(row);

    this._detail = el('p', 'tbg-detail', '');
    this._detail.id = 'detail';
    panel.appendChild(this._detail);
    this._app.appendChild(panel);
  }

  _stepButton(label, region, aria) {
    const b = el('button', 'tbg-step__btn', label);
    b.type = 'button';
    b.setAttribute('data-region', region);
    b.setAttribute('aria-label', aria);
    b.addEventListener('click', () => this._bump(region === 'up' ? 1 : -1));
    return b;
  }

  /* ------------------------------------------------------------------ cards */

  // The fraction card on the left pan: a numerator, a fraction bar, and the
  // shared tail as a chip the learner can tap to cancel.
  _buildCards() {
    const l = this._panL;
    l.appendChild(svgEl('rect', { class: 'tbg-card tbg-card--left', x: -CARD_W / 2, y: -CARD_H, width: CARD_W, height: CARD_H, rx: 12 }));
    this._num = svgEl('text', { class: 'tbg-num', x: 0, y: -CARD_H + 26 });
    l.appendChild(this._num);
    l.appendChild(svgEl('line', { class: 'tbg-bar', x1: -46, y1: -CARD_H + 40, x2: 46, y2: -CARD_H + 40 }));
    this._chip = svgEl('g', { class: 'tbg-chip', 'data-region': 'tail', role: 'button', tabindex: '0' });
    this._chip.appendChild(svgEl('rect', { class: 'tbg-chip__box', x: -58, y: -CARD_H + 48, width: 116, height: 34, rx: 9 }));
    this._chipText = svgEl('text', { class: 'tbg-chip__text', x: 0, y: -CARD_H + 65 });
    this._chip.appendChild(this._chipText);
    this._chip.appendChild(svgEl('line', { class: 'tbg-strike', x1: -50, y1: -CARD_H + 65, x2: 50, y2: -CARD_H + 65 }));
    this._chip.addEventListener('click', () => this._cancel());
    // The chip is an SVG group, so it has no HTMLElement.click(): give it one so a
    // driver (or a keyboard user pressing Enter) can activate it by calling it.
    this._chip.click = () => this._cancel();
    l.appendChild(this._chip);

    const r = this._panR;
    r.appendChild(svgEl('rect', { class: 'tbg-card tbg-card--right', x: -CARD_W / 2, y: -RIGHT_CARD_H, width: CARD_W, height: RIGHT_CARD_H, rx: 12 }));
    this._target = svgEl('text', { class: 'tbg-target', x: 0, y: -RIGHT_CARD_H / 2, id: 'target' });
    r.appendChild(this._target);
  }

  // A round opens with nothing chosen: the chip reads "?", the tail is whole
  // again, and the product line is the fraction as written on the card.
  _openRound(i) {
    const r = ROUNDS[i];
    if (!this._num) this._buildCards();
    this._clearTween();
    this._round = i;
    this._value = null;
    this._cancelled = false;
    this._locked = false;
    this._last = null;
    this._deg = 0;
    this._markHeavy(null);
    this._hub.classList.remove('tbg-hub--worry');
    this._roundTag.textContent = `Round ${i + 1} of ${ROUND_COUNT}`;
    this._statusTag.textContent = 'not weighed yet';
    this._statusTag.className = 'sim-tag';
    this._num.textContent = r.num;
    this._chipText.textContent = r.den;
    this._chip.setAttribute('class', 'tbg-chip');
    this._target.textContent = r.targetText;
    this._target.setAttribute('class', r.product ? 'tbg-target tbg-target--long' : 'tbg-target');
    this._stepLabel.textContent = r.unknown;
    this._input.value = '';
    this._input.min = String(r.min);
    this._input.max = String(r.max);
    this._input.disabled = false;
    this._down.disabled = false;
    this._up.disabled = false;
    this._q.hidden = false;
    this._hint.hidden = false;
    this._weighBtn.textContent = 'Weigh';
    this._weighBtn.classList.remove('tbg-btn--solved');
    this._weighBtn.disabled = false;
    this._detail.textContent = '';
    this._paintProduct();
    this._placePans();
  }

  /* ------------------------------------------------------------------ input */

  _onValue() {
    if (this._locked) return;
    const raw = String(this._input.value || '').trim();
    const v = raw === '' ? null : Number(raw);
    this._value = (v == null || !Number.isFinite(v)) ? null : v;
    this._q.hidden = this._value != null;
    this._last = null;                       // the old verdict is stale now
    this._statusTag.textContent = 'not weighed yet';
    this._statusTag.className = 'sim-tag';
    this._detail.textContent = '';
    this._markHeavy(null);
    this._hub.classList.remove('tbg-hub--worry');
    this._tweenTo(0);                        // an unanswered balance sits level
    this._paintProduct();
  }

  _bump(d) {
    if (this._locked) return;
    const r = ROUNDS[this._round];
    let v = this._value;
    if (v == null) v = d > 0 ? r.min - 1 : r.max + 1;
    v = Math.min(r.max, Math.max(r.min, v + d));
    this._input.value = String(v);
    this._onValue();
  }

  // Tapping the tail chip strikes it: the shared factor is gone and the product
  // line turns symbolic.
  _cancel() {
    if (this._locked || this._cancelled) return;
    this._cancelled = true;
    this._chip.setAttribute('class', 'tbg-chip tbg-chip--done');
    this._hint.hidden = true;
    this._paintProduct();
  }

  /* ------------------------------------------------------------------ text */

  // The cancelled product: the surviving factors with the chosen number in
  // them, never the product's value. The value appears only after a weigh.
  _paintProduct() {
    const r = ROUNDS[this._round];
    const v = this._value;
    let text;
    if (!this._cancelled) {
      text = `${r.num} / ${r.den}`;
    } else if (v == null) {
      text = SYMBOLIC[this._round];
    } else if (r.product) {
      text = `${v} = ${r.product}`;
    } else {
      text = r.factors(v).join(' x ');
    }
    if (this._last && this._cancelled && !r.product && v != null) {
      text = `${text} = ${this._last.left}`;
    }
    this._product.textContent = text;
  }

  _leftValue(v) {
    return ROUNDS[this._round].factors(v).reduce((a, b) => a * b, 1);
  }

  // What the left pan really holds, written the way the card writes it.
  _leftDisplay() {
    const r = ROUNDS[this._round];
    if (r.product) return this._cancelled ? String(this._value) : `${this._value}/6!`;
    return String(this._leftValue(this._value));
  }

  // What the right pan holds: the target as the card writes it, and for round 4
  // the sum as it stands after the multiply-through.
  _rightDisplay() {
    const r = ROUNDS[this._round];
    return (this._cancelled && r.product) ? r.product : r.targetText;
  }

  _paintResult() {
    const last = this._last;
    if (!last) return;
    if (last.level) {
      this._statusTag.textContent = 'the pans rest level';
      this._statusTag.className = 'sim-tag tbg-ok';
      this._detail.textContent = `the left pan holds ${this._leftDisplay()} and the right holds ${this._rightDisplay()}.`;
    } else {
      const heavy = last.right > last.left ? 'right' : 'left';
      this._statusTag.textContent = `the pans tip: the ${heavy} pan is heavier`;
      this._statusTag.className = 'sim-tag tbg-warn';
      this._detail.textContent = `the left pan really holds ${this._leftDisplay()}; the right holds ${this._rightDisplay()}.`;
    }
  }

  /* ------------------------------------------------------------------ weigh */

  _weigh() {
    if (this._locked) {
      this._nextRound();
      return;
    }
    const r = ROUNDS[this._round];
    if (this._value == null) {
      this._statusTag.textContent = 'set the unknown first';
      this._statusTag.className = 'sim-tag tbg-warn';
      return;
    }
    if (this._value < r.min || this._value > r.max) {
      this._statusTag.textContent = `the stepper runs from ${r.min} to ${r.max}`;
      this._statusTag.className = 'sim-tag tbg-warn';
      return;
    }
    const left = this._leftValue(this._value);
    const right = r.target;
    const level = Math.abs(left - right) < 1e-9;
    this._last = { level, left, right };
    this._markHeavy(level ? null : (left > right ? this._panL : this._panR));
    this._hub.classList.toggle('tbg-hub--worry', !level);
    this._tweenTo(level ? 0 : this._tiltDeg(left, right));
    this._paintProduct();
    this._paintResult();
    if (level) this._lockRound();
  }

  // The tilt comes from the kit's balance law: it grows with the gap and
  // saturates, so a near miss leans a little and a wild guess leans a lot.
  _tiltDeg(left, right) {
    const rad = balanceTilt(left, right, { max: TILT_MAX, scale: right / 4 });
    const mag = Math.max(Math.abs(rad), TILT_FLOOR);
    return (rad < 0 ? -1 : 1) * mag * 180 / Math.PI;
  }

  // The heavier pan is marked with an orange tray, so a tip reads in one glance
  // and not only from the status chip.
  _markHeavy(pan) {
    this._panL.classList.toggle('tbg-pan--heavy', pan === this._panL);
    this._panR.classList.toggle('tbg-pan--heavy', pan === this._panR);
  }

  // A level rest locks the round: the controls go quiet and the one button
  // turns into "Next round". The fourth level rest ends the game.
  _lockRound() {
    this._locked = true;
    this._levelCount += 1;
    this._input.disabled = true;
    this._down.disabled = true;
    this._up.disabled = true;
    if (this._levelCount >= ROUND_COUNT) {
      this._solved = true;
      this._weighBtn.textContent = 'Solved';
      this._weighBtn.classList.add('tbg-btn--solved');
      this._weighBtn.disabled = true;
      this._statusTag.textContent = 'all four rounds rest level';
      this._statusTag.className = 'sim-tag tbg-ok';
      this._obj.textContent = 'You cancelled the tail, and the product was the answer.';
      this._detail.textContent = 'Every round weighed true: the cancelled product met the target each time.';
      burst(this._app);
      return;
    }
    this._weighBtn.textContent = 'Next round';
  }

  _nextRound() {
    this._openRound(this._round + 1);
  }

  /* ------------------------------------------------------------------ the beam */

  _tweenTo(deg) {
    const from = this._deg;
    this._clearTween();
    if (typeof setTimeout !== 'function') {
      this._deg = deg;
      this._placePans();
      return;
    }
    this._balTween = { from, to: deg, t0: nowMs(), dur: 620, ticks: 0 };
    this._balTimer = setTimeout(() => this._balStep(), 16);
  }

  _balStep() {
    const tw = this._balTween;
    if (!tw) return;
    tw.ticks += 1;
    const t = Math.min(1, (nowMs() - tw.t0) / tw.dur);
    const e = 1 - Math.pow(1 - t, 3);
    this._deg = tw.from + (tw.to - tw.from) * e;
    this._placePans();
    if (t >= 1 || tw.ticks > 120) {
      this._deg = tw.to;
      this._placePans();
      this._balTween = null;
      this._balTimer = null;
      return;
    }
    this._balTimer = setTimeout(() => this._balStep(), 16);
  }

  _clearTween() {
    if (this._balTimer != null) {
      clearTimeout(this._balTimer);
      this._balTimer = null;
    }
    this._balTween = null;
  }

  // The beam turns about its pivot; each pan hangs below its end on a vertical
  // string, and the cards stay upright.
  _placePans() {
    const a = this._deg * Math.PI / 180;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const end = (x) => ({
      x: PIVOT_X + (x - PIVOT_X) * cos,
      y: PIVOT_Y + (x - PIVOT_X) * sin,
    });
    const left = end(END_L);
    const right = end(END_R);
    this._beam.setAttribute('transform', `rotate(${this._deg} ${PIVOT_X} ${PIVOT_Y})`);
    this._strL.setAttribute('x1', left.x);
    this._strL.setAttribute('y1', left.y);
    this._strL.setAttribute('x2', left.x);
    this._strL.setAttribute('y2', left.y + STRUT);
    this._strR.setAttribute('x1', right.x);
    this._strR.setAttribute('y1', right.y);
    this._strR.setAttribute('x2', right.x);
    this._strR.setAttribute('y2', right.y + STRUT);
    this._panL.setAttribute('transform', `translate(${left.x} ${left.y + STRUT})`);
    this._panR.setAttribute('transform', `translate(${right.x} ${right.y + STRUT})`);
  }

  /* ------------------------------------------------------------------ the game */

  // The game is solved only when every round has rested level, in order.
  checkObjective() {
    if (this._levelCount < ROUND_COUNT) return null;
    return { ok: true };
  }

  // What a test may read.
  testState() {
    return {
      stage: 0,
      round: this._round,
      value: this._value,
      cancelled: this._cancelled,
      levelCount: this._levelCount,
      solved: this._solved,
      lastLevel: this._last ? this._last.level : null,
      lastLeft: this._last ? this._last.left : null,
    };
  }

  // True only while the beam is still turning, and never for longer than the
  // tilt itself can last: the beam always comes to rest.
  busy() {
    if (this._balTween == null) return false;
    return this._balTween.ticks < 120 && (nowMs() - this._balTween.t0) < 1500;
  }

  destroy() {
    this._clearTween();
    super.destroy();
  }
}

