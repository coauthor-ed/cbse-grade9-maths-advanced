import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { TableAddScene } from './TableAddScene.js';

const tasCss = TableAddScene.CSS, buildStrip = TableAddScene.strip, popEl = TableAddScene.pop;

/**
 * TableAddScene-gaps - numbers between the steps (blk-l04-s07, 2 beats).
 * The times-2 ruler as one strip (steps 0..6 landscape, 0..3 portrait) with two grey numbers placed
 * between their neighbours: 3 between 2 and 4, 7 between 4 and 8. They have no step above them.
 * Beat 0: 3 (cell3) and 7 (cell7); tapping one shakes it: "no whole step". Tapping a power lights its step.
 * Beat 1: the empty step slots over 3 and 7 show "?": their steps are not whole numbers (no cue).
 * Strip builder shared with TableAddScene. Colours are tokens only. ASCII only.
 */

const GAPS_CSS = `
.tas-col--between .tas-step { border: 2px dashed var(--sim-label-muted); background: var(--sim-bg-surface); color: var(--sim-label); }
.tas-gaps .tas-col--between .tas-step:empty { border-color: transparent; background: transparent; }
.tas-col--between .tas-num { margin-top: 14px; min-height: 44px; border: 2.5px dashed var(--sim-label-muted);
  background: var(--sim-bg-deep); color: var(--sim-label); box-shadow: none; }
.tas-col--miss .tas-num { border-color: var(--sim-error); background: color-mix(in oklab, var(--sim-error) 18%, var(--sim-bg-surface)); }
.tas-shake { animation: tas-shake 0.4s ease-in-out 1; }
@keyframes tas-shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
@media (prefers-reduced-motion: reduce) { .tas-shake { animation: none; } }
`;

const BETWEEN = { 2: 3, 4: 7 };   // a grey number placed right after the power with this value
const IDLE = 'Tap 3 or 7';

export class TableAddSceneGaps extends withBeats(DomSimulation) {
  static WIDTH = 680;
  static HEIGHT = 228;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 228;
  static FIT = true;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = [
    [{ idx: 0, dwellMs: null }], // 3 and 7 between the steps; tap them
    [{ idx: 1, dwellMs: null }], // their steps: not whole numbers
  ];
  static ARIA_LABEL = 'The times-2 ruler as one strip, steps 0 to 6 over 1 to 64, with two grey numbers between the steps: 3 between 2 and 4, and 7 between 4 and 8. They have no whole step. Tap them to try.';

  async setup() {
    this._s = { stage: 0, lit: [], misses: [], chip: IDLE };
    await super.setup();
    this.render({ css: tasCss + GAPS_CSS });
    this.root.classList.add('sl-backdrop', 'tas-gaps');
    const cols = [];
    for (let n = 0; n <= 6; n++) {
      const v = 2 ** n;
      cols.push({ n, v });
      if (BETWEEN[v]) cols.push({ n: null, v: BETWEEN[v] });
    }
    const s = buildStrip(this, { cols, per: [cols.length, cols.length], fs: [24, 23], tap: (c) => this._onTap(c) });
    this._chipEl = s.chip;
    this._cells = s.cells;
    this._cells.get(3).col.setAttribute('data-narr', 'cell3');
    this._cells.get(7).col.setAttribute('data-narr', 'cell7');
    // Portrait: the strip stops at 8 (step 3), so the grey numbers keep a readable width.
    for (const v of [16, 32, 64]) this._cells.get(v).col.classList.add('tas-wide-only');
    this.injectStyle('.sim-dom-root--portrait .tas-wide-only { display: none; }');
    this._portraitTpl(cols);
    this.onStep(this.stepIndex ?? 0);
  }

  /** Portrait columns: the same weights without the two wide-only steps. */
  _portraitTpl(cols) {
    const keep = cols.filter((c) => c.v < 16);
    this._chipEl.parentElement.querySelector('.tas-grid')
      .style.setProperty('--tas-tpl-p', 'auto ' + keep.map((c) => (c.n == null ? '0.82fr' : '1fr')).join(' '));
  }

  _setChip(text, tone) {
    this._s.chip = text;
    this._chipEl.textContent = text;
    this._chipEl.className = 'tas-chip' + (tone ? ' tas-chip--' + tone : '');
  }

  _onTap(cell) {
    for (const c of this._cells.values()) c.col.classList.remove('tas-col--lit');
    this._s.lit = [];
    if (cell.n == null) {
      if (!this._s.misses.includes(cell.v)) this._s.misses.push(cell.v);
      cell.col.classList.add('tas-col--miss');
      cell.num.classList.remove('tas-shake');
      void cell.num.offsetWidth;
      cell.num.classList.add('tas-shake');
      this._setChip(`${cell.v}: no whole step`, 'no');
      return;
    }
    this._s.lit = [cell.n];
    cell.col.classList.add('tas-col--lit');
    this._setChip(`${cell.v}: step ${cell.n}`);
    popEl(this._chipEl);
  }

  onStep(step) {
    if (!this._cells?.size) return;
    this._s.stage = step;
    for (const v of [3, 7]) this._cells.get(v).step.textContent = step >= 1 ? '?' : '';
    if (step === 0) {
      this._s.lit = [];
      this._s.misses = [];
      for (const c of this._cells.values()) c.col.classList.remove('tas-col--lit', 'tas-col--miss');
      this._setChip(IDLE, 'idle');
    } else if (!this._s.misses.length && !this._s.lit.length) {
      this._setChip('3 and 7: no whole step', 'idle');
    }
  }

  testState() {
    return { stage: this._s.stage, lit: [...this._s.lit], misses: [...this._s.misses], chip: this._s.chip };
  }

  destroy() {
    this._cells?.clear();
    this._chipEl = null;
    super.destroy();
  }
}
