// GlueShelfScene-zone - the fixed-zone contrast for the L05 glue lesson.
// Beat 0: a row of 7 chairs with 5 boy chips and 2 girl chips; taping the
// girls into one block leaves 6 units in the row. Beat 1: a shelf of 8 books
// whose first 3 positions are boxed - a zone decided before you start, so
// there is no tape there at all.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import {
  SHELF_KIT_CSS, el, chipEl, spineEl, blockEl, chairEl, unitCell, slotEl,
  ledgerEl, buttonEl, hintEl, shuffleOrders, countText,
} from './ShelfKit.js';

const BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];

const BOYS = ['B1', 'B2', 'B3', 'B4', 'B5'];
const GIRLS = ['G1', 'G2'];
// The girls sit apart at beat 0: bringing them together is the fix.
const SEAT_ORDER = ['B1', 'G1', 'B2', 'B3', 'G2', 'B4', 'B5'];
const MATHS = ['MA1', 'MA2', 'MA3'];
const SCIENCE = ['SA1', 'SA2', 'SA3', 'SA4', 'SA5'];

// 5 different orders of the 6 units, seeded so the run always looks the same.
const UNIT_ORDERS = shuffleOrders(6, 5, 7);

const TIMES = '×';

const CSS = SHELF_KIT_CSS + `
.sk-actions { display: flex; align-items: center; gap: var(--sim-space-2); flex-wrap: wrap; }
.sim-dom-root--portrait .sk-zone { padding: var(--sim-space-1); }
/* a book that leaves the tray leaves its empty slot behind: the tray keeps its
   size, so the board does not shrink under the picture (a shrinking board left
   a dark band under the light theme) */
.sk-tray__ghost { width: 40px; height: 100px; border: 1px dashed var(--sim-stroke); border-radius: var(--sim-radius-sm) var(--sim-radius-sm) 0 0; opacity: 0.55; }
.sim-dom-root--portrait .sk-tray__ghost { width: 28px; height: 80px; }
/* a count never breaks over two lines */
.sk-ledrow .sim-field__value { white-space: nowrap; }
/* the name chips are bigger and sit in the chairs they stand over */
.sk-chip { padding: 5px var(--sim-space-3); }
.sk-units { margin-bottom: -26px; position: relative; z-index: 1; }
/* a chair is furniture, not a box: a seat slab under the chip, a column and a
   foot rail down to the floor line. The seat's top is where the chip's bottom
   sits: 14px below the chair top in landscape, 4px in portrait (measured in
   the DOM, not guessed). */
.sk-chairs--seats .sk-chair { position: relative; height: 110px; border: 0; background: none; background-image: linear-gradient(var(--sim-bg-cell), var(--sim-bg-cell)); background-repeat: no-repeat; background-position: left 104px top 0; background-size: 100% 6px; }
.sk-chairs--seats .sk-chair::before { content: ''; position: absolute; left: 0; right: 0; top: 14px; height: 12px; border: var(--sim-border); border-top-width: 2px; border-radius: 0 0 var(--sim-radius-sm) var(--sim-radius-sm); background: var(--sim-bg-cell); }
.sk-chairs--seats .sk-chair::after { content: ''; position: absolute; left: 22%; right: 22%; top: 26px; bottom: 6px; border: var(--sim-border); border-top: 0; background: var(--sim-bg-cell); }
/* the chairs stand on a floor */
.sk-chairs { border-bottom: 3px solid var(--sim-stroke); }
/* the board card is as tall as the ledger panel and the chair row sits in the
   middle of it, on a soft wall: the row is the hero, not a strip above a void */
.sk-grid { align-items: stretch; }
.sk-side { align-content: start; }
.sk-board { align-content: center; background: linear-gradient(180deg, color-mix(in oklab, var(--sim-series-1) 9%, var(--sim-bg-surface)), var(--sim-bg-surface) 70%); }
/* the tape strip on the block reads as tape, not as more border */
.sk-tape { background: var(--sim-warning); }
/* the finished count wears a tick, drawn with borders: the font has no glyph */
.sk-tick { display: inline-block; width: 16px; height: 9px; margin-left: var(--sim-space-2); border-left: 4px solid var(--sim-good); border-bottom: 4px solid var(--sim-good); transform: rotate(-45deg); vertical-align: middle; }
/* the verdict chip is still when the count is found */
.sk-hint--done { animation: none; border-color: var(--sim-good); background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface)); }
/* a spent button looks spent */
.sk-btn:disabled { opacity: 0.55; cursor: default; }
/* portrait: smaller pieces, so 7 chips and 8 spines still fit in 380 */
.sim-dom-root--portrait .sk-chip { padding: 3px var(--sim-space-1); }
.sim-dom-root--portrait .sk-chairs--seats .sk-chair { height: 48px; background-position: left 42px top 0; }
.sim-dom-root--portrait .sk-chairs--seats .sk-chair::before { top: 4px; height: 9px; }
.sim-dom-root--portrait .sk-chairs--seats .sk-chair::after { top: 13px; }
.sim-dom-root--portrait .sk-units { margin-bottom: -16px; }
`;

