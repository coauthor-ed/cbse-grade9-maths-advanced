/**
 * StepsAndCasesScene - blk-l01-s07: steps inside a case, then the cases.
 *   0 two cases ringed apart, each step its options with the count under them, no inner box
 *   1 each case's line is written out (3 x 2 = 6; a single step's count grows)     2 the results fly into one sum
 * Focus ids: case-0, case-1, product-0, product-1, answer. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const CASES = [
  { name: 'Combo', tone: C.TONE.group, steps: [{ name: 'snack', items: ['A', 'B', 'C'] }, { name: 'drink', items: ['P', 'Q'] }] },
  { name: 'Thali', tone: C.TONE.joined, steps: [{ items: ['W', 'X', 'Y', 'Z'] }] },
];
const RESULTS = CASES.map((c) => C.times(c.steps.map((s) => s.items.length)));
const TOTAL = RESULTS.reduce((a, b) => a + b, 0);
const APART = 0, INSIDE = 1, ADD = 2;
const MAP = [APART, INSIDE, ADD].map((idx) => [{ idx, dwellMs: null }]);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

export class StepsAndCasesScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { [MAP.length]: MAP };
  static ARIA_LABEL = 'Two kinds of lunch, ringed apart: a combo of a snack and a drink, and a thali. Each step is a row of lettered options with its count. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), P = F.phone, b = this.stepIndex, first = b === APART ? m : null;
    // Until the sum is wanted the two cases stand in the middle; then they move up to make room for it.
    const lift = P ? 52 : 40, rise = b === ADD && !!m, pad = b === ADD && !rise ? 0 : lift;
    const boxes = (P ? [{ y: 22, h: 172 }, { y: 226, h: 148 }] : [{ y: 20, h: 146 }, { y: 190, h: 136 }]).map((B) => ({ ...B, y: B.y + pad }));
    const left = P ? 4 : 30, r = P ? 17 : 20, between = P ? 14 : 46, eqX = P ? F.cx + 90 : F.cx + 116, resX = P ? F.cx + 138 : F.cx + 198;
    const big = P ? 56 : 64, small = P ? 30 : 34, op = P ? 26 : 30;
    const resultPts = [];

    const rows = CASES.map((c, i) => {
      const B = boxes[i], d = 0.15 + i * 0.8;
      let body = C.ring({ x: 2, y: B.y, w: F.W - 4, h: B.h }, { pad: 0, round: 22, tone: c.tone, label: c.name, size: F.label, d, m: first }).svg;
      // Each case has one line of numbers, under its options. A single step stands in the middle: its count is its result.
      const single = c.steps.length === 1, base = B.y + (single ? (P ? 130 : 126) : (P ? 148 : 134));
      const top = B.y + (single ? (P ? 23 : 14) : (P ? 24 : 16)), move = b === INSIDE ? m : null;
      let x = left;
      const ends = [];
      c.steps.forEach((s, j) => {
        const items = s.items.map((v) => ({ v })), o = { f: F, r, title: s.name, tray: false, narr: `step-${i}-${j}`, ids: `option-${i}-${j}` };
        const w = C.options(0, 0, items, o).box.w, cx = single ? F.cx : x + w / 2;
        const tray = C.options(cx, top, items, o), num = C.label(cx, base, String(items.length), { size: small, num: true });
        body += C.pop(tray.svg, first, { d: d + 0.25 + j * 0.3 });
        if (!single || b < INSIDE) body += C.pop(num, first, { d: d + 0.5 + j * 0.3 });
        else if (move) body += C.vanish(num, move, { d: 1.15, dur: 0.25 });
        ends.push(cx);
        if (j && b >= INSIDE) body += C.appear(C.label((ends[j - 1] + cx) / 2, base, '\u00d7', { size: op, tone: 'muted' }), move, { d: 0.15 });
        x += w + between;
      });

      if (b >= INSIDE) {
        // Written left to right on the count line, 3 x 2 = 6. Nothing runs: each result is shown once, and largest.
        const to = { x: single ? ends[0] : resX, y: base };
        const eq = single ? '' : C.appear(C.label(eqX, base, '=', { size: op, tone: 'muted' }), move, { d: 0.45, dur: 0.3 });
        const result = C.pop(C.label(to.x, to.y, String(RESULTS[i]), { size: big, num: true, tone: c.tone }), move, { d: single ? 1.35 : 0.75, dur: 0.45 });
        body += named(`product-${i}`, eq + result);
        resultPts.push({ x: to.x, y: to.y - big * 0.35 - (rise ? lift : 0) });
      }
      return named(`case-${i}`, body);
    }).join('');

    if (b !== ADD) return { svg: rows };
    // A plain slide up (the cast's fall, upwards and kept): a fly would swell the wide boxes past the frame.
    const moved = rise ? C.fallAway(rows, m, { d: 0, dur: 0.4, drop: -lift, keep: 1 }) : rows;
    return { svg: moved + this._add(F, m, resultPts) };
  }

  _add(F, m, from) {
    const P = F.phone, size = P ? 44 : 48, y = P ? 420 : 350, cx = P ? F.cx - 58 : F.cx - 70;
    const line = C.product(cx, y, RESULTS, { f: F, sumOf: true, value: false, size, narr: 'sum' });
    const ex = line.box.x + line.box.w + 26, base = line.pt.y, dx = size * 0.886;
    // The lower result leaves first, so the upper one never crosses it. Neither shows before its own flight.
    const terms = RESULTS.map((n, i) => {
      const to = { x: cx + (2 * i - 1) * dx, y: base }, d = i ? 0.4 : 0.75;
      const num = C.label(to.x, base, String(n), { size, num: true, tone: CASES[i].tone });
      return C.appear(C.fly(num, { x: from[i].x, y: from[i].y + size * 0.35 }, to, m, { d, dur: 0.45, arc: 0 }), m, { d, dur: 0.1 });
    }).join('');
    const plus = C.appear(C.label(cx, base, '+', { size: size * 0.9, tone: 'muted' }), m, { d: 0.9, dur: 0.3 });
    const eq = C.appear(C.label(ex, y + size * 0.84, '=', { size: size * 0.8, tone: 'muted' }), m, { d: 1.25, dur: 0.3 });
    const hero = C.hero(ex + (P ? 66 : 76), y - (P ? 22 : 22), TOTAL, { f: F, size: P ? 70 : 74 });
    // Nothing of the line shows until the cases have moved, so no result is seen twice on the way up.
    return named('sum', terms + plus) + eq + named('answer', C.pop(hero.svg, m, { d: 1.55, dur: 0.4 }));
  }

  testState() { return { step: this.stepIndex, results: this.stepIndex >= INSIDE ? RESULTS : [], total: this.stepIndex === ADD ? TOTAL : null }; }
}
