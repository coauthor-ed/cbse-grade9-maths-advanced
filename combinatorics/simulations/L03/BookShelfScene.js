/**
 * BookShelfScene - L03 s01, "Four books, and every order counts".
 *
 * Four book spines stand side by side on a shelf. Tap any two of them and they trade places.
 * Every arrangement the learner reaches gets one card in the log column beside the shelf; an
 * arrangement that is already in the log only flashes its card. From the second beat a row of
 * four chips counts up to the choices left at each place (four, then three, then two, then one) -
 * the counting argument behind the log. The scene never prints a total.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withClock } from 'simulations/base/kit/SimClock.js';
import { countUp } from 'simulations/base/kit/SimMorphSpec.js';
import { SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';

const W = 660;
const H = 480;

// The four books. Fixed identities; the shelf holds them in an order, and the order is the thing
// that changes. tone picks the series colour, code is the short label a log card shows.
const BOOKS = [
  { name: 'Recipe book', code: 'Re', tone: 1 },
  { name: 'Cricket annual', code: 'Cr', tone: 2 },
  { name: 'Space atlas', code: 'Sa', tone: 3 },
  { name: 'Comic', code: 'Co', tone: 4 },
];

// Choices left at the first, second, third and fourth place. The chip row shows these, in order.
const CHOICES = [4, 3, 2, 1];

// How many arrangements four books can sit in: 4 x 3 x 2 x 1. Never printed.
const TOTAL = BOOKS.length * (BOOKS.length - 1) * (BOOKS.length - 2) * (BOOKS.length - 3);

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],   // the shelf and an empty log
  [{ idx: 1, dwellMs: null }],   // the choice chips count up beside the log
  [{ idx: 2, dwellMs: null }],   // the log holds every order found so far
];

const PROMPTS = [
  'tap two books to swap them',
  'a new order gets a card',
  'the log does not say how many are missing',
];

const NOTES = [
  'One card for every new arrangement; an arrangement you already have only flashes.',
  'The chips count the choices left at each place, not the cards in the log.',
  'The log shows the orders you have found; it does not say how many are left.',
];

const ROLL = 1.05;       // seconds of the chip count-up
const STAGGER = 0.18;     // seconds between chips starting
const CHIP_DUR = 0.5;     // seconds per chip

const CSS = `
.bk-root { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr); grid-template-rows: minmax(0, 1fr) auto;
  gap: var(--sim-space-4); min-height: 100%; }
.bk-col { display: flex; flex-direction: column; gap: var(--sim-space-3); min-width: 0; min-height: 0; }
.bk-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: var(--sim-space-2); }
.bk-head > .sim-title { white-space: nowrap; }
.bk-head--stack { flex-direction: column; align-items: flex-start; gap: 2px; }
.bk-prompt { flex: 1 1 140px; text-align: right; font: var(--sim-text-sm)/1.2 var(--sim-font); color: var(--sim-label-muted); }
.bk-head--stack > .bk-prompt { flex: 0 0 auto; text-align: left; }
.bk-shelf { flex: 1 1 auto; display: flex; flex-direction: column; gap: var(--sim-space-2); min-height: 0; }
.bk-niche { flex: 1 1 auto; display: flex; flex-direction: column; justify-content: flex-end; gap: 0;
  min-height: 0; padding: var(--sim-space-2) 6px 0; border: var(--sim-border); border-radius: var(--sim-radius-md);
  background: color-mix(in oklab, var(--sim-bg-deep) 45%, transparent); }
.bk-books { flex: 1 1 auto; display: flex; flex-wrap: nowrap; gap: 4px; align-items: stretch; min-height: 0; }
.bk-book { flex: 1 1 0; min-width: 0; min-height: 132px; display: flex; flex-direction: column; align-items: stretch; gap: 0;
  padding: 0; border: 0; border-radius: var(--sim-radius-sm); background: transparent; color: var(--sim-label);
  font: inherit; text-align: center; cursor: pointer;
  transition: transform .2s ease, box-shadow .2s ease, outline-color .2s ease; }
.bk-book--picked { transform: translateY(-7px); box-shadow: 0 7px 12px color-mix(in oklab, var(--sim-label) 32%, transparent); }
.bk-book--picked .bk-band { outline: 3px solid var(--sim-label); outline-offset: 1px;
  box-shadow: 0 0 0 4px color-mix(in oklab, var(--sim-label) 20%, transparent); }
.bk-book--moved { animation: bk-move .34s ease-out 1; }
@keyframes bk-move { 0% { transform: translateY(-10px) scale(1.04); } 100% { transform: none; } }
.bk-band { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; justify-content: flex-end; gap: 0;
  padding: var(--sim-space-2) 2px var(--sim-space-1); border-radius: 6px 6px 3px 3px; background: var(--sim-series-1);
  box-shadow: inset 0 14px 0 color-mix(in oklab, var(--sim-bg-deep) 28%, transparent); }
.bk-band--2 { background: var(--sim-series-2); }
.bk-band--3 { background: var(--sim-series-3); }
.bk-band--4 { background: var(--sim-series-4); }
.bk-plate { width: 100%; display: flex; flex-direction: column; gap: 1px; padding: 5px 2px 6px;
  border-radius: 6px; background: var(--sim-bg-surface); }
.bk-name { font: 700 var(--sim-text-sm)/1.15 var(--sim-font); color: var(--sim-label);
  letter-spacing: -0.4px; word-break: normal; overflow-wrap: break-word; }
.bk-code { font: var(--sim-text-sm)/1.1 var(--sim-font); color: var(--sim-label-muted); }
.bk-plank { height: 12px; border-radius: 0 0 var(--sim-radius-sm) var(--sim-radius-sm); background: var(--sim-stroke);
  box-shadow: inset 0 4px 0 color-mix(in oklab, var(--sim-label) 26%, transparent); }
.bk-log { flex: 1 1 auto; display: flex; flex-direction: column; gap: var(--sim-space-2); min-width: 0; min-height: 0; }
.bk-lmeta { display: flex; align-items: center; gap: var(--sim-space-2); }
.bk-loglist { flex: 1 1 auto; display: flex; flex-direction: column; gap: var(--sim-space-1); min-height: 90px;
  padding: var(--sim-space-1); border: var(--sim-border); border-radius: var(--sim-radius-md);
  background-color: var(--sim-bg-deep);
  background-image: repeating-linear-gradient(to bottom, transparent 0 25px,
    color-mix(in oklab, var(--sim-label-muted) 30%, transparent) 25px 27px);
  overflow-y: auto; overflow-x: hidden; }
.bk-empty { flex: 1 1 auto; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
  text-align: center; padding: var(--sim-space-3); background: var(--sim-bg-cell);
  border: 1px dashed color-mix(in oklab, var(--sim-label-muted) 55%, transparent); border-radius: var(--sim-radius-md);
  font: var(--sim-text-sm)/1.3 var(--sim-font); color: var(--sim-label-muted); }
.bk-empty__mark { font-weight: 800; color: var(--sim-label); }
.bk-empty__hint { font: var(--sim-text-sm)/1.3 var(--sim-font); color: var(--sim-label-muted); }
.bk-ghost { display: flex; gap: var(--sim-space-1); opacity: .75; }
.bk-ghostcell { width: 30px; height: 18px; border: 1px dashed var(--sim-stroke); border-radius: 4px; }
.bk-order { display: flex; align-items: center; gap: var(--sim-space-1); padding: var(--sim-space-1) var(--sim-space-2);
  max-width: 100%; border: var(--sim-border); border-radius: var(--sim-radius-sm); background: var(--sim-bg-cell); }
.bk-order--flash { animation: bk-flash .9s ease-out 1; }
@keyframes bk-flash { 0% { background: var(--sim-warning); } 100% { background: var(--sim-bg-cell); } }
.bk-mini { flex: 0 0 auto; font: 700 var(--sim-text-sm)/1.2 var(--sim-font); padding: 1px 6px; border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-surface); border-left: 4px solid var(--sim-series-1); }
.bk-mini--2 { border-left-color: var(--sim-series-2); }
.bk-mini--3 { border-left-color: var(--sim-series-3); }
.bk-mini--4 { border-left-color: var(--sim-series-4); }
.bk-done { display: inline-flex; align-items: center; padding: 1px 10px; border-radius: var(--sim-radius-pill);
  border: 2px solid var(--sim-good); font: 800 var(--sim-text-sm)/1.3 var(--sim-font); color: var(--sim-good); }
.bk-choices { display: flex; flex-direction: column; gap: var(--sim-space-2); }
.bk-chiprow { display: flex; flex-wrap: wrap; align-items: center; }
.bk-chip { min-width: 44px; text-align: center; font: 800 var(--sim-text-lg)/1.1 var(--sim-font); padding: var(--sim-space-1) var(--sim-space-2);
  border: var(--sim-border); border-radius: var(--sim-radius-pill); background: var(--sim-bg-cell); color: var(--sim-label);
  font-variant-numeric: tabular-nums; }
.bk-gap { font: var(--sim-text-sm)/1 var(--sim-font); }
.bk-cap { font: var(--sim-text-sm)/1.2 var(--sim-font); color: var(--sim-label-muted); }
.bk-note { grid-column: 1 / -1; margin: 0; }
.sim-dom-root--portrait .bk-root { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto auto; min-height: 0; }
.sim-dom-root--portrait .bk-log { flex: 0 0 auto; }
.sim-dom-root--portrait .bk-loglist { flex: 0 0 auto; max-height: 210px; }
.sim-dom-root--portrait .bk-niche { min-height: 210px; }
`;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

// The beat steps (one per beat) come from the base class's BEAT_STEP_MAP; the frame clock
// (the chip count-up) from withClock. The mixin is named in the extends line so the check
// tools can read the base class.
export class BookShelfScene extends withClock(DomSimulation) {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 800;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Four books on a shelf: a recipe book, a cricket annual, a space atlas and a comic. Tap any two books to swap '
    + 'them; every new arrangement of the four books adds a card to the order log beside the shelf, and an '
    + 'arrangement already in the log only flashes. A row of chips counts up to the choices left at each place.';
  static CONTROLS = [];

  async setup() {
    await super.setup();
    this._order = [0, 1, 2, 3];   // book index at each place on the shelf
    this._picked = -1;              // book index the learner picked, -1 for none
    this._logged = new Map();       // order key -> the card element in the log
    this._found = 0;                // cards in the log
    this._flashes = 0;              // times an order already in the log flashed
    this._flashCard = null;         // the card that is flashing right now
    this._flashTimer = 0;           // the timer that clears that flash
    this._lastFlash = '';           // the order key that flashed last
    this._lastAction = 'none';      // what the last swap did: 'new' or 'repeat'
    this._lastActionAddedCard = false;
    this._chips = [];               // the four chip elements, once built
    this._roll = false;             // the chip count-up is running
    this.render({ css: CSS });
    this.injectStyle(SIM_LOOK_DOM_CSS);
    this.root.appendChild(this._build());
    this.onStep(this.stepIndex ?? 0);
  }

  // ---- build (createElement only: the headless fake DOM cannot see inside an HTML mount) ----
  _build() {
    const root = el('div', 'bk-root');

    // left column: the shelf
    const left = el('div', 'bk-col');
    const shelf = el('div', 'sim-card bk-shelf');
    const head = el('div', 'bk-head bk-head--stack');
    head.appendChild(el('h3', 'sim-title', 'Your shelf'));
    this._promptEl = el('span', 'bk-prompt');
    head.appendChild(this._promptEl);
    shelf.appendChild(head);
    this._nicheEl = el('div', 'bk-niche');
    this._booksEl = el('div', 'bk-books');
    this._booksEl.setAttribute('role', 'group');
    this._booksEl.setAttribute('aria-label', 'the four books on the shelf');
    this._nicheEl.appendChild(this._booksEl);
    this._nicheEl.appendChild(el('div', 'bk-plank'));
    shelf.appendChild(this._nicheEl);
    left.appendChild(shelf);
    root.appendChild(left);

    // right column: the log, and under it the row of choice chips
    const right = el('div', 'bk-col');
    const log = el('div', 'sim-card bk-log');
    const lhead = el('div', 'bk-head');
    lhead.appendChild(el('h3', 'sim-title', 'Order log'));
    const lmeta = el('div', 'bk-lmeta');
    this._askEl = el('span', 'sim-q', '?');
    this._askEl.setAttribute('aria-label', 'how many orders are there in all?');
    this._askEl.hidden = true;
    lmeta.appendChild(this._askEl);
    this._doneEl = el('span', 'bk-done', 'complete');
    this._doneEl.hidden = true;
    lmeta.appendChild(this._doneEl);
    lhead.appendChild(lmeta);
    log.appendChild(lhead);
    this._logListEl = el('div', 'bk-loglist');
    this._logListEl.setAttribute('role', 'list');
    this._logListEl.setAttribute('aria-label', 'the orders you have found');
    this._emptyEl = el('div', 'bk-empty');
    this._emptyEl.appendChild(el('span', 'bk-empty__mark', 'no orders yet'));
    const ghost = el('div', 'bk-ghost');
    for (let i = 0; i < 4; i++) ghost.appendChild(el('span', 'bk-ghostcell'));
    this._emptyEl.appendChild(ghost);
    this._emptyEl.appendChild(el('span', 'bk-empty__hint', 'swap two books to write the first one'));
    this._logListEl.appendChild(this._emptyEl);
    log.appendChild(this._logListEl);
    right.appendChild(log);

    this._choicesEl = el('div', 'sim-card bk-choices');
    this._choicesEl.hidden = true;
    const chead = el('div', 'bk-head');
    chead.appendChild(el('h3', 'sim-title', 'Choices'));
    chead.appendChild(el('span', 'bk-cap', 'left at each place'));
    this._choicesEl.appendChild(chead);
    this._chipRowEl = el('div', 'bk-chiprow');
    this._chipRowEl.setAttribute('aria-label', 'choices left at each place');
    this._choicesEl.appendChild(this._chipRowEl);
    right.appendChild(this._choicesEl);
    root.appendChild(right);

    // the one-line note at the foot of the scene (the kit's muted note line)
    this._noteEl = el('p', 'bk-note sl-note-line');
    root.appendChild(this._noteEl);

    return root;
  }

  // ---- the shelf ---------------------------------------------------------------------------
  _paintShelf(moved) {
    const row = this._booksEl;
    while (row.firstChild) row.removeChild(row.firstChild);
    this._order.forEach((book) => {
      const b = BOOKS[book];
      const picked = book === this._picked;
      const spine = el('button', 'bk-book'
        + (picked ? ' bk-book--picked' : '')
        + (moved && moved.has(book) ? ' bk-book--moved' : ''));
      spine.type = 'button';
      spine.dataset.book = String(book);
      spine.setAttribute('aria-label', b.name + (picked ? ' - picked, tap another book to swap' : ''));
      spine.setAttribute('aria-pressed', picked ? 'true' : 'false');
      const band = el('div', 'bk-band bk-band--' + b.tone);
      const plate = el('div', 'bk-plate');
      plate.appendChild(el('div', 'bk-name', b.name));
      plate.appendChild(el('div', 'bk-code', b.code));
      band.appendChild(plate);
      spine.appendChild(band);
      spine.addEventListener('click', () => this._tap(book));
      row.appendChild(spine);
    });
  }

  /** Tap a book: the first tap picks it, the next tap swaps the two, a tap on the picked one lets it go. */
  _tap(book) {
    if (this._picked === book) {
      this._picked = -1;
      this._paintShelf(null);
      return;
    }
    if (this._picked === -1) {
      this._picked = book;
      this._paintShelf(null);
      return;
    }
    const a = this._picked;
    this._picked = -1;
    const ia = this._order.indexOf(a);
    const ib = this._order.indexOf(book);
    this._order[ia] = book;
    this._order[ib] = a;
    this._paintShelf(new Set([a, book]));
    this._record();
  }

  // ---- the log -----------------------------------------------------------------------------
  _key() { return this._order.join('-'); }

  /** The arrangement just reached: a new card, or a flash on the card that is already there. */
  _record() {
    const key = this._key();
    const card = this._logged.get(key);
    if (card) {
      this._lastAction = 'repeat';
      this._lastActionAddedCard = false;
      this._flashes += 1;
      this._lastFlash = key;
      if (this._flashCard && this._flashCard !== card) {
        this._flashCard.classList.remove('bk-order--flash');
        delete this._flashCard.dataset.flash;
      }
      card.classList.remove('bk-order--flash');
      void card.offsetWidth;                        // restart the flash if the same card flashes twice
      card.classList.add('bk-order--flash');
      card.dataset.flash = '1';
      this._flashCard = card;
      if (this._flashTimer) clearTimeout(this._flashTimer);
      this._flashTimer = setTimeout(() => {
        card.classList.remove('bk-order--flash');
        delete card.dataset.flash;
        if (this._flashCard === card) this._flashCard = null;
      }, 950);
      this._scrollTo(card);
      return;
    }
    const row = el('div', 'bk-order');
    row.setAttribute('role', 'listitem');
    row.dataset.order = key;
    row.setAttribute('aria-label', this._order.map((i) => BOOKS[i].name).join(', '));
    this._order.forEach((i) => {
      const b = BOOKS[i];
      row.appendChild(el('span', 'bk-mini bk-mini--' + b.tone, b.code));
    });
    this._logged.set(key, row);
    this._logListEl.appendChild(row);
    if (this._emptyEl && this._emptyEl.parentNode === this._logListEl) this._logListEl.removeChild(this._emptyEl);
    this._lastAction = 'new';
    this._lastActionAddedCard = true;
    this._found += 1;
    this._scrollTo(row);
    this._doneEl.hidden = this._found < TOTAL;
    if (!this._doneEl.hidden) this._askEl.hidden = true;
  }

  _scrollTo(card) {
    const list = this._logListEl;
    if (!list || typeof list.scrollTop !== 'number') return;
    const top = card.offsetTop - list.offsetTop;
    list.scrollTop = Math.max(0, top - list.clientHeight + card.offsetHeight);
  }

  // ---- the chips ---------------------------------------------------------------------------
  /** Build the chip row; the chips only exist from the second beat. */
  _buildChips() {
    while (this._chipRowEl.firstChild) this._chipRowEl.removeChild(this._chipRowEl.firstChild);
    this._chips = [];
    CHOICES.forEach((v, i) => {
      if (i) this._chipRowEl.appendChild(el('span', 'bk-gap', ' '));
      const c = el('span', 'bk-chip', String(v));
      this._chipRowEl.appendChild(c);
      this._chips.push(c);
    });
  }

  /** The chip count-up: each chip counts up to the choices left at its place, one after another. */
  _startRoll() {
    this._buildChips();
    this._roll = true;
    this.play(ROLL);
  }

  _paintChips(t) {
    this._chips.forEach((chip, i) => {
      const target = CHOICES[i];
      const p = countUp(1, target, t - i * STAGGER, CHIP_DUR);
      chip.textContent = String(Math.round(p));
    });
  }

  // ---- beats -------------------------------------------------------------------------------
  onStep(step, beat) {
    const s = Number.isFinite(beat) ? beat : step;
    this._promptEl.textContent = PROMPTS[Math.min(s, PROMPTS.length - 1)];
    this._noteEl.textContent = NOTES[Math.min(s, NOTES.length - 1)];
    this._picked = -1;
    if (this._flashTimer) { clearTimeout(this._flashTimer); this._flashTimer = 0; }
    if (this._flashCard) {
      this._flashCard.classList.remove('bk-order--flash');
      delete this._flashCard.dataset.flash;
      this._flashCard = null;
    }
    this._roll = false;
    this._askEl.hidden = s < 2 || !this._doneEl.hidden;
    this._paintShelf(null);
    if (s >= 1) {
      this._choicesEl.hidden = false;
      this._buildChips();
      if (s === 1) this._startRoll();
    } else {
      this._choicesEl.hidden = true;
      this._chips = [];
      while (this._chipRowEl.firstChild) this._chipRowEl.removeChild(this._chipRowEl.firstChild);
    }
  }

  // ---- the frame clock ---------------------------------------------------------------------
  animate(st, t) {
    if (!this._roll) return;
    if (t >= ROLL) {
      this._chips.forEach((chip, i) => { chip.textContent = String(CHOICES[i]); });
      this._roll = false;
      return;
    }
    this._paintChips(t);
  }

  // ---- what a test can read ----------------------------------------------------------------
  testState() {
    return {
      stage: Number.isFinite(this.stepIndex) ? this.stepIndex : 0,
      order: this._order.map((i) => BOOKS[i].code).join('-'),
      picked: this._picked === -1 ? '' : BOOKS[this._picked].code,
      found: this._found,
      cards: this._logged.size,
      flashes: this._flashes,
      lastFlash: this._lastFlash,
      chips: this._chips.map((c) => c.textContent).join(' '),
      chipList: this._chips.map((c) => c.textContent).join(','),
      lastAction: this._lastAction,
      lastActionAddedCard: this._lastActionAddedCard,
      distinctNames: new Set(BOOKS.map((b) => b.name)).size,
      complete: this._found >= TOTAL,
      done: !this._doneEl.hidden,
      busy: this.busy(),
    };
  }

  /** Test helper: swap two books, as a tap pair would. */
  testSwap(a, b) {
    this._tap(a);
    this._tap(b);
    return this._key();
  }

  /** Test helper: walk the shelf through every arrangement, so the log fills up. */
  testVisitAll() {
    const perms = [];
    const permute = (rest, cur) => {
      if (!rest.length) { perms.push(cur.slice()); return; }
      rest.forEach((x, i) => permute(rest.slice(0, i).concat(rest.slice(i + 1)), cur.concat([x])));
    };
    permute(BOOKS.map((_, i) => i), []);
    for (const target of perms) {
      for (let i = 0; i < target.length; i++) {
        const here = this._order[i];
        if (here === target[i]) continue;
        this.testSwap(here, target[i]);   // books, not places: the shelf is what changes
      }
    }
    return this._found;
  }

  destroy() {
    this._booksEl = null;
    this._logListEl = null;
    this._choicesEl = null;
    this._chipRowEl = null;
    this._emptyEl = null;
    this._noteEl = null;
    this._chips = [];
    this._logged = null;
    this._roll = false;
    super.destroy();
  }
}