export class GlueShelfSceneZone extends withBeats(DomSimulation) {
  static WIDTH = 780;
  static HEIGHT = 540;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 780;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static NOTES = [
    'Girls and boys are name chips, never drawn people.',
    'Books are spine chips. The box around the first 3 positions is drawn by the scene, not chosen.',
  ];
  static ARIA_LABEL = 'A row of 7 chairs with 5 boy chips and 2 girl chips that can be taped into one block, then a shelf of 8 book spines whose first 3 positions are boxed; a count ledger fills in as the learner acts.';
  static CONTROLS = [];

  async setup() {
    this._beat = 0;
    this._taped = false;
    this._cues = null;
    this._cueAt = -1;
    this._units = [];
    this._chips = new Map();
    this._seatCells = new Map();
    this._spines = new Map();
    this._total = null;
    this._zoneSlots = [];
    this._restSlots = [];
    this._tapeBtn = null;
    this._fillBtn = null;
    await super.setup();
    this.render({ css: CSS });
    this._app = el('div', 'sk-app');
    this.root.appendChild(this._app);
    this._build(0);
  }

  // withBeats clamps the beat, sets this.stepIndex and root.dataset.step, then calls onStep.
  onStep(step, beat) {
    this._build(beat);
  }

  _build(beat) {
    this._runToken = (this._runToken || 0) + 1;
    this._cues = null;
    this._beat = beat;
    this._taped = false;
    this._cues = null;
    this._cueAt = -1;
    this._units = [];
    this._chips = new Map();
    this._seatCells = new Map();
    this._spines = new Map();
    this._total = null;
    this._zoneSlots = [];
    this._restSlots = [];
    this._tapeBtn = null;
    this._fillBtn = null;
    this._block = null;
    this._blockCell = null;
    this._tapeBand = null;
    if (this._app) this._app.textContent = '';
    const grid = el('div', 'sk-grid');
    const board = el('div', 'sim-card sk-board');
    const side = el('div', 'sk-side');
    grid.appendChild(board);
    grid.appendChild(side);
    this._app.appendChild(grid);
    if (beat === 0) this._buildChairs(board);
    else this._buildShelf(board);
    this._buildLedger(side);
    this._buildActions(side);
    this.relayout();
  }

  // beat 0: 7 chairs, 5 boy chips and 2 girl chips sitting apart.
  _buildChairs(board) {
    board.appendChild(el('h3', 'sim-title', 'A row of 7 chairs'));
    const units = el('div', 'sk-units');
    units.id = 'units';
    const cells = [];
    for (const code of SEAT_ORDER) {
      const cell = unitCell();
      const chip = chipEl(code, { girl: GIRLS.includes(code) });
      this._chips.set(code, chip);
      this._seatCells.set(code, cell);
      cell.appendChild(chip);
      units.appendChild(cell);
      cells.push(cell);
    }
    this._units = cells;
    board.appendChild(units);
    const chairs = el('div', 'sk-chairs sk-chairs--seats');
    chairs.id = 'chairs';
    for (let i = 0; i < SEAT_ORDER.length; i++) chairs.appendChild(chairEl());
    board.appendChild(chairs);
    this._unitsRow = units;
  }

  // beat 1: 8 shelf slots, the first 3 boxed, the 8 spines waiting in a tray.
  _buildShelf(board) {
    board.appendChild(el('h3', 'sim-title', 'A shelf of 8 books'));
    const slots = el('div', 'sk-slots');
    const zone = el('div', 'sk-zone');
    zone.id = 'zone';
    zone.appendChild(el('span', 'sk-zone__label', 'first 3 positions'));
    const zoneSlots = el('div', 'sk-zone__slots');
    for (let i = 0; i < 3; i++) {
      const s = slotEl();
      zoneSlots.appendChild(s);
      this._zoneSlots.push(s);
    }
    zone.appendChild(zoneSlots);
    const rest = el('div', 'sk-rest');
    for (let i = 0; i < 5; i++) {
      const s = slotEl();
      rest.appendChild(s);
      this._restSlots.push(s);
    }
    slots.appendChild(zone);
    slots.appendChild(rest);
    board.appendChild(slots);
    const tray = el('div', 'sk-tray');
    tray.id = 'tray';
    this._trayLabel = el('span', 'sk-tray__label', 'to shelve');
    tray.appendChild(this._trayLabel);
    const row = el('div', 'sk-tray__row');
    for (const code of MATHS) {
      const sp = spineEl(code, { maths: true });
      this._spines.set(code, sp);
      row.appendChild(sp);
    }
    for (const code of SCIENCE) {
      const sp = spineEl(code, { maths: false });
      this._spines.set(code, sp);
      row.appendChild(sp);
    }
    tray.appendChild(row);
    board.appendChild(tray);
    this._unitsRow = row;
    this._trayRow = row;
  }

