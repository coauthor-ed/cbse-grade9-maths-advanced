/**
 * FactorialStripScene - blk-l03-s03, the explain of the ten-song predict.
 *   0 the strip grows to the left a factor at a time, 1, 2 x 1, ... 5 x 4 x 3 x 2 x 1; under each new factor the
 *     count of orders so far lands: 1, 2, 6, 24, 120
 *   1 the strip runs to ten factors (folded on phone) and the product counts up with it to 36,28,800, about 36 lakh
 *   2 the rule n! = n x (n - 1) x ... x 2 x 1, the biggest thing; 10! = 36,28,800 small under it
 * Focus ids: strip-top, answer, rule. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const SMALL = 5, N = 10;
// The floor for cast sublabels (orders, about 36 lakh, the 10! line), design px.
const LABEL = 28;
const FIVE = C.factors(SMALL), TEN = C.factors(N);
const MAP = [0, 1, 2].map((idx) => [{ idx, dwellMs: null }]);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;
const shift = (dy, svg) => `<g transform="translate(0 ${Math.round(dy)})">${svg}</g>`;
// The running product from the left: 10, 90, 720, ...
const running = (list) => list.map((_, i) => C.times(list.slice(0, i + 1)));

export class FactorialStripScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'A strip of factors that grows a factor at a time: 1, 2 x 1, 3 x 2 x 1, up to 5 x 4 x 3 x 2 x 1, with the counts 1, 2, 6, 24 and 120. Then ten factors give 36,28,800, and the rule n factorial. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    const { svg, h } = [this._grow, this._ten, this._rule][this.stepIndex].call(this, F, m);
    return { svg: shift((F.H - h) / 2, svg) };
  }

  _grow(F, m) {
    const P = F.phone, lag = 0.42, d0 = 0.15;
    // The new factor joins at the left: the cell for 1 pops first, the 5 last (a negative lag).
    const strip = C.strip(F.cx, 0, FIVE, {
      f: F, cell: P ? 56 : 84, h: P ? 62 : 84, gap: P ? 14 : 26, grow: true, d: d0 + (SMALL - 1) * lag, lag: -lag, m, narr: 'strip-top',
    });
    const size = P ? 40 : 48, base = strip.box.y + strip.box.h + (P ? 72 : 84);
    const counts = FIVE.map((v, i) => {
      const n = C.fact(v), when = d0 + (SMALL - 1 - i) * lag + 0.25;
      const arrow = `<path d="M${strip.pts[i].x} ${strip.box.y + strip.box.h + 6}v${P ? 18 : 24}" style="stroke:var(--sim-stroke);stroke-width:2;fill:none"/>`;
      return C.appear(arrow + C.label(strip.pts[i].x, base, C.fmtIN(n), { size, num: true }), m, { d: when, dur: 0.3 });
    }).join('');
    const tag = C.label(F.cx, base + (P ? 52 : 58), 'orders', { size: LABEL, tone: 'muted' });
    return { svg: strip.svg + counts + C.appear(tag, m, { d: d0 + 0.25 }), h: base + (P ? 60 : 66) };
  }

  _ten(F, m) {
    const P = F.phone, lag = 0.16, d0 = 0.15;
    const cells = P ? [TEN[0], TEN[1], '...', TEN[N - 1]] : TEN;
    const strip = C.strip(F.cx, 0, cells, { f: F, cell: P ? 62 : undefined, h: P ? 64 : 58, grow: true, d: d0, lag, m, narr: 'strip-top' });
    const value = C.fact(N), part = running(TEN);
    const hero = C.hero(F.cx, strip.box.y + strip.box.h + (P ? 60 : 44), value, {
      f: { ...F, small: LABEL }, size: P ? 52 : 64, label: 'about 36 lakh', from: part[0], through: part.slice(1, -1), d: d0, dur: (cells.length - 1) * lag + 0.2, m,
    });
    return { svg: strip.svg + hero.svg, h: hero.box.y + hero.box.h };
  }

  _rule(F, m) {
    const P = F.phone;
    const rule = C.rule(F.cx, 0, { name: 'n factorial', math: 'n! = n * (n-1) * ... * 2 * 1' }, {
      f: F, size: P ? 25 : 34, w: P ? 344 : 524, pop: true, m,
    });
    // The ten-song strip stays, dim, as the example the rule names.
    const cells = P ? [TEN[0], TEN[1], '...', TEN[N - 1]] : TEN;
    const strip = C.strip(F.cx, rule.box.y + rule.box.h + (P ? 56 : 40), cells, { f: F, cell: P ? 54 : undefined, h: P ? 54 : 50 });
    const ten = C.formula(F.cx, strip.box.y + strip.box.h + (P ? 44 : 40), `${N}! = ${C.fmtIN(C.fact(N))}`, { size: LABEL, tone: 'muted' });
    return { svg: rule.svg + C.dimTo(strip.svg, m, { d: 0.4 }) + C.appear(ten.svg, m, { d: 0.6 }), h: ten.bottom + 4 };
  }

  testState() { return { step: this.stepIndex, value: this.stepIndex ? C.fact(N) : C.fact(SMALL) }; }
}
