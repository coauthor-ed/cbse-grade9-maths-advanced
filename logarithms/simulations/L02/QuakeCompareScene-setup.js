/**
 * QuakeCompareScene-setup - L02 blk-l02-s01 (predict setup, no beats). The two seismograph strips of
 * QuakeCompareScene, labelled magnitude 5 and magnitude 7, with nothing drawn yet: a pen rests on each baseline.
 * No trace, no chip, no bracket, no x10: nothing on screen answers the predict question. No cues, no controls.
 * Wide, short frame: the poe-predict side card caps the height (about 236 px at 1280x720), not the width.
 * Strips and helpers come from QuakeCompareScene.js. Colours are tokens only. ASCII only.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { qcStrip, qcPen, QC_CSS, QC_TONE } from './QuakeCompareScene.js';

export class QuakeCompareSceneSetup extends SvgScene {
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static WIDTH = 790;
  static HEIGHT = 294;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 324;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'Two blank seismograph strips, labelled magnitude 5 and magnitude 7. A pen rests on the middle line of each strip; no trace is drawn yet.';

  css() { return QC_CSS; }

  stageHeight(st) { return st.portrait ? 300 : 270; }

  _geo(st) {
    const P = st.portrait, x = P ? 10 : 16, w = st.W - 2 * x, h = P ? 96 : 88;
    return { s5: { x, y: 42, w, h }, s7: { x, y: 42 + h + 58, w, h }, h5: 20, h7: 20 + h + 58 };
  }

  testState() { return { stage: this.stepIndex, drawn: false, chip: null }; }

  paint(st) {
    const G = this._geo(st);
    const svg = qcStrip(G.s5) + qcStrip(G.s7) + qcPen(G.s5) + qcPen(G.s7);
    const over = chip('magnitude 5', G.s5.x, G.h5, { tone: QC_TONE.small, align: 'left' })
      + chip('magnitude 7', G.s7.x, G.h7, { tone: QC_TONE.big, align: 'left' });
    return { svg, over };
  }
}
