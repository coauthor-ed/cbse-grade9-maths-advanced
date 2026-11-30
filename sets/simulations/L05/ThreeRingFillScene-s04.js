/**
 * ThreeRingFillScene-s04 - L05 s04, Example 23. The figure fills on Next, in the order the text gives.
 *   beat 0  percentages converted; ring totals 350, 300, 250
 *   beat 1  the middle 100, then the three pair regions light and fill: 100, 50, 50
 *   beat 2  the three single regions light and fill: 100, 50, 50; a chip per ring shows its subtraction
 *   beat 3  the outside lights: 500; both answers big; the formula's three chips check the 500
 * Pair totals are printed in the survey, so a dial here could only copy them: this mount has no dials.
 * Base chain: extends SvgScene, via ./ThreeRingFillBase.js
 */
import { ThreeRingFillBase, TIMES, PAIRS, SINGLES } from './ThreeRingFillBase.js';

const MIN = '\u2212', ARROW = '\u2192';
const RINGS = [{ id: 'A', label: 'Shampoo A' }, { id: 'B', label: 'Shampoo B' }, { id: 'C', label: 'Shampoo C' }];
const COUNT = { a: 350, b: 300, c: 250, mid: 100, base: 1000 };
const INSIDE = ['1', '2', '4', '3', '5', '6', '7'];
const RINGCHIPS = [
  { id: 'a', label: 'A only', say: 'A only', targets: ['1'], tone: 1 },
  { id: 'b', label: 'B only', say: 'B only', targets: ['2'], tone: 4 },
  { id: 'c', label: 'C only', say: 'C only', targets: ['4'], tone: 3 },
];
const FORMULA = [
  { id: 'sum', label: '350 + 300 + 250', say: 'the three ring counts', targets: INSIDE },
  { id: 'bracket', label: `${MIN} (200 + 150 + 150)`, say: 'minus the pair totals', targets: ['3', '5', '6', '7'] },
  { id: 'triple', label: '+ 100', say: 'plus all three', targets: ['7'] },
];
const HEAD = ['1000 consumers', 'The middle, then the pairs', 'What is left of each ring', 'The two answers'];
const RINGLINE = { a: `350 ${MIN} 100 ${MIN} 50 ${MIN} 100 = 100`, b: `300 ${MIN} 100 ${MIN} 50 ${MIN} 100 = 50`, c: `250 ${MIN} 50 ${MIN} 50 ${MIN} 100 = 50` };

export class ThreeRingFillSceneS04 extends ThreeRingFillBase {
  static RINGS = RINGS;
  static COUNT = COUNT;
  static HEIGHT = 430;
  static PORTRAIT_HEIGHT = 600;
  static ARIA_LABEL = 'Three shampoo rings in a box of 1000 consumers, filled from the middle out: middle 100, pairs 100, 50 and 50, singles 100, 50 and 50, outside 500.';

  beat() {
    this._dial = { ab: 100, bc: 50, ac: 50 };
    if (this._ctl) this._ctl.hidden = true;
  }

  chipsAt(step) { return step === 2 ? RINGCHIPS : step === 3 ? FORMULA : null; }
  headText(step) { return HEAD[step]; }
  lit(step) { return [[], [3, 5, 6, 7], SINGLES, [0]][step]; }
  shown(step) { return [[], [7, 3, 5, 6], [7, 3, 5, 6, 1, 2, 4], [7, 3, 5, 6, 1, 2, 4, 0]][step]; }

  pills(step, v) {
    const c = this.tl.chip();
    if (c && step === 3) {
      const t = TIMES[c.id], out = {};
      for (const m of SINGLES) out[m] = `${t[1]}x`;
      for (const m of PAIRS) out[m] = `${t[2]}x`;
      out[7] = `${t[3]}x`;
      return out;
    }
    return super.pills(step, v);
  }

  line(step) {
    const c = this.tl.chip();
    if (step === 0) return `35% ${ARROW} 350<small>30% ${ARROW} 300, 15% ${ARROW} 150</small>`;
    if (step === 1) return `200 ${MIN} 100 = 100<small>150 ${MIN} 100 = 50, twice</small>`;
    if (step === 2) return c ? RINGLINE[c.id] : '100 + 50 + 50 = 200<small>exactly one shampoo</small>';
    if (c?.id === 'sum') return '900<small>pairs counted twice, the middle 3 times</small>';
    if (c?.id === 'bracket') return `900 ${MIN} 500 = 400<small>the middle is now counted 0 times</small>`;
    if (c?.id === 'triple') return '400 + 100 = 500<small>every region counted once</small>';
    return `1000 ${MIN} 500 = 500 rated none<small>exactly one: 200, which is 20%</small>`;
  }

  testState() { const v = this.values(); return { stage: this.stepIndex, regions: [v[1], v[2], v[4], v[3], v[5], v[6], v[7], v[0]].join(','), lit: this.tl.lit() }; }
}
