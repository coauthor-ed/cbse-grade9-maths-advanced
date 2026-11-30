// CanteenBoardScene-tools - the L01 canteen board beside the four counting
// tools: one card per tool (nʳ, n!, ⁿPᵣ, ⁿCᵣ) and a small slot row that plays
// the reading of the card the learner taps. Nothing runs on its own.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';

const MUL = '×';
const DIV = '÷';

// The L01 board's own shelves and menu names (L01/CanteenBoardScene.stub.md).
const SHELVES = [
  { label: 'Starters', items: ['Samosa', 'Vada pav', 'Paneer roll', 'Sandwich'] },
  { label: 'Mains', items: ['Rajma chawal', 'Chole bhature', 'Dal khichdi', 'Sambar rice', 'Veg noodles'] },
  { label: 'Desserts', items: ['Gulab jamun', 'Kheer', 'Ice cream'] },
];

// The four tools, each with the slot row and the count line it plays.
const TOOLS = [
  {
    id: 'nr', symbol: 'nʳ', meaning: 'the same chip again',
    slots: ['day 1', 'day 2', 'day 3'], chips: ['4', '4', '4'],
    reading: `4 ${MUL} 4 ${MUL} 4 = 64`,
  },
  {
    id: 'nf', symbol: 'n!', meaning: 'all n used',
    slots: ['starter', 'main', 'dessert'], chips: ['3', '2', '1'],
    reading: `3 ${MUL} 2 ${MUL} 1 = 6`,
  },
  {
    id: 'npr', symbol: 'ⁿPᵣ', meaning: 'only r of n used',
    slots: ['first pick', 'second pick'], chips: ['3', '2'],
    reading: `3 ${MUL} 2 = 6`,
  },
  {
    id: 'ncr', symbol: 'ⁿCᵣ', meaning: 'order does not matter',
    slots: ['first pick', 'second pick'], chips: ['3', '2'],
    reading: `6 ${DIV} 2! = 3`,
  },
];

const TOOL_BY_ID = {};
TOOLS.forEach((t) => { TOOL_BY_ID[t.id] = t; });

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];

// What each beat lights and which reading the slot row is playing.
const STEPS = [
  { lit: ['nr'], active: 'nr' },
  { lit: ['nr', 'nf'], active: 'nf' },
  { lit: ['nr', 'nf', 'npr'], active: 'npr' },
  { lit: ['nr', 'nf', 'npr', 'ncr'], active: 'ncr' },
];

