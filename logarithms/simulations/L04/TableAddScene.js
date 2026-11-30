import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';

/**
 * TableAddScene - the times-2 ruler as a table (L04 hook, blk-l04-s01, 2 beats).
 * Two rows: "step" (0..15) over "number" (1..32768); each step multiplies by 2.
 * Beat 0: the ruler, dim (the prose is about multiplying by hand; nothing is lit).
 * Beat 1: 64 at step 6 (n64) and 512 at step 9 (n512) light; a chip asks "64 x 512 = ?" with an empty
 *         "step ?" slot (product). The answer is never shown here: the predict on the next slide asks it.
 * No taps: the adding trick is not shown on this slide.
 *
 * The strip builder below is shared with TableAddScene-setup and TableAddScene-gaps through static members
 * (TableAddScene.CSS, .strip, .pop, .TIMES), so this file exports only its class. Colours are tokens only. ASCII only.
 */

const TIMES = String.fromCharCode(215);

const tasCss = SIM_LOOK_DOM_CSS + `
.tas-wrap { display: flex; flex-direction: column; gap: 12px; align-items: stretch; }
.tas-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.tas-head .sim-title { font-size: 24px; }
.tas-head .sim-tag { font-size: 18px; font-weight: 800; padding: 3px 14px; }
.tas-chip { align-self: center; display: flex; align-items: center; gap: 12px; min-height: 48px;
  padding: 5px 20px; border: 2.5px solid var(--sim-accent); border-radius: 999px;
  background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-surface));
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-accent) 40%, transparent);
  color: var(--sim-label); font: 700 23px var(--sim-font-display, var(--sim-font)); white-space: nowrap; }
.tas-chip--idle { border-color: var(--sim-stroke); background: var(--sim-bg-surface); box-shadow: 0 3px 0 var(--sim-track); }
.tas-chip--no { border-color: var(--sim-error); background: color-mix(in oklab, var(--sim-error) 12%, var(--sim-bg-surface));
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-error) 40%, transparent); }
.tas-chip--hide { visibility: hidden; }
.tas-slot { padding: 1px 12px; border: 2.5px dashed var(--sim-accent); border-radius: 12px;
  background: var(--sim-bg-surface); font: 800 20px var(--sim-font); color: var(--sim-label); }
.tas-grid { display: grid; grid-template-columns: var(--tas-tpl); column-gap: 6px; row-gap: 12px; align-items: stretch; }
.sim-dom-root--portrait .tas-grid { grid-template-columns: var(--tas-tpl-p); }
.tas-lab, .tas-col { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.tas-lab span { display: flex; align-items: center; justify-content: flex-end; padding-right: 4px;
  font: 800 17px var(--sim-font); color: var(--sim-label-muted); }
.tas-lab span:first-child, .tas-step { height: 28px; }
.tas-lab span:last-child, .tas-num { min-height: 48px; }
.tas-lab--p { display: none; }
.sim-dom-root--portrait .tas-lab--p { display: flex; }
.sim-dom-root--portrait .tas-lab--l { display: none; }
.tas-step { display: flex; align-items: center; justify-content: center; align-self: center; min-width: 30px; padding: 0 8px;
  border-radius: 999px; font: 800 19px var(--sim-font); color: var(--sim-label-muted); }
.tas-num { display: flex; align-items: center; justify-content: center; padding: 0; margin: 0;
  border: 2px solid var(--sim-stroke); border-radius: 10px; background: var(--sim-bg-cell);
  box-shadow: 0 3px 0 var(--sim-track); color: var(--sim-label);
  font: 700 var(--tas-fs, 22px) var(--sim-font-display, var(--sim-font)); font-variant-numeric: tabular-nums; }
.sim-dom-root--portrait .tas-num { font-size: var(--tas-fs-p, 22px); }
button.tas-num { cursor: pointer; }
button.tas-num:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.tas-col--lit .tas-step { color: var(--sim-label); background: color-mix(in oklab, var(--sim-accent) 22%, var(--sim-bg-surface)); }
.tas-col--lit .tas-num { border: 3px solid var(--sim-accent); font-weight: 800;
  background: color-mix(in oklab, var(--sim-accent) 26%, var(--sim-bg-surface));
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-accent) 50%, transparent); }
.tas-dim .tas-num { background: var(--sim-bg-surface); border-color: var(--sim-track); color: var(--sim-label-muted); box-shadow: none; }
.tas-pop { animation: tas-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) 1; }
@keyframes tas-pop { 0% { transform: scale(1); } 45% { transform: scale(1.08); } 100% { transform: scale(1); } }
@media (prefers-reduced-motion: reduce) { .tas-pop { animation: none; } }
`;

/** Grid columns for one orientation: weights per cell when the strip is one row, else equal columns. */
function tpl(cols, per) {
  if (per >= cols.length) return 'auto ' + cols.map((c) => (c.n == null ? '0.82fr' : '1fr')).join(' ');
  return `auto repeat(${per}, minmax(0, 1fr))`;
}

/**
 * Build the strip into scene.root. o: cols [{ n: step or null (between steps), v }], per [landscape, portrait],
 * fs [landscape, portrait] number font size, tag (text), tap (cell => void; null: the numbers are plain boxes).
 * Returns { chip, grid, cells: Map(v -> { n, v, col, step, num }) }.
 */
