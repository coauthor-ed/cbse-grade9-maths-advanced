/**
 * FourBooksScene - blk-l03-s01: four different books in a row.
 *   0 books A-D fly one at a time from the tray into four places counted 4, 3, 2, 1; each leaves a gap in the tray
 *   1 the counts fly into the product 4 x 3 x 2 x 1, which counts up to 24; six orders land with "+ 18 more" (phone: four, "+ 20 more"); places dim
 * Focus ids: slot-0, slot-1, slot-3, product, list, more. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const BOOKS = ['A', 'B', 'C', 'D'], N = BOOKS.length;
const COUNTS = C.factors(N), ORDERS = C.arrangements(BOOKS), SHOWN = 6, SHOWN_PHONE = 4;
const MAP = [0, 1].map((idx) => [{ idx, dwellMs: null }]);
const shift = (dy, svg) => `<g transform="translate(0 ${Math.round(dy)})">${svg}</g>`;

export class FourBooksScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static ARIA_LABEL = 'Four lettered books A to D go one at a time into four places with 4, 3, 2 and 1 options, then the product 4 x 3 x 2 x 1 = 24 and six of the 24 orders. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    const { svg, h } = [this._fill, this._orders][this.stepIndex].call(this, F, m);
    return { svg: shift((F.H - h) / 2, svg) };
  }

  _places(F, y, o = {}) {
    const P = F.phone;
    return C.slots(F.cx, y, BOOKS.map((v, i) => ({ v, count: COUNTS[i], dim: o.dim })), {
      f: F, size: o.size ?? (P ? 78 : 100), gap: P ? 10 : 28, countSize: o.countSize ?? (P ? 34 : 38), ...o.slots,
    });
  }

  _fill(F, m) {
    const P = F.phone;
    const tray = C.options(F.cx, 0, BOOKS.map((v) => ({ v, out: true })), { f: F, r: P ? 34 : 38, cols: N });
    // One book at a time: each flight ends before the next one starts.
    const lag = 0.55;
    const places = this._places(F, tray.box.y + tray.box.h + (P ? 110 : 66), { slots: { from: BOOKS.map((v) => tray.at(v)), lag, m } });
    return { svg: tray.svg + places.svg, h: places.box.y + places.box.h };
  }

  _orders(F, m) {
    const P = F.phone;
    const places = this._places(F, 0, { size: P ? 54 : 58, countSize: P ? 26 : 28 });
    const prod = C.product(F.cx, places.box.y + places.box.h + (P ? 30 : 14), COUNTS, {
      f: F, size: P ? 32 : 36, big: P ? 64 : 76, from: places.countPts, m,
    });
    const lands = 0.15 + (N - 1) * 0.25 + 0.4 + 0.7;
    // Phone: four cards in 2 columns with bigger tokens, so the card letters stay readable in the 274 px slot.
    const shown = P ? SHOWN_PHONE : SHOWN;
    this._shown = shown;
    const list = C.cardGrid(F.cx, prod.box.y + prod.box.h + (P ? 34 : 18), ORDERS.slice(0, shown), {
      f: F, r: P ? 18 : 15, cols: P ? 2 : 3, gap: P ? 10 : 14, land: true, d: lands, m, narr: 'list',
    });
    const more = C.more(F.cx, list.box.y + list.box.h + 14, ORDERS.length - shown, { f: F });
    const dim = C.dimTo(places.svg, m, { d: 0, dur: 0.3 });
    return { svg: dim + prod.svg + list.svg + C.appear(more.svg, m, { d: lands + 0.9 }), h: more.box.y + more.box.h };
  }

  testState() { return { step: this.stepIndex, orders: ORDERS.length, shown: this.stepIndex === 1 ? (this._shown ?? SHOWN) : 0 }; }
}
