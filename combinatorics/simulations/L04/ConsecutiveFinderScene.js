/**
 * ConsecutiveFinderScene - blk-l04-s01: find n from n!/(n - 2)! = 30.
 *   0 the fraction: the top expands to n x (n - 1) x (n - 2)!, the (n - 2)! cancels top and bottom; n(n - 1) = 30 lands
 *   1 number tiles 1 to 8; a two-wide span slides from 1, 2 to 5, 6, its product ticking up to 30; hero n = 6
 *   2 the check 6!/4! = 6 x 5 = 30, the 4! cancelling; the answer stays above
 * Focus ids: strip-top, strip-bottom, span, answer, check. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const TARGET = 30, TILES = 8;
// n is the whole number whose next-door product is the target: found, never typed.
const N = Array.from({ length: TILES }, (_, i) => i + 1).find((n) => n * (n - 1) === TARGET);
const K = N - 2, PAIR = C.factors(N).slice(0, 2);
const MAP = [0, 1, 2].map((idx) => [{ idx, dwellMs: null }]);
const MUL = String.fromCharCode(0xd7);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

/** Tops of parts of heights hs, gap apart, centred in the stage. */
function stack(F, hs, gap) {
  const total = hs.reduce((a, h) => a + h, 0) + (hs.length - 1) * gap;
  let y = Math.max(8, (F.H - total) / 2);
  return hs.map((h) => { const t = y; y += h + gap; return t; });
}
/** A formula placed by its top: returns { svg, box }. */
function line(F, cx, top, src, o) {
  const probe = C.formula(0, 0, src, o);
  const M = C.formula(cx, top - probe.top, src, o);
  return { svg: M.svg, box: M.box };
}

