/**
 * OvercountScene - blk-l06-s01, "One group, six orders". The same counting world on three beats:
 *   0  four members, three slots with 4, 3, 2 options; the count runs to the arrangements of 3 from 4, a deck of cards
 *   1  the six orders of A, B, C fly one by one into one pile headed {A, B, C}; the other cards wait
 *   2  every group's closed pile, each times r!; the arrangements divided by r! give the groups
 * data-narr: pool, product, card-abc, pile-0, piles, answer.
 * A beat is drawn in its end state from the step alone; arrival and a tap only play the motion up to it.
 * Counts come from N and R. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const MEMBERS = ['A', 'B', 'C', 'D'], R = 3, N = MEMBERS.length;
const PICKED = MEMBERS.slice(0, R), OPTIONS = C.fallingFrom(N, R);
const ORDERED = C.times(OPTIONS), GROUPS = C.groupsOf(MEMBERS, R), EACH = C.fact(R);
const CARDS = C.arrangements(MEMBERS, R);
const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];

export class OvercountScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { [MAP.length]: MAP };
  static ARIA_LABEL = 'Three members are chosen in order from A, B, C and D. The cards that name the same members then gather into one pile, and the piles are counted as groups.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); }

  paint(st) {
    const F = C.frame(st), draw = [this._count, this._gather, this._groups][this.stepIndex];
    const { svg, h } = draw.call(this, F, C.moment(this));
    return { svg: `<g transform="translate(0 ${Math.max(0, (F.H - h) / 2)})">${svg}</g>` };
  }

  // Options leave the tray, the counts drop, and the total runs through 4 and 12.
  _count(F, m) {
    const P = F.phone;
    const pool = C.options(F.cx, 0, MEMBERS.map((v) => ({ v, out: PICKED.includes(v) })), { f: F, r: P ? 27 : 32 });
    const was = (i) => (i ? OPTIONS.slice(0, i) : null);
    const s = C.slots(F.cx, pool.box.h + (P ? 34 : 26), PICKED.map((v, i) => ({ v, count: OPTIONS[i], was: was(i) })), {
      f: F, size: P ? 84 : 90, countSize: P ? 30 : 34, times: true, from: PICKED.map(pool.at), m, narr: 'product',
    });
    const d = s.landed + 0.15, top = s.box.y + s.box.h + (P ? 32 : 18);
    // All the cards as one stack, its badge their number.
    const deck = C.pile(P ? 92 : 168, top + 6, CARDS, {
      f: F, r: P ? 15 : 19, set: false, times: false, count: ORDERED, narr: 'product',
    });
    const h = C.hero(P ? 258 : 376, top, ORDERED, {
      f: F, size: P ? 78 : 82, label: 'arrangements', narr: 'product', m, d, dur: 0.75,
      from: OPTIONS[0], through: OPTIONS.slice(1, -1).map((_, i) => C.times(OPTIONS.slice(0, i + 2))),
    });
    const stack = C.pop(deck.svg, m, { d: d + 0.6 });
    return {
      svg: pool.svg + s.svg + stack + C.appear(h.svg, m, { d: d - 0.2 }),
      h: Math.max(h.box.y + h.box.h, deck.box.y + deck.box.h),
    };
  }

  // The places the cards left stay named, so a cold landing still shows which six orders made the pile.
  _gather(F, m) {
    const P = F.phone, r = P ? 21 : 22, six = GROUPS[0].orders;
    const grid = C.cardGrid(F.cx, 0, six.map((c) => c.map((v) => ({ v, ghost: 'named' }))),
      { f: F, r, cols: P ? 2 : 3, gap: P ? 12 : 10, ids: false, narr: 'card-abc' });
    const top = grid.box.h + (P ? 20 : 22);
    const p = C.pile(P ? 102 : 200, top, six, {
      f: { ...F, small: P ? 24 : 28 }, r, from: grid.pts, m, lag: 0.26, lit: true, narr: 'pile-0',
    });
    const more = C.more(P ? 278 : 400, p.pt.y - 22, ORDERED - six.length, { f: F });
    return { svg: grid.svg + more.svg + p.svg, h: top + p.box.h };
  }

  // Closed piles on one side, the division and the number of groups on the other.
  _groups(F, m) {
    const P = F.phone, r = P ? 17 : 19.2;
    const groups = GROUPS.map((g) => ({ set: g.set, orders: g.orders.slice(0, EACH) }));
    const p = C.piles(P ? F.cx : 181, 0, groups, { f: F, r, w: P ? F.W : 366, cols: 2, from: true, m });
    const d = p.landed + 0.1, size = P ? 64 : 100;
    const x = P ? F.cx : 452, base = P ? p.box.y + p.box.h + 40 : p.box.y + p.box.h / 2 - 66;
    const div = C.formula(x, base, `${ORDERED} / ${EACH} =`, { size: P ? 30 : 34, w: P ? F.W : 150, narr: 'answer' });
    const h = C.hero(x, base + (P ? 24 : 36), ORDERED / EACH, { f: F, size, w: P ? F.W : 150, label: 'groups' });
    return {
      svg: p.svg + C.appear(div.svg, m, { d }) + C.pop(h.svg, m, { d: d + 0.35 }),
      h: Math.max(p.box.y + p.box.h, h.box.y + h.box.h),
    };
  }

  testState() {
    return { beat: this.stepIndex, ordered: ORDERED, each: EACH, groups: GROUPS.length };
  }
}
