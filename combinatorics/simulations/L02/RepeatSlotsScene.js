/**
 * RepeatSlotsScene - blk-l02-s02: counting a 4-digit code when a digit may come again.
 *   0 digits fly into four slots and each leaves a copy: 10 options under every slot (tap a digit to send another)
 *   1 the four tens fly into the count, which shows once, after "="
 *   2 the four tens gather into one power, then n to the r: n in the options' tone, r in the slots' tone
 * Focus ids: pool, counts, answer, rule. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const DIGITS = Array.from({ length: 10 }, (_, i) => i);
const CODE = [7, 2, 7, 4];
const N = DIGITS.length, R = CODE.length;
const MAP = [0, 1, 2].map((idx) => [{ idx, dwellMs: null }]);
const MUL = String.fromCharCode(0xd7);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

export class RepeatSlotsScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Digits 0 to 9 above four slots. A digit that flies into a slot leaves a copy, so every slot has ten options, and the four tens multiply. Tap a digit to send another copy, or tap elsewhere to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  enter() {
    this._code = CODE.slice();
    this._next = 0;
    this._flight = null;
    this._pool = null;
  }

  pointerDown(p) {
    if (!this._code) this.enter();
    const i = this.stepIndex === 0 && this._pool ? C.hitAt(this._pool.boxes, p, this._pool.tap) : -1;
    if (i >= 0) {
      this._flight = { at: this._next, was: this._code[this._next], v: DIGITS[i] };
      this._code[this._next] = DIGITS[i];
      this._next = (this._next + 1) % R;
    } else {
      this._code = CODE.slice();
      this._next = 0;
      this._flight = null;
    }
    C.replay(this);
    return false;
  }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    if (!this._code) this.enter();
    return { svg: [this._fill, this._count, this._power][this.stepIndex].call(this, F, m) };
  }

  /** The four tens, in the options' tone, each under its slot. */
  _tens(row, base, size, o = {}) {
    return row.pts.map((p, i) => {
      const ten = C.label(p.x, base, C.fmtIN(N), { size, num: true, tone: C.TONE.option });
      const times = o.times && i ? C.label((p.x + row.pts[i - 1].x) / 2, base - 2, MUL, { size: size * 0.8, tone: 'muted' }) : '';
      return times + (o.when ? C.pop(ten, o.m, { d: o.when(i) }) : ten);
    }).join('');
  }

  _fill(F, m) {
    const P = F.phone, ev = this._flight, code = this._code, lag = 0.36;
    const used = new Set(code);
    const pool = C.options(F.cx, P ? 64 : 40, DIGITS.map((v) => ({ v, out: used.has(v) ? 'copy' : false })), {
      f: F, cols: P ? 5 : N, r: P ? F.r : 20, tap: P, narr: 'pool', m: ev ? null : m, at: 0.3,
    });
    this._pool = { boxes: pool.boxes, tap: P ? F.tap : 48 };
    const size = P ? 76 : 100, top = P ? 258 : 168, cx = F.cx;
    const row = C.slots(cx, top, code.map((v) => ({ v })), { f: F, size, gap: P ? 12 : 22 });
    // A digit shows in the air only from the moment it leaves, so a waiting one never hides the digits beside it.
    let wells = '', landed = '', flying = '';
    code.forEach((v, i) => {
      const p = row.pts[i], moves = m && (!ev || i === ev.at), d = ev ? 0 : 0.2 + i * lag, at = { f: F, size };
      const full = C.slots(p.x, top, [{ v, narr: `slot-${i}` }], at).svg;
      if (!moves) { landed += full; return; }
      wells += C.slots(p.x, top, [{ narr: `slot-${i}` }], at).svg;
      landed += C.appear(full, m, { d: d + 0.5, dur: 0.18 });
      const copy = C.vanish(C.token(p.x, p.y, v, { r: size * 0.32 }).svg, m, { d: d + 0.55, dur: 0.18 });
      flying += C.appear(C.fly(copy, pool.at(v), p, m, { d, dur: 0.6 }), m, { d, dur: 0.1 });
    });
    const old = ev && m ? C.vanish(C.token(row.pts[ev.at].x, row.pts[ev.at].y, ev.was, { r: size * 0.37, tone: C.TONE.filled }).svg, m, { d: 0, dur: 0.3 }) : '';
    const base = top + size + (P ? 54 : 58);
    const counts = this._tens(row, base, P ? 40 : 46, { m, when: ev ? null : (i) => 0.2 + i * lag + 0.55 })
      + C.label(cx, base + (P ? 40 : 38), 'options', { size: F.label, tone: C.TONE.option });
    return pool.svg + named('counts', counts) + wells + old + landed + flying;
  }

  _count(F, m) {
    const P = F.phone, size = P ? 76 : 96, top = P ? 66 : 44;
    const row = C.slots(F.cx, top, CODE.map((v) => ({ v })), { f: F, size, gap: P ? 12 : 26 });
    const base = top + size + (P ? 52 : 56), ts = P ? 36 : 42, total = N ** R, o = { f: F, size: P ? 68 : 82, label: 'codes' };
    const heroW = C.hero(0, 0, total, o).box.w, eq = P ? 40 : 46, pow = P ? 46 : 46;
    const power = C.formula(0, 0, `= ${N}^${R}`, { size: pow });
    const all = eq + heroW + (P ? 0 : 22 + power.w), x0 = F.cx - all / 2, y = base + (P ? 50 : 52), bl = y + o.size * 0.84;
    const at = { x: x0 + eq + heroW / 2, y: bl - o.size * 0.35 };
    const total1 = C.label(x0 + 12, bl, '=', { size: P ? 40 : 46, tone: 'muted' }) + C.hero(at.x, y, total, o).svg;
    const written = P
      ? C.formula(F.cx, bl + 100, `= ${N}^${R}`, { size: pow }).svg
      : C.formula(x0 + eq + heroW + 22, bl, `= ${N}^${R}`, { size: pow, anchor: 'start' }).svg;
    // No running number: the tens go down into the count, and it appears whole.
    const down = row.pts.map((p, i) => {
      const d = 0.2 + i * 0.2, ten = C.label(at.x, at.y + 12, C.fmtIN(N), { size: ts, num: true, tone: C.TONE.option });
      return m ? C.fly(C.vanish(ten, m, { d: d + 0.4, dur: 0.22 }), { x: p.x, y: base }, { x: at.x, y: at.y + 12 }, m, { d, dur: 0.6, arc: -22 }) : '';
    }).join('');
    return row.svg + named('counts', this._tens(row, base, ts, { times: true })) + down
      + named('answer', C.appear(total1, m, { d: 1.3 }) + C.appear(written, m, { d: 1.75 }));
  }

  _power(F, m) {
    const P = F.phone, slot = C.TONE.filled, opt = C.TONE.option, size = P ? 60 : 68, top = P ? 74 : 60;
    const row = C.slots(F.cx, top, CODE.map((v) => ({ v })), { f: F, size, gap: P ? 18 : 26 });
    const x1 = row.box.x, x2 = x1 + row.box.w, over = { x: F.cx, y: top - 24 };
    const brace = C.drawn(`M${x1} ${top - 6}V${top - 15}H${x2}V${top - 6}`, 'var(--sim-series-2)', 2.5, null)
      + C.label(over.x, over.y, `${R} slots`, { size: F.text, tone: slot });
    const base = top + size + (P ? 42 : 44), ts = P ? 32 : 36;

    // A base and a raised index, each in the tone of what it counts.
    const raised = (cx, y, a, b, s) => {
      const A = C.formula(0, 0, a, { size: s, tone: opt }), B = C.formula(0, 0, b, { size: s * 0.62, tone: slot });
      const x = cx - (A.w + 3 + B.w) / 2;
      const low = C.formula(x, y, a, { size: s, tone: opt, anchor: 'start' }), high = C.formula(x + A.w + 3, y - s * 0.46, b, { size: s * 0.62, tone: slot, anchor: 'start' });
      return { low, high, right: x + A.w + 3 + B.w };
    };
    const ps = P ? 58 : 72, px = P ? 100 : 124, py = P ? 258 : 288;
    const ten = raised(px, py, `${N}`, `${R}`, ps);
    const gather = m ? row.pts.map((p, i) => {
      const d = 0.15 + i * 0.12, to = ten.low.pt;
      return C.fly(C.vanish(C.label(to.x, to.y + 12, C.fmtIN(N), { size: ts, num: true, tone: opt }), m, { d: d + 0.4, dur: 0.2 }), { x: p.x, y: base }, { x: to.x, y: to.y + 12 }, m, { d, dur: 0.6, arc: -44 });
    }).join('') : '';
    const value = P
      ? C.label(ten.right + 14, py, `= ${C.fmtIN(N ** R)}`, { size: 28, anchor: 'start', num: true })
      : C.label(px, py + 60, `= ${C.fmtIN(N ** R)}`, { size: 28, num: true });
    const power = gather + C.pop(ten.low.svg, m, { d: 0.75 }) + C.pop(ten.high.svg, m, { d: 0.95 }) + C.appear(value, m, { d: 1.1 });

    const gx = P ? F.cx : 368, gy = P ? 414 : 318, g = raised(gx, gy, 'n', 'r', P ? 112 : 120);
    const arrow = P ? `M${F.cx} 286V318M${F.cx - 10} 308L${F.cx} 318L${F.cx + 10} 308` : 'M226 270H268M258 260L268 270L258 280';
    const fs = P ? 20 : 22, ty = gy + (P ? 54 : 64);
    const tags = C.tag(gx - (P ? 70 : 72), ty, 'n options', { size: fs, tone: opt }).svg
      + C.tag(gx + (P ? 74 : 76), ty, 'r slots', { size: fs, tone: slot }).svg;
    const rule = C.pop(g.low.svg, m, { d: 1.5 }) + C.pop(g.high.svg, m, { d: 1.65 }) + C.appear(tags, m, { d: 1.85 });
    return brace + row.svg + named('counts', this._tens(row, base, ts, { times: true })) + power
      + C.drawn(arrow, 'var(--sim-label-muted)', 3, m, { d: 1.25, dur: 0.3 }) + named('rule', rule);
  }

  testState() { return { step: this.stepIndex, code: (this._code ?? CODE).join(''), options: N }; }
}
