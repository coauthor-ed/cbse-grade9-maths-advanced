/**
 * PermutationRuleScene - blk-l05-s03: 720 is part of 10!, then the rule.
 *   0 (s1) 10! as a strip, folded 10 x 9 x 8 x 7 x ... x 1; its last seven factors bundle into 7!;
 *     the fraction (10 x 9 x 8 x 7!) / 7!: the 7! cancels; "= 720" small
 *   1 (a1) the same at rest, the three factors 10, 9, 8 lit (no count of them written)
 *   2 (a2) the same, the cancelled 7! lit (no 7 or n - r written)
 *   3 (a3) the same, nothing new: no formula on screen
 *   4 (s2) three rule cards, the first the biggest: nPr = n!/(n - r)!, nPn = n!, n^r with repeats; the working dims
 * Focus ids: strip-top, strip-bottom, rule-0..2. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const N = 10, R = 3, K = N - R;
const KEEP = C.fallingFrom(N, R), TOTAL = C.nPr(N, R);
// The strip folds after the first factor it bundles: 10 x 9 x 8 x 7 x ... x 1.
const FOLDED = [...C.fallingFrom(N, R + 1), '...', 1];
const S1 = 0, A1 = 1, A2 = 2, A3 = 3, S2 = 4;
const mapOf = (list) => list.map((idx) => [{ idx, dwellMs: null }]);
const MAP = mapOf([S1, A1, A2, A3, S2]);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;
const shift = (dy, svg) => `<g transform="translate(0 ${Math.round(dy)})">${svg}</g>`;

export class PermutationRuleScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: mapOf([S1, S2]), 5: MAP };
  static ARIA_LABEL = '10 factorial as a strip of factors; its last seven factors bundle into 7 factorial. In 10 factorial over 7 factorial the 7 factorial cancels, leaving 10 x 9 x 8 = 720. Then the rules: nPr = n factorial over (n - r) factorial, nPn = n factorial, and n to the power r with repeats. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), b = this.stepIndex;
    if (b === S2) return { svg: this._rules(F, m) };
    const w = this._working(F, b === S1 ? m : null, b);
    return { svg: shift((F.H - w.h) / 2, w.svg) };
  }

  /**
   * The working: the strip that bundles, the fraction that cancels, "= 720".
   * b lights what the ask looks at: A1 the three kept factors, A2 the cancelled 7!.
   */
  _working(F, m, b) {
    const P = F.phone, lit = (i) => b === A1 && i < R;
    // The strip writes out, then the same strip bundles its last seven factors into 7!.
    const cells = FOLDED.map((v, i) => ({ v, lit: lit(i) }));
    const a = C.strip(F.cx, 0, cells, { f: F, head: `${N}!`, expand: true, lag: 0.08, m });
    const bun = C.strip(F.cx, 0, cells, { f: F, head: `${N}!`, bundle: { at: R, text: `${K}!` }, m, d: 1.15 });
    const strip = named('strip-top', C.vanish(a.svg, m, { d: 1.15, dur: 0.05 }) + C.appear(bun.svg, m, { d: 1.15, dur: 0.05 }));
    const fr = this._fraction(F, m, b, a.box.y + a.box.h + (P ? 88 : 72), 1.4);
    return { svg: strip + fr.svg, h: fr.box.y + fr.box.h };
  }

  /** The fraction (10 x 9 x 8 x 7!) / 7! with the 7! cancelling, and "= 720" small at the right of its bar; top y. */
  _fraction(F, m, b, y, d) {
    const P = F.phone, lit = (i) => b === A1 && i < R;
    const top = [...KEEP.map((v, i) => ({ v, lit: lit(i) })), { v: `${K}!`, lit: b === A2 }];
    const bottom = [{ v: `${K}!`, lit: b === A2 }];
    const eqSize = P ? 28 : 32, eqW = eqSize * (0.62 * String(TOTAL).length + 1.2), w = F.W - eqW - 16;
    const fw = C.stripFraction(0, y, top, bottom, { f: F, w }).box.w, x0 = F.cx - (fw + 16 + eqW) / 2;
    const fr = C.stripFraction(x0 + fw / 2, y, top, bottom, { f: F, w, cancel: 1, m, d: d + 0.2 });
    const barY = fr.top.box.y + fr.top.box.h + 14;
    const eq = C.label(x0 + fw + 16, barY + eqSize * 0.36, `= ${TOTAL}`, { size: eqSize, anchor: 'start' });
    return { svg: C.appear(fr.svg, m, { d, dur: 0.3 }) + C.appear(eq, m, { d: d + 0.8, dur: 0.3 }), box: fr.box };
  }

  // s2: the fraction stays, dimmed, at the top; three rule cards, the first the biggest.
  _rules(F, m) {
    const P = F.phone;
    const fr = this._fraction(F, null, S2, 0, 0);
    const work = C.dimTo(fr.svg, m, { d: 0 });
    const y0 = fr.box.y + fr.box.h + (P ? 40 : 28);
    const big = C.rule(F.cx, y0, { math: 'P(n,r) = {n!/(n-r)!}' }, {
      f: F, size: P ? 36 : 42, w: P ? 300 : 340, lit: true, pop: true, m, d: 0.3, narr: 'rule-0',
    });
    const y1 = big.box.y + big.box.h + (P ? 22 : 20), cw = P ? 164 : 200, dx = P ? 88 : 112;
    const one = C.rule(F.cx - dx, y1, { math: 'P(n,n) = n!', when: 'all n things' }, {
      f: F, size: P ? 26 : 30, w: cw, tone: C.TONE.filled, pop: true, m, d: 0.8, narr: 'rule-1',
    });
    const rep = C.rule(F.cx + dx, y1, { math: 'n^r', when: 'with repeats' }, {
      f: F, size: P ? 26 : 30, w: cw, tone: C.TONE.option, pop: true, m, d: 1.1, narr: 'rule-2',
    });
    const h = Math.max(one.box.y + one.box.h, rep.box.y + rep.box.h);
    return shift((F.H - h) / 2, work + big.svg + one.svg + rep.svg);
  }

  testState() { return { step: this.stepIndex, total: TOTAL, kept: KEEP.length }; }
}
