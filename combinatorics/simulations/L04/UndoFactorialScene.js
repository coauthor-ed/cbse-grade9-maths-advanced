/**
 * UndoFactorialScene - blk-l04-s03: undo a factorial by dividing.
 *   0 x! = 24: 24, divide by 2 gives 12, by 3 gives 4, by 4 gives 1, a row of steps; hero x = 4
 *   1 (x!)^2 = 36 with x! one block; the block comes down as 6 (never -6), then x = 3
 *   2 the cards 0! = 1 and 1! = 1 light together; x = 0 or x = 1
 * Focus ids: strip-top, answer, group, card-0, card-1. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const START = 24, SQ = 36, ONE = 1;
/** Divide by 2, 3, ... until 1 is reached: the values on the way and the last divisor (= x). */
function undo(v) {
  const vals = [v];
  let k = 1;
  while (vals[vals.length - 1] > 1) { k += 1; vals.push(vals[vals.length - 1] / k); }
  return { vals, x: k };
}
const U = undo(START), ROOT = Math.sqrt(SQ), ROOTX = undo(ROOT).x;
// Every x whose factorial is ONE (0! and 1!).
const ONES = [0, 1, 2].filter((x) => C.fact(x) === ONE);
const MAP = [0, 1, 2].map((idx) => [{ idx, dwellMs: null }]);
const DIV = String.fromCharCode(0xf7), MINUS = String.fromCharCode(0x2212);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

function stack(F, hs, gap) {
  const total = hs.reduce((a, h) => a + h, 0) + (hs.length - 1) * gap;
  let y = Math.max(8, (F.H - total) / 2);
  return hs.map((h) => { const t = y; y += h + gap; return t; });
}
function line(cx, top, src, o) {
  const probe = C.formula(0, 0, src, o);
  return C.formula(cx, top - probe.top, src, o);
}

