/**
 * DecisionSlotsScene-mixed - L07 blk-l07-s07: the SlotsKit slot row twice.
 * Beat 0: one row - Letter, Letter, Digit, Digit at 26, 25, 10, 9 (58,500).
 * Beat 1: two rows - 'all codes' 36 x 4 and 'no digit' 26 x 4 - each with its
 * own product line, and this variant's difference line underneath:
 * 1,679,616 - 456,976 = 1,222,640. Labels say Letter/Digit/code/no digit only.
 *
 * Layout: no scene-drawn backdrop (the base class paints one under the scene
 * layer; a backdrop drawn into .sv-main is not clipped and reads as clipped).
 * The row titles are plain chips - labels, not values - with clear air between
 * them and the slot labels they sit above.
 * Portrait is its own layout: the product line is two lines (lhs, then
 * '= result') and the difference line is two lines (operands, then the result),
 * so no text is shrunk to fit the narrow stage.
 */
import { SvgScene, chip, liveChip } from 'simulations/base/kit/SimSvg.js';
import { writeOnSvg } from 'simulations/base/kit/SimDrawOnSvg.js';
import { SlotsRow, drawProductLine, group } from '../L01/SlotsKit.js';

const MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);

// The slide's own numbers: the beat-0 product 26 x 25 x 10 x 9 = 58,500 and the
// beat-1 difference 36^4 - 26^4 = 1,222,640. The tick badge stands beside a reading
// exactly while that reading is the slide's number, so the learner can see at a
// glance that the scene has reached the slide's figure (and see it leave when they
// move a chip away from it).
const SLIDE_PRODUCT = 58500;
const SLIDE_DIFF = 1222640;

// The house's tick (the same mark the L01 slot scene uses), a shade larger so it
// reads as a mark and not as a speck. The path inherits the chip's own ink
// (currentColor), so it reads on the green chip in both themes.
const TICK = '<svg width="16" height="16" viewBox="0 0 14 14" aria-hidden="true" focusable="false" style="vertical-align:-3px">'
  + '<path d="M2.6 7.4 L5.7 10.6 L11.4 3.9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// How far the badge's centre sits past the end of the reading it marks: half the
// badge (a small chip around a 16 px mark) plus a clear gap.
const BADGE_GAP = 34;

// Row offsets in design px, per orientation: one row (beat 0), row1, row2.
// The rows sit low so the row-title chips have clear air above the slot labels.
const OY = {
  L: { one: 8, row1: 45, row2: 242 },
  P: { one: 8, row1: 45, row2: 275 },
};
const TITLE_OFF = 52;   // the row-title chip sits this far above the slot boxes
const LINE_GAP = 32;   // the product line's baseline, below the slot boxes
const DIFF_SIZE = 27;   // the difference line's own size (landscape: one line)
const LINE_SIZE = 22;   // the product line's size, both orientations
const TITLES = ['Letters then digits', 'Count every code, then subtract'];

