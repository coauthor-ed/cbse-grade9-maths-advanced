/**
 * SeatingOrderScene - blk-l05-s02, the predict's explain: order matters, then back to the medals.
 *   0 A, B, C fly from the tray into a row of 3 chairs as ABC; a second row of chairs takes the same three as BCA
 *     (each token flies from its chair above to its new place)
 *   1 the six seatings ABC, ACB, BAC, BCA, CAB, CBA land one by one; 3 x 2 x 1, then "= 6" with the 6 as the answer
 *   2 the seatings dim away; ten runners in the tray; Gold, Silver, Bronze fill one at a time, their counts
 *     dropping 10, 9, 8; the product counts up to 720
 * Focus ids: card-abc, card-bca, list, slot-0..2, answer. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import * as C from '../shared/CountCast.js';

const THREE = ['A', 'B', 'C'], SECOND = ['B', 'C', 'A'];
const SEATINGS = C.arrangements(THREE);
const RUNNERS = 'ABCDEFGHIJ'.split(''), N = RUNNERS.length, R = 3;
const MEDALS = ['Gold', 'Silver', 'Bronze'], WINNERS = ['D', 'A', 'H'];
const COUNTS = C.fallingFrom(N, R), TOTAL = C.nPr(N, R);
const MAP = [0, 1, 2].map((idx) => [{ idx, dwellMs: null }]);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;
const shift = (dy, svg) => `<g transform="translate(0 ${Math.round(dy)})">${svg}</g>`;

export class SeatingOrderScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Three students A, B and C sit in a row of three chairs as ABC, then as BCA. The six seatings, 3 x 2 x 1 = 6. Then ten runners fill the gold, silver and bronze places with 10, 9 and 8 choices: 10 x 9 x 8 = 720. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    const { svg, h } = [this._chairs, this._seatings, this._medals][this.stepIndex].call(this, F, m);
    return { svg: shift((F.H - h) / 2, svg) };
  }

  // s1: two rows of chairs, the same three students in another order.
  _chairs(F, m) {
    const P = F.phone, size = P ? 84 : 92, gap = P ? 18 : 26;
    const tray = C.options(F.cx, 0, THREE.map((v) => ({ v, out: true })), { f: F, r: P ? 30 : 32, cols: R });
    const lag = 0.5;
    const top = C.slots(F.cx, tray.box.y + tray.box.h + (P ? 44 : 30), THREE.map((v) => ({ v })), {
      f: F, size, gap, from: THREE.map((v) => tray.at(v)), lag, m, ids: 'chair-a',
    });
    // The same three change places into the second row: each flies from its chair above.
    const second = C.slots(F.cx, top.box.y + top.box.h + (P ? 56 : 34), SECOND.map((v) => ({ v })), {
      f: F, size, gap, from: SECOND.map((v) => top.pts[THREE.indexOf(v)]), lag: 0.12, d: top.landed + 0.2, m, ids: 'chair-b',
    });
    // A faint card frame round each row: the two seatings are two of the six cards that follow.
    const fp = P ? 9 : 11, frame = (b) => `<rect x="${b.x - fp}" y="${b.y - fp}" width="${b.w + 2 * fp}" height="${b.h + 2 * fp}" rx="${P ? 16 : 18}"`
      + ' style="fill:color-mix(in oklab, var(--sim-series-2) 7%, transparent);stroke:color-mix(in oklab, var(--sim-series-2) 40%, var(--sim-stroke));stroke-width:2"/>';
    const svg = tray.svg + named('card-abc', frame(top.box) + top.svg)
      + named('card-bca', C.appear(frame(second.box) + second.svg, m, { d: top.landed, dur: 0.2 }));
    return { svg, h: second.box.y + second.box.h + fp };
  }

  // s2: the six seatings land one by one; 3 x 2 x 1, and the 6 only after "=".
  _seatings(F, m) {
    const P = F.phone, lag = 0.28;
    const list = C.cardGrid(F.cx, 0, SEATINGS, {
      f: F, r: P ? 20 : 22, cols: P ? 2 : 3, gap: P ? 14 : 18, land: true, lag, m, narr: 'list', ids: 'seat',
    });
    const landed = 0.15 + (SEATINGS.length - 1) * lag + 0.4;
    const y = list.box.y + list.box.h + (P ? 34 : 30), size = P ? 34 : 38, big = P ? 64 : 72;
    const line = C.product(0, 0, C.factors(R), { f: F, size, value: false, narr: null });
    const eqW = size * 1.3, heroW = big * 0.7, w = line.box.w + eqW + heroW, x0 = F.cx - w / 2;
    const prod = C.product(x0 + line.box.w / 2, y + (big - size) * 0.84, C.factors(R), { f: F, size, value: false, narr: null });
    const eq = C.label(x0 + line.box.w + eqW / 2, y + big * 0.84, '=', { size, tone: 'muted' });
    const hero = C.hero(x0 + line.box.w + eqW + heroW / 2, y, C.fact(R), { f: F, size: big });
    const tail = C.appear(prod.svg, m, { d: landed, dur: 0.4 }) + C.appear(eq, m, { d: landed + 0.5, dur: 0.2 })
      + C.pop(hero.svg, m, { d: landed + 0.6 });
    return { svg: list.svg + tail, h: hero.box.y + hero.box.h };
  }

  // s3: back to the medals; the places fill one at a time, each count one less, then 10 x 9 x 8 = 720.
  _medals(F, m) {
    const P = F.phone;
    const old = C.cardGrid(F.cx, 0, SEATINGS, { f: F, r: P ? 20 : 22, cols: P ? 2 : 3, gap: P ? 14 : 18, ids: false });
    const gone = C.vanish(old.svg, m, { d: 0, dur: 0.5, dy: -20 });
    const tray = C.options(F.cx, 0, RUNNERS.map((v) => ({ v, out: WINNERS.includes(v) })), { f: F, r: P ? 26 : 20, cols: P ? 5 : 10 });
    const lag = 0.4, d0 = 0.3, y = tray.box.y + tray.box.h + (P ? 34 : 30);
    const spec = WINNERS.map((v, i) => ({ v, label: MEDALS[i], count: COUNTS[i], was: COUNTS.slice(0, i) }));
    const so = { f: F, size: P ? 78 : 88, gap: P ? 22 : 40, countSize: P ? 36 : 38, from: WINNERS.map((v) => tray.at(v)), lag, d: d0, m };
    // Factors once: the counts under the places dim once the line below has taken them. The counted copy lies
    // under the places drawn without counts, which cover all of it but the counts.
    const counted = C.slots(F.cx, y, spec.map((s) => ({ ...s, narr: '' })), so);
    const places = C.slots(F.cx, y, spec.map(({ count, was, ...s }) => s), so);
    // 10 x 9 x 8, then "=" and the hero: the total never shows a running number.
    const size = P ? 32 : 36, big = P ? 60 : 72, eqW = size * 1.3, dEq = 2.2;
    const pw = C.product(0, 0, COUNTS, { f: F, size, value: false }).box.w, hw = textWidth(C.fmtIN(TOTAL), big);
    const top = counted.box.y + counted.box.h + (P ? 30 : 22), x0 = F.cx - (pw + eqW + hw) / 2, base = top + big * 0.84;
    const prod = C.product(x0 + pw / 2, base - size * 0.84, COUNTS, { f: F, size, value: false, from: counted.countPts, d: 1.5, lag: 0.12, m });
    const eq = C.label(x0 + pw + eqW / 2, base, '=', { size, tone: 'muted' });
    const hero = C.hero(x0 + pw + eqW + hw / 2, top, TOTAL, { f: F, size: big });
    // The line arrives with its first factor: the total never stands alone before its factors.
    const svg = gone + C.appear(tray.svg, m, { d: 0.15, dur: 0.3 }) + C.dimTo(counted.svg, m, { d: dEq + 0.05, dur: 0.35 }) + places.svg
      + C.appear(prod.svg, m, { d: 1.5, dur: 0.1 }) + C.appear(eq, m, { d: dEq, dur: 0.2 }) + C.pop(hero.svg, m, { d: dEq + 0.05 });
    return { svg, h: hero.box.y + hero.box.h };
  }

  testState() { return { step: this.stepIndex, seatings: SEATINGS.length, total: this.stepIndex === 2 ? TOTAL : null }; }
}
