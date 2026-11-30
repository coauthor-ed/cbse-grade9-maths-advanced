import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { TableAddScene } from './TableAddScene.js';

const tasCss = TableAddScene.CSS, buildStrip = TableAddScene.strip;

/**
 * TableAddScene-setup - predict setup for blk-l04-s02: the times-2 ruler, steps 0..7 (1..128), with
 * 8 (step 3) and 32 (step 5) lit and the chip "8: step 3, 32: step 5". Taps are dead. No product and
 * no sum anywhere: the strip ends at 128, so 256 (the answer's number) is not on screen.
 * Strip builder shared with TableAddScene. Colours are tokens only. ASCII only.
 */

const SETUP_CSS = `
.tas-setup .tas-col--lit .tas-num { font-size: 26px; }
`;

export class TableAddSceneSetup extends withBeats(DomSimulation) {
  static WIDTH = 680;
  static HEIGHT = 218;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 310;
  static FIT = true;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = [
    [{ idx: 0, dwellMs: null }], // one locked state
  ];
  static ARIA_LABEL = 'The times-2 ruler, steps 0 to 7 over the numbers 1 to 128, with 8 at step 3 and 32 at step 5 lit.';

  async setup() {
    this._s = { lit: [3, 5], chip: '' };
    await super.setup();
    this.render({ css: tasCss + SETUP_CSS });
    this.root.classList.add('sl-backdrop', 'tas-setup');
    const cols = [];
    for (let n = 0; n <= 7; n++) cols.push({ n, v: 2 ** n });
    const s = buildStrip(this, { cols, per: [8, 4], fs: [24, 24], tap: null });
    this._cells = s.cells;
    this._s.chip = '8: step 3, 32: step 5';
    s.chip.textContent = this._s.chip;
    s.chip.classList.remove('tas-chip--hide');
    for (const c of this._cells.values()) c.col.classList.toggle('tas-col--lit', this._s.lit.includes(c.n));
  }

  onStep() {}

  testState() {
    return { lit: [...this._s.lit], chip: this._s.chip };
  }

  destroy() {
    this._cells?.clear();
    super.destroy();
  }
}
