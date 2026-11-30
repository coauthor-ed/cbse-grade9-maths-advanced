/**
 * TopThreeCloseScene - blk-l03-s07: only the top three of ten runners win a medal.
 *   0 ten runners A-J in the tray; ten places, seven fall away (each leaves a ghost) and three stay (1st, 2nd, 3rd) in the middle of the top row, a "?" under each
 * No count of options, no product, no number of ways: Lesson 5 counts these.
 * Focus ids: slots. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const RUNNERS = 'ABCDEFGHIJ'.split(''), N = RUNNERS.length, KEEP = 3, COLS = 5;
const MAP = [[{ idx: 0, dwellMs: null }]];
const PLACES = ['1st', '2nd', '3rd'];
// Grid cell [row, col] of place i: the kept three sit in the middle of row 0 so they end centred; the seven others take
// the outer cells of row 0 and all of row 1 (no ghost sits under a kept place). FALL = the order the seven fall away.
const CELL = [[0, 1], [0, 2], [0, 3], [0, 0], [0, 4], [1, 0], [1, 1], [1, 2], [1, 3], [1, 4]];
const shift = (dy, svg) => `<g transform="translate(0 ${Math.round(dy)})">${svg}</g>`;

export class TopThreeCloseScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 1: MAP };
  static ARIA_LABEL = 'Ten lettered runners A to J above ten places. Seven places fall away and the first three stay, each with a question mark under it. Tap to play it again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    const { svg, h } = this._medals(F, m);
    return { svg: shift((F.H - h) / 2, svg) };
  }

  _medals(F, m) {
    const P = F.phone;
    const tray = C.options(F.cx, 0, RUNNERS.map((v) => ({ v })), { f: F, r: P ? 25 : 29, cols: COLS, narr: 'pool' });
    // Ten places in two rows of five, as many as the runners; the medals need only the first three.
    const size = P ? 58 : 66, gap = P ? 10 : 18, rowGap = P ? 58 : 54, drop = P ? 26 : 14;
    const top = tray.box.y + tray.box.h + (P ? 62 : 64);
    const x = (j) => F.cx + (j - (COLS - 1) / 2) * (size + gap);
    const lag = 0.11, d0 = 0.3;
    let away = '', kept = '';
    RUNNERS.forEach((_, i) => {
      const [row, col] = CELL[i], y = top + row * (size + rowGap);
      const one = C.slots(x(col), y, [{}], { f: F, size, ids: `place${i}` }).svg;
      if (i < KEEP) {
        const q = C.label(x(col), y + size + (P ? 38 : 44), '?', { size: P ? 34 : 40, weight: 800, num: true, tone: C.TONE.filled });
        const place = C.label(x(col), y - (P ? 12 : 14), PLACES[i], { size: P ? 20 : 28, weight: 800, tone: 'muted' });
        kept += place + one + C.pop(q, m, { d: d0 + (N - KEEP) * lag + 0.55 + i * 0.1 });
      } else {
        away += C.fallAway(one, m, { d: d0 + (i - KEEP) * lag, dur: 0.6, drop, rot: i % 2 ? 10 : -10, keep: 0.16 });
      }
    });
    // The fallen bottom row hangs drop px lower: count it so the centring shift keeps it inside the frame.
    const h = top + 2 * size + rowGap + drop;
    return { svg: tray.svg + away + `<g data-narr="slots">${kept}</g>`, h };
  }

  testState() { return { step: this.stepIndex, runners: N, kept: KEEP }; }
}
