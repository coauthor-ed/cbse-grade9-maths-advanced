/**
 * PairsPilesScene - blk-l07-s02: AB and BA are two orders, but one pair.
 *   0 (s1) the six order cards AB, BA, AC, CA, BC, CB land in turn; 3P2 = 6
 *   1 (s2) the cards fly into 3 piles headed {A, B}, {A, C}, {B, C}, 2 cards each; 3C2 = 3; the 6 stays small and dim
 * Focus ids: list, piles. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import * as C from '../shared/CountCast.js';

const LETTERS = ['A', 'B', 'C'], N = LETTERS.length, R = 2;
const GROUPS = C.groupsOf(LETTERS, R);
// The orders, pair by pair: AB, BA, AC, CA, BC, CB.
const ORDERS = GROUPS.flatMap((g) => g.orders);
const ORDERED = C.nPr(N, R), PAIRS = C.nCr(N, R);
const MAP = [0, 1].map((idx) => [{ idx, dwellMs: null }]);
const shift = (dy, svg) => `<g transform="translate(0 ${Math.round(dy)})">${svg}</g>`;

export class PairsPilesScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static ARIA_LABEL = 'Letters A, B and C. Taking 2 in order gives six cards: AB, BA, AC, CA, BC, CB, so 3P2 is 6. If order does not matter, AB and BA fall into one pile: 3 piles, so 3C2 is 3. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    const fig = (this.stepIndex === 0 ? this._orders : this._piles).call(this, F, m);
    return { svg: shift((F.H - fig.h) / 2, fig.svg) };
  }

  _grid(F, y, o) {
    const P = F.phone;
    return C.cardGrid(F.cx, y, ORDERS, { f: F, r: P ? 22 : 22, cols: P ? 2 : 3, gap: P ? 18 : 18, ...o });
  }

  // "P(3,2) = 6", the hero after the "=" only.
  _line(F, y, src, value, o) {
    const ms = o.ms, hs = o.hs, eqw = ms * 1.3, base = y + hs * 0.84;
    const sym = C.formula(0, 0, src, { size: ms }), hw = textWidth(String(value), hs);
    const x0 = F.cx - (sym.w + eqw + hw) / 2;
    const name = C.formula(x0 + sym.w / 2, base, src, { size: ms, tone: o.tone });
    const eq = C.label(x0 + sym.w + eqw / 2, base, '=', { size: ms, tone: 'muted' });
    const hero = C.hero(x0 + sym.w + eqw + hw / 2, y, value, { f: F, size: hs, narr: o.narr });
    return { name: name.svg, eq, hero: hero.svg, h: hero.box.y + hero.box.h - y };
  }

  _orders(F, m) {
    const P = F.phone, grid = this._grid(F, 0, { land: true, m, narr: 'list' });
    const y = grid.box.y + grid.box.h + (P ? 40 : 30);
    const ln = this._line(F, y, `P(${N},${R})`, ORDERED, { ms: P ? 40 : 40, hs: P ? 72 : 72, tone: 'accent', narr: 'answer' });
    const land = 0.15 + ORDERS.length * 0.18;
    const line = C.appear(ln.name + ln.eq, m, { d: land }) + C.pop(ln.hero, m, { d: land + 0.4 });
    return { svg: grid.svg + line, h: y + ln.h };
  }

  _piles(F, m) {
    const P = F.phone, grid = this._grid(F, 0, { ghost: true, ids: false, r: P ? 16 : 15, cols: P ? 3 : 6, gap: P ? 10 : 8 });
    // The 6 stays, small and dim, as the ghost count under the cards it counted.
    const gy = grid.box.y + grid.box.h + (P ? 14 : 12);
    const ghost = this._line(F, gy, `P(${N},${R})`, ORDERED, { ms: P ? 24 : 24, hs: P ? 30 : 30, narr: null });
    const ghostLine = `<g style="opacity:0.38">${ghost.name + ghost.eq + ghost.hero}</g>`;
    const py = gy + ghost.h + (P ? 30 : 26);
    const from = GROUPS.map((g) => g.orders.map((o) => grid.pts[ORDERS.findIndex((c) => c.join('') === o.join(''))]));
    const p = C.piles(F.cx, py, GROUPS, { f: F, r: P ? 18 : 19, cols: N, from, m });
    const y = p.box.y + p.box.h + (P ? 30 : 24);
    const ln = this._line(F, y, `C(${N},${R})`, PAIRS, { ms: P ? 40 : 40, hs: P ? 72 : 72, tone: 'accent', narr: 'answer' });
    const d = (p.landed ?? 1.2) + 0.15;
    const line = C.appear(ln.name + ln.eq, m, { d }) + C.pop(ln.hero, m, { d: d + 0.35 });
    return { svg: grid.svg + ghostLine + p.svg + line, h: y + ln.h };
  }

  testState() { return { step: this.stepIndex, ordered: ORDERED, pairs: PAIRS, each: C.fact(R) }; }
}
