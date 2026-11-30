/**
 * ArrowMapScene - blk-l02-s02 "Which set is the domain?" (predict SETUP, one picture).
 * SvgScene + kit SimMapSvg + shared/RelCast. A = {1, 2, 3, 4} (oval left, tone 1), B = {3, 6, 8} (oval right,
 * tone 2), R = {(1, 3), (2, 6)}: the 2 arrows come from the pair list. Nothing else: no bracket, ring, tint, tag,
 * or the words domain / range (the answer is not given away). Same frame and layout as ArrowMapScene-domain.js,
 * so the next slide opens on the same picture.
 * data-narr: oval-a oval-b arrows (all arrows); a-<v> b-<v> ar-1-3 ar-2-6 from the kit.
 * Narration focus ids: oval-a oval-b arrows.
 * Completion: none (setup picture, no learner action; complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { REL_CAST_CSS, MOTION, arriving, mapFor } from '../shared/RelCast.js';

const A = [1, 2, 3, 4], B = [3, 6, 8];
const PAIRS = [[1, 3], [2, 6]];

/** Wrap every arrow group (data-narr ars-<a>) in one data-narr="arrows" group (kit order: ovals, arrows, elements). */
function wrapArrows(svg) {
  const i = svg.indexOf('<g data-narr="ars-');
  if (i < 0) return svg;
  const rest = svg.slice(i);
  const j = rest.search(/<g data-narr="[ab]-/);
  if (j < 0) return svg;
  return svg.slice(0, i) + '<g data-narr="arrows">' + rest.slice(0, j) + '</g>' + rest.slice(j);
}

export class ArrowMapScene extends SvgScene {
  static hostRole = 'setup';
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'Arrow diagram. Set A = {1, 2, 3, 4} on the left, set B = {3, 6, 8} on the right. R = {(1, 3), (2, 6)}: an arrow from 1 to 3 and an arrow from 2 to 6.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return st.portrait ? 496 : 396; }

  /** The same room outside the ovals as ArrowMapScene-domain.js, so the picture does not jump between slides. */
  _layout(st) { return st.portrait ? { outerA: 22, outerB: 64 } : { outerA: 140, outerB: 140 }; }

  paint(st) {
    const step = this.stepIndex ?? 0;
    const fr = arriving(this, step) ? 0.2 : null;
    const m = mapFor(st, A, B, PAIRS, { ...this._layout(st), draw: fr, each: MOTION.arrow });
    return { svg: wrapArrows(m.svg) };
  }

  testState() { return { pairs: PAIRS }; }
}
