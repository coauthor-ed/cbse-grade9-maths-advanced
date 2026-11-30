/**
 * CountCastSample - the sample sheet of CountCast: every part and the end of every motion, one family a beat,
 * then motions held mid-way (momentAt). A tap plays the beat's motion again. Not linked to a slide.
 *   0 options, copy, slots, drop, product   1 cards into a pile, the piles   2 strips   3 join, swap, fall, ring
 *   4 take and leave, merge, not merging    5 maths, working, rule cards     6 pairs, case rows
 *   7 tree, bars   8 route, labels falling, button   9 the L06 s01 end picture
 *  10 mid fly, drop, pile   11 mid cancel, join, merge, swap   12 mid copy, expand, ring, fall, take and leave
 *  13 mid tree, count-up, bar falls   14 a 312 px game box, and an equation   15 mid arrows, sides, labels, span, bundle
 *  16 the route and the rules in 312 px
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import * as C from './CountCast.js';

const N = 17;
const MAP = Array.from({ length: N }, (_, idx) => [{ idx, dwellMs: null }]);
const ABCD = ['A', 'B', 'C', 'D'], ABCDE = [...ABCD, 'E'];
const { red, blue } = C.TONE;

export class CountCastSample extends SvgScene {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { [N]: MAP };
  static ARIA_LABEL = 'The counting cast: options, slots with their numbers of options, cards, piles, factor strips, a joined block, rings, take and leave, pairs, a tree, bars and rule cards, each at the end of its motion.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  pointerDown() { C.replay(this); }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    const draw = [this._slots, this._piles, this._strips, this._join, this._take, this._maths,
      this._pairs, this._tree, this._route, this._hero, this._midFly, this._midCancel, this._midRing, this._midTree, this._game, this._midPairs, this._game2][this.stepIndex];
    return { svg: draw.call(this, F, m) };
  }

  _slots(F, m, held) {
    const P = F.phone, copy = C.options(F.cx, 4, [1, 2, 3, 4].map((v) => ({ v, out: v < 3 ? 'copy' : false })), { f: F, r: F.r * 0.85, m, at: 0.4 });
    const a = C.slots(F.cx, copy.box.y + copy.box.h + 12, [{ v: 1, count: 4 }, { v: 2, count: 4 }, { count: 4 }], { f: F, size: P ? 54 : 58, from: [copy.at(1), copy.at(2)], m });
    const y = a.box.y + a.box.h + 22;
    const opt = C.options(F.cx, y, ABCD.map((v) => ({ v, out: v !== 'D' })), { f: F, r: F.r * 0.85, m, ids: 'member', narr: 'members' });
    const b = C.slots(F.cx, opt.box.y + opt.box.h + 12, [{ v: 'A', count: 4 }, { v: 'B', count: 3, was: 4 }, { v: 'C', count: 2, was: [4, 3] }],
      { f: F, size: P ? 54 : 58, times: true, from: ['A', 'B', 'C'].map(opt.at), m: held ?? m, ids: 'place' });
    let svg = copy.svg + a.svg + opt.svg + b.svg;
    if (P) svg += C.product(F.cx, b.box.y + b.box.h + 8, [4, 3, 2], { f: F, m, d: 1, from: b.countPts }).svg;
    return svg;
  }

  _piles(F, m) {
    const G = C.groupsOf(ABCD, 3), six = G[0].orders, r = F.mini;
    const grid = C.cardGrid(F.cx, 4, six, { f: F, r, cols: 3, ghost: true, ids: false });
    const p = C.pile(F.phone ? 96 : 120, grid.box.y + grid.box.h + 12, six, { f: F, r, from: grid.pts, m, narr: 'pile-0' });
    const more = C.more(F.phone ? 252 : 330, p.pt.y - 22, 24 - six.length, { f: F });
    const pairs = C.selections(['A', 'B', 'C', 'D', 'E'], 2);
    const list = C.cardGrid(F.cx, p.box.y + p.box.h + 24, pairs, { f: F, plain: true, cols: 5, land: true, d: 1.2, m });
    return grid.svg + p.svg + more.svg + list.svg;
  }

  _strips(F, m) {
    const a = C.strip(F.cx, 6, C.factors(7), { f: F, head: '7!', op: false, expand: true, m });
    const b = C.strip(F.cx, a.box.y + a.box.h + 16, C.factors(7), { f: F, bundle: { at: 3, text: '4!' }, m, d: 0.9 });
    const c = C.stripFraction(F.cx, b.box.y + b.box.h + 16, C.factors(7), C.factors(4), { f: F, cancel: 4, m, d: 1.1 });
    const d = C.strip(F.cx, c.box.y + c.box.h + 26, C.factors(8).reverse(), { f: F, op: false, span: { at: 4, size: 2, from: 0 }, m, narr: 'span' });
    return a.svg + b.svg + c.svg + d.svg;
  }

  _join(F, m) {
    const a = C.block(F.cx, 22, [['A', 'B'], 'C', 'D'], { f: F, join: true, numbers: true, m });
    const b = C.block(F.cx, a.box.y + a.box.h + 28, [['B', 'A'], 'C', 'D'], { f: F, swap: true, m, d: 0.8, narr: 'inside' });
    const keep = C.cardGrid(F.cx, b.box.y + b.box.h + 26, [['C', 'A', 'D', 'B'], ['A', 'B', 'C', 'D']], { f: F, r: F.mini, away: [1], m, d: 1.2 });
    const y = keep.box.y + keep.box.h + 42;
    const r = C.row(F.cx, y, ['B', 'C', 'A'], { f: F, r: F.r * 0.8, from: ['A', 'B', 'C'], m, d: 1.3 });
    return a.svg + b.svg + keep.svg + C.ring(r.box, { m, d: 1.6, narr: 'ringed' }).svg + r.svg;
  }

  _take(F, m) {
    const a = C.takeLeave(F.cx, 6, ABCDE, { f: F, take: ['E'], from: ABCD, titles: ['take', 'leave'], m, r: F.r * 0.85 });
    const b = C.merge(F.phone ? F.cx : F.W * 0.27, a.box.y + a.box.h + 22, ['A', 'B'], ['B', 'A'], { f: F, into: ['A', 'B'], m });
    const c = C.merge(F.phone ? F.cx : F.W * 0.72, F.phone ? b.box.y + b.box.h + 22 : b.box.y, ['A', 'B'], ['B', 'A'], { f: F, r: F.mini, same: false, m, narr: 'apart' });
    return a.svg + b.svg + c.svg;
  }

  _maths(F, m) {
    const w = C.working(8, 10, F.W - 16, [
      { math: 'C(5,2) = {P(5,2)/2!}', why: 'each pair twice' },
      { math: '= {5 * 4/2}' },
      { math: `= ${C.nCr(5, 2)}`, narr: 'answer' },
    ], { f: F, fresh: 0, m });
    const y = w.box.y + w.box.h + 10, W = F.W;
    const R = C.rule(F.cx, y, { name: 'combination', math: 'C(n,r) = {n!/r!(n - r)!}' }, { f: F, pop: true, m, d: 1.6 });
    const y2 = R.box.y + R.box.h + 8;
    return w.svg + R.svg
      + C.symbol(W * 0.17, y2 + 34, 'P', 4, 3, { size: F.math }).svg + C.formula(W * 0.48, y2 + 34, 'n^r', { size: F.math }).svg
      + C.symbol(W * 0.8, y2 + 34, 'C', 'n', 'n-r', { size: F.math }).svg;
  }

  _pairs(F, m) {
    const P = F.phone, S = P ? 180 : 190;
    const a = C.pairs(P ? 88 : 125, 2, 5, { f: F, size: S, r: 17, twin: [0, 1], draw: true, m });
    const b = C.pairs(P ? 260 : 395, 2, 5, { f: F, size: S, r: 17, away: 'sides', m, d: 0.7 });
    const tok = (t, k, n) => Array.from({ length: n }, () => ({ v: k, tone: t }));
    const rows = [[2, 1], [1, 2]].map(([i, j]) => ({
      items: [...tok(red, 'R', i), ...tok(blue, 'B', j)], ring: true,
      math: `C(4,${i}) * C(3,${j}) = ${C.nCr(4, i) * C.nCr(3, j)}`,
    }));
    return a.svg + b.svg + C.caseRows(F.cx, S + 14, rows, { f: F, r: P ? 20 : 21, land: true, m }).svg;
  }

  _tree(F, m) {
    const t = C.tree(F.cx, 0, [['R', 'W'], ['J', 'K', 'L']], { f: F, w: F.phone ? F.W : 400, h: F.phone ? 264 : 250, grow: true, count: true, m });
    const b = C.bars(F.cx, t.box.h + 8, [
      { label: 'may repeat', value: C.times(C.fallingFrom(10, 4, true)), tone: 1 },
      { label: 'no repeats', value: C.nPr(10, 4), from: 10000, tone: 2 },
    ], { f: F, m });
    return t.svg + b.svg;
  }

  _route(F, m) {
    const q = C.questions(F.cx, 4, { f: F, fresh: true, path: 'P', m });
    const s = C.slots(F.phone ? F.cx : F.W * 0.2, q.box.y + q.box.h + 6, [{ label: 'units', restricted: true, count: 2, v: 3 }, { count: 3 }], { f: F, size: F.phone ? 48 : 50, m });
    return q.svg + s.svg + C.button(F.phone ? F.W - 60 : F.W * 0.72, F.H - F.tap - 4, F.phone ? 'Swap' : 'Swap two', { f: F }).svg;
  }

  _hero(F, m) {
    const G = C.groupsOf(ABCD, 3);
    const p = C.piles(F.cx, 4, G, { f: F, cols: 2, from: true, m });
    const h = C.hero(F.cx, p.box.y + p.box.h + 14, C.times(C.fallingFrom(4, 3)) / C.fact(3), { f: F, label: 'groups', from: 24, through: [], m, d: 1.6 });
    return p.svg + h.svg;
  }

  _midFly(F) {
    const P = F.phone, hold = C.momentAt(0.72);
    const opt = C.options(F.cx, 4, ABCD.map((v) => ({ v, out: v !== 'D' })), { f: F, r: F.r * 0.85 });
    const s = C.slots(F.cx, opt.box.y + opt.box.h + 12, [{ v: 'A', count: 4 }, { v: 'B', count: 3, was: 4 }, { v: 'C', count: 2, was: 4 }],
      { f: F, size: P ? 54 : 58, from: ['A', 'B', 'C'].map(opt.at), m: hold });
    const six = C.groupsOf(ABCD, 3)[0].orders;
    const g = C.cardGrid(F.cx, s.box.y + s.box.h + 12, six, { f: F, r: F.mini, cols: 3, ghost: true, ids: false });
    const p = C.pile(F.cx, g.box.y + g.box.h - 4, six, { f: F, r: F.mini, from: g.pts, m: C.momentAt(0.8) });
    return opt.svg + s.svg + g.svg + p.svg;
  }

  _midCancel(F) {
    const a = C.stripFraction(F.cx, 4, C.factors(7), C.factors(4), { f: F, cancel: 4, m: C.momentAt(0.66) });
    const b = C.block(F.cx, a.box.y + a.box.h + 14, [['A', 'B'], 'C', 'D'], { f: F, r: F.r * 0.8, join: true, m: C.momentAt(0.72) });
    const c = C.block(F.cx, b.box.y + b.box.h + 26, [['B', 'A'], 'C', 'D'], { f: F, r: F.r * 0.8, swap: true, m: C.momentAt(0.5), narr: 'inside' });
    const d = C.merge(F.cx, c.box.y + c.box.h + 22, ['A', 'B'], ['B', 'A'], { f: F, r: F.mini, m: C.momentAt(0.6) });
    return a.svg + b.svg + c.svg + d.svg;
  }

  _midRing(F) {
    const o = C.options(F.cx, 4, [1, 2, 3].map((v) => ({ v, out: 'copy' })), { f: F, r: F.r * 0.75, m: C.momentAt(0.5), at: 0.3 });
    const s = C.strip(F.cx, o.box.y + o.box.h + 10, C.factors(6), { f: F, head: '6!', op: false, expand: true, m: C.momentAt(0.66) });
    const k = C.cardGrid(F.cx, s.box.y + s.box.h + 22, [['C', 'A', 'D'], ['A', 'B', 'C'], ['D', 'B', 'A']], { f: F, r: F.mini, cols: 3, away: [1], m: C.momentAt(0.5) });
    const r = C.ring(k.box, { m: C.momentAt(0.5), pad: 7 });
    const t = C.takeLeave(F.cx, k.box.y + k.box.h + 22, ABCDE, { f: F, take: ['E'], from: ABCD, titles: ['take', 'leave'], m: C.momentAt(0.5), r: F.r * 0.75 });
    return o.svg + s.svg + r.svg + k.svg + t.svg;
  }

  _midTree(F) {
    const t = C.tree(F.cx, 0, [['R', 'W'], ['J', 'K', 'L']], { f: F, w: F.phone ? F.W : 400, h: F.phone ? 264 : 250, grow: true, count: true, m: C.momentAt(0.95) });
    const p = C.product(F.cx, t.box.h + 8, [10, 9, 8, 7], { f: F, m: C.momentAt(0.62) });
    const b = C.bars(F.cx, p.box.y + p.box.h + 8, [{ label: 'no repeats', value: C.nPr(10, 4), from: 10000, tone: 2 }], { f: F, m: C.momentAt(0.5) });
    return t.svg + p.svg + b.svg;
  }

  _game(F) {
    const G = C.frame({ W: 312, portrait: true }), cx = F.cx, x = cx - 156;
    const box = `<rect x="${x}" y="0" width="312" height="${Math.min(F.H, 496)}" rx="16" style="fill:none;stroke:var(--sim-stroke);stroke-width:1.5;stroke-dasharray:5 5"/>`;
    const o = C.options(cx, 8, ['M', 'P', 'O', 'C', 'T'], { f: G, tap: true });
    const s = C.slots(cx, o.box.y + o.box.h + 10, [{ v: 'M', count: 5 }, { count: 4 }], { f: G, size: 58, times: true });
    const e = C.equation(cx, s.box.y + s.box.h + 64, [{ src: 'C(5,2)', lit: true }, { src: '=' }, { src: '{P(5,2)/2!}', narr: 'link' }, { src: `= ${C.nCr(5, 2)}` }], { f: G });
    const b = C.button(cx, e.box.y + e.box.h + 8, 'Done', { f: G });
    return box + o.svg + s.svg + e.svg + b.svg;
  }

  _midPairs(F) {
    const P = F.phone, S = P ? 160 : 170, m = C.momentAt(0.6);
    const a = C.pairs(P ? 88 : 125, 2, 5, { f: F, size: S, r: 16, twin: [0, 1], draw: true, m });
    const b = C.pairs(P ? 260 : 395, 2, 5, { f: F, size: S, r: 16, away: 'sides', m });
    const s = C.slots(F.cx, S + 10, ['P', 'Q', 'R'].map((v, i) => ({ v, label: ['first', 'second', 'third'][i], labelOff: true })), { f: F, size: 62, gap: 22, m: C.momentAt(0.65) });
    const k = C.strip(F.cx, s.box.y + s.box.h + 16, C.factors(7), { f: F, bundle: { at: 3, text: '4!' }, m: C.momentAt(0.5) });
    const n = C.strip(F.cx, k.box.y + k.box.h + 14, C.factors(8).reverse(), { f: F, op: false, span: { at: 4, size: 2, from: 0 }, m: C.momentAt(0.5) });
    return a.svg + b.svg + s.svg + k.svg + n.svg;
  }

  _game2(F) {
    const G = C.frame({ W: 312, portrait: true }), q = C.questions(F.cx, 4, { f: G });
    const y = q.box.y + q.box.h + 14;
    const a = C.rule(F.cx - 80, y, { name: 'AND', math: 'm * n' }, { f: G, w: 146 });
    const b = C.rule(F.cx + 80, y, { name: 'OR', math: 'm + n' }, { f: G, w: 146, tone: 1, narr: 'rule-or' });
    return q.svg + a.svg + b.svg;
  }

  testState() {
    return { groups: C.groupsOf(ABCD, 3).length, arrangements: C.arrangements(ABCD, 3).length, big: C.fmtIN(C.fact(10)) };
  }
}
