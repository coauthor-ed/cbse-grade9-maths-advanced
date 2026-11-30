/**
 * DetourSplitScene - blk-l03-d1 (detour): if a! + b! were (a + b)!, then 2! + 2! would be 4!.
 *   0 (s1) "2! + 2!" on top, "4!" below, "= ?" between them
 *   1 (d1a) the same, no values
 *   2 (s2) the values come in as two true-length bars, 4 and 24, and "= ?" becomes "is not equal"
 * Focus ids: left, right. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const A = 2, B = 2;
const LEFT = C.fact(A) + C.fact(B), RIGHT = C.fact(A + B);
const S1 = 0, ASK = 1, S2 = 2;
const mapOf = (list) => list.map((idx) => [{ idx, dwellMs: null }]);
const MAP = mapOf([S1, ASK, S2]);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

export class DetourSplitScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: mapOf([S1, S2]), 3: MAP };
  static ARIA_LABEL = '2 factorial plus 2 factorial set against 4 factorial. As bars of their true length, 2 factorial plus 2 factorial is 4 and 4 factorial is 24, so they are not equal. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), b = this.stepIndex, P = F.phone;
    // Two centred rows, each with a band under it for its bar; the relation sits in the gap between them.
    const size = P ? 56 : 60, x0 = P ? 14 : 34;
    const yL = P ? 120 : 92, yR = P ? 372 : 296, mid = P ? 262 : 214;
    const valued = b === S2;
    const exprL = C.label(F.cx, yL, `${A}! + ${B}!`, { size });
    const exprR = C.label(F.cx, yR, `${A + B}!`, { size });
    let left = exprL, right = exprR, rel;
    if (!valued) {
      rel = C.label(F.cx, mid, '= ?', { size });
      if (b === ASK) rel = C.pop(rel, m, { d: 0.15 });
    } else {
      // Both bars on one scale (max = 24), so the 4 is drawn as long as it really is.
      // The cast puts a bar's text at the track end; a blank text there, and the value is drawn at its own fill end.
      const w = F.W - 2 * x0, o = { f: F, max: RIGHT, m, d: 0.2 };
      const atFill = (y, value, d) => C.appear(C.label(F.cx - w / 2 + Math.max(7, (w * value) / RIGHT), y + F.label, `${value}`, { size: F.text, num: true, anchor: 'end' }), m, { d, dur: 0.3 });
      const bl = C.bars(F.cx, yL + (P ? 14 : 12), [{ label: '', value: LEFT, from: 0, text: ' ', tone: C.TONE.option }], { ...o, w });
      const br = C.bars(F.cx, yR + (P ? 14 : 12), [{ label: '', value: RIGHT, from: 0, text: ' ', tone: C.TONE.filled }], { ...o, w, d: 0.55 });
      left += bl.svg + atFill(yL + (P ? 14 : 12), LEFT, 0.8);
      right += br.svg + atFill(yR + (P ? 14 : 12), RIGHT, 1.15);
      rel = C.appear(C.label(F.cx, mid, 'is not equal', { size: P ? 36 : 40 }), m, { d: 1.2, dur: 0.4 });
    }
    return { svg: named('left', left) + rel + named('right', right) };
  }

  testState() { return { step: this.stepIndex, left: this.stepIndex === S2 ? LEFT : null, right: this.stepIndex === S2 ? RIGHT : null }; }
}
