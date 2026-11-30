/**
 * PairDutyScene - blk-l06-s03: two monitors from five.
 *   0 A and B come out of the pool and change places: the same pair (no count yet)
 *   1 the three working lines write one by one, beside AB and BA in one pile: the count
 *   2 the list lands as a staircase (a row for each first letter), each pair once, and the count runs up with it
 * Focus ids: pool, group, line-1, line-2, answer, list. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const FIVE = ['A', 'B', 'C', 'D', 'E'], R = 2, N = FIVE.length;
const MAP = [0, 1, 2].map((idx) => [{ idx, dwellMs: null }]);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

export class PairDutyScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Five lettered members A to E, a pair chosen from them for duty, the working for the number of pairs and the list of pairs. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    return { svg: [this._same, this._working, this._list][this.stepIndex].call(this, F, m) };
  }

  _same(F, m) {
    const P = F.phone, picked = FIVE.slice(0, R), cx = F.cx;
    const pool = C.options(cx, P ? 18 : 6, FIVE.map((v) => ({ v, out: picked.includes(v) })), { f: F, r: P ? 26 : 32, cols: N, narr: 'pool' });
    const r = P ? 48 : 50, half = P ? 80 : 92, cy = pool.box.y + pool.box.h + (P ? 140 : 118);
    const start = [{ x: cx - half, y: cy }, { x: cx + half, y: cy }], end = [start[1], start[0]];
    const ring = C.ring(C.boxOf(start, r), { pad: P ? 22 : 24, label: 'on duty', size: F.label, m });
    // Two flights in a row: out of the pool into the ring, then past each other.
    const tokens = picked.map((v, i) => {
      const swapped = C.fly(C.token(end[i].x, end[i].y, v, { r, tone: C.TONE.filled }).svg, start[i], end[i], m, { d: 0.95, dur: 0.6, arc: i ? -r : r });
      return C.fly(swapped, pool.at(v), start[i], m, { d: 0.15 + i * 0.12, dur: 0.6 });
    }).join('');
    const arc = (s) => {
      const gap = half - r - 4, x = cx + s * gap, y = cy + s * 20;
      return `M${cx - s * gap} ${y}Q${cx} ${y + s * 18} ${x} ${y}M${x - s * 12} ${y - 7}L${x} ${y}L${x - s * 9} ${y + 10}`;
    };
    const arrows = [-1, 1].map((s) => C.drawn(arc(s), 'var(--sim-accent)', 4, m, { d: 1.2 + (s + 1) * 0.1 })).join('');
    const y = ring.box.y + ring.box.h + (P ? 52 : 40);
    const set = C.setCard(cx, y, picked, { size: P ? 30 : 32, lit: true });
    const same = set.svg + C.label(cx, set.box.y + set.box.h + (P ? 36 : 30), 'same pair', { size: F.text });
    return pool.svg + named('group', ring.svg + arrows + tokens + C.appear(same, m, { d: 1.65 }));
  }

  _working(F, m) {
    const P = F.phone, total = C.nCr(N, R), pair = FIVE.slice(0, R);
    const w = C.working(P ? 4 : 18, P ? 44 : 48, P ? 200 : 262, [
      { math: `C(${N},${R}) = {P(${N},${R})/${R}!}` },
      { math: `= {${C.fallingFrom(N, R).join(' * ')}/${C.fact(R)}}` },
      { math: `= ${total}`, narr: 'answer' },
    ], { f: F, size: P ? 31 : 40, gap: P ? 24 : 26, fresh: 0, m });
    const x = P ? 282 : 410, top = P ? 44 : 38, r = P ? 20 : 25;
    // A pile of two that can be read: BA lies behind AB, high enough that both its letters show.
    const orders = C.arrangements(pair, R), step = r * 2.6, dx = P ? 10 : 14;
    const set = C.setCard(x, top + F.small * 0.83, pair, { size: F.small });
    const front = { x: x - dx, y: set.box.y + set.box.h + 10 + 1.5 * r + step }, back = { x: x + dx, y: front.y - step };
    const flown = [[orders[1], back], [orders[0], front]].map(([items, at], i) => {
      const from = { x: P ? x : x + (i ? -1 : 1) * 64, y: at.y + (P ? 120 : 110) };
      return C.fly(C.card(at.x, at.y, items, { r }).svg, from, at, m, { d: 0.2 + i * 0.18 });
    }).join('');
    const times = C.tag(front.x + 2.5 * r, front.y + 1.5 * r + 6, `${String.fromCharCode(0xd7)} ${orders.length}`, { size: F.small, tone: C.TONE.group, lit: true });
    const pile = named('line-1', C.pop(set.svg, m, { d: 0.85 }) + flown + C.pop(times.svg, m, { d: 0.98 }));
    const low = times.box.y + times.box.h;
    const hero = C.hero(P ? F.cx : x, P ? Math.max(w.box.y + w.box.h, low) + 60 : low + 30, total, {
      f: F, size: P ? 78 : 88, label: 'ways',
    });
    return w.svg + pile + C.appear(hero.svg, m, { d: 1.5 });
  }

  _list(F, m) {
    const P = F.phone, list = C.selections(FIVE, R), r = P ? 14.5 : 22, gx = P ? 9 : 14, gy = P ? 40 : 24;
    const cw = 5.3 * r, ch = 3 * r, x0 = F.cx - (4 * cw + 3 * gx) / 2, lag = 0.16;
    const y0 = P ? (F.H - 4 * ch - 3 * gy) / 2 : 40;
    // A row for each first letter, a column for each second one: there is no place for a pair the other way round.
    const at = ([a, b]) => ({ x: x0 + cw / 2 + (FIVE.indexOf(b) - 1) * (cw + gx), y: y0 + ch / 2 + FIVE.indexOf(a) * (ch + gy) });
    const cards = list.map((items, i) => {
      const p = at(items);
      return C.pop(C.card(p.x, p.y, items, { r }).svg, m, { d: 0.15 + i * lag });
    }).join('');
    // The count stands in the staircase's gap, where the pairs the other way round would be.
    const hero = C.hero(x0 + cw + gx / 2, y0 + 2 * (ch + gy) + (P ? 9 : 18), list.length, {
      f: F, size: P ? 82 : 90, label: 'different pairs', from: 0, through: list.slice(1).map((_, i) => i + 1), d: 0.15 + 0.1, dur: list.length * lag, m,
    });
    return named('list', cards) + hero.svg;
  }

  testState() { return { step: this.stepIndex, listed: this.stepIndex === 2 ? C.selections(FIVE, R).length : 0 }; }
}
