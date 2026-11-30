/**
 * ChooseOrLeaveScene - blk-l06-s04: choosing r to take is choosing n - r to leave.
 *   0 the team ring inside the class ring: 4 in, 1 left out (tap a member to leave that one out)
 *   1 five mirrored cases, then the two ends: take none, take all
 *   2 take and leave change places and the count stays
 * Focus ids: group, left, cases, ends, swap, answer. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const ALL = ['A', 'B', 'C', 'D', 'E'], N = ALL.length, R = 4;
const LEFT_OUT = 'E', LEFT_BEFORE = 'D';
const MAP = [0, 1, 2].map((idx) => [{ idx, dwellMs: null }]);
// takeLeave lifts what changes sides and has no option for it. On beat 2 all share one row, so the lift is set to 0
// and they stay inside the class ring.
const FLAT_CSS = 'svg .col-flat .cc-fly { --my: 0px !important; }';
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;
const without = (v) => ALL.filter((x) => x !== v);

export class ChooseOrLeaveScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Five lettered members in a class ring with a team ring inside it, the choices of who is taken and who is left, and take and leave changing places. Tap a member to leave that one out.';

  css() { return C.COUNT_CAST_CSS + FLAT_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  enter() { this.leftOut = LEFT_OUT; this.leftWas = LEFT_BEFORE; this.hits = null; }

  pointerDown(p) {
    if (this.stepIndex === 0 && this.hits) {
      const i = C.hitAt(this.hits, p, C.frame(this.sv).tap);
      if (i >= 0 && ALL[i] !== this.leftOut) {
        this.leftWas = this.leftOut;
        this.leftOut = ALL[i];
      }
    }
    C.replay(this);
    return false;
  }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    return { svg: [this._rings, this._cases, this._swap][this.stepIndex].call(this, F, m) };
  }

  _rings(F, m) {
    const P = F.phone, out = this.leftOut ?? LEFT_OUT, r = P ? 40 : 48;
    const t = C.takeLeave(F.cx, P ? 82 : 22, ALL, { f: F, r, take: without(out), from: without(this.leftWas ?? LEFT_BEFORE), m, narr: null });
    this.hits = ALL.map((v) => ({ x: t.at[v].x - r, y: t.at[v].y - r, w: 2 * r, h: 2 * r }));
    const y = t.box.y + t.box.h + (P ? 56 : 52), size = P ? 32 : 34;
    const chip = (side, text, tone, id) => named(id, C.appear(C.tag(side.x + side.w / 2, y, text, { size, tone }).svg, m, { d: 0.9 }));
    return t.svg + chip(t.team, String(R), C.TONE.group, 'group') + chip(t.rest, String(N - R), C.TONE.option, 'left');
  }

  _cases(F, m) {
    const P = F.phone, size = P ? 28 : 32, r = P ? 17 : 22;
    const xTake = P ? 78 : 80, xLeave = P ? 208 : 212, xEnds = 428;
    const base = P ? 70 : 64, y0 = P ? 124 : 128, dy = P ? 51 : 62;
    const xEq = P ? 262 : 276, big = P ? 64 : 72;
    const five = C.hero(P ? 308 : 326, base - big * 0.84, C.nCr(N, R), { f: F, size: big, narr: null });
    const head = C.formula(xTake, base, `C(${N},${R})`, { size, anchor: 'middle' }).svg
      + C.label((xTake + xLeave) / 2, base, '=', { size, tone: 'muted' })
      + C.formula(xLeave, base, `C(${N},${N - R})`, { size, anchor: 'middle' }).svg
      + C.appear(C.label(xEq, base, '=', { size }) + five.svg, m, { d: 1.3 });
    const rows = ALL.slice().reverse().map((v, i) => {
      const y = y0 + i * dy, d = 0.15 + i * 0.16;
      const k = C.card(xTake, y, without(v), { r: P ? 17 : 22, plain: true, tone: C.TONE.group });
      const x1 = k.box.x + k.box.w + 4, x2 = xLeave - r - 4;
      const link = C.drawn(`M${x1 + 8} ${y - 6}L${x1} ${y}L${x1 + 8} ${y + 6}M${x1} ${y}H${x2}M${x2 - 8} ${y - 6}L${x2} ${y}L${x2 - 8} ${y + 6}`, 'var(--sim-label-muted, var(--sim-label))', 2, m, { d: d + 0.3 });
      return C.appear(k.svg, m, { d }) + link
        + C.appear(C.fly(C.token(xLeave, y, v, { r, tone: C.TONE.option }).svg, { x: xTake, y }, { x: xLeave, y }, m, { d: d + 0.15, dur: 0.5, arc: 0 }), m, { d: d + 0.15, dur: 0.2 });
    }).join('');
    const end = (x, y, taken, name, k, d) => {
      const rule = C.rule(x, y, { name, math: `C(n,${k}) = ${C.nCr(N, taken)}` }, { f: F, size: P ? 25 : 29, w: P ? 164 : 186, narr: null });
      return C.appear(rule.svg, m, { d });
    };
    const ends = P
      ? end(F.cx - 86, 378, 0, 'take none', 0, 1.5) + end(F.cx + 86, 378, N, 'take all', 'n', 1.7)
      : end(xEnds, 140, 0, 'take none', 0, 1.5) + end(xEnds, 270, N, 'take all', 'n', 1.7);
    return named('cases', head + rows) + named('ends', ends);
  }

  _swap(F, m) {
    const P = F.phone, taken = [LEFT_OUT];
    const t = C.takeLeave(F.cx, P ? 38 : 4, ALL, { f: F, r: P ? 23 : 31, take: taken, from: without(LEFT_OUT), titles: ['take', 'leave'], m });
    const y = t.box.y + t.box.h, total = C.nCr(N, taken.length), size = P ? 31 : 36;
    const base = y + (P ? 74 : 78);
    const eq = C.formula(P ? F.cx : F.W * 0.36, base, `C(${N},${R}) = C(${N},${N - R})${P ? '' : ' ='}`, { size, anchor: 'middle' });
    const hero = C.hero(P ? F.cx : F.W * 0.74, P ? base + 28 : y + 16, total, { f: F, size: P ? 72 : 80, label: 'count unchanged' });
    const law = C.rule(F.cx, hero.box.y + hero.box.h + (P ? 42 : 16), { math: 'C(n,r) = C(n,n-r)' }, { f: F, size: P ? 30 : 34, w: P ? 300 : 330, narr: 'answer' });
    return `<g class="col-flat">${t.svg}</g>` + named('answer', eq.svg) + hero.svg + C.appear(law.svg, m, { d: 1.1 });
  }

  testState() { return { step: this.stepIndex, leftOut: this.leftOut }; }
}