  _buildLedger(side) {
    const rows = this._beat === 0
      ? [{ id: 'ledger-units', label: 'Units in a row' }, { id: 'ledger-inside', label: 'Inside the block' }]
      : [{ id: 'ledger-zone', label: 'Fixed zone' }, { id: 'ledger-rest', label: 'Rest of shelf' }];
    this._ledger = ledgerEl({ id: 'ledger', title: 'Count', rows });
    side.appendChild(this._ledger.card);
  }

  _buildActions(side) {
    const actions = el('div', 'sk-actions');
    actions.id = 'actions';
    if (this._beat === 0) {
      this._tapeBtn = buttonEl('Tape', {
        id: 'tape', accent: true, hint: 'Tape the two girls into one block',
        onClick: () => this._tape(),
      });
      actions.appendChild(this._tapeBtn);
      this._hint = hintEl('Tape the two girls');
      side.appendChild(this._hint);
    } else {
      this._fillBtn = buttonEl('Fill', {
        id: 'fill', accent: true, hint: 'Fill the fixed zone, then the rest',
        onClick: () => this._fill(),
      });
      actions.appendChild(this._fillBtn);
      this._hint = hintEl('Fill the zone');
      side.appendChild(this._hint);
    }
    side.appendChild(actions);
  }

  // beat 0: the two girls move together into one taped block over two chairs.
  _tape() {
    if (this._beat !== 0 || this._taped) return;
    this._taped = true;
    const g1 = this._chips.get('G1');
    const g2 = this._chips.get('G2');
    const g1Cell = this._seatCells.get('G1');
    const g2Cell = this._seatCells.get('G2');
    // building the block moves both girl chips into it
    const block = blockEl([g1, g2], { id: 'block' });
    this._block = block;
    this._tapeBand = block.querySelector('.sk-tape');
    g1Cell.classList.add('sk-unit--wide');
    g1Cell.id = 'block-cell';
    g1Cell.appendChild(block);
    this._blockCell = g1Cell;
    // her chair is now the second half of the block's pair
    g2Cell.style.setProperty('display', 'none');
    this._units = this._units.filter((c) => c !== g2Cell);
    this._fx(g1, 'sk-hop');
    this._fx(g2, 'sk-hop');
    this._fx(block, 'sk-hop');
    // the tape is spent: the button row holds only Shuffle now
    if (this._tapeBtn) this._tapeBtn.style.display = 'none';
    this._addShuffle();
  }

  _addShuffle() {
    const actions = this.root?.querySelector('#actions');
    if (!actions) return;
    const btn = buttonEl('Shuffle', {
      id: 'shuffle', hint: 'Shuffle the 6 units, then the girls inside the block',
      onClick: () => this._shuffle(),
    });
    actions.appendChild(btn);
    this._shuffleBtn = btn;
    if (this._hint) this._hint.textContent = 'Shuffle the 6 units';
  }

  _shuffle() {
    if (this._beat !== 0 || !this._taped || this._cues) return;
    this._startRun(this._shuffleCues(), 2.7);
  }

  _shuffleCues() {
    const cues = [];
    UNIT_ORDERS.forEach((order, i) => cues.push({ at: 0.3 * (i + 1), act: 'order', order }));
    cues.push({ at: 1.8, act: 'unitsRow' });
    cues.push({ at: 2.1, act: 'insideSwap' });
    cues.push({ at: 2.4, act: 'total' });
    return cues;
  }

  // beat 1: the maths spines fill the boxed zone, the science spines the rest.
  _fill() {
    if (this._beat !== 1 || this._cues) return;
    this._startRun(this._fillCues(), 2.1);
  }

  _fillCues() {
    const cues = [];
    MATHS.forEach((code, i) => cues.push({ at: 0.18 * i, act: 'drop', code, zone: true, i }));
    cues.push({ at: 0.6, act: 'zoneRow' });
    SCIENCE.forEach((code, i) => cues.push({ at: 0.75 + 0.14 * i, act: 'drop', code, zone: false, i }));
    cues.push({ at: 1.6, act: 'restRow' });
    cues.push({ at: 1.9, act: 'total' });
    return cues;
  }