const CSS = SIM_LOOK_DOM_CSS + `
.cb-root { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--sim-space-3); }
.cb-board { display: flex; flex-direction: column; gap: var(--sim-space-2); justify-content: space-between; }
.cb-top { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--sim-space-2); }
.cb-claim { font-size: var(--sim-text-md); }
.cb-shelf { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: var(--sim-space-2); align-items: center; }
.cb-shelf-label { font-size: var(--sim-text-sm); }
.cb-hero { --sim-skin: color-mix(in oklab, var(--sim-series-2) 70%, var(--sim-bg-surface)); position: relative; width: 54px; height: 48px; flex: none; animation: cb-in 420ms cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.cb-hero-body { position: absolute; left: 16px; bottom: 0; width: 34px; height: 20px; border-radius: 14px 14px 3px 3px; background: var(--sim-series-1); border: 2px solid var(--sim-border); }
.cb-hero-arm { position: absolute; left: 4px; bottom: 8px; width: 16px; height: 9px; border-radius: 5px; background: var(--sim-series-1); border: 2px solid var(--sim-border); }
.cb-hero-plate { position: absolute; left: 0; bottom: 13px; width: 17px; height: 17px; border-radius: 50%; background: var(--sim-bg-surface); border: 2px solid var(--sim-border); }
.cb-hero-food { position: absolute; left: 4px; bottom: 4px; width: 9px; height: 9px; border-radius: 50%; background: var(--sim-series-2); }
.cb-hero-hand { position: absolute; left: 9px; bottom: 12px; width: 12px; height: 12px; border-radius: 50%; background: var(--sim-skin); border: 2px solid var(--sim-border); }
.cb-hero-head { position: absolute; left: 21px; top: 2px; width: 24px; height: 24px; border-radius: 50%; background: var(--sim-skin); border: 2px solid var(--sim-border); overflow: hidden; }
.cb-hero-cap { position: absolute; left: 18px; top: -3px; width: 30px; height: 11px; border-radius: 8px 8px 0 0; background: var(--sim-series-6); border: 2px solid var(--sim-border); }
.cb-eye { position: absolute; top: 9px; width: 4px; height: 5px; border-radius: 50%; background: var(--sim-border); }
.cb-eye--l { left: 5px; }
.cb-eye--r { right: 5px; }
.cb-mouth { position: absolute; left: 50%; bottom: 2px; width: 12px; height: 6px; border-radius: 0 0 12px 12px; background: var(--sim-border); transform: translateX(-50%); }
.cb-chips { display: flex; flex-wrap: wrap; gap: var(--sim-space-1); }
.cb-chip { font-size: var(--sim-text-sm); }
.cb-panel { gap: var(--sim-space-2); }
.cb-panel-head { display: flex; align-items: center; gap: var(--sim-space-2); }
.cb-panel-label { font-size: var(--sim-text-md); font-weight: 800; }
.cb-panel .cb-slots { margin-top: auto; }
.cb-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sim-space-2); }
.cb-tool { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; text-align: left; padding: var(--sim-space-2) var(--sim-space-3); border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-cell); color: var(--sim-label); font: inherit; cursor: pointer; -webkit-text-fill-color: currentColor; }
.cb-tool:disabled { cursor: default; opacity: 1; color: var(--sim-label); -webkit-text-fill-color: currentColor; }
.cb-tool:disabled .cb-tool-sym { color: var(--sim-label); }
.cb-tool:disabled .cb-tool-meaning { color: var(--sim-label-muted); }
.cb-tool--lit { background: color-mix(in oklab, var(--sim-series-1) 16%, var(--sim-bg-surface)); border-color: var(--sim-series-1); color: var(--sim-label); }
.cb-tool--active { outline: 2px solid var(--sim-accent); outline-offset: 1px; }
.cb-tool.cb-lit { animation: cb-lit 340ms cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.cb-tool-sym { font-size: var(--sim-text-xl); font-weight: 700; color: var(--sim-label); }
.cb-tool-meaning { font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.cb-tool-read { font-size: var(--sim-text-sm); font-weight: 700; min-height: 1.3em; }
.cb-slots { display: flex; flex-direction: column; gap: var(--sim-space-2); }
.cb-slotrow { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--sim-space-2); }
.cb-slot { display: flex; flex-direction: column; align-items: center; gap: 2px; min-width: 88px; padding: var(--sim-space-2); border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-surface); }
.cb-slot--off { border-style: dashed; background: var(--sim-bg-cell); }
.cb-slot-label { font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.cb-val { font-size: var(--sim-text-lg); font-weight: 700; }
.cb-linewrap { display: flex; align-items: center; justify-content: center; gap: var(--sim-space-2); }
.cb-line { font-size: var(--sim-text-xl); font-weight: 800; text-align: center; padding: 2px 12px; border: 1px solid var(--sim-stroke); border-radius: var(--sim-radius-md); background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface)); }
.cb-badge { position: relative; width: 24px; height: 24px; border-radius: 50%; background: color-mix(in oklab, var(--sim-success) 20%, var(--sim-bg-surface)); border: 2px solid var(--sim-success); display: none; }
.cb-badge--on { display: block; animation: cb-badge 420ms cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.cb-tick { position: absolute; left: 5px; top: 2px; width: 8px; height: 13px; border-right: 3px solid var(--sim-success); border-bottom: 3px solid var(--sim-success); transform: rotate(40deg); }
@keyframes cb-pop { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@keyframes cb-lit { from { opacity: 0.3; transform: scale(0.92); } to { opacity: 1; transform: none; } }
@keyframes cb-in { from { opacity: 0; transform: translateY(10px) scale(0.9); } to { opacity: 1; transform: none; } }
@keyframes cb-badge { from { opacity: 0; transform: scale(0.4) rotate(-12deg); } to { opacity: 1; transform: none; } }
.cb-slots.cb-pop .cb-slot { animation: cb-pop 240ms cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.cb-slots.cb-pop .cb-slot:nth-child(2) { animation-delay: 90ms; }
.cb-slots.cb-pop .cb-slot:nth-child(3) { animation-delay: 180ms; }
.cb-slots.cb-pop .cb-line { animation: cb-pop 240ms cubic-bezier(0.34, 1.56, 0.64, 1) 240ms both; }
.sim-dom-root--portrait .cb-root { grid-template-columns: minmax(0, 1fr); }
.sim-dom-root--portrait .cb-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
`;

