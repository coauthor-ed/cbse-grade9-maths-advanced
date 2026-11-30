/**
 * NoRepeatSlotsScene - blk-l02-s04: a code of four digits with no repeat.
 *   0 four digits leave the row and leave gaps; as each lands, the counts still open drop by one: 10, 9, 8, 7
 *   1 the four counts multiply, hero 5,040; its bar falls from the 10,000 of the last slide to its true length
 * Focus ids: pool, counts, answer, bar-1. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const DIGITS = Array.from({ length: 10 }, (_, i) => i), CODE = [7, 2, 5, 4];
const N = DIGITS.length, R = CODE.length;
const COUNTS = C.fallingFrom(N, R), TOTAL = C.times(COUNTS), FREE = C.times(C.fallingFrom(N, R, true));
const MAP = [0, 1].map((idx) => [{ idx, dwellMs: null }]);
const TIMES = String.fromCharCode(0xd7), MINUS = String.fromCharCode(0x2212);
const START = 0.15, GAP = 0.4, FLY = 0.6;
const landsAt = (i) => START + i * GAP + FLY;
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

/** A digit from the row turns from an option into a filled place as it lands. */
function land(to, from, v, r, fromR, m, d) {
  // Until its turn the digit waits in the row at the row's own size.
  const wait = C.vanish(C.token(from.x, from.y, v, { r: fromR }).svg, m, { d, dur: 0.12 });
  const tile = C.token(to.x, to.y, v, { r, tone: C.TONE.filled }).svg;
  const was = C.vanish(C.token(to.x, to.y, v, { r, tone: C.TONE.option }).svg, m, { d: d + FLY - 0.2, dur: 0.25 });
  return wait + C.appear(C.fly(tile + was, from, to, m, { d, dur: FLY }), m, { d, dur: 0.12 });
}

export class NoRepeatSlotsScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static ARIA_LABEL = 'The digits 0 to 9 and four empty places. A digit that is used leaves a gap, so the numbers of options fall 10, 9, 8, 7. Then the product is compared with 10,000 by two bars. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    return { svg: this.stepIndex === 0 ? this._leave(F, m) : this._half(F, m) };
  }

  _leave(F, m) {
    const P = F.phone, size = P ? 74 : 96, num = P ? 46 : 52;
    const pool = C.options(F.cx, P ? 40 : 44, DIGITS.map((v) => ({ v, out: CODE.includes(v) })), { f: F, r: P ? 26 : 19.5, cols: P ? 5 : N, narr: 'pool' });
    const s = C.slots(F.cx, pool.box.y + pool.box.h + (P ? 54 : 48), CODE.map(() => ({})), { f: F, size, gap: P ? 15 : 34, ids: 'place' });
    const base = s.boxes[0].y + size + (P ? 62 : 64);
    const put = (x, v, y = base) => C.label(x, y, String(v), { size: num, num: true, tone: C.TONE.option });
    // Every count starts at the full row and loses one each time a digit to its left lands.
    const counts = s.pts.map((p, i) => {
      let svg = C.appear(put(p.x, COUNTS[i]), i ? m : null, { d: i ? landsAt(i - 1) + 0.14 : 0, dur: 0.16 });
      for (let k = 0; k < i; k++) {
        const gone = C.vanish(put(p.x, COUNTS[k]), m, { d: landsAt(k), dur: 0.16, dy: 22 });
        svg += k ? C.appear(gone, m, { d: landsAt(k - 1) + 0.14, dur: 0.16 }) : gone;
      }
      return svg;
    }).join('');
    const y = base + 13;
    const steps = s.pts.slice(1).map((p, i) => {
      const a = s.pts[i].x + 16, b = p.x - 16, x = (a + b) / 2, col = 'var(--sim-series-1)';
      const d = `M${a} ${y}Q${x} ${y + 34} ${b} ${y}`, head = `M${b - 13} ${y + 1}L${b} ${y}L${b - 2} ${y + 13}`;
      const by = C.label(x, y + 48, `${MINUS}1`, { size: P ? 22 : 26, num: true, tone: C.TONE.option });
      return C.drawn(d, col, 3.5, m, { d: landsAt(i), dur: 0.3 }) + C.drawn(head, col, 3.5, m, { d: landsAt(i) + 0.27, dur: 0.12 }) + C.appear(by, m, { d: landsAt(i) + 0.15, dur: 0.25 });
    }).join('');
    const tiles = CODE.map((v, i) => land(s.pts[i], pool.pts[v], v, size * 0.37, pool.r, m, START + i * GAP)).join('');
    return pool.svg + s.svg + named('counts', counts + steps) + tiles;
  }

  _half(F, m) {
    const P = F.phone, size = P ? 60 : 66, num = P ? 34 : 38;
    const s = C.slots(F.cx, P ? 26 : 8, CODE.map(() => ({})), { f: F, size, gap: P ? 24 : 38, ids: 'place' });
    const tiles = CODE.map((v, i) => C.token(s.pts[i].x, s.pts[i].y, v, { r: size * 0.37, tone: C.TONE.filled }).svg).join('');
    const base = s.boxes[0].y + size + (P ? 46 : 44);
    const line = s.pts.map((p, i) => {
      const count = C.label(p.x, base, String(COUNTS[i]), { size: num, num: true, tone: C.TONE.option });
      if (!i) return count;
      const x = C.label((p.x + s.pts[i - 1].x) / 2, base - 3, TIMES, { size: num * 0.72 });
      return C.pop(x, m, { d: i * 0.12 }) + count;
    }).join('');
    const big = P ? 60 : 64, heroY = base + (P ? 34 : 16);
    const h = C.hero(F.cx + 24, heroY, TOTAL, { f: F, size: big });
    const eq = C.label(h.box.x - 14, heroY + big * 0.8, '=', { size: P ? 34 : 40 });
    const top = h.box.y + h.box.h + (P ? 46 : 22);
    const b = C.bars(F.cx, top, [
      { label: 'repeats allowed', value: FREE, tone: C.TONE.option },
      { label: 'no repeats', value: TOTAL, from: FREE, text: C.fmtIN(TOTAL), tone: C.TONE.filled },
    ], { f: F, d: 0.2, m });
    // The bar's number comes as the bar lands, never beside a bar that is still full.
    const fallen = b.svg.replace(new RegExp(`<text[^>]*>${C.fmtIN(TOTAL)}</text>`), (text) => C.appear(text, m, { d: 1.05 }));
    // The middle of the 10,000 bar, so "about half" can be seen and not only read.
    const x = F.cx, low = b.box.y + b.box.h + (P ? 16 : 6);
    const mid = `<path d="M${x} ${top + 24}V${low}" style="fill:none;stroke:var(--sim-label);stroke-width:2.5;stroke-dasharray:6 5"/>`;
    const half = C.label(x, low + (P ? 24 : 21), 'half', { size: F.small });
    return s.svg + tiles + line + C.appear(eq, m, { d: 0.45 }) + C.pop(h.svg, m, { d: 0.6 }) + fallen + C.appear(mid + half, m, { d: 1.25 });
  }

  testState() { return { step: this.stepIndex, counts: COUNTS.join(','), total: this.stepIndex === 1 ? TOTAL : null }; }
}
