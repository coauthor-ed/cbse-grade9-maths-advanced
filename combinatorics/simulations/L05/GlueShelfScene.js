// GlueShelfScene - the glue lesson: a library shelf of 7 books (4 maths,
// 3 science), the Tape button that wraps the 3 science books into one block,
// and a count ledger that completes 5! x 3! = 720.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import {
  SHELF_KIT_CSS, el, spineEl, blockEl, ledgerEl, buttonEl, hintEl,
  shuffleOrders, countText,
} from './ShelfKit.js';

const BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];

const MATHS = ['M1', 'M2', 'M3', 'M4'];
const SCIENCE = ['S1', 'S2', 'S3'];
// Beat 0: the science spines are scattered between the maths spines, so no
// two of them touch.
const SHELF_ORDER = ['M1', 'S1', 'M2', 'S2', 'M3', 'S3', 'M4'];

// 5 different orders of the 5 units, and 5 orders of the 3 spines inside the
// block: seeded so a run always looks the same.
const UNIT_ORDERS = shuffleOrders(5, 5, 7);
const INSIDE_ORDERS = shuffleOrders(3, 5, 7);

const TIMES = '×';

const CSS = SHELF_KIT_CSS + `
.sk-head { display: flex; align-items: center; justify-content: space-between; gap: var(--sim-space-2); flex-wrap: wrap; }
.sk-struck { text-decoration: line-through; }
.sk-actions { display: flex; align-items: center; gap: var(--sim-space-2); flex-wrap: wrap; }
/* the room the shelf stands in: a warm wall behind the cards */
.gs-app { position: relative; padding: var(--sim-space-3); border-radius: var(--sim-radius-md);
  --gs-wall: color-mix(in oklab, var(--sim-warning) 18%, var(--sim-bg-deep));
  background: linear-gradient(180deg, var(--gs-wall), color-mix(in oklab, var(--sim-warning) 5%, var(--sim-bg-deep))); }
.gs-stage { position: relative; }
/* the kid beside the shelf: a face, hands, a book, and a roll of tape on beat 1 */
.gs-figurebox { position: absolute; right: 4px; bottom: 10px; width: 118px; height: 142px; }
.gs-figure { display: block; width: 100%; height: 100%; overflow: visible; animation: gs-bob 3.6s ease-in-out infinite; }
.gs-figure .gs-arm { transform-box: fill-box; transform-origin: 50% 4%; transition: transform .35s ease; }
.gs-figure.gs-cheer .gs-arm--r { transform: rotate(-46deg); }
.gs-figure.gs-cheer .gs-arm--l { transform: rotate(24deg); }
.gs-tape-roll { display: none; }
.gs-figure.gs-has-tape .gs-tape-roll { display: inline; }
/* every fill on the kid is a theme token, never a literal colour */
.gs-figure .gs-leg { fill: var(--sim-ribosome); }
.gs-figure .gs-shoe { fill: var(--sim-strata-6); }
.gs-figure .gs-body { fill: var(--sim-series-7); }
.gs-figure .gs-body2 { fill: var(--sim-series-1); }
.gs-figure .gs-sleeve { fill: var(--sim-series-1); }
.gs-figure .gs-hair { fill: var(--sim-strata-3); }
.gs-figure .gs-face { fill: var(--sim-strata-1); }
.gs-figure .gs-hand { fill: var(--sim-strata-1); }
.gs-figure .gs-ink { fill: var(--sim-strata-6); }
.gs-figure .gs-smile { stroke: var(--sim-strata-6); }
.gs-figure .gs-book { fill: var(--sim-series-1); }
.gs-figure .gs-band { fill: var(--sim-series-2); }
.gs-figure .gs-tape { fill: var(--sim-strata-1); }
.gs-figure .gs-tape-hole { fill: var(--sim-strata-3); }
@keyframes gs-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
@keyframes gs-in { 0% { transform: translateY(-22px) scale(.94); opacity: 0; } 100% { transform: none; opacity: 1; } }
@keyframes gs-hop { 0% { transform: none; } 35% { transform: translateY(-9px); } 100% { transform: none; } }
@keyframes gs-spark { 0% { transform: translate(0, 0) scale(.6); opacity: 1; } 70% { opacity: 1; } 100% { transform: translate(var(--dx), var(--dy)) scale(1.15); opacity: 0; } }
.gs-app .sk-spine { width: 34px; height: 160px; }
/* the 3 science books read as books of their own, not as pale blocks */
.gs-app .sk-spine--sci { background: color-mix(in oklab, var(--sim-series-2) 40%, var(--sim-bg-surface)); }
.gs-app .sk-shelf { gap: var(--sim-space-1); padding-right: 128px; border-bottom: 10px solid color-mix(in oklab, var(--sim-warning) 45%, var(--sim-stroke)); }
.gs-app .sk-grid { align-items: stretch; }
.gs-app .sk-board { display: flex; flex-direction: column; gap: var(--sim-space-3); background: linear-gradient(180deg, color-mix(in oklab, var(--sim-series-2) 10%, var(--sim-bg-surface)), var(--sim-bg-surface) 82%); }
/* the back of the bookcase: the shelf stands on the plank at the bottom of it */
.gs-app .gs-stage { position: relative; flex: 1 1 auto; display: flex; flex-direction: column; justify-content: flex-end; padding: var(--sim-space-3) var(--sim-space-3) 0; border: 2px solid var(--sim-stroke); border-radius: var(--sim-radius-md); background: linear-gradient(180deg, color-mix(in oklab, var(--sim-strata-3) 12%, var(--sim-bg-surface)), var(--sim-bg-surface) 84%); }
.gs-app .sk-ledrow { padding-top: var(--sim-space-2); padding-bottom: var(--sim-space-2); }
.gs-app .sk-ledrow--total .sim-field__value { position: relative; display: inline-block; }
/* the total is a block of its own: the label above, the big number on one line */
.gs-app .sk-ledrow--total { flex-direction: column; align-items: flex-end; gap: var(--sim-space-1); }
.gs-app .sk-ledrow--total .sim-field__value { text-align: right; white-space: nowrap; }
/* the tape is a band round the three books, not a lid on top of them */
.gs-app .sk-tape { inset: 36% 0 auto 0; height: 18px; border-radius: 3px; background: var(--sim-strata-1); box-shadow: 0 0 0 1px var(--sim-stroke); }
/* the taped bundle reads as one wrapped unit, not a green box */
.gs-app .sk-block { border-color: var(--sim-stroke); background: color-mix(in oklab, var(--sim-strata-1) 8%, var(--sim-bg-surface)); }
/* a spent button steps back and the next action takes the accent */
.gs-app .sk-btn--spent { border-style: dashed; color: var(--sim-label-muted); cursor: default; }
.gs-app .sk-tick { display: inline-flex; align-items: center; justify-content: center; margin-left: var(--sim-space-2); width: 26px; height: 26px; border-radius: var(--sim-radius-pill); background: var(--sim-good); color: var(--sim-bg-deep); font-size: var(--sim-text-md); font-weight: 800; }
/* the total is the reading of the scene: big, and ticked once it lands */
.gs-app .sk-ledrow--total.sk-ledrow--set .sim-field__value { font-size: var(--sim-text-xl); font-weight: 800; }
.gs-app .sk-ledrow--total.sk-ledrow--set .sim-field__value::after { content: '\\2713'; margin-left: var(--sim-space-2); color: var(--sim-good); font-size: var(--sim-text-lg); }
.gs-in { animation: gs-in .24s cubic-bezier(.34, 1.56, .64, 1) both; }
.gs-block-in { animation: gs-in .45s cubic-bezier(.34, 1.56, .64, 1) both; }
.gs-hop { animation: gs-hop .32s cubic-bezier(.34, 1.56, .64, 1); }
.gs-spark { position: absolute; font-size: 20px; line-height: 1; color: var(--sim-good); pointer-events: none; animation: gs-spark 1.6s ease-out forwards; }
@media (prefers-reduced-motion: reduce) { .gs-figure, .gs-in, .gs-block-in, .gs-hop, .gs-spark { animation: none !important; } }
.sim-dom-root--portrait .gs-app .sk-shelf { padding-right: 0; }
.sim-dom-root--portrait .gs-app .gs-spine { width: 26px; height: 74px; }
.sim-dom-root--portrait .gs-figurebox { position: static; width: 56px; height: 68px; margin-top: var(--sim-space-2); }
`;

