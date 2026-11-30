/**
 * ComboMenuGameScene - the L01 mini-game (mini-game@1, tie level L2).
 * Three orders from the school office. The learner is the canteen manager:
 * each order names a target number, and the manager sets how many items each
 * category offers (1-6). The size of the whole menu is HIDDEN until the board
 * is printed, so the learner has to work the number out first. A print that
 * misses states the learner's own count against the order's target; a print
 * that hits wins the round and the next order card arrives.
 * The win condition IS the rule (product of the shelves, or product plus the
 * third shelf): nothing on the board names a rule and the target's
 * factorisation is never shown.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withChallenge } from 'simulations/base/ChallengeMode.js';

const MIN_COUNT = 1;
const MAX_COUNT = 6;

// The chip letters: one chip per item on the shelf, so the learner sees HOW
// MANY items each category offers, never a count that is the menu's size.
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

// The canteen manager: a face, a hat and a hand on a clipboard. Drawn with
// flat fills so it reads the same in the dark and the light theme.
const MANAGER_SVG = [
  '<svg class="cmg-manager" viewBox="0 0 64 64" role="img" aria-label="the canteen manager holding a clipboard">',
  '<circle cx="32" cy="32" r="31" fill="var(--sim-bg-cell)" stroke="var(--sim-stroke)"/>',
  '<path d="M11 64C11 47 21 42 32 42s21 5 21 22z" fill="var(--sim-series-8)"/>',
  '<path d="M26 32h12v14H26z" fill="var(--cmg-skin)"/>',
  '<circle cx="32" cy="27" r="11" fill="var(--cmg-skin)"/>',
  '<path d="M21 27a11 11 0 0 1 22 0c-1-6-5-8-11-8s-10 2-11 8z" fill="var(--sim-series-5)"/>',
  '<circle cx="27.5" cy="28.5" r="1.7" fill="var(--sim-label)"/>',
  '<circle cx="36.5" cy="28.5" r="1.7" fill="var(--sim-label)"/>',
  '<path d="M28 32.5q4 3.5 8 0" stroke="var(--sim-label)" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
  '<rect x="40" y="38" width="17" height="21" rx="2.5" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="1.4"/>',
  '<rect x="44" y="34" width="9" height="5" rx="2" fill="var(--sim-stroke)"/>',
  '<path d="M43 45h11M43 50h11M43 55h7" stroke="var(--sim-stroke)" stroke-width="1.4" stroke-linecap="round"/>',
  '<circle cx="40" cy="47" r="4" fill="var(--cmg-skin)"/>',
  '</svg>',
].join('');

// The three orders. Each names its shelves, how the count is built and the
// target the office asked for.
//   round 1: starters x mains x desserts = 24
//   round 2: snacks x drinks + thalis = 30
//   round 3: starters x mains x desserts = 20, at least 2 of every shelf
const ROUNDS = [
  {
    cats: [['starters', 'Starter'], ['mains', 'Main'], ['desserts', 'Dessert']],
    build: 'product',
    target: 24,
    unit: 'combos',
    orderLine: '24 three-course meals',
    orderDetail: 'one starter, one main and one dessert on every plate',
  },
  {
    cats: [['snacks', 'Snack'], ['drinks', 'Drink'], ['thalis', 'Thali']],
    build: 'snackDrinkPlusThali',
    target: 30,
    unit: 'orders',
    orderLine: '30 ways to order',
    orderDetail: 'a snack-and-drink combo OR a single thali',
  },
  {
    cats: [['starters', 'Starter'], ['mains', 'Main'], ['desserts', 'Dessert']],
    build: 'product',
    target: 20,
    min: 2,
    unit: 'combos',
    orderLine: '20 three-course meals',
    orderDetail: 'one starter, one main and one dessert on every plate, with at least 2 of everything',
  },
];

const CSS = `
.cmg { display: flex; flex-direction: column; gap: var(--sim-space-3); --cmg-skin: color-mix(in oklab, var(--sim-series-8) 55%, var(--sim-bg-surface)); }
.cmg-head { display: flex; align-items: center; justify-content: space-between; gap: var(--sim-space-2); flex-wrap: wrap; }
.cmg-pips { display: flex; align-items: center; gap: var(--sim-space-2); }
.cmg-pip { display: inline-flex; align-items: center; justify-content: center; min-width: 32px; height: 30px; padding: 0 var(--sim-space-2); border: var(--sim-border); border-radius: var(--sim-radius-pill); background: var(--sim-bg-cell); color: var(--sim-label-muted); font-size: var(--sim-text-sm); font-weight: 700; }
.cmg-pip--on { border-color: var(--sim-good); background: color-mix(in oklab, var(--sim-good) 18%, var(--sim-bg-surface)); color: var(--sim-label); }
.cmg-pip--on::before { content: ''; display: block; width: 7px; height: 12px; border: solid currentColor; border-width: 0 3px 3px 0; transform: rotate(45deg); margin-top: -4px; }
.cmg-cols { display: flex; align-items: stretch; gap: var(--sim-space-3); flex-wrap: wrap; }
.cmg-board { flex: 1 1 380px; min-width: 0; display: flex; flex-direction: column; gap: var(--sim-space-2); padding: var(--sim-space-3); }
.cmg-board-head { display: flex; align-items: baseline; justify-content: space-between; gap: var(--sim-space-2); flex-wrap: wrap; }
.cmg-board-note { font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.cmg-foot { display: flex; align-items: center; gap: var(--sim-space-2); margin-top: auto; padding-top: var(--sim-space-2); border-top: 1px solid var(--sim-stroke); }
.cmg-manager { width: 54px; height: 54px; flex: 0 0 auto; }
.cmg-foot-text { margin: 0; font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.cmg-shelf { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: 'name step' 'chips chips'; align-items: center; column-gap: var(--sim-space-2); row-gap: var(--sim-space-1); padding: var(--sim-space-2); border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-surface); }
.cmg-shelf-name { grid-area: name; font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label); }
.cmg-chips { grid-area: chips; min-width: 0; display: flex; flex-wrap: wrap; gap: var(--sim-space-1); }
.cmg-chip { display: inline-flex; align-items: center; justify-content: center; min-width: 38px; height: 26px; padding: 0 var(--sim-space-1); border: var(--sim-border); border-radius: var(--sim-radius-sm); background: var(--sim-bg-cell); color: var(--sim-label); font-size: var(--sim-text-sm); white-space: nowrap; }
.cmg-step { grid-area: step; justify-self: end; display: flex; align-items: center; gap: var(--sim-space-1); }
.cmg-btn { font: inherit; font-size: var(--sim-text-md); font-weight: 700; min-width: 40px; height: 36px; padding: 0 var(--sim-space-2); border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-surface); color: var(--sim-label); cursor: pointer; }
.cmg-btn:disabled { color: var(--sim-label-muted); background: var(--sim-bg-cell); cursor: default; }
.cmg-btn:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.cmg-num { min-width: 26px; text-align: center; font-size: var(--sim-text-lg); font-weight: 700; }
.cmg-side { flex: 0 0 300px; display: flex; flex-direction: column; gap: var(--sim-space-2); }
.cmg-order { padding: var(--sim-space-3); }
.cmg-eyebrow { display: inline-block; margin: 0 0 var(--sim-space-1) 0; padding: 1px var(--sim-space-2); border: var(--sim-border); border-radius: var(--sim-radius-pill); background: var(--sim-bg-cell); color: var(--sim-label-muted); font-size: var(--sim-text-sm); font-weight: 700; }
.cmg-order-line { margin: var(--sim-space-1) 0 0; font-size: var(--sim-text-lg); font-weight: 700; }
.cmg-order-detail { margin: var(--sim-space-1) 0 0; font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.cmg-strip-label { margin: 0; font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label-muted); }
.cmg-strip { flex: 1 1 auto; min-height: 62px; padding: var(--sim-space-2) var(--sim-space-3); border: 2px dashed var(--sim-stroke); border-radius: var(--sim-radius-md); background: var(--sim-bg-cell); display: flex; align-items: center; }
.cmg-strip--miss { border-style: solid; border-color: var(--sim-warning); background: color-mix(in oklab, var(--sim-warning) 12%, var(--sim-bg-surface)); }
.cmg-strip-text { margin: 0; font-size: var(--sim-text-lg); font-weight: 700; color: var(--sim-label); }
.cmg-print { font: inherit; font-size: var(--sim-text-md); font-weight: 700; min-height: 44px; padding: 0 var(--sim-space-3); border: var(--sim-border); border-radius: var(--sim-radius-md); background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface)); color: var(--sim-label); cursor: pointer; }
.cmg-print:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.cmg-msg { margin: 0; min-height: 22px; font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.cmg-msg--good { display: flex; align-items: center; gap: var(--sim-space-2); padding: var(--sim-space-2) var(--sim-space-3); border: 2px solid var(--sim-good); border-radius: var(--sim-radius-md); background: color-mix(in oklab, var(--sim-good) 18%, var(--sim-bg-surface)); color: var(--sim-label); font-size: var(--sim-text-md); font-weight: 700; }
.cmg-msg--good::before { content: ''; display: block; flex: 0 0 auto; width: 8px; height: 13px; border: solid currentColor; border-width: 0 3px 3px 0; transform: rotate(45deg); margin-top: -3px; }
.sim-dom-root--portrait .cmg-cols { flex-direction: column; }
.sim-dom-root--portrait .cmg-side { flex: 1 1 auto; width: 100%; }
.sim-dom-root--portrait .cmg-board-note { display: none; }
.sim-dom-root--portrait .cmg-manager { width: 46px; height: 46px; }
`;

export class ComboMenuGameScene extends withChallenge(DomSimulation) {
  static WIDTH = 760;
  static HEIGHT = 540;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 900;
  static FIT = true;
  static ARIA_LABEL =
    'The canteen manager board: three shelves of chips, one shelf per category, each with a minus and a plus stepper, ' +
    'an order card from the school office beside them, and a button that prints the board - the printed strip then ' +
    'shows how many combos the board makes.';
  static CONTROLS = [];
  static OBJECTIVE = { prompt: { en: 'Set each category count so the printed board meets the order exactly.' } };
  static SCORING = { tolerance: 0 };

  constructor(container, config) {
    super(container, config);
    this._round = 0;
    this._counts = [MIN_COUNT, MIN_COUNT, MIN_COUNT];
    this._won = [];
    this._phase = 'play';
    this._strip = '';
    this._stripTone = '';
    this._msg = '';
    this._msgTone = '';
  }

  async setup() {
    await super.setup();
    this.render({ css: CSS });
    this._build();
    this._paint();
  }

  _build() {
    const wrap = document.createElement('div');
    wrap.className = 'cmg';

    const head = document.createElement('div');
    head.className = 'cmg-head';
    const tag = document.createElement('span');
    tag.className = 'sim-tag sim-tag--accent';
    tag.textContent = 'canteen board';
    const pips = document.createElement('div');
    pips.className = 'cmg-pips';
    this._pips = [];
    for (let i = 0; i < ROUNDS.length; i += 1) {
      const pip = document.createElement('span');
      pip.className = 'cmg-pip';
      pip.id = 'cmg-pip-' + i;
      pip.setAttribute('aria-label', 'order ' + (i + 1) + ' of ' + ROUNDS.length);
      pips.appendChild(pip);
      this._pips.push(pip);
    }
    head.appendChild(tag);
    head.appendChild(pips);
    wrap.appendChild(head);

    const cols = document.createElement('div');
    cols.className = 'cmg-cols';

    const board = document.createElement('section');
    board.className = 'sim-card cmg-board';

    const boardHead = document.createElement('div');
    boardHead.className = 'cmg-board-head';
    const boardTitle = document.createElement('h3');
    boardTitle.className = 'sim-title';
    boardTitle.textContent = 'The canteen board';
    const boardNote = document.createElement('span');
    boardNote.className = 'cmg-board-note';
    boardNote.textContent = 'one shelf per category';
    boardHead.appendChild(boardTitle);
    boardHead.appendChild(boardNote);
    board.appendChild(boardHead);

    this._shelves = [];
    for (let i = 0; i < 3; i += 1) {
      const shelf = document.createElement('div');
      shelf.className = 'cmg-shelf';

      const name = document.createElement('span');
      name.className = 'cmg-shelf-name';
      shelf.appendChild(name);

      const chips = document.createElement('div');
      chips.className = 'cmg-chips';
      chips.id = 'cmg-chips-' + i;
      shelf.appendChild(chips);

      const step = document.createElement('div');
      step.className = 'cmg-step';
      const dec = document.createElement('button');
      dec.type = 'button';
      dec.className = 'cmg-btn';
      dec.id = 'cmg-dec-' + i;
      dec.textContent = '-';
      dec.addEventListener('click', () => this._setCount(i, this._counts[i] - 1));
      const num = document.createElement('span');
      num.className = 'cmg-num';
      num.id = 'cmg-num-' + i;
      const inc = document.createElement('button');
      inc.type = 'button';
      inc.className = 'cmg-btn';
      inc.id = 'cmg-inc-' + i;
      inc.textContent = '+';
      inc.addEventListener('click', () => this._setCount(i, this._counts[i] + 1));
      step.appendChild(dec);
      step.appendChild(num);
      step.appendChild(inc);
      shelf.appendChild(step);

      board.appendChild(shelf);
      this._shelves.push({ name, chips, num, dec, inc });
    }

    const foot = document.createElement('div');
    foot.className = 'cmg-foot';
    foot.innerHTML = MANAGER_SVG;
    const footText = document.createElement('p');
    footText.className = 'cmg-foot-text';
    footText.textContent = 'Set how many items each shelf offers, then print the board for the school office.';
    foot.appendChild(footText);
    board.appendChild(foot);

    cols.appendChild(board);

    const side = document.createElement('div');
    side.className = 'cmg-side';

    const order = document.createElement('article');
    order.className = 'sim-card cmg-order';
    const eyebrow = document.createElement('span');
    eyebrow.className = 'cmg-eyebrow';
    eyebrow.textContent = 'from the school office';
    order.appendChild(eyebrow);
    this._orderTitle = document.createElement('h3');
    this._orderTitle.className = 'sim-title';
    this._orderTitle.id = 'cmg-order-title';
    this._orderLine = document.createElement('p');
    this._orderLine.className = 'cmg-order-line';
    this._orderLine.id = 'cmg-order-line';
    this._orderDetail = document.createElement('p');
    this._orderDetail.className = 'cmg-order-detail';
    this._orderDetail.id = 'cmg-order-detail';
    order.appendChild(this._orderTitle);
    order.appendChild(this._orderLine);
    order.appendChild(this._orderDetail);
    side.appendChild(order);

    const stripLabel = document.createElement('p');
    stripLabel.className = 'cmg-strip-label';
    stripLabel.textContent = 'Printed board';
    side.appendChild(stripLabel);

    const strip = document.createElement('div');
    strip.className = 'cmg-strip';
    strip.id = 'cmg-strip';
    this._stripText = document.createElement('p');
    this._stripText.className = 'cmg-strip-text';
    this._stripText.id = 'cmg-print-strip';
    strip.appendChild(this._stripText);
    side.appendChild(strip);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cmg-print';
    btn.id = 'cmg-print';
    btn.textContent = 'Print the board';
    btn.addEventListener('click', () => this._onPrint());
    side.appendChild(btn);
    this._btn = btn;

    this._msgEl = document.createElement('p');
    this._msgEl.className = 'cmg-msg';
    this._msgEl.id = 'cmg-msg';
    this._msgEl.setAttribute('aria-live', 'polite');
    side.appendChild(this._msgEl);

    cols.appendChild(side);
    wrap.appendChild(cols);
    this.root.appendChild(wrap);
  }

  /** The count the board would print, from the learner's own shelf counts. */
  _count() {
    const round = ROUNDS[this._round];
    const c = this._counts;
    if (round.build === 'snackDrinkPlusThali') return c[0] * c[1] + c[2];
    return c[0] * c[1] * c[2];
  }

  _setCount(i, v) {
    if (this._phase !== 'play') return;
    const next = Math.max(MIN_COUNT, Math.min(MAX_COUNT, v));
    if (next === this._counts[i]) return;
    this._counts[i] = next;
    // The board has changed, so the last print is void: the count goes back to
    // being hidden until the board is printed again.
    this._strip = '';
    this._stripTone = '';
    this._msg = '';
    this._msgTone = '';
    this._paint();
  }

  _onPrint() {
    if (this._phase !== 'play') return;
    const round = ROUNDS[this._round];
    const n = this._count();
    const tooFew = round.min && this._counts.some((v) => v < round.min);
    if (tooFew) {
      // The number is right but the order asked for at least 2 of every shelf.
      this._strip = 'Your board prints ' + n + ' ' + round.unit + ', but the order asks for at least ' + round.min + ' of everything.';
      this._stripTone = 'miss';
      this._msg = '';
      this._msgTone = '';
      this._paint();
      return;
    }
    if (n !== round.target) {
      this._strip = 'Your board prints ' + n + ' ' + round.unit + '. The order asked for ' + round.target + '.';
      this._stripTone = 'miss';
      this._msg = '';
      this._msgTone = '';
      this._paint();
      return;
    }
    // The order is met: the pip turns green and the next order card arrives.
    this._won[this._round] = true;
    const met = 'Order ' + (this._round + 1) + ' of ' + ROUNDS.length + ' is met.';
    if (this._round === ROUNDS.length - 1) {
      this._phase = 'done';
      this._strip = '';
      this._stripTone = '';
      this._msg = met;
      this._msgTone = 'good';
      this._btn.textContent = 'All orders met';
      this._btn.disabled = true;
      this._paint();
      this.requestCheck?.();
      return;
    }
    this._loadRound(this._round + 1);
    this._msg = met;
    this._msgTone = 'good';
    this._paint();
  }

  _loadRound(i) {
    this._round = i;
    this._counts = [MIN_COUNT, MIN_COUNT, MIN_COUNT];
    this._phase = 'play';
    this._strip = '';
    this._stripTone = '';
    this._msg = '';
    this._msgTone = '';
    this._btn.textContent = 'Print the board';
    this._btn.disabled = false;
    this._paint();
  }

  _paint() {
    if (!this._shelves) return;
    const round = ROUNDS[this._round];

    this._orderTitle.textContent = 'Order ' + (this._round + 1) + ' of ' + ROUNDS.length;
    this._orderLine.textContent = round.orderLine;
    this._orderDetail.textContent = round.orderDetail;

    for (let i = 0; i < 3; i += 1) {
      const s = this._shelves[i];
      s.name.textContent = round.cats[i][1] + 's';
      s.num.textContent = String(this._counts[i]);
      s.dec.disabled = this._counts[i] <= MIN_COUNT;
      s.inc.disabled = this._counts[i] >= MAX_COUNT;
      s.dec.setAttribute('aria-label', 'one fewer ' + round.cats[i][1].toLowerCase());
      s.inc.setAttribute('aria-label', 'one more ' + round.cats[i][1].toLowerCase());
      s.chips.replaceChildren();
      for (let k = 0; k < this._counts[i]; k += 1) {
        const chip = document.createElement('span');
        chip.className = 'cmg-chip';
        chip.textContent = round.cats[i][1] + ' ' + LETTERS[k];
        chip.setAttribute('aria-label', round.cats[i][1].toLowerCase() + ' ' + LETTERS[k]);
        s.chips.appendChild(chip);
      }
    }

    for (let i = 0; i < this._pips.length; i += 1) {
      const pip = this._pips[i];
      const on = !!this._won[i];
      pip.classList.toggle('cmg-pip--on', on);
      pip.textContent = on ? '' : String(i + 1);
    }

    const strip = this.root.querySelector('#cmg-strip');
    if (strip) strip.classList.toggle('cmg-strip--miss', this._stripTone === 'miss');
    if (this._stripText) {
      this._stripText.textContent = this._strip;
    }
    if (this._msgEl) {
      this._msgEl.textContent = this._msg;
      this._msgEl.classList.toggle('cmg-msg--good', this._msgTone === 'good');
    }
    // The chips grow with the counts, so the board's height changes under the
    // learner's hands: re-measure the frame so the board is never clipped.
    this.relayout();
  }

  checkObjective() {
    if (this._won.filter(Boolean).length < ROUNDS.length) return null;
    return { ok: true, hint: 'All three orders are met.' };
  }

  resetChallenge() {
    super.resetChallenge();
    this._won = [];
    this._loadRound(0);
  }

  testState() {
    const round = ROUNDS[this._round];
    return {
      stage: this._round,
      picked: this._counts.join(','),
      locked: this._won.filter(Boolean).length,
      counts: this._counts.slice(),
      count: this._count(),
      target: round.target,
      unit: round.unit,
      phase: this._phase,
      strip: this._strip,
      printed: !!this._strip,
      msg: this._msg,
      text: [
        this._orderLine ? this._orderLine.textContent : '',
        this._orderDetail ? this._orderDetail.textContent : '',
        this._stripText ? this._stripText.textContent : '',
        this._msgEl ? this._msgEl.textContent : '',
      ].join(' '),
    };
  }
}