export class DecisionSlotsSceneMixed extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Cycle-stand code counter: four slots, two letters then two digits, with a live product line; then two rows, every code from all thirty-six characters and the no-digit row, with the difference of their products underneath.';
  static CONTROLS = [1, 2, 3, 4].map((i) => ({ type: 'number', id: `r1s${i}`, label: `Row 1 slot ${i}`, min: 1, max: 40, step: 1 })
    ).concat([1, 2, 3, 4].map((i) => ({ type: 'number', id: `r2s${i}`, label: `Row 2 slot ${i}`, min: 1, max: 40, step: 1 })));

  stageHeight(st) {
    if (this.stepIndex === 1) return st.portrait ? 540 : 442;
    return st.portrait ? 200 : 190;
  }

  isControlHidden(id) { return id.startsWith('r2') && this.stepIndex === 0; }

  rowFor(id) { return (id[1] === '2' && this.row2) ? this.row2 : this.row1; }

  getControlValue(id) {
    const row = this.rowFor(id);
    const i = Number(id[3]) - 1;
    return String(row ? row.counts[i] : 1);
  }

  enter(step) {
    if (step === 1) {
      this.row1 = new SlotsRow({ labels: ['Any', 'Any', 'Any', 'Any'], counts: [36, 36, 36, 36], min: 1, max: 40 });
      this.row2 = new SlotsRow({ labels: ['Letter', 'Letter', 'Letter', 'Letter'], counts: [26, 26, 26, 26], min: 1, max: 40 });
    } else {
      this.row1 = new SlotsRow({ labels: ['Letter', 'Letter', 'Digit', 'Digit'], counts: [26, 25, 10, 9], min: 1, max: 40 });
      this.row2 = null;
    }
    this.play(0.001);
  }

  onControlChange(id, v) {
    if (!this.row1 || this.isControlHidden(id)) return;
    const row = this.rowFor(id);
    const i = Number(id[3]) - 1;
    if (i < 0 || i >= row.n) return;
    row.setChip(i, Number(v));
    this.repaint();
    this.liveFrame();
  }

  geo(st) {
    const oy = st.portrait ? OY.P : OY.L;
    if (this.stepIndex === 1 && this.row2) {
      const r1 = this.row1.layout(st, oy.row1), r2 = this.row2.layout(st, oy.row2);
      const p1Y = r1.bottom + LINE_GAP, p2Y = r2.bottom + LINE_GAP;
      // Portrait's product line is two lines (lhs, then '= result'), so the
      // difference line starts below the second one.
      return { r1, r2, oy, p1Y, p2Y, diffY: p2Y + (st.portrait ? 65 : 40) };
    }
    const r1 = this.row1.layout(st, oy.one);
    return { r1, oy, p1Y: r1.bottom + LINE_GAP };
  }

  paint(st) {
    const g = this.geo(st);
    const oy = g.oy;
    let over = this.row1.over(st, this.stepIndex === 1 ? oy.row1 : oy.one);
    let svg = '';
    if (g.r2) {
      svg = this.row1.svg(st, oy.row1) + this.row2.svg(st, oy.row2);
      over += this.row2.over(st, oy.row2)
        + chip('all codes', st.W / 2, g.r1.top - TITLE_OFF, { tone: 'plain' })
        + chip('no digit', st.W / 2, g.r2.top - TITLE_OFF, { tone: 'plain' });
    } else {
      svg = this.row1.svg(st, oy.one);
    }
    return { svg, over, head: chip(TITLES[this.stepIndex] ?? '', 0, 0, { tone: 'plain', size: 'big', static: true }) };
  }

  animate(st) {
    const g = this.geo(st);
    const narrow = st.portrait;
    drawProductLine(this.live, this.row1, st.W / 2, g.p1Y,
      narrow ? { key: 'p1', size: LINE_SIZE, twoLine: true } : { key: 'p1', size: LINE_SIZE });
    if (g.r2) {
      drawProductLine(this.live, this.row2, st.W / 2, g.p2Y,
        narrow ? { key: 'p2', size: LINE_SIZE, twoLine: true } : { key: 'p2', size: LINE_SIZE });
      const p1 = this.row1.product(), p2 = this.row2.product();
      if (narrow) {
        // Portrait: the operands on one line, the result on the next - no smaller text.
        writeOnSvg(this.live, 'diffA', `${group(p1)} - ${group(p2)}`, st.W / 2, g.diffY, 9, { size: LINE_SIZE, align: 'center', dur: 0 });
        const res = writeOnSvg(this.live, 'diffB', `= ${group(p1 - p2)}`, st.W / 2, g.diffY + 40, 9, { size: DIFF_SIZE, align: 'center', dur: 0 });
        this.verdict(st.W / 2 + res.w / 2, g.diffY + 40, DIFF_SIZE, p1 - p2 === SLIDE_DIFF);
      } else {
        const res = writeOnSvg(this.live, 'diff', `${group(p1)} - ${group(p2)} = ${group(p1 - p2)}`, st.W / 2, g.diffY, 9, { size: DIFF_SIZE, align: 'center', dur: 0 });
        this.verdict(st.W / 2 + res.w / 2, g.diffY, DIFF_SIZE, p1 - p2 === SLIDE_DIFF);
      }
    } else {
      // Beat 0's answer is the product line; in portrait its result sits on the second line.
      const base = narrow ? g.p1Y + Math.round(LINE_SIZE * 1.5) : g.p1Y;
      this.verdict(this.productRight(st), base, LINE_SIZE, this.row1.product() === SLIDE_PRODUCT);
    }
  }

  /**
   * The verdict badge: a green tick that stands just past a reading, while that
   * reading is the slide's own number. It springs in (the kit's ease-out-back) and
   * it goes away when the learner moves a chip off that number. It carries no word:
   * the Note card keeps this scene's words to Letter/Digit and code/no digit.
   */
  verdict(rightEdge, baseline, size, on) {
    if (!on) return;
    const e = liveChip(this.live, 'vtick', TICK, rightEdge + BADGE_GAP, baseline - Math.round(size * 0.36),
      { tone: 'good', size: 'sm', math: true, cls: 'sv-pop' });
    this.live.attrs(e, { role: 'img', 'aria-label': 'matches the slide number' });
  }

  /**
   * Where the product line's result ends, so the badge can stand just past it. This
   * mirrors SlotsKit's own layout maths (the kit owns the drawing): in the narrow
   * layout the '= result' pair is centred as a group, in the wide one the result
   * simply hangs off the '='.
   */
  productRight(st) {
    const size = LINE_SIZE;
    const resText = group(this.row1.product());
    // The result is drawn as a tabular number, so it is measured as one.
    const numW = this.live.measure(resText, { size, weight: 800, cls: 'sv-num' }).w;
    if (!st.portrait) return st.W / 2 + 16 + numW;
    const eqW = this.live.measure('=', { size, weight: 800 }).w;
    const gap = Math.round(size * 0.8);
    const x0 = st.W / 2 - (eqW + gap + this.live.measure(resText, { size, weight: 800 }).w) / 2;
    return x0 + eqW + gap + numW;
  }

  testState() {
    const p1 = this.row1.product(), p2 = this.row2 ? this.row2.product() : null;
    return {
      stage: this.stepIndex,
      row1: [...this.row1.counts],
      row2: this.row2 ? [...this.row2.counts] : null,
      p1,
      p2,
      diff: p1 !== null && p2 !== null ? p1 - p2 : null,
    };
  }
}
