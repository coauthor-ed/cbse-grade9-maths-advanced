// ToolChooserScene-problems - the gate chain of ChooserKit under a problem card:
// one counting problem per beat, the learner walks the three gates, and the
// count posts on the tool card the chip lands on. Nothing happens until they
// answer, and the chain never names the problem's tool before the landing.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { burst, SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';
import { ChooserChain, landChip, setClass, CHOOSER_KIT_CSS } from './ChooserKit.js';

const W = 700;
const H = 660;

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // the bike lock
  [{ idx: 1, dwellMs: null }], // the playlist
  [{ idx: 2, dwellMs: null }], // the podium
  [{ idx: 3, dwellMs: null }], // the playing eleven
];

// One problem per beat: its own words, the tool the chain reaches for it, and
// the count that posts when the chip lands there.
const PROBLEMS = [
  { text: 'bike lock: 4 dials, 0-9 each, repeats allowed', tool: 'nr', count: '10⁴ = 10,000' },
  { text: 'playlist: 8 songs, each once, in the order you choose', tool: 'nf', count: '8! = 40,320' },
  { text: 'podium: gold, silver, bronze from 10 runners', tool: 'npr', count: '10 × 9 × 8 = 720' },
  { text: 'playing eleven: pick 11 from a 15-player squad', tool: 'ncr', count: '¹⁵C₁₁ = 1,365' },
];

const CSS = SIM_LOOK_DOM_CSS + CHOOSER_KIT_CSS + `
.ck-root { width: 100%; }
/* The shared kit draws its branch buttons with the class ck-b<gate>yes|no, but
   the kit's own grid rules name them ck-b<gate>y|n, so no rule matched: every
   button fell into the grid's auto-placement and landed in the tool column,
   and the map (a landing button level with the card it reaches) never read.
   Place them by hand, in the row their gate's card occupies: a landing button
   shares a row with its tool card, a continuing button sits between gates. */
.ck-root .ck-b0yes { grid-column: 2; grid-row: 1; }
.ck-root .ck-b0no { grid-column: 2; grid-row: 2; }
.ck-root .ck-b1no { grid-column: 2; grid-row: 3; }
.ck-root .ck-b1yes { grid-column: 2; grid-row: 4; }
.ck-root .ck-b2yes { grid-column: 2; grid-row: 5; }
.ck-root .ck-b2no { grid-column: 2; grid-row: 6; }
/* Portrait: the branch button still stands level with the tool card it
   reaches, so its arrow points at that card and the map reads as it does in
   landscape. Two columns - the button on the left, the tool card on the
   right; a gate card spans both columns, and so does the button that
   continues down the chain, so its down-arrow points at the next gate.
   (One column put the tool card under the WRONG button - gate 1's card
   landed under "No", the branch that goes on down the chain - and the "->"
   arrows pointed into empty space.) */
.sim-dom-root--portrait .ck-root .ck-chain { grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr); }
.sim-dom-root--portrait .ck-root .ck-chain > * { grid-column: 1; grid-row: auto; }
.sim-dom-root--portrait .ck-root .ck-g0 { grid-column: 1 / span 2; grid-row: 1; }
.sim-dom-root--portrait .ck-root .ck-b0yes { grid-column: 1; grid-row: 2; }
.sim-dom-root--portrait .ck-root .ck-t-nr { grid-column: 2; grid-row: 2; }
.sim-dom-root--portrait .ck-root .ck-b0no { grid-column: 1 / span 2; grid-row: 3; }
.sim-dom-root--portrait .ck-root .ck-g1 { grid-column: 1 / span 2; grid-row: 4; }
.sim-dom-root--portrait .ck-root .ck-b1no { grid-column: 1; grid-row: 5; }
.sim-dom-root--portrait .ck-root .ck-t-ncr { grid-column: 2; grid-row: 5; }
.sim-dom-root--portrait .ck-root .ck-b1yes { grid-column: 1 / span 2; grid-row: 6; }
.sim-dom-root--portrait .ck-root .ck-g2 { grid-column: 1 / span 2; grid-row: 7; }
.sim-dom-root--portrait .ck-root .ck-b2yes { grid-column: 1; grid-row: 8; }
.sim-dom-root--portrait .ck-root .ck-t-nf { grid-column: 2; grid-row: 8; }
.sim-dom-root--portrait .ck-root .ck-b2no { grid-column: 1; grid-row: 9; }
.sim-dom-root--portrait .ck-root .ck-t-npr { grid-column: 2; grid-row: 9; }
/* The kit sets .ck-land to display:inline-block after .ck-off (display:none),
   so at equal specificity a cleared chip stayed on the card as an empty
   green/red pill. A chip with .ck-off is hidden. */
.ck-root .ck-land.ck-off { display: none; }
`;

export class ToolChooserSceneProblems extends withBeats(DomSimulation) {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 980;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL = 'A counting problem above a chain of three gates; answering each gate lights the path to the tool card, where the count posts.';
  static CONTROLS = [];

  async setup() {
    await super.setup();
    this.render({ css: CSS });
    const host = document.createElement('div');
    host.className = 'sim-stack ck-root';
    this.root.appendChild(host);
    this._problem = PROBLEMS[0];
    this._chain = new ChooserChain(host, {
      revealTools: false,
      onLand: (toolId, chip, card) => this._onLand(toolId, chip, card),
    });
    this._chain.renderChain();
    this.onStep(this.stepIndex);
  }

  // One problem per beat, and a fresh chain every time: no path lit at a beat's start.
  onStep(step) {
    const s = Number.isFinite(step) ? step : 0;
    this._problem = PROBLEMS[s] || PROBLEMS[0];
    if (!this._chain) return;
    this._chain.setProblem(this._problem.text);
    this._chain.setWalk([null, null, null], 0);
  }

  // The count belongs to the problem: it posts only when the chip lands on the
  // tool this problem leads to. A wrong landing says so and posts nothing.
  _onLand(toolId, chip, card) {
    const p = this._problem;
    if (p && toolId === p.tool) {
      landChip(chip, 'count', p.count);
      if (card) burst(card);
    } else {
      landChip(chip, 'miss', 'not this one');
      if (card) setClass(card, 'ck-tool--miss', true);
    }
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
