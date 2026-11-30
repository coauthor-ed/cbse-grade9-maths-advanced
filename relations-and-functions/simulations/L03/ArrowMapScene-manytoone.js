/**
 * ArrowMapScene-manytoone - the predict SETUP for blk-l03-s02 (poe-predict@1, simulation.role setup).
 * One state (setup scenes get onBeatChange(MAX_SAFE_INTEGER)): the arrow diagram of x -> x squared from
 * A = {-2, -1, 1, 2} (left oval, tone 1, in that order) to B = {1, 4, 9} (right oval, tone 2). The four
 * arrows come from the pairs computed in code (b = a * a, kept when b is in B); they draw in one by one
 * (0.5 s each) on the first paint after mount, and every later paint (theme, resize, a cold landing past
 * the arrival window, reduced motion) shows them at rest.
 * Nothing else is drawn: no verdict, no tick, no tag, no ring, no word naming the answer, and 1, 4 and 9
 * are plain at rest (the focus cues light 1 and 4 at their words).
 * data-narr ids: oval-a, oval-b; a-m2 a-m1 a-1 a-2; b-1 b-4 b-9; ar-m2-4 ar-m1-1 ar-1-1 ar-2-4; ars-<a>.
 * Completion: none (a predict setup; the card asks, the scene only shows the relation).
 * Phone: elements at 1.3 x the phone text row so the one diagram fills the 380 x 496 stage.
 * Narration focus ids: oval-a oval-b b-1 b-4
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { REL_CAST_CSS, FRAME, MOTION, arriving, mapFor, stageFor, textOf } from '../shared/RelCast.js';

const A = [-2, -1, 1, 2];
const B = [1, 4, 9];
const sq = (x) => x * x;
const PAIRS = A.flatMap((a) => B.filter((b) => b === sq(a)).map((b) => [a, b]));
const MAP = [[{ idx: 0, dwellMs: null }]];

export class ArrowMapSceneManyToOne extends SvgScene {
  static hostRole = 'setup';
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.phone.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.phone.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Arrow diagram. Set A = {\u22122, \u22121, 1, 2} in an oval on the left, set B = {1, 4, 9} in an oval on the right. Each element of A has an arrow to its square in B: \u22122 to 4, \u22121 to 1, 1 to 1, 2 to 4. No arrow ends at 9.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return stageFor(st); }

  paint(st) {
    const step = this.stepIndex;
    const draw = arriving(this, step) ? 0.3 : null;
    const { svg } = mapFor(st, A, B, PAIRS, { draw, each: MOTION.arrow, size: st.portrait ? textOf(st).el * 1.3 : undefined });
    return { svg };
  }
}
