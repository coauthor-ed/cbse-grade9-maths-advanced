// ToolChooserScene - the gate chain of ChooserKit: three questions asked in a
// fixed order, Yes/No on each, and four tool cards at the ends. The learner
// walks the chain; nothing runs by itself and no count is ever shown.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { ChooserChain, setClass, CHOOSER_KIT_CSS } from './ChooserKit.js';

const W = 700;
const H = 610;

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // gate 1 live
  [{ idx: 1, dwellMs: null }], // gate 2 live
  [{ idx: 2, dwellMs: null }], // gate 3 live
  [{ idx: 3, dwellMs: null }], // the AND and OR tags
];

// What each beat seeds: the answers already walked to reach this gate, and the
// gate that is live. The prefix is the chain's own logic, not the learner's.
const SEEDS = [
  { walked: [null, null, null], live: 0 },
  { walked: ['no', null, null], live: 1 },
  { walked: ['no', 'yes', null], live: 2 },
  { walked: [null, null, null], live: 0 },
];

const CSS = CHOOSER_KIT_CSS + `
.ck-root { width: 100%; }
/* The chain is the hero: it takes the free height of the frame, so the three
   gate groups spread down the panel instead of leaving a dead band under the
   Reset button (the AND/OR card only exists on beat 3, so without this the
   first three beats end well above the bottom of the frame). */
.ck-root.tc-root { height: 100%; }
.ck-root .ck-wrap { min-height: 100%; }
.ck-root .ck-chain { flex: 1 0 auto; align-content: space-between; }
.ck-side { display: none; align-items: center; gap: var(--sim-space-2); flex-wrap: wrap; padding: var(--sim-space-2) var(--sim-space-3); border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-cell); }
.ck-side--on { display: flex; animation: ck-side-in 400ms ease both; }
@keyframes ck-side-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .ck-side--on { animation: none; } }
.ck-side-title { font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
/* The kit draws the branch buttons with the class ck-b<gate>yes|no, but the
   kit's own grid rules name them ck-b<gate>y|n, so no rule matched them: the
   six buttons were auto-placed into the grid and the map was misread (gate 2's
   Yes sat in the tool column under nʳ, gate 3's pair sat on gate 2's rows).
   Place them by hand: a landing button shares a row with the tool card it
   reaches, a button that goes on down the chain sits on a row of its own. */
.ck-root .ck-b0yes { grid-column: 2; grid-row: 1; }
.ck-root .ck-b0no { grid-column: 2; grid-row: 2; }
.ck-root .ck-b1no { grid-column: 2; grid-row: 3; }
.ck-root .ck-b1yes { grid-column: 2; grid-row: 4; }
.ck-root .ck-b2yes { grid-column: 2; grid-row: 5; }
.ck-root .ck-b2no { grid-column: 2; grid-row: 6; }
/* A gate that is not live yet still has to be readable: the swap test on
   gate 2 must be legible in the light theme. */
.ck-root .ck-gate--pending { opacity: 0.75; }
/* The swap test is the one line a learner has to read on a gate that is not
   live yet, so it keeps the full label colour (the card around it is still
   faded, which is what marks the gate as pending). */
.ck-root .ck-gate--pending .ck-swap { color: var(--sim-label); }
/* A branch button of a gate that is not live is still part of the map the
   learner is reading, so it must not fade to near-invisible in the light
   theme: the kit's 0.45 was too faint there. It stays clearly inert next to
   the live gate's buttons. */
.ck-root .ck-br:disabled { opacity: 0.62; }
/* The landing: the tool card the walk reaches pops once, and keeps a tick on
   it. The pop alone is gone in a moment; the tick is the lasting "this is the
   tool" mark, so the result reads in one glance. The tick is drawn with two
   borders, not a '✓' character: the stage font has no U+2713 and renders it
   as an empty box. */
// sim-lint-ignore abs-position: the landing tick is a decorative badge pinned in the corner of the tool card
.ck-root .ck-tool--lit { position: relative; animation: ck-land-pop 420ms cubic-bezier(0.34, 1.56, 0.64, 1) both; }
@keyframes ck-land-pop { from { transform: scale(0.94); } to { transform: scale(1); } }
.ck-root .ck-tool--lit::after {
  content: '';
  position: absolute;
  top: 7px;
  right: 9px;
  width: 9px;
  height: 15px;
  border-right: 3px solid var(--sim-accent);
  border-bottom: 3px solid var(--sim-accent);
  transform: rotate(45deg);
}
@media (prefers-reduced-motion: reduce) { .ck-root .ck-tool--lit { animation: none; } }
/* The live gate's "answer Yes or No" chip pulses (kit keyframes). The kit
   pulses it down to 0.45, which in the light theme made the one line that
   tells the learner what to do almost disappear. */
.ck-root .ck-hint { animation: ck-hint-pulse 1.6s ease-in-out infinite; }
@keyframes ck-hint-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.78; } }
@media (prefers-reduced-motion: reduce) { .ck-root .ck-hint { animation: none; } }
/* Portrait: a gate card takes a whole row; a branch button and the tool card it
   lands on share the next row, so the map is still read by position. */
.sim-dom-root--portrait .tc-root .ck-chain { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
.sim-dom-root--portrait .tc-root .ck-g0 { grid-column: 1 / span 2; grid-row: 1; }
.sim-dom-root--portrait .tc-root .ck-b0yes { grid-column: 1; grid-row: 2; }
.sim-dom-root--portrait .tc-root .ck-t-nr { grid-column: 2; grid-row: 2; }
.sim-dom-root--portrait .tc-root .ck-b0no { grid-column: 1; grid-row: 3; }
.sim-dom-root--portrait .tc-root .ck-g1 { grid-column: 1 / span 2; grid-row: 4; }
.sim-dom-root--portrait .tc-root .ck-b1no { grid-column: 1; grid-row: 5; }
.sim-dom-root--portrait .tc-root .ck-t-ncr { grid-column: 2; grid-row: 5; }
.sim-dom-root--portrait .tc-root .ck-b1yes { grid-column: 1; grid-row: 6; }
.sim-dom-root--portrait .tc-root .ck-g2 { grid-column: 1 / span 2; grid-row: 7; }
.sim-dom-root--portrait .tc-root .ck-b2yes { grid-column: 1; grid-row: 8; }
.sim-dom-root--portrait .tc-root .ck-t-nf { grid-column: 2; grid-row: 8; }
.sim-dom-root--portrait .tc-root .ck-b2no { grid-column: 1; grid-row: 9; }
.sim-dom-root--portrait .tc-root .ck-t-npr { grid-column: 2; grid-row: 9; }
`;

