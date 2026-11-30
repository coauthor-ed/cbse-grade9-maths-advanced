/**
 * ProductSetupScene - the predict SETUP for blk-l01-s02 (poe-predict@1, simulation.role setup).
 * One state (setup scenes get onBeatChange(MAX_SAFE_INTEGER)): set A = {2, 4, 6} in an oval on the left
 * (tone 1), set B = {1, 3} in an oval on the right (tone 2). Nothing else: no arrows, no pairs, no count,
 * no tag, no tint (the card asks how many pairs; the main scene blk-l01-s04 answers).
 * data-narr ids: oval-a, oval-b; a-2 a-4 a-6; b-1 b-3.
 * Phone: elements at 1.3 x the phone text row so the one diagram fills the 380 x 496 stage.
 * Completion: none (a predict setup; the card asks, the scene only shows the two sets).
 * Narration focus ids: oval-a oval-b
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { REL_CAST_CSS, FRAME, mapFor, stageFor, textOf } from '../shared/RelCast.js';

const A = [2, 4, 6];
const B = [1, 3];
const MAP = [[{ idx: 0, dwellMs: null }]];

export class ProductSetupScene extends SvgScene {
  static hostRole = 'setup';
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.phone.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.phone.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Two sets. Set A = {2, 4, 6} in an oval on the left, set B = {1, 3} in an oval on the right. No arrows are drawn.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return stageFor(st); }

  paint(st) {
    const { svg } = mapFor(st, A, B, [], {
      ovalNarr: true, size: textOf(st).el * 1.3,
      // Landscape: keep room outside the ovals so they sit closer and the two sets fill the middle.
      ...(st.portrait ? {} : { outerA: 110, outerB: 110 }),
    });
    return { svg };
  }

  testState() { return { A, B, pairs: 0 }; }
}
