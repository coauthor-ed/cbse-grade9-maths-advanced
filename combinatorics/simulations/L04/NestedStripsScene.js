/**
 * NestedStripsScene - blk-l04-s04: HCF and LCM of 4! and 5!.
 *   0 5! as a strip; the 4! strip below slides up and lands on the last four factors of 5!, which a band and a
 *     brace "4!" mark; the line 5! = 5 x 4! lands under it
 *   1 the nested strip stays as the evidence; HCF = 4! with the hero 24, and LCM = 5! = 120 beside it
 * Focus ids: strip-top, strip-bottom, answer, lcm. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const BIG = 5, SMALL = 4;
const HCF = C.fact(SMALL), LCM = C.fact(BIG);
const MAP = [0, 1].map((idx) => [{ idx, dwellMs: null }]);
const MUL = String.fromCharCode(0xd7);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

export class NestedStripsScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static ARIA_LABEL = '5 factorial as a strip of five factors, and the strip of 4 factorial sliding up to sit inside its last four factors, so 5 factorial = 5 times 4 factorial; then the HCF 4 factorial = 24 and the LCM 5 factorial = 120. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    return { svg: [this._nest, this._hcf][this.stepIndex].call(this, F, m) };
  }

  /** A bigger strip frame: digits and the brace text above the label floor in both orientations. */
  _frame(F) {
    return F.phone ? { ...F, r: 28, text: 28, small: 25 } : { ...F, r: 34, text: 34, small: 30 };
  }

  /**
   * The 5! strip at top y with its head, the 4! strip resting on its last four cells, band and brace.
   * m moves the 4! strip up from `fromY`; with m null it is drawn where it rests.
   */
  _strips(F, y, m, fromY, d) {
    const P = F.phone, S = this._frame(F);
    const headSize = P ? 28 : 34, headW = P ? 0 : 76;
    const cx = F.cx + headW / 2;
    const top = C.strip(cx, y, C.factors(BIG), { f: S, w: F.W - headW, nest: { at: BIG - SMALL, to: BIG - 1, text: `${SMALL}!` }, d: d + 0.75, m, narr: 'strip-top' });
    const left = top.box.x;
    const head = P
      ? C.label(left, y - 14, `${BIG}! =`, { size: headSize, anchor: 'start' })
      : C.label(left - 12, y + top.cell * 0.5 + headSize * 0.36 + 2, `${BIG}! =`, { size: headSize, anchor: 'end' });
    // The 4! strip has the same cell pitch, centred on the last four cells of 5!, so it lands on them exactly.
    const p = top.pts, pitch = p[1].x - p[0].x, gap = pitch - top.cell;
    const sx = (p[BIG - SMALL].x + p[BIG - 1].x) / 2;
    const small = C.strip(sx, y, C.factors(SMALL), { f: S, w: 2 * F.W, cell: top.cell, gap, tone: C.TONE.joined });
    let moved = small.svg;
    if (m) {
      const tagX = p[BIG - SMALL].x - top.cell / 2 - 12;
      const name = C.label(tagX, fromY + top.cell * 0.5 + headSize * 0.36, `${SMALL}! =`, { size: headSize, anchor: 'end' });
      moved = C.fly(small.svg, { x: sx, y: fromY }, { x: sx, y }, m, { d, dur: 0.7, arc: 0 }) + C.vanish(name, m, { d: d - 0.05, dur: 0.3 });
    }
    return { top, svg: head + top.svg + named('strip-bottom', moved), bottom: top.box.y + top.box.h };
  }

  // s1: the 4! strip slides up into the end of 5!; the band and brace mark it; 5! = 5 x 4! lands.
  _nest(F, m) {
    const P = F.phone, math = P ? 38 : 44;
    const block = P ? 300 : 280, y = Math.round((F.H - block) / 2) + (P ? 30 : 10);
    const fromY = y + (P ? 190 : 180);
    const s = this._strips(F, y, m, fromY, 0.35);
    const line = C.label(F.cx, s.bottom + (P ? 120 : 112), `${BIG}! = ${BIG} ${MUL} ${SMALL}!`, { size: math, num: true });
    return s.svg + C.appear(line, m, { d: 1.6, dur: 0.4 });
  }

  // s2: the nested strip stays; HCF = 4! = 24 is the hero, LCM = 5! = 120 beside it.
  _hcf(F, m) {
    const P = F.phone, y = P ? 124 : 68;
    const s = this._strips(F, y, null, 0, 0);
    const colA = P ? F.cx - 84 : F.cx - 120, colB = P ? F.cx + 92 : F.cx + 130;
    const ty = s.bottom + (P ? 70 : 62), lab = P ? 28 : 32;
    const hcfName = C.label(colA, ty, `HCF = ${SMALL}!`, { size: lab });
    const hero = C.hero(colA, ty + 28, HCF, { f: F, size: P ? 88 : 96 });
    const lcmName = C.label(colB, ty, `LCM = ${BIG}!`, { size: lab, tone: 'muted' });
    const lcm = C.label(colB, ty + 28 + (P ? 58 : 62), C.fmtIN(LCM), { size: P ? 50 : 56, num: true });
    return s.svg + C.appear(hcfName, m, { d: 0.15 }) + named('answer', C.pop(hero.svg, m, { d: 0.35 }))
      + named('lcm', C.appear(lcmName + lcm, m, { d: 0.9, dur: 0.4 }));
  }

  testState() { return { step: this.stepIndex, hcf: this.stepIndex > 0 ? HCF : null, lcm: this.stepIndex > 0 ? LCM : null }; }
}
