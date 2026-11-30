/**
 * ComboTrayScene - the L01 combo tray (blk-l01-s03, 3 beats).
 * A stall that serves 3 snacks with 4 drinks. The learner drags a snack chip
 * to the SNACK spot and a drink chip to the DRINK spot; the pair lands in the
 * grid cell where its row (the snack) meets its column (the drink), and the
 * grid - not the tray - is the count. A pair that is already on the grid
 * flashes "already have it" and adds nothing. The scene never says "3 x 4"
 * and never names a rule.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { simPick } from 'simulations/base/kit/SimPick.js';
import { iconSvg } from 'simulations/base/kit/SimIcons.js';

const SNACKS = [
  { id: 'snack-samosa', name: 'Samosa' },
  { id: 'snack-vada', name: 'Vada pav' },
  { id: 'snack-pakora', name: 'Pakora' },
];

const DRINKS = [
  { id: 'drink-nimbu', name: 'Nimbu pani', icon: 'glass' },
  { id: 'drink-chaas', name: 'Chaas', icon: 'glass' },
  { id: 'drink-jaljeera', name: 'Jaljeera', icon: 'glass' },
  { id: 'drink-milk', name: 'Milk', icon: 'cup' },
];

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // drag a snack and a drink onto the tray
  [{ idx: 1, dwellMs: null }], // the first pair lands and fills one cell
  [{ idx: 2, dwellMs: null }], // the whole grid fills; repeats flash
];

const NOTES = [
  'The tray holds one pair at a time; the grid, not the tray, is the count.',
  'One pair fills one square. The counter counts the squares.',
  'Every square you can still fill is one pair you have not served yet.',
];

// The floor each beat opens on when the lesson mounts STRAIGHT at that beat
// (a resumed lesson: the scene is fresh, so the learner's own pairs are not
// there yet). Beat 1 shows one filled cell and a counter of 1, beat 2 shows
// the grid with one full row - the state the beat talks about.
const BEAT_FLOOR = {
  1: ['0-0'],
  2: ['0-0', '0-1', '0-2', '0-3'],
};

const CSS = `
.ct { display: flex; flex-direction: column; gap: var(--sim-space-3); }
.ct-head { display: flex; align-items: center; justify-content: space-between; gap: var(--sim-space-2); flex-wrap: wrap; }
.ct-counter { display: inline-flex; align-items: center; justify-content: center; padding: 2px var(--sim-space-3); border: var(--sim-border); border-radius: var(--sim-radius-pill); background: var(--sim-bg-surface); color: var(--sim-label); font-size: var(--sim-text-md); font-weight: 700; }
.ct-counter--full { border-color: var(--sim-good); background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface)); animation: ct-pop 0.6s ease-out; }
@keyframes ct-pop { 0% { transform: scale(0.92); } 55% { transform: scale(1.07); } 100% { transform: scale(1); } }
.ct-row { display: flex; align-items: stretch; gap: var(--sim-space-3); flex-wrap: wrap; }
.ct-side { flex: 1 1 300px; min-width: 0; padding: var(--sim-space-3); }
.ct-side-title { margin: 0 0 var(--sim-space-2); }
.ct-side-title--with-vendor { display: flex; align-items: center; gap: var(--sim-space-2); }
.ct-vendor { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; width: 34px; height: 34px; border-radius: var(--sim-radius-pill); background: color-mix(in oklab, var(--sim-series-1) 16%, var(--sim-bg-surface)); }
.ct-vendor .sim-icon { width: 26px; height: 26px; }
.ct-chips { display: flex; flex-wrap: wrap; gap: var(--sim-space-2); }
.ct-chip { display: inline-flex; align-items: center; gap: var(--sim-space-1); padding: 2px var(--sim-space-2); border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-cell); color: var(--sim-label); font-size: var(--sim-text-sm); font-weight: 600; cursor: grab; }
.ct-chip:active { cursor: grabbing; }
.ct-chip--snack { background: color-mix(in oklab, var(--sim-series-1) 14%, var(--sim-bg-surface)); }
.ct-chip--drink { background: color-mix(in oklab, var(--sim-series-2) 14%, var(--sim-bg-surface)); }
.ct-chip--chosen { outline: 3px solid var(--sim-accent); outline-offset: 1px; }
.ct-chip .sim-icon { width: 22px; height: 22px; }
.ct-tray { flex: 1 1 300px; min-width: 0; padding: var(--sim-space-3); }
.ct-zones { display: flex; gap: var(--sim-space-2); }
.ct-zone { flex: 1 1 0; min-width: 0; min-height: 86px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--sim-space-1); border: 2px dashed var(--sim-stroke); border-radius: var(--sim-radius-md); background: var(--sim-bg-cell); padding: var(--sim-space-2); }
.ct-zone--full { border-style: solid; border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 10%, var(--sim-bg-surface)); }
.ct-zone-name { font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label); letter-spacing: 0.04em; }
.ct-zone-hint { font-size: var(--sim-text-sm); color: var(--sim-label); }
.ct-zone-chip { display: inline-flex; align-items: center; gap: var(--sim-space-1); padding: 2px var(--sim-space-2); border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-surface); color: var(--sim-label); font-size: var(--sim-text-sm); font-weight: 700; }
.ct-zone-chip--snack { background: color-mix(in oklab, var(--sim-series-1) 14%, var(--sim-bg-surface)); }
.ct-zone-chip--drink { background: color-mix(in oklab, var(--sim-series-2) 14%, var(--sim-bg-surface)); }
.ct-grid-card { padding: var(--sim-space-3); }
.ct-grid { display: grid; grid-template-columns: auto repeat(4, minmax(0, 1fr)); gap: var(--sim-space-1); align-items: stretch; }
.ct-head-cell { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; min-width: 0; padding: 2px var(--sim-space-1); border-radius: var(--sim-radius-sm); background: var(--sim-bg-deep); color: var(--sim-label); font-size: var(--sim-text-sm); font-weight: 700; }
.ct-head-cell .ct-w { display: block; }
.ct-head-cell--drink { color: var(--sim-series-2-ink); }
.ct-head-cell--snack { align-items: flex-start; justify-content: flex-start; text-align: left; color: var(--sim-series-1-ink); }
.ct-corner { background: transparent; }
.ct-cell { min-width: 0; min-height: 54px; display: flex; align-items: center; justify-content: center; border: 2px dashed var(--sim-stroke); border-radius: var(--sim-radius-sm); background: var(--sim-bg-cell); }
.ct-cell--on { border-style: solid; border-color: var(--sim-series-3); background: color-mix(in oklab, var(--sim-series-3) 16%, var(--sim-bg-surface)); animation: ct-in 0.3s ease-out; }
@keyframes ct-in { 0% { transform: scale(0.8); opacity: 0.4; } 100% { transform: scale(1); opacity: 1; } }
.ct-cell--flash { animation: ct-shake 0.5s ease-in-out; }
@keyframes ct-shake { 0%, 100% { transform: none; } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
.ct-cell-label { text-align: center; font-size: var(--sim-text-sm); line-height: 1.15; color: var(--sim-label); }
.ct-cell-label span { display: block; }
.ct-cell-label .ct-drink { color: var(--sim-label); }
.ct-pair { margin: var(--sim-space-2) 0 0; padding: var(--sim-space-1) var(--sim-space-2); border-radius: var(--sim-radius-sm); background: var(--sim-bg-deep); color: var(--sim-label-muted); font-size: var(--sim-text-sm); }
.ct-cell:not(.ct-cell--on)::before { content: ''; flex: 0 0 auto; width: 16px; height: 16px; border: 2px dashed var(--sim-stroke); border-radius: var(--sim-radius-pill); opacity: 0.7; }
.ct-msg { min-height: 24px; font-size: var(--sim-text-md); font-weight: 700; color: var(--sim-label-muted); }
.ct-msg--flash { color: var(--sim-warning); animation: ct-msg-in 0.5s ease-out; }
.ct-msg--done { color: var(--sim-good); }
@keyframes ct-msg-in { 0% { opacity: 0.2; } 100% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .ct-cell--on, .ct-cell--flash, .ct-msg--flash, .ct-counter--full { animation: none; } }
.sim-dom-root--portrait .ct-row { flex-direction: column; }
.sim-dom-root--portrait .ct-side, .sim-dom-root--portrait .ct-tray { flex: 1 1 auto; width: 100%; }
.sim-dom-root--portrait .ct-zones { flex-direction: column; }
.sim-dom-root--portrait .ct-cell { min-height: 44px; }
.sim-dom-root--portrait .ct-cell-label { display: none; }
`;

export class ComboTrayScene extends withBeats(DomSimulation) {
  static WIDTH = 700;
  static HEIGHT = 700;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 990;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static NOTES = NOTES;
  static ARIA_LABEL =
    'A combo tray: a side tray of three snack chips and four drink chips, a serving tray with two labelled drop zones, ' +
    'one for a snack and one for a drink, and below it a grid with three snack rows and four drink columns, so twelve ' +
    'cells, one for every possible pair.';
  static CONTROLS = [];

  constructor(container, config) {
    super(container, config);
    this.pick = null;
    this._chipEls = new Map();
    this._cells = new Map();
    this._filled = new Set();
    this._snack = null;
    this._drink = null;
    this._msg = '';
    this._msgFlash = false;
    this._msgGood = false;
    this._stage = 0;
    this._stepped = false;
  }

  async setup() {
    await super.setup();
    this.render({ css: CSS });
    this._build();
    this.pick = simPick(this.root, {
      items: '[data-item]',
      targets: '[data-bin]',
      track: true,
      canDrop: (id, to) => this._canDrop(id, to),
      onDrop: (id, to) => this._onDrop(id, to),
    });
    this._paint();
  }

  destroy() {
    this.pick?.destroy?.();
    this.pick = null;
    super.destroy();
  }

  _build() {
    const wrap = document.createElement('div');
    wrap.className = 'ct';

    const head = document.createElement('div');
    head.className = 'ct-head';
    const tag = document.createElement('span');
    tag.className = 'sim-tag sim-tag--accent';
    tag.textContent = 'combo tray';
    this._counter = document.createElement('span');
    this._counter.className = 'ct-counter';
    this._counter.id = 'ct-counter';
    head.appendChild(tag);
    head.appendChild(this._counter);
    wrap.appendChild(head);

    const row = document.createElement('div');
    row.className = 'ct-row';

    // Side tray: the chips the learner picks from.
    const side = document.createElement('article');
    side.className = 'sim-card ct-side';
    const sideTitle = document.createElement('h3');
    sideTitle.className = 'sim-title ct-side-title';
    sideTitle.textContent = 'Snacks and drinks';
    this._chips = document.createElement('div');
    this._chips.className = 'ct-chips';
    this._chips.id = 'ct-side-tray';
    side.appendChild(sideTitle);
    side.appendChild(this._chips);
    for (const s of SNACKS) this._chips.appendChild(this._chip(s, 'snack'));
    for (const d of DRINKS) this._chips.appendChild(this._chip(d, 'drink'));
    row.appendChild(side);

    // Serving tray: the two drop zones, and the pair waiting on them.
    const tray = document.createElement('article');
    tray.className = 'sim-card ct-tray';
    const trayTitle = document.createElement('h3');
    trayTitle.className = 'sim-title ct-side-title ct-side-title--with-vendor';
    const vendor = document.createElement('span');
    vendor.className = 'ct-vendor';
    vendor.setAttribute('aria-hidden', 'true');
    vendor.innerHTML = iconSvg('person', 1);
    trayTitle.appendChild(vendor);
    const trayText = document.createElement('span');
    trayText.textContent = 'The tray';
    trayTitle.appendChild(trayText);
    const zones = document.createElement('div');
    zones.className = 'ct-zones';
    this._zoneSnack = this._zone('SNACK', 'snack');
    this._zoneDrink = this._zone('DRINK', 'drink');
    zones.appendChild(this._zoneSnack.el);
    zones.appendChild(this._zoneDrink.el);
    this._pairLine = document.createElement('p');
    this._pairLine.className = 'ct-pair';
    this._pairLine.id = 'ct-pair';
    tray.appendChild(trayTitle);
    tray.appendChild(zones);
    tray.appendChild(this._pairLine);
    row.appendChild(tray);

    wrap.appendChild(row);

    // The grid: three snack rows, four drink columns.
    const card = document.createElement('article');
    card.className = 'sim-card ct-grid-card';
    const gridTitle = document.createElement('h3');
    gridTitle.className = 'sim-title ct-side-title';
    gridTitle.textContent = 'Every combo you serve';
    const grid = document.createElement('div');
    grid.className = 'ct-grid';
    grid.id = 'ct-grid';
    const corner = document.createElement('div');
    corner.className = 'ct-head-cell ct-corner';
    grid.appendChild(corner);
    for (const d of DRINKS) {
      grid.appendChild(this._head('ct-head-cell--drink', d.name, 'drink ' + d.name));
    }
    for (let r = 0; r < SNACKS.length; r += 1) {
      const s = SNACKS[r];
      const rh = this._head('ct-head-cell--snack', s.name, 'snack ' + s.name);
      grid.appendChild(rh);
      for (let c = 0; c < DRINKS.length; c += 1) {
        const d = DRINKS[c];
        const cell = document.createElement('div');
        cell.className = 'ct-cell';
        cell.id = 'ct-cell-' + r + '-' + c;
        cell.dataset.cell = r + '-' + c;
        cell.setAttribute('aria-label', 'cell ' + s.name + ' with ' + d.name);
        grid.appendChild(cell);
        this._cells.set(r + '-' + c, cell);
      }
    }
    card.appendChild(gridTitle);
    card.appendChild(grid);
    wrap.appendChild(card);

    this._msgEl = document.createElement('p');
    this._msgEl.className = 'ct-msg';
    this._msgEl.id = 'ct-msg';
    this._msgEl.setAttribute('aria-live', 'polite');
    wrap.appendChild(this._msgEl);

    this.root.appendChild(wrap);
  }

  /**
   * A header cell whose name sits one word per line, so a two-word name
   * ("Nimbu pani") never runs past its narrow column. The words are separate
   * elements but the cell still reads as one name.
   */
  _head(kind, name, aria) {
    const h = document.createElement('div');
    h.className = 'ct-head-cell ' + kind;
    h.setAttribute('aria-label', aria);
    const words = name.split(' ');
    words.forEach((word, i) => {
      const s = document.createElement('span');
      s.className = 'ct-w';
      s.textContent = i < words.length - 1 ? word + ' ' : word;
      h.appendChild(s);
    });
    return h;
  }

  _chip(item, kind) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'ct-chip ct-chip--' + kind;
    el.dataset.item = item.id;
    el.setAttribute('aria-label', item.name);
    if (item.icon) {
      const ic = document.createElement('span');
      ic.className = 'ct-chip-icon';
      ic.setAttribute('aria-hidden', 'true');
      ic.innerHTML = iconSvg(item.icon, 2);
      el.appendChild(ic);
    }
    const label = document.createElement('span');
    label.textContent = item.name;
    el.appendChild(label);
    this._chipEls.set(item.id, el);
    return el;
  }

  _zone(name, kind) {
    const el = document.createElement('div');
    el.className = 'ct-zone';
    el.dataset.bin = kind;
    el.setAttribute('aria-label', name + ' spot');
    const label = document.createElement('span');
    label.className = 'ct-zone-name';
    label.textContent = name;
    const hint = document.createElement('span');
    hint.className = 'ct-zone-hint';
    hint.textContent = kind === 'snack' ? 'a snack here' : 'a drink here';
    el.appendChild(label);
    el.appendChild(hint);
    return { el, hint, label, kind };
  }

  _itemInfo(id) {
    const s = SNACKS.find((x) => x.id === id);
    if (s) return { kind: 'snack', row: SNACKS.indexOf(s), name: s.name };
    const d = DRINKS.find((x) => x.id === id);
    if (d) return { kind: 'drink', col: DRINKS.indexOf(d), name: d.name };
    return null;
  }

  _canDrop(id, to) {
    const info = this._itemInfo(id);
    if (!info) return false;
    if (to === info.kind) return true;
    this._say(info.kind === 'snack' ? 'a snack goes in the SNACK spot' : 'a drink goes in the DRINK spot', false);
    this._paint();
    return false;
  }

  _onDrop(id, to) {
    const info = this._itemInfo(id);
    if (!info) return;
    // A spot holds one chip: the chip already there leaves the tray.
    const other = info.kind === 'snack' ? this._snack : this._drink;
    if (other && other !== id) this._leaveTray(other);
    if (info.kind === 'snack') this._snack = id;
    else this._drink = id;
    this._markChosen();
    if (this._snack && this._drink) this._serve();
    else this._paint();
  }

  /**
   * Both spots are full, so the pair is served: it lands in its cell, or it is
   * already there and the counter does not move. The tray is then empty again -
   * it holds one pair at a time, and the grid, not the tray, is the count.
   */
  _serve() {
    const s = this._itemInfo(this._snack);
    const d = this._itemInfo(this._drink);
    const key = s.row + '-' + d.col;
    if (this._filled.has(key)) {
      this._say('already have it', true);
      this._flashCell(key);
    } else {
      this._filled.add(key);
      const full = this._filled.size === SNACKS.length * DRINKS.length;
      this._say(full ? 'The board is full!' : '', false, full);
    }
    this._leaveTray(s.id);
    this._leaveTray(d.id);
    this._snack = null;
    this._drink = null;
    this._markChosen();
    this._paint();
  }

  /** A chip leaves the tray: it is free to be built into another pair. */
  _leaveTray(id) {
    const el = this._chipEls.get(id);
    if (el && this._chips) this._chips.appendChild(el);
    this.pick?.unplace?.(id);
  }

  /** Mark the chips that are on the tray right now. */
  _markChosen() {
    for (const [id, el] of this._chipEls) {
      el.classList.toggle('ct-chip--chosen', id === this._snack || id === this._drink);
    }
  }

  _flashCell(key) {
    const cell = this._cells.get(key);
    if (!cell) return;
    cell.classList.remove('ct-cell--flash');
    void cell.offsetWidth;
    cell.classList.add('ct-cell--flash');
  }

  _say(text, flash, good) {
    this._msg = text;
    this._msgFlash = !!flash;
    this._msgGood = !!good;
  }

  /**
   * withBeats calls onStep on every beat change. The grid is the LEARNER's at
   * every beat: the stub's beats say the learner builds the pairs by dragging,
   * so the scene fills no cell of its own accord. The one exception is a
   * lesson that opens STRAIGHT at a later beat: that mount is fresh, so the
   * beat would open on an empty grid it never talks about. There the scene
   * starts the grid on that beat's floor.
   */
  onStep(step, beat) {
    const first = !this._stepped;
    this._stepped = true;
    this._stage = step;
    if (first && beat > 0) this._seed(beat);
    this._paint();
  }

  /** The cells a beat opens on when the lesson mounts straight at that beat. */
  _seed(beat) {
    for (const key of BEAT_FLOOR[beat] || []) this._filled.add(key);
  }

  _paint() {
    if (!this._counter) return;
    const n = this._filled.size;
    this._counter.textContent = 'Combos so far: ' + n;
    this._counter.classList.toggle('ct-counter--full', n === SNACKS.length * DRINKS.length);

    for (const [key, cell] of this._cells) {
      const on = this._filled.has(key);
      cell.classList.toggle('ct-cell--on', on);
      if (on) {
        if (cell.dataset.on !== '1') {
          cell.dataset.on = '1';
          const [r, c] = key.split('-').map(Number);
          const s = SNACKS[r];
          const d = DRINKS[c];
          const label = document.createElement('span');
          label.className = 'ct-cell-label';
          const top = document.createElement('span');
          top.textContent = s.name;
          const bot = document.createElement('span');
          bot.className = 'ct-drink';
          bot.textContent = d.name;
          label.appendChild(top);
          label.appendChild(bot);
          cell.replaceChildren(label);
        }
      } else if (cell.dataset.on === '1') {
        cell.dataset.on = '';
        cell.replaceChildren();
      }
    }

    for (const zone of [this._zoneSnack, this._zoneDrink]) {
      const id = zone.kind === 'snack' ? this._snack : this._drink;
      const info = id ? this._itemInfo(id) : null;
      zone.el.classList.toggle('ct-zone--full', !!info);
      zone.hint.hidden = !!info;
      let token = zone.el.querySelector('.ct-zone-chip');
      if (info) {
        if (!token) {
          token = document.createElement('span');
          token.className = 'ct-zone-chip ct-zone-chip--' + zone.kind;
          zone.el.appendChild(token);
        }
        token.textContent = info.name;
      } else if (token) {
        token.remove();
      }
    }

    if (this._pairLine) {
      const s = this._snack ? this._name(this._snack) : '';
      const d = this._drink ? this._name(this._drink) : '';
      this._pairLine.textContent = s && d ? 'On the tray: ' + s + ' with ' + d
        : s ? 'On the tray: ' + s + ', waiting for a drink'
        : d ? 'On the tray: ' + d + ', waiting for a snack'
        : 'The tray is empty.';
    }

    if (this._msgEl) {
      this._msgEl.textContent = this._msg;
      this._msgEl.classList.toggle('ct-msg--flash', this._msgFlash);
      this._msgEl.classList.toggle('ct-msg--done', this._msgGood);
    }
  }

  _name(id) {
    const info = this._itemInfo(id);
    return info ? info.name : '';
  }

  testState() {
    return {
      stage: this._stage,
      picked: this._snack || this._drink || '',
      locked: this._filled.size,
      filled: Array.from(this._filled).sort(),
      count: this._filled.size,
      floor: (BEAT_FLOOR[this._stage] || []).length,
      cells: this._cells.size,
      rows: SNACKS.length,
      cols: DRINKS.length,
      msg: this._msg,
      text: [
        this._counter ? this._counter.textContent : '',
        this._msgEl ? this._msgEl.textContent : '',
      ].join(' '),
    };
  }
}