export class UndoFactorialScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'x factorial = 24: 24 divided by 2 is 12, by 3 is 4, by 4 is 1, so x = 4; (x factorial) squared = 36, so x factorial is 6, never minus 6, and x = 3; 0 factorial = 1 and 1 factorial = 1, so x = 0 or x = 1. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    return { svg: [this._divide, this._square, this._ones][this.stepIndex].call(this, F, m) };
  }

  // s1: the row of values grows, each step's divisor landing in the gap before it; then the hero.
  _divide(F, m) {
    const P = F.phone, cx = F.cx, ps = P ? 34 : 38, hs = P ? 70 : 76, gap = P ? 56 : 70, lag = 0.42, ds = P ? 26 : 28;
    const cell = P ? 44 : 66, sh = P ? 50 : 58, T = { ...F, text: P ? 28 : 32 }, cap = 30;
    const probe = C.formula(0, 0, `x! = ${START}`, { size: ps });
    const [y1, y2, y3] = stack(F, [probe.h, sh, hs + cap * 1.5 + 6], P ? 50 : 40);
    const head = line(cx, y1, `x! = ${START}`, { size: ps });
    const S = C.strip(cx, y2, U.vals, { f: T, op: false, gap, cell, h: sh, grow: true, m, d: 0.2, lag });
    const steps = U.vals.slice(1).map((_, i) => {
      const x = (S.pts[i].x + S.pts[i + 1].x) / 2, y = S.pts[0].y;
      const t = C.label(x, y + ds * 0.36, `${DIV} ${i + 2}`, { size: ds, tone: C.TONE.joined, num: true });
      const ay = y + ds * 0.8, ae = x + gap / 2 - 8;
      const arrow = `M${x - gap / 2 + 8} ${ay}H${ae}M${ae - 7} ${ay - 5}L${ae} ${ay}L${ae - 7} ${ay + 5}`;
      return C.appear(t + C.drawn(arrow, 'var(--sim-label-muted)', 2.5, null), m, { d: 0.2 + (i + 1) * lag - 0.12, dur: 0.3 });
    }).join('');
    const hero = C.hero(cx, y3, `x = ${U.x}`, { f: F, size: hs });
    const why = C.label(cx, y3 + hs * 1.1 + cap * 1.2, `${U.x}! = ${START}`, { size: cap, tone: 'muted', num: true });
    return C.appear(head.svg, m, { d: 0.02, dur: 0.25 }) + named('strip-top', S.svg + steps)
      + C.pop(hero.svg + why, m, { d: 0.2 + (U.vals.length - 1) * lag + 0.5 });
  }

  // s2: (x!)^2 = 36 with x! as one block; the block comes down as 6; -6 falls away; x = 3.
  _square(F, m) {
    const P = F.phone, cx = F.cx, size = P ? 40 : 46, hs = P ? 64 : 70;
    const bw = P ? 74 : 84, bh = P ? 52 : 58;
    const [y1, y2, y3] = stack(F, [bh + 10, bh + 10, hs + 6], P ? 56 : 36);
    const blockAt = (x, y, o = {}) => C.strip(x, y, ['x!'], { f: { ...F, text: P ? 32 : 36 }, op: false, cell: bw, h: bh, tone: C.TONE.joined, ...o });
    // Line 1: ( [x!] )^2 = 36
    const r1 = C.formula(0, 0, `)^2 = ${SQ}`, { size }), l1 = C.formula(0, 0, '(', { size });
    const w1 = l1.w + 6 + bw + 6 + r1.w, x1 = cx - w1 / 2, b1 = y1 + 5 + bh / 2 + size * 0.33;
    const L = C.formula(x1, b1, '(', { size, anchor: 'start' }).svg + C.formula(x1 + l1.w + bw + 12, b1, `)^2 = ${SQ}`, { size, anchor: 'start' }).svg;
    const B1 = blockAt(x1 + l1.w + 6 + bw / 2, y1 + 5);
    // Line 2: [x!] = 6 , and -6 struck off beside it.
    const r2 = C.formula(0, 0, `= ${ROOT}`, { size }), w2 = bw + 10 + r2.w, x2 = cx - w2 / 2 - (P ? 34 : 40), b2 = y2 + 5 + bh / 2 + size * 0.33;
    const B2 = blockAt(x2 + bw / 2, y2 + 5);
    const down = C.fly(B2.svg, { x: x1 + l1.w + 6 + bw / 2, y: y1 + 5 + bh / 2 }, { x: x2 + bw / 2, y: y2 + 5 + bh / 2 }, m, { d: 0.3, dur: 0.6 });
    const eq = C.formula(x2 + bw + 10, b2, `= ${ROOT}`, { size, anchor: 'start' }).svg;
    const nx = x2 + w2 + (P ? 30 : 40), neg = C.label(nx, b2, `${MINUS}${ROOT}`, { size, tone: 'muted', anchor: 'start', num: true });
    const nw = size * 1.3, strike = `M${nx - 4} ${b2 - size * 0.24}L${nx + nw + 4} ${b2 - size * 0.24}`;
    const notNeg = C.fallAway(neg + C.drawn(strike, 'var(--sim-bad)', 3.5, null), m, { d: 1.35, drop: 10, keep: 0.6 });
    const hero = C.hero(cx, y3, `x = ${ROOTX}`, { f: F, size: hs });
    return named('group', L + B1.svg + down + C.appear(eq, m, { d: 0.85 }) + C.appear(notNeg, m, { d: 1.0, dur: 0.3 }))
      + C.pop(hero.svg, m, { d: 1.85 });
  }

  // s3: both cards light at the same moment; the two answers.
  _ones(F, m) {
    const P = F.phone, cx = F.cx, ps = P ? 34 : 38, cw = P ? 132 : 150, ch = P ? 62 : 68, hs = P ? 46 : 54;
    const probe = C.formula(0, 0, `x! = ${ONE}`, { size: ps });
    const [y1, y2, y3] = stack(F, [probe.h, ch, hs + 6], P ? 52 : 40);
    const head = line(cx, y1, `x! = ${ONE}`, { size: ps });
    const sp = P ? 24 : 40, xs = [cx - (cw + sp) / 2, cx + (cw + sp) / 2];
    const cards = ONES.map((x, i) => {
      const o = { f: { ...F, text: P ? 28 : 32 }, op: false, cell: cw, h: ch };
      const plain = C.strip(xs[i], y2, [`${x}! = ${C.fact(x)}`], o).svg;
      const lit = C.strip(xs[i], y2, [{ v: `${x}! = ${C.fact(x)}`, lit: true }], o).svg;
      return named(`card-${i}`, C.appear(plain, m, { d: 0.15 + i * 0.3, dur: 0.3 }) + C.appear(lit, m, { d: 1.0, dur: 0.3 }));
    }).join('');
    const hero = C.hero(cx, y3, ONES.map((x) => `x = ${x}`).join(' or '), { f: F, size: hs });
    return C.appear(head.svg, m, { d: 0.02, dur: 0.25 }) + cards + C.pop(hero.svg, m, { d: 1.5 });
  }

  testState() { return { step: this.stepIndex, x: [U.x, ROOTX, ONES.join(',')][this.stepIndex] }; }
}
