/**
 * SlideCirclesScene-max - L04 s06: the same box, the Chemistry ring dragged the other way until it sits wholly
 * inside the Physics ring at y = 60, where the regions read 10, 60, 0 and 30.
 *   beat 0  y = 45, region numbers
 *   beat 1  drag, and the same named cases
 *   beat 2  y held at 60, the outside lit: 30
 *   beat 3  the two limits: 30 and 60
 * Base chain: extends SvgScene, via ./SlideCirclesScene.js
 */
import { SlideCirclesScene } from './SlideCirclesScene.js';

const MIN = '\u2212';

export class SlideCirclesSceneMax extends SlideCirclesScene {
  static ARIA_LABEL = 'Two rings in a box of 100 students: the Chemistry ring of 60 slides until it sits wholly inside the Physics ring of 70, and the region outside both rings grows to 30.';
  static HOLD_Y = 60;
  static HEADS = ['The other way', 'Push the rings together', 'The largest overlap', 'The two limits'];
  static FIND = 60;

  labelsFor() { return 'numeric'; }
  beatLit() { return (this.stepIndex ?? 0) === 2 ? [0] : []; }
  insideTag() { return this._s.y === 60; }

  lineFor() {
    const s = this._s, step = this.stepIndex ?? 0, y = s.y, held = 130 - y;
    if (step === 2) return [`100 ${MIN} 70 = 30`, '', 'the most who can like neither'];
    if (step === 3) return ['30 \u2264 y \u2264 60', '', 'smallest and largest overlap'];
    if (y < s.minY) return [`70 + 60 ${MIN} ${y} = ${held}`, 'bad', `${held - 100} too many for the box`];
    return [`70 + 60 ${MIN} ${y} = ${held}`, '', `${100 - held} outside both rings`];
  }
}
