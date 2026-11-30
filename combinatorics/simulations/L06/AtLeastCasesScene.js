/**
 * AtLeastCasesScene - blk-l06-s06: at least one of each colour.
 *   0 the pool and the two possible cases, with no counts
 *   1 each case fills from its own colours, then its product appears
 *   2 the two cases ring apart, and their counts add to the hero
 * Focus ids: pool, case-0, case-1, product-0, product-1, answer. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const RED = ['R1', 'R2', 'R3', 'R4'], BLUE = ['B1', 'B2', 'B3'], TAKE = 3;
// Every split with at least one of each colour, most red first.
const CASES = Array.from({ length: TAKE - 1 }, (_, i) => {
  const red = TAKE - 1 - i, blue = TAKE - red;
  return { red, blue, value: C.nCr(RED.length, red) * C.nCr(BLUE.length, blue) };
});
const TOTAL = CASES.reduce((sum, c) => sum + c.value, 0);
const MAP = [0, 1, 2].map((idx) => [{ idx, dwellMs: null }]);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

export class AtLeastCasesScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Four red tokens marked R and three blue tokens marked B, and the two cases for choosing three with both colours. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    return { svg: this.stepIndex === 2 ? this._add(F, m) : this._cases(F, m, this.stepIndex === 1) };
  }

  _items(c) {
    return [...Array(c.red).fill({ v: 'R', tone: C.TONE.red }), ...Array(c.blue).fill({ v: 'B', tone: C.TONE.blue })];
  }

  _cases(F, m, filled) {
    const P = F.phone, r = P ? 21 : 25;
    const tray = (list, tone, cx, y, key) => C.options(cx, y, list.map((v) => ({ v, tone })), { f: F, r, cols: list.length, narr: `${key}-pool`, ids: key });
    const red = tray(RED, C.TONE.red, P ? F.cx : 146, 8, 'red');
    const blue = tray(BLUE, C.TONE.blue, P ? F.cx : 410, P ? red.box.y + red.box.h + 8 : 8, 'blue');
    const h = P ? 146 : 122, gap = P ? 14 : 20, w = F.W - 12;
    const top = blue.box.y + blue.box.h + (P ? 18 : 30), used = { red: 0, blue: 0 };
    const lanes = CASES.map((c, i) => {
      const y = top + i * (h + gap), box = { x: F.cx - w / 2, y, w, h };
      const tr = P ? 25 : 29, step = 2 * tr + (P ? 14 : 12), tx = P ? F.cx - step : 70, ty = y + (P ? 42 : h / 2);
      const tokens = this._items(c).map((it, k) => {
        const p = { x: tx + k * step, y: ty }, svg = C.token(p.x, p.y, it.v, { r: tr, tone: it.tone }).svg;
        if (!filled || !m) return svg;
        const key = it.v === 'R' ? 'red' : 'blue', from = key === 'red' ? red.at(RED[used.red++]) : blue.at(BLUE[used.blue++]);
        return C.token(p.x, p.y, it.v, { r: tr, tone: it.tone, ghost: 'named' }).svg
          + C.fly(svg, from, p, m, { d: 0.15 + i * 0.6 + k * 0.1, dur: 0.6, arc: 0 });
      }).join('');
      const mx = P ? F.cx : 382, my = P ? y + 116 : ty + 11;
      const words = filled
        ? named(`product-${i}`, C.appear(C.formula(mx, my, `C(${RED.length},${c.red}) * C(${BLUE.length},${c.blue}) = ${c.value}`, { size: P ? 31 : 34, w: P ? 300 : 260, anchor: 'middle' }).svg, m, { d: 0.9 + i * 0.6 }))
        : C.label(mx, my, `${c.red} red, ${c.blue} blue`, { size: P ? 28 : 34, weight: 700 });
      const body = C.ring(box, { pad: 0, dashed: true }).svg + tokens + words;
      return named(`case-${i}`, filled ? body : C.pop(body, m, { d: 0.2 + i * 0.5 }));
    }).join('');
    return named('pool', red.svg + blue.svg) + lanes;
  }

  _add(F, m) {
    const P = F.phone, w = P ? 336 : 336, h = P ? 118 : 120, gap = P ? 66 : 72;
    const cx = P ? F.cx : 174, top = P ? 14 : (F.H - 2 * h - gap) / 2, shut = gap / 2 - 2;
    const pts = [];
    const lanes = CASES.map((c, i) => {
      const box = { x: cx - w / 2, y: top + i * (h + gap), w, h }, cy = box.y + h / 2, tr = P ? 25 : 27, step = 2 * tr + 7;
      const tokens = C.row(box.x + 18 + 1.5 * step, cy - tr, this._items(c), { f: F, r: tr, gap: 7 }).svg;
      const p = { x: box.x + w - 52, y: cy };
      pts.push(p);
      const body = C.ring(box, { pad: 0, m, d: 0.65 }).svg + tokens + C.label(p.x, cy + 20, String(c.value), { size: P ? 54 : 58, num: true, weight: 800 });
      // The two lanes start touching and move apart.
      return named(`case-${i}`, C.fly(body, { x: cx, y: cy + (i ? -shut : shut) }, { x: cx, y: cy }, m, { d: 0.15, dur: 0.6, arc: 0 }));
    }).join('');
    const plus = C.appear(C.label(cx, top + h + gap / 2 + 17, '+', { size: 52, weight: 800 }), m, { d: 0.7 });
    const hero = P
      ? C.hero(F.cx, top + 2 * h + gap + 28, TOTAL, { f: F, size: 94, label: 'groups', from: 0, d: 1, dur: 0.8, m })
      : C.hero(458, 142, TOTAL, { f: F, size: 96, label: 'groups', from: 0, d: 1, dur: 0.8, m });
    const eq = P ? '' : C.appear(C.label(371, F.H / 2 + 8, '=', { size: 44, weight: 800 }), m, { d: 0.9 });
    return lanes + plus + eq + C.appear(hero.svg, m, { d: 0.95, dur: 0.2 });
  }

  testState() { return { step: this.stepIndex, cases: CASES.length, total: this.stepIndex === 2 ? TOTAL : null }; }
}