  // A run is a cue list played on timers: one cue at a time, in order. A beat
  // change bumps the token, so a run in flight can never write into a new beat.
  _startRun(cues, seconds) {
    this._cues = cues;
    const token = (this._runToken = (this._runToken || 0) + 1);
    let prev = 0;
    for (const cue of cues) {
      const wait = Math.max(0, (cue.at - prev) * 1000);
      prev = cue.at;
      setTimeout(() => {
        if (this._runToken !== token) return;
        this._applyCue(cue);
      }, wait);
    }
    setTimeout(() => {
      if (this._runToken !== token) return;
      this._cues = null;
    }, seconds * 1000);
  }

  // true while a run is in flight, so the host waits and the scene parks.
  busy() {
    return !!this._cues;
  }

  _applyCue(cue) {
    if (cue.act === 'order') this._applyOrder(cue.order);
    else if (cue.act === 'unitsRow') this._ledger.setRow(0, '6! = ' + countText(720));
    else if (cue.act === 'insideSwap') {
      this._swapInside();
      this._ledger.setRow(1, '2! = ' + countText(2));
    } else if (cue.act === 'zoneRow') this._ledger.setRow(0, '3! = ' + countText(6));
    else if (cue.act === 'restRow') this._ledger.setRow(1, '5! = ' + countText(120));
    else if (cue.act === 'drop') this._drop(cue);
    else if (cue.act === 'total') this._totalNow();
  }

  _totalNow() {
    if (this._beat === 0) {
      this._total = 720 * 2;
      this._ledger.setTotal(countText(720) + ' ' + TIMES + ' 2 = ' + countText(this._total));
    } else {
      this._total = 6 * 120;
      this._ledger.setTotal(countText(6) + ' ' + TIMES + ' 120 = ' + countText(this._total));
    }
    // the count card wears a tick when the count is found (drawn with borders:
    // the font has no check mark, so a glyph would show as a tofu box)
    const title = this._ledger.card.querySelector('.sim-title');
    if (title && !title.querySelector('.sk-tick')) {
      const tick = el('span', 'sk-tick');
      tick.setAttribute('role', 'img');
      tick.setAttribute('aria-label', 'found');
      title.appendChild(tick);
    }
    // the hint chip becomes the verdict, in the slide's own words
    if (this._hint) {
      this._hint.textContent = countText(this._total) + (this._beat === 0 ? ' seatings' : ' ways');
      this._hint.classList.add('sk-hint--done');
    }
    // the action is spent
    if (this._shuffleBtn) this._shuffleBtn.disabled = true;
    if (this._fillBtn) this._fillBtn.disabled = true;
  }

  _applyOrder(order) {
    const row = this._unitsRow;
    if (!row) return;
    const before = Array.from(row.children);
    for (const idx of order) {
      const cell = this._units[idx];
      if (cell) row.appendChild(cell);
    }
    const after = Array.from(row.children);
    for (const cell of after) {
      if (before.indexOf(cell) !== after.indexOf(cell)) this._fx(cell, 'sk-hop');
    }
  }

  // the two girls trade places inside the taped block.
  _swapInside() {
    const block = this._block;
    if (!block) return;
    const g1 = this._chips.get('G1');
    const g2 = this._chips.get('G2');
    block.appendChild(g1);
    if (this._tapeBand) block.appendChild(this._tapeBand);
    this._fx(g1, 'sk-hop');
    this._fx(g2, 'sk-hop');
  }

  _drop(cue) {
    const spine = this._spines.get(cue.code);
    if (!spine) return;
    const slots = cue.zone ? this._zoneSlots : this._restSlots;
    const slot = slots[cue.i];
    if (!slot) return;
    // the empty slot stays in the tray, so the tray keeps its size
    if (this._trayRow && spine.parentElement === this._trayRow) {
      this._trayRow.insertBefore(el('div', 'sk-tray__ghost'), spine);
    }
    slot.appendChild(spine);
    this._fx(spine, 'sk-drop');
    // the last book leaves the tray: the label follows it
    if (this._trayLabel && this._trayRow && !this._trayRow.querySelector('.sk-spine')) {
      this._trayLabel.textContent = 'all 8 shelved';
    }
  }

  _fx(node, cls) {
    if (!node || !node.classList) return;
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  }

  testState() {
    const chairs = this.root?.querySelectorAll ? this.root.querySelectorAll('.sk-chair') : [];
    const ledger = this._ledger;
    return {
      stage: this.stepIndex,
      beat: this._beat,
      chairs: chairs.length,
      boys: BOYS.length,
      girls: GIRLS.length,
      units: this._units.length,
      taped: !!this._taped,
      spines: this._spines.size,
      zone: this._zoneSlots.length,
      hasTape: !!this._tapeBtn,
      hasFill: !!this._fillBtn,
      total: this._total,
      rowAText: ledger ? ledger.rows[0].value.textContent : '',
      rowBText: ledger ? ledger.rows[1].value.textContent : '',
      totalText: ledger ? ledger.totalValue.textContent : '',
    };
  }
}