export class ToolChooserScene extends withBeats(DomSimulation) {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 970;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL = 'A chain of three counting gates, each with Yes and No, leading to four tool cards: n to the r, n choose r, n factorial and n P r.';
  static CONTROLS = [];

  async setup() {
    await super.setup();
    this.render({ css: CSS });
    const host = document.createElement('div');
    host.className = 'sim-stack ck-root tc-root';
    this.root.appendChild(host);
    this._side = this._sideCard();
    this._chain = new ChooserChain(host, {
      revealTools: true,
      chipOnLand: false,
      beforeChain: this._side,
      onLand: () => {},
    });
    this._chain.renderChain();
    this.onStep(this.stepIndex);
  }

  // The two side tags: they sit outside the chain and fade in on the last beat.
  _sideCard() {
    const side = document.createElement('div');
    side.className = 'ck-side';
    side.dataset.side = 'tags';
    const title = document.createElement('span');
    title.className = 'ck-side-title';
    title.textContent = 'Around the chain:';
    side.appendChild(title);
    ['separate steps → multiply (AND)', 'separate cases → add (OR)'].forEach(text => {
      const tag = document.createElement('span');
      tag.className = 'sim-tag';
      tag.dataset.tag = 'rule';
      tag.textContent = text;
      side.appendChild(tag);
    });
    return side;
  }

  onStep(step) {
    const s = Number.isFinite(step) ? step : 0;
    const seed = SEEDS[s] || SEEDS[0];
    if (this._side) setClass(this._side, 'ck-side--on', s === 3);
    if (!this._chain) return;
    this._chain.setWalk(seed.walked, seed.live);
  }

  testState() {
    const chain = this._chain;
    return {
      stage: Number.isFinite(this.stepIndex) ? this.stepIndex : 0,
      picked: chain ? chain.walked.map(a => a || '-').join(',') : '',
      locked: chain ? (chain.landedId || '') : '',
    };
  }
}