// Add or drop one class name (no classList: the headless DOM is a fake).
function setClass(node, name, on) {
  if (!node) return;
  const cur = String(node.className || '').split(/\s+/).filter(Boolean);
  const has = cur.indexOf(name) >= 0;
  if (on === has) return;
  node.className = (on ? cur.concat([name]) : cur.filter((c) => c !== name)).join(' ');
}

function hasClass(node, name) {
  if (!node) return false;
  return String(node.className || '').split(/\s+/).indexOf(name) >= 0;
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = String(text);
  return node;
}

export class CanteenBoardSceneTools extends withBeats(DomSimulation) {
  static WIDTH = 780;
  static HEIGHT = 448;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 825;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL = 'The canteen board with 4 starters, 5 mains and 3 desserts on three shelves, beside four counting tool cards - n to the r, n factorial, n P r and n choose r - over a slot row that plays each tool\'s reading.';
  static CONTROLS = [];
  static NOTES = [
    'The board is the L01 backdrop: 4 starters, 5 mains, 3 desserts.',
    'n! uses every course, so the slots shrink by one each time.',
    'ⁿCᵣ is the line-ups count divided by the repeated readings.',
    'All four tools were the AND rule in disguise: one row of slots.',
  ];

  async setup() {
    await super.setup();
    this.render({ css: CSS });
    const root = el('div', 'cb-root');
    this.root.appendChild(root);
    this._cardEls = {};
    this._slotLabels = [];
    this._slotVals = [];
    this._slotEls = [];
    this._slotsBox = null;
    root.appendChild(this._boardCard());
    root.appendChild(this._toolColumn());
    this._state = STEPS[0];
    this._apply(STEPS[0], false);
  }

  // The L01 canteen board: claim strip and the server beside it, then three
  // labelled shelves of chips.
  _boardCard() {
    const card = el('div', 'sim-card cb-board');
    const top = el('div', 'cb-top');
    top.appendChild(el('div', 'sim-tag sim-tag--accent cb-claim', 'Over 50 meal combos!'));
    top.appendChild(this._hero());
    card.appendChild(top);
    SHELVES.forEach((shelf) => {
      const row = el('div', 'cb-shelf');
      row.appendChild(el('span', 'sim-tag cb-shelf-label', shelf.label));
      const chips = el('div', 'cb-chips');
      shelf.items.forEach((name) => { chips.appendChild(el('span', 'sim-tag cb-chip', name)); });
      row.appendChild(chips);
      card.appendChild(row);
    });
    return card;
  }

  // The canteen server who works the board: a face, and a hand on the plate
  // she holds up beside the shelves.
  _hero() {
    const hero = el('div', 'cb-hero');
    hero.setAttribute('aria-hidden', 'true');
    hero.appendChild(el('div', 'cb-hero-body'));
    hero.appendChild(el('div', 'cb-hero-arm'));
    const plate = el('div', 'cb-hero-plate');
    plate.appendChild(el('div', 'cb-hero-food'));
    hero.appendChild(plate);
    const head = el('div', 'cb-hero-head');
    head.appendChild(el('div', 'cb-eye cb-eye--l'));
    head.appendChild(el('div', 'cb-eye cb-eye--r'));
    head.appendChild(el('div', 'cb-mouth'));
    hero.appendChild(head);
    hero.appendChild(el('div', 'cb-hero-cap'));
    hero.appendChild(el('div', 'cb-hero-hand'));
    return hero;
  }