export class GlueShelfScene extends withBeats(DomSimulation) {
  static WIDTH = 780;
  static HEIGHT = 540;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 880;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static NOTES = [
    'The science spines sit apart on purpose: this count includes shelves the question does not allow.',
    'The 7! = 5,040 tag is struck through from here; the ledger never lists 5,040 as a count.',
    'The block is not one book: inside it, the 3 science books can still reorder.',
  ];
  static ARIA_LABEL = 'A library shelf of 7 book spines, 4 maths and 3 science, with a Tape button that wraps the 3 science spines into one block and a count ledger that completes 720 ways.';
  static CONTROLS = [];

  async setup() {
    this._beat = 0;
    this._taped = false;
    this._cues = null;
    this._units = [];
    this._spines = new Map();
    this._total = null;
    this._tag = null;
    this._tapeBtn = null;
    this._shuffleBtn = null;
    this._hintEl = null;
    await super.setup();
    this.render({ css: CSS });
    this._app = el('div', 'sk-app gs-app');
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
    this._units = [];
    this._spines = new Map();
    this._total = null;
    this._tapeBtn = null;
    this._shuffleBtn = null;
    this._hintEl = null;
    this._block = null;
    this._figureEl = null;
    this._figureBox = null;
    if (this._app) this._app.textContent = '';
    const grid = el('div', 'sk-grid');
    const board = el('div', 'sim-card sk-board');
    const side = el('div', 'sk-side');
    grid.appendChild(board);
    grid.appendChild(side);
    this._app.appendChild(grid);
    this._buildShelf(board);
    this._buildLedger(side);
    this._buildActions(side);
    if (beat === 2) {
      // a mount that arrives straight on beat 2 is already taped
      this._formBlock();
      this._ledger.setRow(0, '5! = ' + countText(120));
    }
    this.relayout();
  }

