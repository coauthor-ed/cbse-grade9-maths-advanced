/**
 * DecisionSlotsScene-passcode - L02 blk-l02-s02 (catches the s01 deferred verdict):
 * a thin variant of simulations/L01/DecisionSlotsScene.js through SlotsKit.
 * Four digit slots; beat 0 all ten (10,000), beat 1 the shrinking 10, 9, 8, 7
 * (5,040), beat 2 carries those presets for the learner to set back. Numerals
 * only - 10^4 and the 4,960 difference stay in the slide prose.
 */
import { SvgScene, chip, cushionRect, fill, stroke } from 'simulations/base/kit/SimSvg.js';
import { SlotsRow, drawProductLine, group } from '../L01/SlotsKit.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);

const DIGITS = ['Digit 1', 'Digit 2', 'Digit 3', 'Digit 4'];
const PRESETS = [
  { labels: DIGITS, counts: [10, 10, 10, 10] },
  { labels: DIGITS, counts: [10, 9, 8, 7] },
  { labels: DIGITS, counts: [10, 9, 8, 7] },
];

const TITLES = ['Every slot keeps all ten', 'The slots shrink', 'What the ban costs'];

/** The product line reads a touch bigger than the slot chips: it is the reading. */
const LINE_SIZE = 30;

/**
 * A little phone sidekick with a face, standing at the bottom-left of the stage:
 * the lock screen whose passcode the four slots are counting. Flat fills, one
 * darker cushion shade, a face on the screen - it reads in both themes.
 */
function phoneMascot(x, y) {
  const eye = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="3.6" ${fill('var(--sim-label)')}/>`;
  return cushionRect(x, y, 56, 84, 14, 'var(--sim-series-1)')
    + cushionRect(x + 8, y + 10, 40, 48, 9, 'var(--sim-bg-surface)', { lift: 2, gloss: false })
    + eye(x + 21, y + 30) + eye(x + 35, y + 30)
    + `<path d="M${x + 21} ${y + 44} q 7 7 14 0" ${stroke('var(--sim-label)', 2.6)}/>`
    + `<circle cx="${x + 28}" cy="${y + 70}" r="4" ${fill('var(--sim-bg-surface)')}/>`;
}

export class DecisionSlotsScenePasscode extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Passcode slot counter: four digit slots with settable count chips and a live product line; first all four chips at ten for ten thousand codes, then ten, nine, eight, seven for five thousand and forty, then the learner sets them back to the tens.';
  static CONTROLS = [1, 2, 3, 4].map((i) => ({ type: 'number', id: `slot${i}`, label: `Slot ${i}`, min: 1, max: 10, step: 1 }));

  stageHeight(st) { return st.portrait ? 430 : 320; }

  getControlValue(id) {
    const i = Number(id.slice(4)) - 1;
    return String(this.row ? this.row.counts[i] : 1);
  }

  enter(step) {
    const p = PRESETS[step] ?? PRESETS[0];
    this.row = new SlotsRow({ labels: p.labels, counts: p.counts, min: 1, max: 10 });
    this._won = false;
    this.play(0.001);
  }

  onControlChange(id, v) {
    if (!this.row) return;
    const i = Number(id.slice(4)) - 1;
    if (i < 0 || i >= this.row.n) return;
    this.row.setChip(i, Number(v));
    const won = this.stepIndex === 2 && this.allTens;
    this.repaint();
    this.liveFrame();
    // The celebration lands when the idea is found - every slot back to all ten -
    // not when a chip is touched. The latch keeps it to one burst.
    if (won && !this._won) { this._won = true; this.celebrate(); }
  }

  /**
   * The slot row and the product line are one block, centred in the stage: the
   * label chips start about oy - 8, the line baseline sits at oy + 158, so the
   * block runs oy - 8 to oy + 176 and oy = H / 2 - 84 puts its middle at the
   * middle of the stage (the phone sidekick stands in the band below it).
   */
  geo(st) {
    const oy = Math.max(8, Math.round(st.H / 2 - 84));
    return { oy, lineY: this.row.layout(st, oy).lineY };
  }

  /** True when the learner has set every slot back to all ten: the count is whole again. */
  get allTens() { return !!this.row && this.row.counts.every((v) => v === 10); }

  paint(st) {
    const g = this.geo(st);
    const won = this.stepIndex === 2 && this.allTens;
    // Beat 2 asks the learner to set the slots back to ten. The slide prose says
    // it, but the picture must say it too, so the ask rides in the head row
    // until the idea is found - then the verdict chip takes its place.
    const ask = (this.stepIndex === 2 && !won)
      ? chip('Set every slot back to 10', 0, 0, { tone: 'accent', static: true })
      : '';
    return {
      svg: this.row.svg(st, g.oy) + phoneMascot(20, st.H - 100),
      over: this.row.over(st, g.oy),
      head: chip(TITLES[this.stepIndex] ?? '', 0, 0, { tone: 'plain', size: 'big', static: true })
        + ask
        + (won ? chip('All ten again - 10,000 codes', 0, 0, { tone: 'good', size: 'big', static: true }) : ''),
    };
  }

  /**
   * Product-line geometry, as DecisionSlotsKeypadScene: the kit draws lhs, '='
   * and the result as one block (lhs right-aligned, result left-aligned, 16 px
   * either side of the '='), so the block is measured and centred as a block.
   * When the widest possible block (four tens and the result 10,000) does not
   * fit a narrow portrait stage, the kit lays it on two lines - lhs above,
   * '= result' under it - rather than scaling the text down. Same decision on
   * every beat, so the line never changes shape from beat to beat.
   */
  lineGeo(st) {
    const row = this.row;
    const w = (s) => this.live.measure(s, { size: LINE_SIZE, weight: 800 }).w;
    const p = row.product();
    const resText = p === null ? '?' : group(p);
    const widest = w('10 × 10 × 10 × 10') + 32 + w('10,000');
    if (widest > st.W - 24) return { size: LINE_SIZE, cx: st.W / 2, twoLine: true };
    const lhsW = w(row.lhsText());
    const resW = w(resText);
    return { size: LINE_SIZE, cx: st.W / 2 + (lhsW - resW) / 2, twoLine: false };
  }

  animate(st) {
    const g = this.geo(st);
    const l = this.lineGeo(st);
    drawProductLine(this.live, this.row, l.cx, g.lineY, { key: 'p', size: l.size, twoLine: l.twoLine });
  }

  testState() {
    return {
      stage: this.stepIndex,
      values: [...this.row.counts],
      product: this.row.product(),
      text: this.row.text(),
    };
  }
}