  // The four tool cards over the slot row and the count line.
  _toolColumn() {
    const col = el('div', 'sim-card cb-panel');
    const head = el('div', 'cb-panel-head');
    head.appendChild(el('span', 'sim-tag cb-panel-label', 'The four counting tools'));
    col.appendChild(head);
    const grid = el('div', 'cb-grid');
    TOOLS.forEach((tool) => {
      const btn = el('button', 'cb-tool');
      btn.type = 'button';
      btn.dataset.tool = tool.id;
      btn.setAttribute('aria-label', `${tool.symbol}: ${tool.meaning}`);
      btn.appendChild(el('span', 'cb-tool-sym', tool.symbol));
      btn.appendChild(el('span', 'cb-tool-meaning', tool.meaning));
      const read = el('span', 'cb-tool-read');
      btn.appendChild(read);
      btn.addEventListener('click', () => this._play(tool.id));
      this._cardEls[tool.id] = { btn, read };
      grid.appendChild(btn);
    });
    col.appendChild(grid);

    const slots = el('div', 'cb-slots');
    const slotRow = el('div', 'cb-slotrow');
    for (let i = 0; i < 3; i++) {
      const slot = el('div', 'cb-slot');
      const label = el('span', 'cb-slot-label');
      const val = el('span', 'cb-val');
      slot.appendChild(label);
      slot.appendChild(val);
      slotRow.appendChild(slot);
      this._slotLabels.push(label);
      this._slotVals.push(val);
      this._slotEls.push(slot);
    }
    slots.appendChild(slotRow);
    const lineWrap = el('div', 'cb-linewrap');
    this._line = el('div', 'cb-line');
    lineWrap.appendChild(this._line);
    this._badge = el('div', 'cb-badge');
    this._badge.appendChild(el('div', 'cb-tick'));
    lineWrap.appendChild(this._badge);
    slots.appendChild(lineWrap);
    this._slotsBox = slots;
    col.appendChild(slots);
    return col;
  }

  // Light the cards of a state and play its reading in the slot row.
  _apply(state, animate) {
    TOOLS.forEach((tool) => {
      const on = state.lit.indexOf(tool.id) >= 0;
      const parts = this._cardEls[tool.id];
      const wasLit = hasClass(parts.btn, 'cb-tool--lit');
      setClass(parts.btn, 'cb-tool--lit', on);
      if (on && !wasLit) setClass(parts.btn, 'cb-lit', true);
      setClass(parts.btn, 'cb-tool--active', on && state.active === tool.id);
      parts.btn.disabled = !on;
      parts.read.textContent = on ? tool.reading : '';
    });
    const tool = TOOL_BY_ID[state.active];
    this._slotLabels.forEach((lab, i) => { lab.textContent = tool.slots[i] || ''; });
    this._slotVals.forEach((val, i) => {
      const v = tool.chips[i];
      val.textContent = v || '';
      setClass(this._slotEls[i], 'cb-slot--off', !v);
    });
    this._line.textContent = tool.reading;
    // The tick marks the reading the learner has just played: it goes away
    // when the line changes to another tool's reading.
    if (this._lastTool !== tool.id) {
      this._lastTool = tool.id;
      setClass(this._badge, 'cb-badge--on', false);
    }
    if (animate) this._pop();
  }

  // Reveal the slot row once (a CSS reveal, then it rests).
  _pop() {
    const row = this._slotsBox;
    setClass(row, 'cb-pop', false);
    void row.offsetWidth;
    setClass(row, 'cb-pop', true);
  }

  // The learner taps a lit card to replay its slot reading.
  _play(id) {
    const tool = TOOL_BY_ID[id];
    if (!tool) return;
    const parts = this._cardEls[id];
    if (parts.btn.disabled) return;
    this._state = { lit: this._state.lit.slice(), active: id };
    this._apply(this._state, false);
    this._pop();
    // The celebration: a tick springs in beside the reading the learner just
    // played. It sits on the count line, so it never covers a card's wording.
    setClass(this._badge, 'cb-badge--on', false);
    void this._badge.offsetWidth;
    setClass(this._badge, 'cb-badge--on', true);
  }

  onStep(step) {
    const s = Number.isFinite(step) ? step : 0;
    const state = STEPS[Math.max(0, Math.min(s, STEPS.length - 1))];
    this.clearDwellTimer();
    const changed = !this._state
      || this._state.active !== state.active
      || this._state.lit.join(',') !== state.lit.join(',');
    this._state = state;
    this._apply(state, changed);
    if (s === 2) {
      // The stub's order: the line-ups count first, then the divided count.
      this.startDwellTimer(900, () => {
        const after = STEPS[3];
        this._state = after;
        this._apply(after, true);
      });
    }
  }

  testState() {
    return {
      stage: Number.isFinite(this.stepIndex) ? this.stepIndex : 0,
      picked: this._state ? this._state.active : '',
      locked: this._state ? this._state.lit.join(',') : '',
    };
  }
}