  _buildShelf(board) {
    const head = el('div', 'sk-head');
    head.appendChild(el('h3', 'sim-title', 'A shelf of 7 books'));
    const tag = el('span', 'sim-tag sk-tag', '7! = ' + countText(5040));
    tag.id = 'tag5040';
    if (this._beat > 0) tag.classList.add('sk-struck');
    head.appendChild(tag);
    board.appendChild(head);
    this._tag = tag;
    const stage = el('div', 'gs-stage');
    const shelf = el('div', 'sk-shelf');
    shelf.id = 'shelf';
    let i = 0;
    for (const code of SHELF_ORDER) {
      const sp = spineEl(code, { maths: code.charAt(0) === 'M' });
      sp.classList.add('gs-in');
      sp.style.animationDelay = (i * 0.02).toFixed(2) + 's';
      this._spines.set(code, sp);
      shelf.appendChild(sp);
      i++;
    }
    stage.appendChild(shelf);
    this._figureEl = this._buildFigure(this._beat === 1);
    this._figureBox = el('div', 'gs-figurebox');
    this._figureBox.appendChild(this._figureEl);
    stage.appendChild(this._figureBox);
    board.appendChild(stage);
    this._shelfRow = shelf;
  }

  // A small librarian kid beside the shelf: a face, hands on a book, and on
  // beat 1 (the beat whose action is taping) a roll of tape in the other hand.
  _buildFigure(withTape) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 120');
    svg.setAttribute('class', 'gs-figure' + (withTape ? ' gs-has-tape' : ''));
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const add = (tag, attrs, parent) => {
      const n = document.createElementNS(NS, tag);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      (parent || svg).appendChild(n);
      return n;
    };
    // legs and shoes
    add('rect', { class: 'gs-leg', x: 35, y: 86, width: 12, height: 26, rx: 5 });
    add('rect', { class: 'gs-leg', x: 53, y: 86, width: 12, height: 26, rx: 5 });
    add('ellipse', { class: 'gs-shoe', cx: 41, cy: 113, rx: 9, ry: 5 });
    add('ellipse', { class: 'gs-shoe', cx: 59, cy: 113, rx: 9, ry: 5 });
    // the body: a flat fill with one darker cushion shade
    add('rect', { class: 'gs-body', x: 30, y: 44, width: 40, height: 46, rx: 13 });
    add('rect', { class: 'gs-body2', x: 30, y: 72, width: 40, height: 18, rx: 9 });
    // the head: hair cap, face, eyes, a smile
    add('circle', { class: 'gs-hair', cx: 50, cy: 22, r: 21 });
    add('circle', { class: 'gs-face', cx: 50, cy: 28, r: 16 });
    add('circle', { class: 'gs-ink', cx: 43, cy: 26, r: 2.6 });
    add('circle', { class: 'gs-ink', cx: 57, cy: 26, r: 2.6 });
    add('path', { class: 'gs-smile', d: 'M43 34 q7 6 14 0', fill: 'none', 'stroke-width': 2.4, 'stroke-linecap': 'round' });
    // the left arm: the hand, and the roll of tape on beat 1
    const armL = add('g', { class: 'gs-arm gs-arm--l' });
    add('rect', { class: 'gs-body2', x: 14, y: 50, width: 12, height: 30, rx: 6 }, armL);
    add('circle', { class: 'gs-hand', cx: 20, cy: 80, r: 6 }, armL);
    const tape = add('g', { class: 'gs-tape-roll' }, armL);
    add('circle', { class: 'gs-tape', cx: 20, cy: 68, r: 9 }, tape);
    add('circle', { class: 'gs-tape-hole', cx: 20, cy: 68, r: 4 }, tape);
    // the right arm: the hand on a blue book
    const armR = add('g', { class: 'gs-arm gs-arm--r' });
    add('rect', { class: 'gs-body', x: 60, y: 48, width: 12, height: 30, rx: 6 }, armR);
    add('rect', { class: 'gs-book', x: 47, y: 50, width: 18, height: 30, rx: 2 }, armR);
    add('rect', { class: 'gs-band', x: 47, y: 50, width: 18, height: 5, rx: 2 }, armR);
    add('circle', { class: 'gs-hand', cx: 60, cy: 80, r: 6 }, armR);
    return svg;
  }

  _buildLedger(side) {
    const rows = [
      { id: 'ledger-shelf', label: 'Shelf orders' },
      { id: 'ledger-inside', label: 'Inside the block' },
    ];
    this._ledger = ledgerEl({ id: 'ledger', title: 'Count', rows });
    side.appendChild(this._ledger.card);
  }

  _buildActions(side) {
    const actions = el('div', 'sk-actions');
    actions.id = 'actions';
    if (this._beat === 1) {
      this._tapeBtn = buttonEl('Tape', {
        id: 'tape', accent: true, hint: 'Tape the 3 science books into one block',
        onClick: () => this._tape(),
      });
      actions.appendChild(this._tapeBtn);
      this._hintEl = hintEl('Tape the science books');
      side.appendChild(this._hintEl);
    } else if (this._beat === 2) {
      this._shuffleBtn = buttonEl('Shuffle inside', {
        id: 'shuffle', accent: true, hint: 'Shuffle the 3 science books inside the block',
        onClick: () => this._shuffleInside(),
      });
      actions.appendChild(this._shuffleBtn);
      side.appendChild(hintEl('Shuffle inside the block'));
    }
    side.appendChild(actions);
  }

  // the 3 science spines come together into one taped block: 5 units on the shelf.
  _tape() {
    if (this._beat !== 1 || this._taped) return;
    this._formBlock();
    this._addShuffle('Shuffle');
    // the tape is used up: the button steps back and the next action takes the accent
    if (this._tapeBtn) {
      this._tapeBtn.textContent = 'Taped';
      this._tapeBtn.classList.remove('sk-btn--accent');
      this._tapeBtn.classList.add('sk-btn--spent');
      this._tapeBtn.setAttribute('aria-disabled', 'true');
    }
    if (this._hintEl) this._hintEl.textContent = 'Shuffle the 5 units on the shelf';
  }

  _formBlock() {
    if (this._taped) return;
    this._taped = true;
    const s1 = this._spines.get('S1');
    const s2 = this._spines.get('S2');
    const s3 = this._spines.get('S3');
    const block = blockEl([s1, s2, s3], { id: 'block' });
    block.classList.add('gs-block-in');
    this._block = block;
    this._tapeBand = block.querySelector('.sk-tape');
    const units = [
      this._spines.get('M1'), block, this._spines.get('M2'),
      this._spines.get('M3'), this._spines.get('M4'),
    ];
    for (const u of units) this._shelfRow.appendChild(u);
    this._units = units;
    this._fx(block, 'gs-block-in');
  }

  _addShuffle(label) {
    const actions = this.root?.querySelector('#actions');
    if (!actions) return;
    const btn = buttonEl(label, {
      id: 'shuffle', accent: true, hint: 'Shuffle the units, then the books inside the block',
      onClick: () => (this._beat === 1 ? this._shuffleUnits() : this._shuffleInside()),
    });
    actions.appendChild(btn);
    this._shuffleBtn = btn;
  }

  // beat 1: the 5 units reorder, then the shelf row completes.
  _shuffleUnits() {
    if (this._beat !== 1 || !this._taped || this._cues) return;
    const cues = [];
    UNIT_ORDERS.forEach((order, i) => cues.push({ at: 0.32 * (i + 1), act: 'order', order }));
    cues.push({ at: 1.9, act: 'shelfRow' });
    this._startRun(cues, 2.2);
  }

  // beat 2: the 3 science books reorder inside the block, then the total.
  _shuffleInside() {
    if (this._beat !== 2 || !this._taped || this._cues) return;
    const cues = [];
    INSIDE_ORDERS.forEach((order, i) => cues.push({ at: 0.28 * (i + 1), act: 'inside', order }));
    cues.push({ at: 1.7, act: 'insideRow' });
    cues.push({ at: 2.0, act: 'total' });
    this._startRun(cues, 2.3);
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
    else if (cue.act === 'inside') this._applyInside(cue.order);
    else if (cue.act === 'shelfRow') this._ledger.setRow(0, '5! = ' + countText(120));
    else if (cue.act === 'insideRow') this._ledger.setRow(1, '3! = ' + countText(6));
    else if (cue.act === 'total') {
      this._total = 120 * 6;
      this._ledger.setTotal(countText(120) + ' ' + TIMES + ' 6 = ' + countText(this._total));
      this._celebrate();
    }
  }

  // The total arriving is the reward: the kid cheers and a few sparks fly.
  _celebrate() {
    const fig = this._figureEl;
    if (fig) {
      fig.classList.add('gs-cheer');
      setTimeout(() => fig.classList.remove('gs-cheer'), 4200);
    }
    const value = this._ledger && this._ledger.totalValue;
    if (value) {
      value.classList.remove('sk-pop');
      void value.offsetWidth;
      value.classList.add('sk-pop');
    }
    // The burst goes round the cheering kid, never over the number: the
    // reading and its tick stay clear.
    const box = this._figureBox;
    if (!box) return;
    const spots = [[16, 2, -16, -16], [38, -6, -8, -26], [66, -8, 4, -28], [92, 0, 14, -20], [100, 24, 18, -12], [24, 30, -14, -12]];
    spots.forEach(([left, top, dx, dy], i) => {
      const s = el('span', 'gs-spark', '✦');
      s.style.left = left + 'px';
      s.style.top = top + 'px';
      s.style.setProperty('--dx', dx + 'px');
      s.style.setProperty('--dy', dy + 'px');
      s.style.animationDelay = (i * 0.06).toFixed(2) + 's';
      box.appendChild(s);
      setTimeout(() => s.remove(), 2800);
    });
  }

  _applyOrder(order) {
    const row = this._shelfRow;
    if (!row) return;
    const before = Array.from(row.children);
    for (const idx of order) {
      const unit = this._units[idx];
      if (unit) row.appendChild(unit);
    }
    const after = Array.from(row.children);
    for (const unit of after) {
      if (before.indexOf(unit) !== after.indexOf(unit)) this._fx(unit, 'gs-hop');
    }
  }

  // the 3 science books trade places inside the block.
  _applyInside(order) {
    const block = this._block;
    if (!block) return;
    const spines = [this._spines.get('S1'), this._spines.get('S2'), this._spines.get('S3')];
    for (const idx of order) {
      const sp = spines[idx];
      if (sp) block.appendChild(sp);
    }
    if (this._tapeBand) block.appendChild(this._tapeBand);
    for (const sp of spines) this._fx(sp, 'gs-hop');
  }

  _fx(node, cls) {
    if (!node || !node.classList) return;
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  }

  // true when two science spines sit next to each other on the shelf.
  _scienceAdjacent() {
    const row = this._shelfRow;
    if (!row) return false;
    let prevSci = false;
    for (const child of Array.from(row.children)) {
      const code = child.dataset ? child.dataset.spine : null;
      if (!code) {
        prevSci = false;
        continue;
      }
      const sci = code.charAt(0) === 'S';
      if (sci && prevSci) return true;
      prevSci = sci;
    }
    return false;
  }

  testState() {
    const ledger = this._ledger;
    return {
      stage: this.stepIndex,
      beat: this._beat,
      spines: this._spines.size,
      adjacentScience: this._scienceAdjacent(),
      units: this._units.length,
      taped: !!this._taped,
      tagStruck: !!(this._tag && this._tag.classList.contains('sk-struck')),
      hasTape: !!this._tapeBtn,
      hasShuffle: !!this._shuffleBtn,
      total: this._total,
      shelfText: ledger ? ledger.rows[0].value.textContent : '',
      insideText: ledger ? ledger.rows[1].value.textContent : '',
      totalText: ledger ? ledger.totalValue.textContent : '',
    };
  }
}
