/**
 * ExpandCancelScene - blk-l03-s04: 7! / 4! by expanding the top down to 4! and cancelling.
 *   0 7! as a strip of seven factors (phone: folded 7 x 6 x 5 x ... x 1); under it the same strip with its last four factors bundled into 4!
 *   1 the fraction (7 x 6 x 5 x 4!) / 4!: the 4! on the bottom cancels with the one on top; 7 x 6 x 5 = 210
 *   2 the check 5,040 / 24 = 210 under it; the answer stays
 * Focus ids: strip-top, strip-bottom, answer, check. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const N = 7, K = 4, KEEP = C.factors(N).slice(0, N - K);
const ANSWER = C.fact(N) / C.fact(K);
const MAP = [0, 1, 2].map((idx) => [{ idx, dwellMs: null }]);
const MUL = String.fromCharCode(0xd7), DIV = String.fromCharCode(0xf7);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

export class ExpandCancelScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = '7 factorial written as a strip of seven factors, its last four factors bundled into 4 factorial, then the fraction 7 factorial over 4 factorial where the 4 factorial cancels, leaving 7 times 6 times 5 = 210, and the check 5,040 divided by 24 = 210. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    return { svg: [this._expand, this._cancel, this._check][this.stepIndex].call(this, F, m) };
  }

  // s1: the strip writes out, then the same factors again with the last four bundled.
  // Phone: both strips fold to 7 x 6 x 5 x ... x 1 so the tiles stay readable; the bundle still reads 7 x 6 x 5 x 4!.
  // Desktop: built once at y 0 to measure, then again so the pair sits on the stage's vertical middle.
  _expand(F, m) {
    const P = F.phone, gap = P ? 70 : 64;
    const all = C.factors(N), cells = P ? [...KEEP, '...', all[N - 1]] : all;
    const build = (y0) => {
      const a = C.strip(F.cx, y0, cells, { f: F, head: `${N}!`, expand: true, m, narr: 'strip-top' });
      const b = C.strip(F.cx, a.box.y + a.box.h + gap, cells, { f: F, head: `${N}!`, bundle: { at: N - K, text: `${K}!` }, m, d: 1.1, narr: 'bundle' });
      return { a, b, svg: a.svg + C.appear(b.svg, m, { d: 0.9, dur: 0.3 }) };
    };
    if (P) return build(150).svg;
    const probe = build(0), top = probe.a.box.y, h = probe.b.box.y + probe.b.box.h - top;
    return build(Math.round((F.H - h) / 2) - top).svg;
  }

  /** The fraction with the 4! cancelled, and the line 7 x 6 x 5 = 210 with the answer after the "=". */
  _result(F, m, y0, d) {
    const P = F.phone;
    const fr = C.stripFraction(F.cx, y0, [...KEEP, `${K}!`], [`${K}!`], { f: F, cancel: 1, m, d });
    const size = P ? 76 : 84, heroY = fr.box.y + fr.box.h + (P ? 44 : 30);
    const h = C.hero(F.cx + (P ? 70 : 76), heroY, ANSWER, { f: F, size });
    const line = C.label(h.box.x - 14, heroY + size * 0.78, `${KEEP.join(` ${MUL} `)} =`, { size: P ? 30 : 34, anchor: 'end' });
    return { fr, h, svg: fr.svg + C.appear(line, m, { d: d + 0.9 }) + named('answer', C.pop(h.svg, m, { d: d + 1.25 })) };
  }

  // s2: the fraction lands, the two 4! cancel, the answer arrives after "=".
  _cancel(F, m) {
    const r = this._result(F, m, F.phone ? 120 : 76, 0.3);
    return r.svg;
  }

  // s3: the working stays, the check line lands under it.
  _check(F, m) {
    const P = F.phone, r = this._result(F, null, P ? 64 : 30, 0);
    const y = r.h.box.y + r.h.box.h + (P ? 64 : 46);
    const line = `${C.fmtIN(C.fact(N))} ${DIV} ${C.fact(K)} = ${ANSWER}`;
    const check = C.label(F.cx, y, line, { size: P ? 32 : 36 });
    const tick = C.tag(F.cx, y + (P ? 40 : 34), 'check', { size: F.small, tone: C.TONE.filled, lit: true });
    return r.svg + named('check', C.appear(check + tick.svg, m, { d: 0.2, dur: 0.5 }));
  }

  testState() { return { step: this.stepIndex, answer: this.stepIndex > 0 ? ANSWER : null }; }
}
