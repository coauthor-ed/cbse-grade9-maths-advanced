/**
 * CombinationNameScene - blk-l06-s02, "A selection has a name". Five beats: s1, the asks a1, a2, a3, then s3.
 *   0  starts sorted: the piles, and the name with its count
 *   1  a1: the ordered cards lit, the groups dim; no name and no total for the cards
 *   2  a2: one pile fans out into its cards, "x ?"; no r! and no number of orders
 *   3  a3: the two parts lit with "?" between; no operation, no numbers to try it on
 *   4  s3: the link, the formula, and the small case assembled from the two parts
 * An ask never shows its own answer (a pile has no "x 6" until s3 for that reason).
 * data-narr: piles, answer, orders, link, rule.
 * A beat is drawn in its end state from the step alone. Counts come from N and R. Tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const MEMBERS = ['A', 'B', 'C', 'D'], R = 3, N = MEMBERS.length;
const GROUPS = C.groupsOf(MEMBERS, R), FIRST = GROUPS[0], ORDERED = C.nPr(N, R);
// The deck of every arrangement; its front card differs from the pile's, so the two parts do not look alike.
const DECK = C.arrangements(MEMBERS, R).reverse();
const MAP = [0, 1, 2, 3, 4].map((idx) => [{ idx, dwellMs: null }]);
const MUL = String.fromCharCode(0xd7), DIV = String.fromCharCode(0xf7), TIMES_UNKNOWN = `${MUL} ?`;
// The cast sets a letter in italic: a space keeps its overhang off the upright "!". An ordinary one: the cast
// measures a thin space as a whole letter and the fraction bar then runs past its text.
const GAP = ' ';
// Card edges under the deck's front card: thicker than one pile, and as tall as a pile with its header.
const DECK_EDGES = 11;

export class CombinationNameScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  // 5 beats with the asks merged in; 2 where only the slide's own STEPs count (s1, s3).
  static BEAT_MAPS = { [MAP.length]: MAP, 2: [MAP[0], MAP[MAP.length - 1]] };
  static ARIA_LABEL = 'Cards of three members, sorted into piles that each name one group. The picture follows the questions that lead from the cards to the combination formula.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); }

  paint(st) {
    const F = C.frame(st), draw = [this._name, this._askFirst, this._askTimes, this._askLink, this._formula][this.stepIndex];
    const { svg, h } = draw.call(this, F, C.moment(this));
    return { svg: `<g transform="translate(0 ${Math.max(0, (F.H - h) / 2)})">${svg}</g>` };
  }

  _name(F, m) {
    const P = F.phone;
    const p = C.piles(P ? F.cx : 176, 0, GROUPS, { f: F, r: P ? 17 : 19.2, w: P ? F.W : 362, cols: 2, count: false });
    const spec = { name: 'combination', math: `C(${N},${R}) = ${C.nCr(N, R)}` };
    const size = P ? 42 : 43, tall = C.rule(0, 0, spec, { f: F, size }).box.h;
    const y = P ? p.box.y + p.box.h + 22 : p.box.y + (p.box.h - tall) / 2;
    const name = C.rule(P ? F.cx : 443, y, spec, { f: F, size, w: P ? 220 : 170, pop: true, m, d: 0.3, narr: 'answer' });
    return { svg: p.svg + name.svg, h: Math.max(p.box.y + p.box.h, name.box.y + name.box.h) };
  }

  // a1: ordered cards at full strength, the groups dim above them. The symbol for their count waits for the reply.
  _askFirst(F, m) {
    const P = F.phone, size = P ? 19 : 22, gap = 10, cols = P ? 2 : N, w = P ? 150 : 124, rowH = size * 1.65 + gap;
    let sets = '';
    GROUPS.forEach((G, i) => {
      const col = i % cols, x = F.cx + (col - (cols - 1) / 2) * (w + gap);
      sets += C.setCard(x, size + Math.floor(i / cols) * rowH, G.set, { size }).svg;
    });
    const rows = Math.ceil(GROUPS.length / cols);
    const six = FIRST.orders;
    const grid = C.cardGrid(F.cx, rows * rowH + (P ? 18 : 36), six, {
      f: F, r: P ? 19 : 22, cols: P ? 2 : 3, gap: P ? 12 : 10, land: true, m, lit: six.map((_, i) => i),
      more: ORDERED - six.length, ids: false, narr: 'orders',
    });
    return { svg: C.narr('piles', sets, { dim: true }) + grid.svg, h: grid.box.y + grid.box.h };
  }

  // a2: one pile opens. The learner counts the cards and names the rule for r.
  _askTimes(F, m) {
    const P = F.phone, r = P ? 21 : 22, size = P ? 24 : 28, head = C.setCard(F.cx, size, FIRST.set, { size, lit: true });
    const top = head.box.y + head.box.h + 22;
    const grid = C.cardGrid(F.cx, top, FIRST.orders, { f: F, r, cols: P ? 2 : 3, gap: P ? 12 : 10, ids: false, ghost: true });
    const from = { x: F.cx, y: top + grid.ch / 2 };
    let cards = '';
    FIRST.orders.forEach((items, i) => {
      const at = grid.pts[i];
      cards += C.fly(C.card(at.x, at.y, items, { r }).svg, from, at, m, { d: 0.15 + i * 0.16 });
    });
    const q = C.hero(F.cx, top + grid.box.h + (P ? 24 : 26), TIMES_UNKNOWN, { f: F, size: P ? 62 : 72, narr: null });
    return {
      svg: C.narr('orders', head.svg + cards) + C.pop(q.svg, m, { d: 1.6 }),
      h: q.box.y + q.box.h + 10,
    };
  }

  // a3: the two parts side by side (stacked on a phone), what they must give under them.
  _askLink(F, m) {
    const P = F.phone, r = P ? 17 : 19.2, math = P ? 42 : 52, pad = 10;
    const front = DECK[0], size = C.cardSize(front, { r }), off = DECK_EDGES * 4;
    const setPile = (x, y) => C.pile(x, y, FIRST.orders, { f: F, r, set: FIRST.set, count: false });
    const tall = Math.max(setPile(0, 0).box.h, size.h + off + 5), wide = size.w + off;
    const boxW = P ? 310 : 206, boxH = P ? tall : tall + 78;
    const a = P ? { x: F.cx - boxW / 2, y: pad } : { x: 2 + pad, y: pad };
    const b = P ? { x: a.x, y: pad + boxH + 92 } : { x: F.W - 2 - pad - boxW, y: pad };
    const symAt = (box) => (P ? { x: box.x + boxW - 58, y: box.y + boxH / 2 + 14 } : { x: box.x + boxW / 2, y: box.y + boxH - 16 });
    const picX = (box) => (P ? box.x + 4 + wide / 2 : box.x + boxW / 2);
    const deck = C.card(picX(a) - off / 2, a.y + off + size.h / 2, front, { r, edges: DECK_EDGES });
    const one = setPile(picX(b), b.y);
    const sa = symAt(a), sb = symAt(b);
    const syms = C.formula(sa.x, sa.y, `P(${N},${R})`, { size: math }).svg + C.formula(sb.x, sb.y, `${R}!`, { size: math }).svg;
    const ringed = (box, d) => C.ring({ ...box, w: boxW, h: boxH }, { m, pad, d }).svg;
    const qy = P ? a.y + boxH + 64 : a.y + boxH / 2 + 24;
    const q = C.pop(C.label(F.cx, qy, '?', { size: P ? 56 : 72, num: true }), m, { d: 1.1 });
    const want = C.formula(F.cx, b.y + boxH + (P ? 70 : 100), `= C(${N},${R})`, { size: math });
    return {
      svg: ringed(a, 0.15) + ringed(b, 0.5) + deck.svg + one.svg + syms + q + C.appear(want.svg, m, { d: 1.4 }),
      h: want.bottom + 4,
    };
  }

  // s3: the parts of a3 fly into the link, the rule lands, and the small case fades in under it, in place.
  _formula(F, m) {
    const P = F.phone, at = { deck: { x: P ? 100 : 112, y: 60 }, pile: { x: P ? 100 : 416, y: P ? 230 : 70 } };
    const p = C.pile(P ? F.cx : 92, 0, FIRST.orders, { f: F, r: P ? 17 : 19.2, narr: 'orders' });
    const link = C.equation(P ? F.cx : 356, P ? p.box.h + 44 : p.pt.y + 8, [
      { src: 'P(n,r)', from: at.deck }, { src: '=' }, { src: `r${GAP}!`, narr: 'orders', from: at.pile },
      { src: MUL }, { src: 'C(n,r)' },
    ], { f: F, size: P ? 34 : 38, w: P ? F.W : 336, m, narr: 'link' });
    const top = Math.max(p.box.h, link.box.y + link.box.h) + (P ? 22 : 16);
    const R0 = C.rule(F.cx, top, { name: 'combination', math: `C(n,r) = {n${GAP}!/r${GAP}!(n - r)!}` },
      { f: F, size: P ? 36 : 42, w: P ? F.W - 8 : 380, pop: true, m, d: 0.8 });
    const small = C.equation(F.cx, R0.box.y + R0.box.h + (P ? 52 : 46), [
      { src: `P(${N},${R})` }, { src: DIV }, { src: `${R}!` },
      { src: `= ${C.times(C.fallingFrom(N, R)) / C.fact(R)}` },
    ], { f: F, size: P ? 36 : 40, narr: 'rule' });
    return { svg: p.svg + C.appear(link.svg, m, { d: 0.05 }) + R0.svg + C.appear(small.svg, m, { d: 1.3, dur: 0.6 }), h: small.box.y + small.box.h };
  }

  testState() {
    return { beat: this.stepIndex };
  }
}
