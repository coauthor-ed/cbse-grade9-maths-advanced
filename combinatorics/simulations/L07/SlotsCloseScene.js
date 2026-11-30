/**
 * SlotsCloseScene - blk-l07-s08: back to the canteen board, then the four ways to fill slots.
 *   0 (s1) three slots counted 5, 4, 2 (mains, drinks, sweets); 5 x 4 x 2 = 40, the hero after the "="
 *   1 (s2) the slots move up small; four rule rows land in turn, each a tiny slot row and its formula:
 *     copies left behind (n^r), each once, all (n!), each once, only r (nPr), piles of r! (nCr)
 * Focus ids: slots, answer, rule-0..3. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import * as C from '../shared/CountCast.js';

const MENU = [['mains', 5], ['drinks', 4], ['sweets', 2]];
const COUNTS = MENU.map(([, n]) => n), MEALS = C.times(COUNTS);
const MAP = [0, 1].map((idx) => [{ idx, dwellMs: null }]);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;
const shift = (dy, svg) => `<g transform="translate(0 ${Math.round(dy)})">${svg}</g>`;
// The four ways, in the slide's order: a tiny slot row (or a set), a short label, the formula.
const RULES = [
  { label: 'copies left behind', fill: ['A', 'A', 'B'], math: 'n^r', tone: C.TONE.option },
  { label: 'each once, all', fill: ['B', 'C', 'A'], math: 'n!', tone: C.TONE.filled },
  { label: 'each once, only r', fill: ['C', 'A'], math: 'P(n,r)', tone: C.TONE.group },
  { label: 'piles of r!', set: ['A', 'C'], math: 'C(n,r)', tone: C.TONE.joined },
];

export class SlotsCloseScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static ARIA_LABEL = 'The canteen board: 5 mains, 4 drinks and 2 sweets, one of each, 5 x 4 x 2 = 40 meals. Then four ways to fill slots: copies left behind, n to the power r; each once, all, n factorial; each once, only r, nPr; piles of r factorial, nCr. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    if (this.stepIndex === 0) {
      const c = this._canteen(F, m, this._big(F));
      return { svg: shift((F.H - c.h) / 2, c.svg) };
    }
    return { svg: this._rules(F, m) };
  }

  _big(F) {
    const P = F.phone;
    // Side: about 90% of the frame width (row + "= 40"), so the row clears the edges.
    return { size: P ? 92 : 86, ms: P ? 40 : 38, hs: P ? 80 : 68, ts: P ? 21 : 24, gap: P ? 24 : 40, below: P };
  }

  /**
   * The slots, their counts with x between them, their one-word tags, "= 40". s: sizes; below (phone): the "= 40"
   * goes under the row, else at its right end.
   */
  _canteen(F, m, s, o = {}) {
    // The slot pitch is at least the widest tag + 8, so the tags never touch.
    const tagW = Math.max(...MENU.map(([w]) => textWidth(w, s.ts) + s.ts * 1.2));
    const gap = Math.max(s.gap ?? s.ms * 0.9, tagW + 8 - s.size), eqw = s.ms * 1.2, hw = textWidth(String(MEALS), s.hs);
    const rowW = 3 * s.size + 2 * gap, tail = s.below ? 0 : 14 + eqw + hw;
    const cx = (o.cx ?? F.cx) - tail / 2, y = o.y ?? 0;
    const sl = C.slots(cx, y, MENU.map(([, count]) => ({ count })), {
      f: F, size: s.size, gap, times: true, countSize: s.ms, narr: null,
    });
    const tags = MENU.map(([w], i) => C.tag(sl.pts[i].x, sl.box.y + sl.box.h + s.ts * 1.0, w, { size: s.ts, tone: C.TONE.group }).svg).join('');
    const tagBottom = sl.box.y + sl.box.h + s.ts * 1.6;
    let eqSvg, hero, bottom;
    if (s.below) {
      const top = tagBottom + 26, base = top + s.hs * 0.84, x0 = F.cx - (eqw + hw) / 2;
      eqSvg = C.label(x0 + eqw / 2, base, '=', { size: s.ms, tone: 'muted' });
      hero = C.hero(x0 + eqw + hw / 2, top, MEALS, { f: F, size: s.hs });
      bottom = hero.box.y + hero.box.h;
    } else {
      const cy = sl.countPts[0].y, x0 = cx + rowW / 2 + 14;
      eqSvg = C.label(x0 + eqw / 2, cy + s.ms * 0.36, '=', { size: s.ms, tone: 'muted' });
      hero = C.hero(x0 + eqw + hw / 2, cy - s.hs * 0.5, MEALS, { f: F, size: s.hs });
      bottom = Math.max(tagBottom, hero.box.y + hero.box.h);
    }
    const lag = 0.3;
    const row = named('slots', C.pop(sl.svg, m, { d: 0.15 }) + C.appear(tags, m, { d: 0.15 + lag }));
    const end = C.appear(eqSvg, m, { d: 0.9 }) + C.pop(hero.svg, m, { d: 1.2 });
    return { svg: row + end, h: bottom - y, top: y, mid: { x: cx, y: y + s.size / 2 } };
  }

  _rules(F, m) {
    const P = F.phone;
    // The canteen row, small, at the top; it flies up from where it stood on the first beat.
    const big = this._canteen(F, null, this._big(F));
    const was = { x: big.mid.x, y: big.mid.y + (F.H - big.h) / 2 };
    const small = this._canteen(F, null, { size: P ? 44 : 46, ms: P ? 24 : 24, hs: P ? 40 : 40, ts: 17, gap: P ? 30 : 40, below: false }, { y: 0 });
    let y = small.h + (P ? 16 : 18), svg = '';
    // Token r in the tiny slots: letters >= 13 px on screen at the narrowest phone slot.
    const ls = P ? 18 : 22, ss = P ? 40 : 46, tr = P ? 17 : 19, cw = P ? 100 : 128;
    RULES.forEach((ru, i) => {
      const d = 0.6 + i * 0.35;
      const lx = P ? 8 : 6, sx = P ? 8 : 6;
      let rowSvg = '', ly, rowTop;
      if (P) {
        ly = y + ls * 0.84;
        rowTop = y + ls + 5;
      } else {
        rowTop = y;
      }
      // The tiny slot row (or the set a pile is headed by).
      let fig;
      if (ru.set) {
        fig = C.setCard(sx + 60, rowTop + ss / 2, ru.set, { size: P ? 20 : 22 });
      } else {
        const n = ru.fill.length, w = n * ss + (n - 1) * 6;
        fig = C.slots(sx + w / 2, rowTop, ru.fill.map((v) => ({ v, r: tr })), { f: F, size: ss, gap: 6, narr: null, ids: `r${i}slot` });
      }
      const card = C.rule(F.W - cw / 2 - 4, rowTop + (P ? 0 : 0), { math: ru.math }, { f: F, size: P ? 22 : 28, w: cw, tone: ru.tone });
      const rowH = Math.max(fig.box.y + fig.box.h, card.box.y + card.box.h) - rowTop;
      if (!P) ly = rowTop + rowH / 2 + ls * 0.36;
      const lab = C.label(P ? lx : sx + 3 * ss + 12 + 16, ly, ru.label, { size: ls, anchor: 'start' });
      rowSvg = fig.svg + lab + card.svg;
      svg += named(`rule-${i}`, C.pop(rowSvg, m, { d }));
      y = rowTop + rowH + (P ? 10 : 12);
    });
    const dy = (F.H - y) / 2;
    const top = C.fly(small.svg, { x: was.x, y: was.y - dy }, small.mid, m, { d: 0.05, dur: 0.55 });
    return shift(dy, top + svg);
  }

  testState() { return { step: this.stepIndex, meals: MEALS, counts: COUNTS }; }
}
