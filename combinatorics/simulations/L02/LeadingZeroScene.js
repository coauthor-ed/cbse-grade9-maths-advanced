/**
 * LeadingZeroScene - blk-l02-s06: 3-digit numbers that end in 5, repeats allowed.
 *   0 0 tries the hundreds place, falls out to the left and stays there crossed: 9 options; 045 is only 45
 *   1 0 may stand in the tens place (10), the units place holds 5 only (1): hero 90
 * Focus ids: pool-0, slot-0, slot-1, slot-2, answer. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const DIGITS = Array.from({ length: 10 }, (_, i) => i), BARRED = 0, LAST = 5, SAMPLE = `4${LAST}`;
const COUNTS = [DIGITS.filter((v) => v !== BARRED).length, DIGITS.length, 1], TOTAL = C.times(COUNTS);
const NAMES = ['Hundreds', 'Tens', 'Units'];
const MAP = [0, 1].map((idx) => [{ idx, dwellMs: null }]);
const TIMES = String.fromCharCode(0xd7), TO = String.fromCharCode(0x2192);
const NO = 'var(--sim-series-6)';
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

/** One red stroke through a digit that is not allowed. */
function strike(p, half, m, d = 0) {
  return C.drawn(`M${p.x - half} ${p.y + half}L${p.x + half} ${p.y - half}`, NO, 5, m, { d, dur: 0.3 });
}

export class LeadingZeroScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static ARIA_LABEL = 'The digits 0 to 9 over the places hundreds, tens and units, with 5 fixed in units. Zero falls out of the hundreds place but is allowed in tens. The numbers of options then multiply. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), P = F.phone, lead = this.stepIndex === 0, active = lead ? 0 : 1;
    const size = P ? 84 : 100, r = size * 0.37, num = P ? 50 : 56, pr = P ? 25 : 19.5;
    const xs = [-1, 0, 1].map((k) => F.cx + k * (P ? 118 : 152));
    const pool = C.options(F.cx, P ? 24 : 8, DIGITS.map((v) => ({ v, out: lead && v === BARRED })), { f: F, r: pr, cols: P ? 5 : DIGITS.length });
    const low = pool.box.y + pool.box.h, top = low + (P ? 40 : 34);
    const base = top + size + (P ? 104 : 106);
    // The row is the options of the place it points at.
    const ax = xs[active], arrow = C.drawn(`M${ax} ${low + 5}V${top - 11}M${ax - 8} ${top - 19}L${ax} ${top - 11}L${ax + 8} ${top - 19}`, 'var(--sim-series-1)', 3.5, m, { d: 0, dur: 0.3 });
    const from = pool.pts[BARRED], zero = (x, y, tone, at = r) => C.token(x, y, BARRED, { r: at, tone }).svg;
    const count = (i) => C.label(xs[i], base, String(COUNTS[i]), { size: num, num: true, tone: C.TONE.option });
    let moving = '', out;
    const places = NAMES.map((name, i) => {
      const s = C.slots(xs[i], top, [{ restricted: lead && i === 0 }], { f: F, size, ids: `place${i}`, m });
      const p = s.pts[0];
      let svg = s.svg + C.tag(p.x, top + size + (P ? 25 : 28), name, { size: F.small, tone: C.TONE.group }).svg;
      if (i === 0) {
        const ghost = C.token(p.x, p.y, BARRED, { r, ghost: 'named' }).svg;
        svg += lead ? C.appear(ghost, m, { d: 0.75, dur: 0.2 }) + strike(p, r * 0.8, m, 0.8) : ghost + strike(p, r * 0.8, null);
        if (lead) {
          // 10 until the 0 has fallen out, then 9.
          const was = C.vanish(C.label(p.x, base, String(DIGITS.length), { size: num, num: true, tone: C.TONE.option }), m, { d: 1.25, dur: 0.3, dy: 22 });
          svg += was + C.appear(count(i), m, { d: 1.4, dur: 0.3 });
          // It lands, then leaves sideways to the left, above the tag, and only then fades.
          const off = { x: p.x - Math.min(size * 0.6, p.x - r + 14), y: p.y + size * 0.12 };
          const fall = C.fly(zero(off.x, off.y, C.TONE.option), p, off, m, { d: 0.95, dur: 0.45, arc: 0 });
          moving += C.vanish(C.appear(C.fly(fall, from, p, m, { d: 0.15 }), m, { d: 0.15, dur: 0.12 }), m, { d: 1.15, dur: 0.3 });
        } else {
          svg += count(i);
        }
      }
      if (i === 1 && !lead) {
        svg += C.pop(count(i), m, { d: 0.85 });
        const was = C.vanish(zero(p.x, p.y, C.TONE.option), m, { d: 0.55, dur: 0.25 });
        moving += C.appear(C.fly(zero(p.x, p.y, C.TONE.filled) + was, from, p, m, { d: 0.15 }), m, { d: 0.15, dur: 0.12 });
      }
      if (i === 2) {
        svg += C.token(p.x, p.y, LAST, { r: r * 1.1, tone: C.TONE.filled }).svg;
        if (!lead) svg += C.pop(count(i), m, { d: 1.15 });
      }
      return named(`slot-${i}`, svg);
    }).join('');
    if (lead) out = named('pool-0', strike(from, pr * 0.75, m, 0.8)) + this._short(F, m, F.cx, base + (P ? 60 : 56));
    else out = this._product(F, m, xs, base, num);
    return { svg: pool.svg + arrow + places + out + moving };
  }

  _short(F, m, x, y) {
    const size = F.phone ? 36 : 42, o = { size, num: true };
    const line = C.label(x - size * 1.7, y, '0', { ...o, tone: C.TONE.red }) + C.label(x - size * 0.82, y, SAMPLE, o)
      + C.label(x + size * 0.45, y - 3, TO, { size: size * 0.8 }) + C.label(x + size * 1.65, y, SAMPLE, o)
      + strike({ x: x - size * 1.7, y: y - size * 0.33 }, size * 0.36, null);
    return C.appear(line + C.label(x, y + (F.phone ? 32 : 34), 'only two digits', { size: F.small }), m, { d: 1.75 });
  }

  _product(F, m, xs, base, num) {
    const signs = [0, 1].map((i) => C.label((xs[i] + xs[i + 1]) / 2, base - 5, TIMES, { size: num * 0.7 })).join('');
    const P = F.phone, big = P ? 78 : 76, y = base + 20;
    const h = C.hero(F.cx + 22, y, TOTAL, { f: F, size: big });
    const eq = C.label(h.box.x - 18, y + big * 0.78, '=', { size: big * 0.6 });
    return C.appear(signs + eq, m, { d: 1.4 }) + C.pop(h.svg, m, { d: 1.7 });
  }

  testState() { return { step: this.stepIndex, total: this.stepIndex === 1 ? TOTAL : null }; }
}
