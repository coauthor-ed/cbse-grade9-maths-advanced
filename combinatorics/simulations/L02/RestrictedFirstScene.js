/**
 * RestrictedFirstScene - blk-l02-s05: 2-digit odd numbers from 1, 2, 3, 4, no repeats. Five beats with the asks merged:
 *   0 tens first: after a 1 one unit is left, after a 2 two are left
 *   1, 2 (asks) two empty places, neither marked, no count
 *   3 units first (2 options), then tens (3 options): the used digit leaves the tens options
 *   4 the list in two equal groups, one for each units digit (tone 3), lands row by row; hero 6 = 2 x 3
 * Three beats (no asks) are 0, 3 and 4. An ask never shows its answer.
 * Focus ids: case-0, case-1, slot-1, slot-0, list. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const DIGITS = [1, 2, 3, 4], ODD = DIGITS.filter((v) => v % 2);
// The example, 41, has no digit equal to either count (2 and 3).
const TRIED = [1, 2], FIRST = 1, NEXT = 4;
const TENS = DIGITS.filter((v) => v !== FIRST);
const LIST = C.arrangements(DIGITS, 2).filter(([, u]) => ODD.includes(u)).sort((a, b) => (a[1] - b[1]) || (a[0] - b[0]));
const CASES = 0, WHICH = 1, ORDER = 2, UNITS = 3, SIX = 4;
const mapOf = (list) => list.map((idx) => [{ idx, dwellMs: null }]);
const MAP = mapOf([CASES, WHICH, ORDER, UNITS, SIX]);
const TIMES = String.fromCharCode(0xd7), UNEQUAL = String.fromCharCode(0x2260);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

/** An empty place with its name under it, so nothing that flies in crosses the name. */
function place(F, x, y, name, o) {
  const s = C.slots(x, y, [{ restricted: o.restricted }], { f: F, size: o.size, ids: o.ids, m: o.m });
  const t = C.tag(x, y + o.size + (F.phone ? 24 : 27), name, { size: F.small, tone: C.TONE.group });
  return { svg: s.svg + t.svg, pt: s.pts[0] };
}

function land(to, from, v, r, fromR, m, d) {
  const wait = C.vanish(C.token(from.x, from.y, v, { r: fromR }).svg, m, { d, dur: 0.12 });
  const tile = C.token(to.x, to.y, v, { r, tone: C.TONE.filled }).svg;
  const was = C.vanish(C.token(to.x, to.y, v, { r, tone: C.TONE.option }).svg, m, { d: d + 0.4, dur: 0.25 });
  return wait + C.appear(C.fly(tile + was, from, to, m, { d, dur: 0.6 }), m, { d, dur: 0.12 });
}

