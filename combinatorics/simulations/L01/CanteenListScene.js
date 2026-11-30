/**
 * CanteenListScene - blk-l01-s03: the list made in order, so the board can be checked.
 *   0 main A fixed: the drinks across, the sweets down, its meals land in reading order
 *   1 that grid folds to one row of four pairs (a drink, its two sweets), the same row lands for every main,
 *     the count and the board's tick
 * Focus ids: pool, product-0, rows, answer, claim. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const MAINS = ['A', 'B', 'C', 'D', 'E'], DRINKS = ['P', 'Q', 'R', 'S'], SWEETS = ['X', 'Y'];
const EACH = C.times([DRINKS.length, SWEETS.length]);
const MAP = [0, 1].map((idx) => [{ idx, dwellMs: null }]);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

export class CanteenListScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static ARIA_LABEL = 'The meals listed in order: all the meals with main A, one for each drink and sweet, then the same row of four drinks, each with two sweets, for each of the five mains. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    return { svg: [this._oneMain, this._allMains][this.stepIndex].call(this, F, m) };
  }

  /** Where the cards of one main stand: both beats use it, so the grid folds from where it was. */
  _grid(F) {
    const P = F.phone, x0 = P ? 86 : 158, dx = P ? 74 : 104, ys = P ? [200, 268] : [170, 236];
    const cards = [];
    SWEETS.forEach((s, j) => DRINKS.forEach((d, i) => cards.push({ items: [MAINS[0], d, s], x: x0 + i * dx, y: ys[j] })));
    return { head: P ? 25 : 58, r: P ? 14 : 20, top: P ? 106 : 72, xs: DRINKS.map((_, i) => x0 + i * dx), ys, cards };
  }

  _oneMain(F, m) {
    const P = F.phone, G = this._grid(F), tr = P ? 23 : 26, base = P ? 54 : 24;
    const main = C.label(G.head, base, 'main', { size: F.small, tone: 'muted' })
      + C.token(G.head, G.top, MAINS[0], { r: tr, lit: true }).svg;
    const pts = G.xs.map((x) => ({ x, y: G.top }));
    const pool = named('pool', C.label((G.xs[0] + G.xs[G.xs.length - 1]) / 2, base, 'drinks', { size: F.small, tone: 'muted' })
      + C.ring(C.boxOf(pts, tr), { pad: 8, tone: C.TONE.group }).svg
      + DRINKS.map((v, i) => C.token(G.xs[i], G.top, v, { r: tr, tone: C.TONE.group }).svg).join(''));
    const sweets = SWEETS.map((v, i) => C.token(G.head, G.ys[i], v, { r: P ? 20 : 24, tone: C.TONE.joined }).svg).join('')
      + C.label(G.head, G.ys[1] + (P ? 46 : 52), 'sweets', { size: F.small, tone: 'muted' });
    const cards = G.cards.map((c, i) => C.pop(C.card(c.x, c.y, c.items, { r: G.r, plain: true }).svg, m, { d: 0.15 + i * 0.17 })).join('');
    const product = C.product(F.cx + (P ? 8 : 40), P ? 358 : 296, [DRINKS.length, SWEETS.length], {
      f: F, size: 42, big: P ? 84 : 88, tones: [C.TONE.group, C.TONE.joined], narr: null, d: 1.35, m,
    });
    return main + pool + sweets + named('product-0', cards + C.appear(product.svg, m, { d: 1.2 }));
  }

  _allMains(F, m) {
    const P = F.phone, G = this._grid(F), tr = P ? 16 : 18, dr = 14, sr = P ? 6 : 7;
    // A pair is a drink and its sweets, close together; the space between two pairs is three times that.
    const near = 3, pairW = 2 * dr + near + SWEETS.length * 2 * sr + (SWEETS.length - 1) * near;
    const apart = P ? 10 : 22, pad = P ? 7 : 13, side = P ? 6 : 12, barW = DRINKS.length * pairW + (DRINKS.length - 1) * apart + 2 * pad;
    const all = 2 * tr + side + barW + side + 16, left = F.cx - all / 2, barX = left + 2 * tr + side + barW / 2;
    const rowH = P ? 49 : 44, y0 = P ? 48 : 25;
    const xs = DRINKS.map((_, i) => barX - barW / 2 + pad + dr + i * (pairW + apart));
    const rows = MAINS.map((v, i) => {
      const y = y0 + i * rowH, d = 0.68 + (i - 1) * 0.2;
      const marks = xs.map((x, k) => {
        const drink = C.token(x, y, DRINKS[k], { r: dr, tone: C.TONE.group }).svg, start = 0.1 + k * 0.04;
        const sweets = SWEETS.map((_, j) => {
          const sx = x + dr + near + sr + j * (2 * sr + near), one = C.token(sx, y, '', { r: sr, tone: C.TONE.joined }).svg;
          return i ? one : C.fly(one, G.cards[j * DRINKS.length + k], { x: sx, y }, m, { d: start, dur: 0.5, arc: 0 });
        }).join('');
        return (i ? drink : C.fly(drink, { x: G.xs[k], y: G.top }, { x, y }, m, { d: start, dur: 0.5, arc: 0 })) + sweets;
      }).join('');
      const back = C.tag(barX, y, '', { size: P ? 21 : 20, w: barW, tone: C.TONE.filled }).svg;
      const count = C.label(barX + barW / 2 + side + 8, y + 9, String(EACH), { size: P ? 25 : 27, num: true, tone: C.TONE.filled });
      const body = C.token(left + tr, y, v, { r: tr }).svg
        + (i ? back : C.appear(back, m, { d: 0.35 })) + marks + (i ? count : C.appear(count, m, { d: 0.6 }));
      return i ? C.appear(C.fly(body, { x: 0, y: y - rowH }, { x: 0, y }, m, { d, dur: 0.42, arc: 0 }), m, { d, dur: 0.2 }) : body;
    }).join('');
    const fold = G.cards.map((c) => C.vanish(C.card(c.x, c.y, c.items, { r: G.r, plain: true }).svg, m, { d: 0, dur: 0.3 })).join('');
    const list = [MAINS.length, DRINKS.length, SWEETS.length];
    const product = C.product(F.cx, P ? 292 : 232, list, {
      f: F, size: P ? 32 : 36, big: P ? 76 : 80, tones: [C.TONE.option, C.TONE.group, C.TONE.joined], narr: 'answer', d: 1.3, m,
    });
    const y = P ? 444 : 372, board = C.tag(F.cx - 26, y, 'Over 30 meals', { size: P ? 25 : 28, tone: 'label-muted', lit: true });
    const x = board.box.x + board.box.w + 32;
    const tick = C.pop(C.token(x, y, '', { r: 22, tone: C.TONE.group }).svg, m, { d: 1.95, dur: 0.3 })
      + C.drawn(`M${x - 10} ${y}L${x - 2} ${y + 9}L${x + 11} ${y - 9}`, 'var(--sim-ink-on-3, var(--sim-bg-deep))', 5, m, { d: 2.05, dur: 0.4 });
    return fold + named('rows', rows) + C.appear(product.svg, m, { d: 1.25 }) + named('claim', board.svg + tick);
  }

  testState() { return { step: this.stepIndex, rows: this.stepIndex ? MAINS.length : 1, each: EACH }; }
}
