/**
 * LetterTilesScene - L05 s05, "Words from PENCIL" and "Words from LOGIC".
 *
 * A palette of letter tiles sits under a row of empty slots. Tap a slot to select it, tap a letter
 * to place it: the letter greys out in the palette, the slot fills, its count chip lights, and the
 * product line grows. The count for a slot is the number of letters still free when that slot is
 * filled (6, 5, 4, 3 for PENCIL; 5, 4, 3 for LOGIC), so the count depends only on how many slots
 * there are and how many letters you start with - never on which letters you pick. When the last
 * slot is filled the product line reads 6 x 5 x 4 x 3 = 360, or 5 x 4 x 3 = 60.
 * The scene shows counts only: the words "word" and "permutation" never appear.
 *
 * Shared tiles: ./TilesKit.js (written by LetterTilesScene-glue; imported here, never edited).
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { fmtNum } from 'simulations/base/kit/SimText.js';
import { burst, SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';
import { SimMascotDom } from 'simulations/base/SimMascotDom.js';
import { TILES_CSS, el, letterTile, slotBox, countChip } from './TilesKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],   // PENCIL, four slots, the chips 6 5 4 3
  [{ idx: 1, dwellMs: null }],   // LOGIC, three slots, the chips 5 4 3
];

const BOARDS = [
  { letters: 'PENCIL', slots: 4 },   // [slide] 6 different letters, 4 slots
  { letters: 'LOGIC', slots: 3 },    // [slide] 5 different letters, 3 slots
];

const group = (n) => fmtNum(n, { intl: true });

const CSS = SIM_LOOK_DOM_CSS + TILES_CSS + SimMascotDom.styles() + `
.lt { display: grid; gap: var(--sim-space-3); justify-items: center;
  --lt-n: 4; --lt-cell: 68px; --lt-gap: 8px; --lt-labelw: 60px; }
.lt-up { display: flex; align-items: flex-end; gap: var(--sim-space-4); position: relative; }
.lt-board { display: grid; grid-template-columns: var(--lt-labelw) auto; column-gap: var(--sim-space-2);
  row-gap: var(--sim-space-2); align-items: center; justify-items: start; }
.lt-board__label { grid-column: 1; grid-row: 2; justify-self: start; }
.lt-slots { grid-column: 2; grid-row: 1; display: grid; gap: var(--lt-gap);
  grid-template-columns: repeat(var(--lt-n), var(--lt-cell)); }
.lt-choices { grid-column: 2; grid-row: 2; display: grid; gap: var(--lt-gap); justify-items: center;
  grid-template-columns: repeat(var(--lt-n), var(--lt-cell)); }
.lt-figure { position: relative; flex: 0 0 112px; height: 146px; }
.lt-figure .q-mascot { left: 50% !important; top: auto !important; bottom: 0 !important;
  transform: translateX(-50%); }
.lt-pop { animation: lt-pop 0.42s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
@keyframes lt-pop { from { transform: scale(0.7); opacity: 0.35; } to { transform: scale(1); opacity: 1; } }
.lt-product__text { position: relative; z-index: 7; }
.lt .tk-slot:not(.tk-slot--filled):not(.tk-slot--sel) {
  border-color: color-mix(in oklab, var(--sim-label-muted) 60%, var(--sim-stroke)); }
.lt .tk-slot:not(.tk-slot--filled) {
  background: color-mix(in oklab, var(--sim-bg-surface) 55%, var(--sim-bg-deep)); }
.lt .tk-slot--sel { border-color: var(--sim-accent); }
.lt-product { font-size: 26px; font-weight: 800; color: var(--sim-label); font-variant-numeric: tabular-nums;
  background: var(--sim-bg-surface); border: 2px solid var(--sim-stroke); border-radius: var(--sim-radius-md);
  padding: 6px 20px; box-shadow: var(--sim-lift); text-align: center; }
.lt-product--full { border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-surface)); }
.lt-tick { display: none; width: 26px; height: 26px; margin-left: 10px; border-radius: 50%;
  border: 3px solid var(--sim-good); position: relative; vertical-align: middle; }
.lt-tick--on { display: inline-block; }
.lt-tick::after { content: ''; position: absolute; left: 7px; top: 3px; width: 7px; height: 12px;
  border: solid var(--sim-good); border-width: 0 3px 3px 0; transform: rotate(42deg); }
.lt-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sim-space-2); justify-content: center; }
.lt-label { min-width: var(--lt-labelw); font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.lt-letters { display: flex; flex-wrap: wrap; gap: var(--lt-gap); justify-content: center; }
.lt .tk-tile { width: var(--lt-cell); }
.lt .tk-slot { width: var(--lt-cell); height: 70px; }
.lt .tk-letter { font-size: 30px; }
.lt .tk-chip--wait { opacity: 0.7; }
.lt .tk-tile--used { opacity: 0.6; }
.sim-dom-root--portrait .lt { --lt-cell: 50px; --lt-gap: 6px; --lt-labelw: 56px; }
.sim-dom-root--portrait .lt-up { flex-direction: column; align-items: center; }
.sim-dom-root--portrait .lt-figure { order: -1; flex: 0 0 96px; height: 136px; }
.sim-dom-root--portrait .lt-figure .q-mascot { width: 96px !important; height: 120px !important; }
.sim-dom-root--portrait .lt-row { flex-direction: column; gap: var(--sim-space-1); align-items: center; }
.sim-dom-root--portrait .lt .tk-tile { padding: 3px 2px 4px; }
.sim-dom-root--portrait .lt .tk-tag { min-height: 0; }
.sim-dom-root--portrait .lt .tk-slot { height: 52px; }
.sim-dom-root--portrait .lt .tk-letter { font-size: 24px; }
.sim-dom-root--portrait .lt .tk-chip { font-size: 16px; padding: 2px 8px; }
.sim-dom-root--portrait .lt-letters { justify-content: center; }
.sim-dom-root--portrait .lt-product { font-size: 20px; padding: 6px 12px; }
.sim-dom-root--portrait .lt-root > .css-note { padding: 0 var(--sim-space-2); }
`;

export class LetterTilesScene extends withBeats(DomSimulation) {
  static WIDTH = 660;
  static HEIGHT = 400;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 700;
  static MIN_SCALE = 1;
  static FIT = true;                                  // the frame hugs the board: no empty band under it
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static NOTES = [
    'The count is how many letters are still free, so it never depends on which letters you pick.',
    'Three slots and five letters: 5 x 4 x 3 = 60 - the count depends on the slots and the letters, not on the choice.',
  ];
  static ARIA_LABEL =
    'Letter tiles and empty slots: tap a slot, then tap a letter to place it. The count chips read 6, 5, 4, 3 '
    + 'and the product line reads 6 times 5 times 4 times 3 equals 360 for PENCIL, and 5 times 4 times 3 equals 60 for LOGIC. '
    + 'A penguin helper watches the board and cheers when every slot is filled.';
  static CONTROLS = [];

  async setup() {
    await super.setup();
    this._letters = BOARDS[0].letters;
    this._slotCount = BOARDS[0].slots;
    this._placed = [];
    this._used = new Set();
    this._selected = -1;
    this._popIndex = -1;
    this.render({ css: CSS, rootClass: 'sl-backdrop' });
    this.root.classList.add('lt-root');        // scope this scene's own note rule to this board
    this.root.appendChild(this._build());
    this.quill = SimMascotDom.mount(this._figure, { x: 0, y: 0, height: 150, flip: true, bubbleSide: 'left' });
    this.onStep(this.stepIndex ?? 0);
  }

  // ---- build (createElement only: the headless fake DOM cannot see inside an HTML mount) ----
  _build() {
    const wrap = el('div', 'lt');
    this._wrap = wrap;
    // Band 1: the reading - the product line and its tick.
    this._productEl = el('div', 'lt-product');
    this._productText = el('span', 'lt-product__text');
    this._productEl.appendChild(this._productText);
    this._tickEl = el('span', 'lt-tick');
    this._tickEl.setAttribute('aria-hidden', 'true');
    this._productEl.appendChild(this._tickEl);
    wrap.appendChild(this._productEl);
    // Band 2: the board - the slot row, and the count chips under it, one chip per slot.
    const up = el('div', 'lt-up');
    this._up = up;
    const board = el('div', 'lt-board');
    this._slotsEl = el('div', 'lt-slots');
    board.appendChild(this._slotsEl);
    const choiceLabel = el('span', 'lt-label lt-board__label');
    choiceLabel.textContent = 'choices';
    board.appendChild(choiceLabel);
    this._chipsEl = el('div', 'lt-choices');
    board.appendChild(this._chipsEl);
    up.appendChild(board);
    this._figure = el('div', 'lt-figure');
    up.appendChild(this._figure);
    wrap.appendChild(up);
    // Band 3: the letter palette, the hero of the board.
    this._paletteEl = el('div', 'lt-letters');
    wrap.appendChild(this._labelled('letters', this._paletteEl));
    return wrap;
  }

  /** A muted label and the row it names. */
  _labelled(text, row) {
    const line = el('div', 'lt-row');
    const l = el('span', 'lt-label');
    l.textContent = text;
    line.appendChild(l);
    line.appendChild(row);
    return line;
  }

  // ---- beats ---------------------------------------------------------------------------------
  onStep(step) {
    const board = BOARDS[step] || BOARDS[BOARDS.length - 1];
    this._letters = board.letters;
    this._slotCount = board.slots;
    this._placed = new Array(board.slots).fill('');
    this._used = new Set();
    this._selected = -1;
    this._paint();
  }

  // ---- the board -----------------------------------------------------------------------------
  _paint() {
    const n = this._letters.length;
    this._wrap.style.setProperty('--lt-n', String(this._slotCount));
    while (this._slotsEl.firstChild) this._slotsEl.removeChild(this._slotsEl.firstChild);
    for (let i = 0; i < this._slotCount; i++) {
      const s = slotBox({
        letter: this._placed[i],
        selected: i === this._selected,
        onTap: () => this._tapSlot(i),
      });
      s.id = 'lt-slot-' + (i + 1);
      s.setAttribute('aria-label', 'slot ' + (i + 1) + (this._placed[i] ? ', holds ' + this._placed[i] : ', empty'));
      if (i === this._popIndex) s.classList.add('lt-pop');
      this._slotsEl.appendChild(s);
    }
    while (this._chipsEl.firstChild) this._chipsEl.removeChild(this._chipsEl.firstChild);
    for (let i = 0; i < this._slotCount; i++) {
      const c = countChip(n - i, { lit: !!this._placed[i], wait: !this._placed[i] });
      if (i === this._popIndex) c.classList.add('lt-pop');
      this._chipsEl.appendChild(c);
    }
    const parts = [];
    let full = true;
    for (let i = 0; i < this._slotCount; i++) {
      if (this._placed[i]) parts.push(String(n - i));
      else { parts.push('?'); full = false; }
    }
    this._productText.textContent = parts.join(' × ') + (full ? ' = ' + group(this._product()) : '');
    this._productEl.classList.toggle('lt-product--full', full);
    this._tickEl.classList.toggle('lt-tick--on', full);
    while (this._paletteEl.firstChild) this._paletteEl.removeChild(this._paletteEl.firstChild);
    for (const ch of this._letters) {
      const t = letterTile(ch, { used: this._used.has(ch), onTap: () => this._tapLetter(ch) });
      t.id = 'lt-' + ch;
      t.setAttribute('data-letter', ch);
      this._paletteEl.appendChild(t);
    }
    this._popIndex = -1;
  }

  /** The product of the counts of the filled slots (the whole product once every slot is full). */
  _product() {
    const n = this._letters.length;
    let p = 1;
    for (let i = 0; i < this._slotCount; i++) if (this._placed[i]) p *= n - i;
    return p;
  }

  // ---- taps ----------------------------------------------------------------------------------
  _tapSlot(i) {
    if (this._placed[i]) {
      this._used.delete(this._placed[i]);
      this._placed[i] = '';
    }
    this._selected = i;
    this._popIndex = i;
    this._paint();
  }

  _tapLetter(ch) {
    if (this._used.has(ch)) return;                    // a greyed tile changes no slot
    const wasFull = this._placed.every((p) => p);
    let target = this._selected;
    if (target < 0 || target >= this._slotCount || this._placed[target]) {
      target = this._placed.findIndex((p) => !p);
    }
    if (target < 0) return;                            // every slot is full and none is selected
    if (this._placed[target]) this._used.delete(this._placed[target]);
    this._placed[target] = ch;
    this._used.add(ch);
    this._selected = this._placed.findIndex((p) => !p);
    this._popIndex = target;
    this._paint();
    if (!wasFull && this._placed.every((p) => p)) {
      burst(this._up);                       // the confetti falls around the board, not over the reading
      this.quill?.setExpression('happy');
      Promise.resolve(this.quill?.perform('cheer')).catch(() => {});
    }
  }

  // ---- what a test can read -------------------------------------------------------------------
  testState() {
    return {
      stage: this.stepIndex,
      letters: this._letters,
      slotCount: this._slotCount,
      placed: this._placed.filter((p) => p),
      usedCount: this._used.size,
      product: this._product(),
      full: this._placed.every((p) => p),
      selected: this._selected,
      productText: this._productEl ? this._productEl.textContent : '',
    };
  }

  destroy() {
    this.quill?.destroy();
    this.quill = null;
    this._wrap = null;
    this._up = null;
    this._productEl = null;
    this._productText = null;
    this._tickEl = null;
    this._slotsEl = null;
    this._chipsEl = null;
    this._paletteEl = null;
    this._figure = null;
    super.destroy();
  }
}