export class ConsecutiveFinderScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'n factorial over (n minus 2) factorial equals 30: the top expands to n times (n minus 1) times (n minus 2) factorial and the (n minus 2) factorial cancels, leaving n(n minus 1) = 30; a two-wide frame slides along the numbers 1 to 8 until the product is 30 at 5 and 6, so n = 6; the check 6 factorial over 4 factorial = 6 times 5 = 30. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    return { svg: [this._cancel, F.phone ? this._spanPhone : this._span, this._check][this.stepIndex].call(this, F, m) };
  }

  // s1: the problem, then the expanded fraction cancelling, then n(n - 1) = 30.
  _cancel(F, m) {
    const P = F.phone, cx = F.cx, ps = P ? 30 : 34, rs = P ? 42 : 46;
    const lead = ['n', 'n - 1'], tail = ['(n - 2)!'];
    // Phone: the strip text and the struck (n - 2)! tile one size up, so they read at the 274 px slot.
    const T = P ? { ...F, text: 28, r: 28 } : F;
    const wA = C.strip(0, 0, lead, { f: T }).box.w, wB = C.strip(0, 0, tail, { f: T }).box.w;
    const sh = Math.max(T.r * 1.8, 40), fracH = 2 * sh + 30;
    const probP = C.formula(0, 0, `{n!/(n - 2)!} = ${TARGET}`, { size: ps }), probR = C.formula(0, 0, `n(n - 1) = ${TARGET}`, { size: rs });
    const [y1, y2, y3] = stack(F, [probP.h, fracH, probR.h], P ? 56 : 40);
    const prob = line(F, cx, y1, `{n!/(n - 2)!} = ${TARGET}`, { size: ps });
    const sg = T.text * 1.3, total = wA + sg + wB, xA = cx - total / 2 + wA / 2, xB = cx + total / 2 - wB / 2;
    const A = C.strip(xA, y2, lead, { f: T, expand: true, m, d: 0.3, lag: 0.25 });
    const sign = C.label(xA + wA / 2 + sg / 2, y2 + sh / 2 + F.text * 0.33, MUL, { size: T.text, tone: 'muted' });
    const Bt = C.strip(xB, y2, tail, { f: T, cancel: [0], m, d: 1.2 });
    const by = y2 + sh + 14, bar = `M${cx - total / 2 - 6} ${by}H${cx + total / 2 + 6}`;
    const Bb = C.strip(xB, by + 12, tail, { f: T, cancel: [0], m, d: 1.35 });
    const top = A.svg + C.appear(sign, m, { d: 0.7 }) + C.pop(Bt.svg, m, { d: 0.75 });
    const res = line(F, cx, y3, `n(n - 1) = ${TARGET}`, { size: rs });
    return C.appear(prob.svg, m, { d: 0.05, dur: 0.3 }) + named('strip-top', top)
      + C.drawn(bar, 'var(--sim-label)', 3, m, { d: 0.2, dur: 0.4 })
      + named('strip-bottom', C.appear(Bb.svg, m, { d: 0.85, dur: 0.3 }))
      + named('result', C.pop(res.svg, m, { d: 1.95 }));
  }

  // s2: the tiles, the span sliding to N - 1, N with its product ticking, then the hero.
  _span(F, m) {
    const P = F.phone, cx = F.cx, tiles = Array.from({ length: TILES }, (_, i) => i + 1);
    const sh = Math.max(F.r * 1.8, 40), cs = P ? 40 : 44, hs = P ? 64 : 70, ls = P ? 28 : 30;
    const probL = C.formula(0, 0, `n(n - 1) = ${TARGET}`, { size: ls });
    const [y1, y2, y3, y4] = stack(F, [probL.h, sh + 8, cs * 1.1, hs + 6], P ? 44 : 30);
    const head = line(F, cx, y1, `n(n - 1) = ${TARGET}`, { size: ls });
    const at = N - 2, slide = { d: 0.3, dur: 0.7 };
    const S = C.strip(cx, y2, tiles, { f: F, op: false, span: { at, size: 2, from: 0 }, m, d: slide.d });
    const mid = (i) => (S.pts[i].x + S.pts[i + 1].x) / 2;
    // Every next-door product on the way: 1 x 2, 2 x 3, ... up to the pair under the span at rest.
    const ticks = tiles.slice(0, at + 1).map((v) => v * (v + 1));
    const base = y3 + cs * 0.84, to = { x: mid(at), y: base }, from = { x: mid(0), y: base };
    const count = C.countTo(to.x, base, ticks[ticks.length - 1], m, { size: cs, num: true, from: ticks[0], through: ticks.slice(1, -1), d: slide.d, dur: slide.dur });
    const rides = C.fly(count, from, to, m, { d: slide.d, dur: slide.dur, arc: 0 });
    const hero = C.hero(cx, y4, `n = ${N}`, { f: F, size: hs });
    return C.dimTo(head.svg, m, { d: 0.1 }) + named('span', S.svg + rides) + C.pop(hero.svg, m, { d: slide.d + slide.dur + 0.35 });
  }

  // s2 on phone: two rows of 4 bigger tiles; the span slides along the first row, then lands on the pair in the second.
  _spanPhone(F, m) {
    const cx = F.cx, half = TILES / 2, tiles = Array.from({ length: TILES }, (_, i) => i + 1);
    const rowA = tiles.slice(0, half), rowB = tiles.slice(half);
    const T = { ...F, text: 30 }, cell = 62, th = 58, cs = 40, hs = 64, ls = 28;
    const tileO = { f: T, op: false, cell, h: th };
    const probL = C.formula(0, 0, `n(n - 1) = ${TARGET}`, { size: ls });
    const [y1, yA, yB, y3, y4] = stack(F, [probL.h, th + 8, th + 8, cs * 1.1, hs + 6], 28);
    const head = line(F, cx, y1, `n(n - 1) = ${TARGET}`, { size: ls });
    const at = N - 2, inB = at - half, inA = half - 2, slide = { d: 0.3, dur: 0.5 }, hop = slide.d + slide.dur + 0.1;
    // Row A stays plain at rest; its sliding span is a passing copy that fades as the span hops to row B.
    const plainA = C.strip(cx, yA, rowA, tileO);
    const passA = m ? C.fallAway(C.strip(cx, yA, rowA, { ...tileO, span: { at: inA, size: 2, from: 0 }, m, d: slide.d }).svg, m, { d: hop, drop: 0, keep: 0 }) : '';
    const SB = C.strip(cx, yB, rowB, { ...tileO, span: { at: inB, size: 2, from: inB }, m, d: hop });
    const mid = (S, i) => (S.pts[i].x + S.pts[i + 1].x) / 2;
    const ticks = tiles.slice(0, at + 1).map((v) => v * (v + 1));
    const base = y3 + cs * 0.84;
    const count = C.countTo(mid(SB, inB), base, ticks[ticks.length - 1], m, { size: cs, num: true, from: ticks[0], through: ticks.slice(1, -1), d: slide.d, dur: hop + 0.3 - slide.d });
    const hero = C.hero(cx, y4, `n = ${N}`, { f: F, size: hs });
    return C.dimTo(head.svg, m, { d: 0.1 }) + named('span', plainA.svg + passA + C.appear(SB.svg, m, { d: hop, dur: 0.25 }) + count)
      + C.pop(hero.svg, m, { d: hop + 0.65 });
  }

  // s3: the answer stays small at the top; 6!/4! cancels to 6 x 5 = 30.
  _check(F, m) {
    const P = F.phone, cx = F.cx, sh = Math.max((P ? 27 : F.r) * 1.7, 40), hs = P ? 40 : 42, cs = P ? 36 : 46, ts = 26;
    const src = `{${N}!/${K}!} = ${PAIR.join(' * ')} = ${C.fact(N) / C.fact(K)}`;
    const probe = C.formula(0, 0, src, { size: cs, w: F.W - 8 });
    const [y1, y2, y3, y4] = stack(F, [hs + 6, 2 * sh + 30, probe.h, ts * 1.6], P ? 36 : 28);
    const hero = C.hero(cx, y1, `n = ${N}`, { f: F, size: hs });
    const T = P ? { ...F, text: 28, r: 27 } : F;
    const fr = C.stripFraction(cx, y2, [...PAIR, `${K}!`], [`${K}!`], { f: T, cancel: 1, m, d: 0.3 });
    const ln = line(F, cx, y3, src, { size: cs, w: F.W - 8 });
    const tick = C.tag(cx, y4 + ts * 0.8, 'check', { size: ts, tone: C.TONE.filled, lit: true });
    return hero.svg + named('check', fr.svg + C.appear(ln.svg, m, { d: 1.1 }) + C.appear(tick.svg, m, { d: 1.5 }));
  }

  testState() { return { step: this.stepIndex, n: N, product: N * (N - 1) }; }
}