function buildStrip(scene, o) {
  const doc = scene.root.ownerDocument || document;
  const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const wrap = el('div', 'tas-wrap');
  const head = el('div', 'tas-head');
  head.append(el('h2', 'sim-title', 'times-2 ruler'), el('span', 'sim-tag sim-tag--accent', o.tag ?? `each step ${TIMES}2`));
  const chip = el('div', 'tas-chip tas-chip--hide');
  chip.setAttribute('aria-live', 'polite');
  const grid = el('div', 'tas-grid');
  const [per, perP] = o.per;
  grid.style.setProperty('--tas-tpl', tpl(o.cols, per));
  grid.style.setProperty('--tas-tpl-p', tpl(o.cols, perP));
  grid.style.setProperty('--tas-fs', (o.fs?.[0] ?? 22) + 'px');
  grid.style.setProperty('--tas-fs-p', (o.fs?.[1] ?? 22) + 'px');
  const cells = new Map();
  o.cols.forEach((c, i) => {
    const l = i % per === 0, p = i % perP === 0;
    if (l || p) {
      const lab = el('div', 'tas-lab' + (l && !p ? ' tas-lab--l' : '') + (p && !l ? ' tas-lab--p' : ''));
      lab.setAttribute('aria-hidden', 'true');
      lab.append(el('span', '', 'step'), el('span', '', 'number'));
      grid.appendChild(lab);
    }
    const col = el('div', 'tas-col' + (c.n == null ? ' tas-col--between' : ''));
    col.setAttribute('data-col', c.n == null ? 'between' : String(c.n));
    const step = el('div', 'tas-step', c.n == null ? '' : String(c.n));
    const num = el(o.tap ? 'button' : 'div', 'tas-num', String(c.v));
    if (o.tap) num.type = 'button';
    num.setAttribute('data-cell', String(c.v));
    num.setAttribute('data-region', 'cell-' + c.v);
    num.setAttribute('aria-label', c.n == null ? `${c.v}, between two steps` : `${c.v}, step ${c.n}`);
    const cell = { n: c.n, v: c.v, col, step, num };
    if (o.tap) num.addEventListener?.('click', () => o.tap(cell));
    col.append(step, num);
    grid.appendChild(col);
    cells.set(c.v, cell);
  });
  wrap.append(head, chip, grid);
  scene.root.appendChild(wrap);
  return { chip, grid, cells };
}

/** Restart a one-shot animation class on an element. */
function popEl(e) {
  if (!e) return;
  e.classList.remove('tas-pop');
  void e.offsetWidth;
  e.classList.add('tas-pop');
}

export class TableAddScene extends withBeats(DomSimulation) {
  static WIDTH = 680;
  static HEIGHT = 310;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 494;
  static FIT = true;
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [
    [{ idx: 0, dwellMs: null }], // the ruler, dim
    [{ idx: 1, dwellMs: null }], // 64 and 512 lit, the product asked
  ];
  static CONTROLS = [];
  static CSS = tasCss;
  static strip = buildStrip;
  static pop = popEl;
  static TIMES = TIMES;
  static ARIA_LABEL = 'The times-2 ruler as a table: steps 0 to 15 over the numbers 1 to 32768, each step multiplies by 2. 64 sits at step 6 and 512 at step 9; a chip asks 64 times 512 and its step, with the answer left empty.';

  async setup() {
    this._s = { stage: 0, lit: [], chip: '' };
    await super.setup();
    this.render({ css: tasCss });
    this.root.classList.add('sl-backdrop');
    const cols = [];
    for (let n = 0; n <= 15; n++) cols.push({ n, v: 2 ** n });
    const s = buildStrip(this, { cols, per: [8, 4], fs: [21, 22], tap: null });
    this._chipEl = s.chip;
    this._grid = s.grid;
    this._cells = s.cells;
    this._cells.get(64).col.setAttribute('data-narr', 'n64');
    this._cells.get(512).col.setAttribute('data-narr', 'n512');
    const doc = this.root.ownerDocument || document;
    const ask = doc.createElement('span');
    ask.textContent = `64 ${TIMES} 512 = ?`;
    const slot = doc.createElement('span');
    slot.className = 'tas-slot';
    slot.textContent = 'step ?';
    this._chipEl.append(ask, slot);
    this._chipEl.setAttribute('data-narr', 'product');
    this.onStep(this.stepIndex ?? 0);
  }

  onStep(step) {
    if (!this._cells?.size) return;
    const on = step >= 1, arrived = on && this._s.stage === 0 && this._built;
    this._s.stage = step;
    this._s.lit = on ? [6, 9] : [];
    this._s.chip = on ? this._chipEl.textContent : '';
    this._grid.classList.toggle('tas-dim', !on);
    for (const c of this._cells.values()) c.col.classList.toggle('tas-col--lit', this._s.lit.includes(c.n));
    this._chipEl.classList.toggle('tas-chip--hide', !on);
    if (arrived) popEl(this._chipEl);
    this._built = true;
  }

  testState() {
    return { stage: this._s.stage, lit: [...this._s.lit], chip: this._s.chip };
  }

  destroy() {
    this._cells?.clear();
    this._chipEl = null;
    this._grid = null;
    super.destroy();
  }
}
