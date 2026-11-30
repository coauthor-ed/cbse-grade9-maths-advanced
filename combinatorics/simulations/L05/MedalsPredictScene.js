/**
 * MedalsPredictScene - blk-l05-s01, the predict setup: ten runners, three medals.
 * Ten runner tokens A-J in the tray (2 rows of 5 on phone) and three empty medal places, Gold, Silver, Bronze.
 * One state for every beat the host sends. It never counts: no count under a place, no product, factor or strip.
 * Tap a runner: it pulses (explore only). Focus ids: pool, slot-0..2. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const RUNNERS = 'ABCDEFGHIJ'.split('');
const MEDALS = ['Gold', 'Silver', 'Bronze'];
const shift = (dy, svg) => `<g transform="translate(0 ${Math.round(dy)})">${svg}</g>`;

export class MedalsPredictScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  // One step: a setup host that sends its last beat lands on it too.
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static ARIA_LABEL = 'Ten runners A to J and three empty medal places: gold, silver and bronze. Tap a runner to pick it out.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown(p) {
    const boxes = this._runnerBoxes ?? [];
    let i = C.hitAt(boxes, p, this._tap ?? 44);
    if (i < 0) i = ((this._pulse ?? -1) + 1) % RUNNERS.length;
    this._pulse = i;
    C.replay(this);
    return false;
  }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), P = F.phone, H = this.stageHeight(st);
    // After a tap only the runner pulses; the arrival does not play again.
    const tapped = this._pulse != null, arrive = tapped ? null : m;
    const tray = C.options(F.cx, 0, RUNNERS.map((v) => ({ v })), { f: F, r: P ? 27 : 20, cols: P ? 5 : 10 });
    const places = C.slots(F.cx, tray.box.y + tray.box.h + (P ? 88 : 84), MEDALS.map((label) => ({ label })), {
      f: F, size: P ? 96 : 120, gap: P ? 20 : 48,
    });
    const h = places.box.y + places.box.h, dy = (H - h) / 2;
    let pulse = '';
    if (tapped && m) {
      const at = tray.pts[this._pulse];
      // A lit copy pops over the runner, then goes: nothing stays picked.
      const lit = C.token(at.x, at.y, RUNNERS[this._pulse], { r: tray.r, lit: true }).svg;
      pulse = C.vanish(C.pop(lit, m, { d: 0, dur: 0.5 }), m, { d: 0.9, dur: 0.3 });
    }
    this._tap = F.tap;
    this._runnerBoxes = tray.boxes.map((b) => ({ ...b, y: b.y + dy }));
    const svg = C.appear(tray.svg, arrive, { d: 0.1, dur: 0.4 }) + C.appear(places.svg, arrive, { d: 0.5, dur: 0.4 }) + pulse;
    return { svg: shift(dy, svg) };
  }

  testState() { return { step: this.stepIndex, runners: RUNNERS.length, places: MEDALS.length, pulse: this._pulse ?? null }; }
}
