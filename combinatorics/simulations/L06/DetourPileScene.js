/**
 * DetourPileScene - blk-l06-d2, the refutation "Six orders, one committee". One beat: the six orders of A, B, C fly
 * one by one from their named places into one pile, "x 6".
 * The learner retries the committee question next, so this scene holds no club size, no total and no operation
 * on the total: only the r! orders of one committee.
 * data-narr: cards, pile-0. The end state needs no history. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const COMMITTEE = ['A', 'B', 'C'];
const ORDERS = C.arrangements(COMMITTEE);
const MAP = [[{ idx: 0, dwellMs: null }]];

export class DetourPileScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { [MAP.length]: MAP };
  static ARIA_LABEL = 'Six cards show the six orders of members A, B and C. All six gather into one pile, because they name one committee.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); }

  paint(st) {
    const F = C.frame(st), P = F.phone, m = C.moment(this), r = P ? 21 : 22;
    const grid = C.cardGrid(F.cx, 0, ORDERS.map((c) => c.map((v) => ({ v, ghost: 'named' }))),
      { f: F, r, cols: P ? 2 : 3, gap: P ? 12 : 10, ids: false, narr: 'cards' });
    const top = grid.box.h + (P ? 22 : 24);
    const big = { ...F, small: P ? 26 : 30 };
    const p = C.pile(F.cx, top, ORDERS, { f: big, r, from: grid.pts, m, lag: 0.26, lit: true, narr: 'pile-0' });
    const h = top + p.box.h;
    return { svg: `<g transform="translate(0 ${Math.max(0, (F.H - h) / 2)})">${grid.svg}${p.svg}</g>` };
  }

  testState() {
    return { orders: ORDERS.length, committees: 1 };
  }
}