export class RestrictedFirstScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: mapOf([CASES, UNITS, SIX]), 5: MAP };
  static ARIA_LABEL = 'The digits 1 to 4 and the places tens and units. Filling tens first gives two different cases. Filling units first gives one count for each place, and the list of numbers. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), b = this.stepIndex;
    if (b === CASES) return { svg: this._cases(F, m) };
    if (b === UNITS) return { svg: this._units(F, m) };
    if (b === SIX) return { svg: this._six(F, m) };
    return { svg: this._ask(F, b === WHICH ? m : null) };
  }

  _cases(F, m) {
    const P = F.phone, size = P ? 60 : 66, r = size * 0.37;
    const pool = C.options(F.cx, P ? 18 : 10, DIGITS, { f: F, r: P ? 23 : 22, cols: DIGITS.length, narr: 'digits' });
    const at = [];
    const cases = TRIED.map((tens, i) => {
      const y = P ? 142 + i * 182 : 124, tx = P ? 38 : [78, 346][i], ux = tx + (P ? 74 : 90);
      const t = place(F, tx, y, 'Tens', { size, ids: `tens${i}` }), u = place(F, ux, y, 'Units', { size, ids: `units${i}` });
      const d = 0.15 + i * 0.85, done = d + 0.6, left = ODD.filter((v) => v !== tens);
      const tr = P ? 18 : 19, tray = C.options(P ? 210 : ux, P ? t.pt.y - tr - 12 : y + size + 58, ODD.map((v) => ({ v, out: !left.includes(v) })), { f: F, r: tr, cols: 2, ids: `left${i}`, narr: `odd-${i}` });
      const used = ODD.map((v, j) => (left.includes(v) ? '' : C.vanish(C.token(tray.pts[j].x, tray.pts[j].y, v, { r: tr }).svg, m, { d: done, dy: 28 }))).join('');
      const x = P ? 305 : ux, base = P ? t.pt.y + 14 : tray.box.y + tray.box.h + 56;
      at.push({ x, y: base });
      const count = C.label(x, base, String(left.length), { size: P ? 54 : 58, num: true, tone: C.TONE.option })
        + C.label(x, base + (P ? 34 : 34), left.length === 1 ? 'option' : 'options', { size: F.small });
      // On a phone the way to the second case crosses the first one's names, so that digit comes up in its place.
      const tile = P && i ? C.pop(C.token(t.pt.x, t.pt.y, tens, { r, tone: C.TONE.filled }).svg, m, { d: d + 0.2 })
        : land(t.pt, pool.pts[DIGITS.indexOf(tens)], tens, r, pool.r, m, d);
      return named(`case-${i}`, t.svg + u.svg + tray.svg + used + C.pop(count, m, { d: done + 0.2 }) + tile);
    }).join('');
    const x = (at[0].x + at[1].x) / 2, y = P ? (at[0].y + at[1].y) / 2 + 8 : at[0].y - 6;
    const differ = C.label(x, y, UNEQUAL, { size: P ? 44 : 50, tone: C.TONE.red });
    return pool.svg + cases + C.pop(differ, m, { d: 2 });
  }

  _ask(F, m) {
    const P = F.phone, size = P ? 108 : 120, gap = P ? 76 : 92;
    const pool = C.options(F.cx, P ? 92 : 52, DIGITS, { f: F, r: P ? 28 : 29, cols: DIGITS.length });
    const places = ['Tens', 'Units'].map((name, i) => {
      const p = place(F, F.cx + (i ? gap : -gap), P ? 240 : 196, name, { size, ids: `empty${i}` });
      return C.pop(p.svg, m, { d: 0.15 });
    }).join('');
    return pool.svg + places;
  }

  _units(F, m) {
    const P = F.phone, size = P ? 94 : 104, r = size * 0.37, num = P ? 60 : 64, tr = P ? 22 : 21;
    const X = P ? [88, 262] : [164, 406], top = P ? 40 : 30;
    const tens = C.options(X[0], top, DIGITS.map((v) => ({ v, out: v === FIRST })), { f: F, r: tr, cols: P ? 2 : 4, ids: 'for-tens', narr: 'tens-options' });
    const low = tens.box.y + tens.box.h, uh = C.options(X[1], 0, ODD, { f: F, r: tr, cols: 2 }).box.h;
    const units = C.options(X[1], low - uh, ODD, { f: F, r: tr, cols: 2, ids: 'for-units', narr: 'units-options' });
    const k = DIGITS.indexOf(FIRST), used = C.vanish(C.token(tens.pts[k].x, tens.pts[k].y, FIRST, { r: tr }).svg, m, { d: 0.95, dy: 30 });
    const column = (i, o) => {
      const p = place(F, X[i], low + (P ? 44 : 34), o.name, { size, restricted: o.restricted, ids: `place${i}`, m });
      const base = p.pt.y + size / 2 + (P ? 110 : 112);
      const count = C.label(X[i], base, String(o.count), { size: num, num: true, tone: C.TONE.option })
        + C.label(X[i], base + (P ? 36 : 38), o.order, { size: F.small });
      return named(`slot-${i}`, o.tray + p.svg + C.pop(count, m, { d: o.d + 0.6 }) + land(p.pt, o.from, o.v, r, tr, m, o.d));
    };
    return column(0, { name: 'Tens', tray: tens.svg + used, v: NEXT, from: tens.pts[DIGITS.indexOf(NEXT)], count: TENS.length, order: 'next', d: 1.25 })
      + column(1, { name: 'Units', restricted: true, tray: units.svg, v: FIRST, from: units.pts[ODD.indexOf(FIRST)], count: ODD.length, order: 'first', d: 0.3 });
  }

  _six(F, m) {
    const P = F.phone, r = P ? 19.2 : 22, lag = 0.18, rest = 0.2;
    const xs = P ? [62, 174, 286] : [196, 325, 454];
    let cards = '';
    const rows = ODD.map((u, i) => {
      const y = P ? 108 + i * 138 : 76 + i * 118, ends = LIST.filter((c) => c[1] === u);
      const name = P ? C.label(F.cx, y - 42, `ends in ${u}`, { size: F.label }) : C.label(66, y + 8, `ends in ${u}`, { size: F.label });
      ends.forEach((c, j) => { cards += C.pop(C.card(xs[j], y, [c[0], { v: c[1], tone: C.TONE.group }], { r }).svg, m, { d: 0.15 + LIST.indexOf(c) * lag + i * rest }); });
      return name;
    }).join('');
    // One line of working: each number keeps the name of its place, and the total comes only after "=".
    const base = P ? 408 : 330, size = P ? 46 : 52, [a, b, e] = P ? [54, 154, 222] : [104, 236, 326];
    const part = (x, n, name) => C.label(x, base, String(n), { size, num: true, tone: C.TONE.option }) + C.label(x, base + 34, name, { size: F.small });
    const line = part(a, ODD.length, 'Units') + part(b, TENS.length, 'Tens') + C.label((a + b) / 2, base - 4, TIMES, { size: size * 0.75 })
      + C.label(e, base - 2, '=', { size: size * 0.8 });
    const big = P ? 84 : 92, h = C.hero(P ? 294 : 418, base - big * 0.84, ODD.length * TENS.length, { f: F, size: big });
    const d = 0.15 + LIST.length * lag + (ODD.length - 1) * rest + 0.15;
    return named('list', rows + cards) + C.appear(line, m, { d }) + C.pop(h.svg, m, { d: d + 0.35 });
  }

  testState() { return { step: this.stepIndex, listed: this.stepIndex === SIX ? LIST.map((c) => c.join('')).join(',') : '' }; }
}
