/**
 * ZeroFactorialScene - blk-l03-s05: 0! = 1 by stepping back down a stair of factorials.
 *   0 (s1) rows 4! = 24, 3! = 6, 2! = 2, 1! = 1 land one by one, each with its step "/ 4", "/ 3", "/ 2"
 *   1 (a1) the same, the 4! to 3! step lit
 *   2 (a2) an empty fifth row "0! = ?" with its step "/ ?": no divisor yet
 *   3 (a3) the same, nothing new (never the 1)
 *   4 (s2) the step "/ 1" lands and the fifth row fills: 0! = 1
 *   5 (s3) an empty row (a wide dashed tray), "1 way", beside the stair; the stair dims
 * Focus ids: strip-top, step-0..3, empty. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const TOP = 4, ROWS = [4, 3, 2, 1, 0];
const S1 = 0, A1 = 1, A2 = 2, A3 = 3, S2 = 4, S3 = 5;
const mapOf = (list) => list.map((idx) => [{ idx, dwellMs: null }]);
const MAP = mapOf([S1, A1, A2, A3, S2, S3]);
const DIV = String.fromCharCode(0xf7);
const LAST_GAP = 10;
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;
const dim = (svg) => `<g style="opacity:0.38">${svg}</g>`;

export class ZeroFactorialScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: mapOf([S1, S2, S3]), 6: MAP };
  static ARIA_LABEL = 'A stair of factorials: 4 factorial = 24, 3 factorial = 6, 2 factorial = 2, 1 factorial = 1, each found by dividing the row above by its first factor. One more step, dividing by 1, gives 0 factorial = 1. An empty row can be arranged in one way. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), b = this.stepIndex;
    const P = F.phone, side = b === S3;
    // Rows end at a column that steps right by dx (the stair); the arrows and steps sit right of it.
    const size = P ? 34 : 38, gapY = P ? (side ? 62 : 78) : 70;
    const baseX = P ? 190 : (side ? 180 : 250), dx = P ? 8 : 14;
    const y0 = P ? (side ? 58 : 98) : 82, colX = (i) => baseX + i * dx;
    // The fifth row sits a little lower, so its hero 1 stays clear of the 1! row.
    const rowY = (i) => y0 + i * gapY + (i === 4 ? LAST_GAP : 0);
    const bulge = colX(4) + (P ? 48 : 52), tagX = bulge + (P ? 44 : 48);
    const shown = b >= A2 ? 5 : 4;
    const filled = b >= S2;
    let rows = '', steps = '';
    for (let i = 0; i < shown; i++) {
      const n = ROWS[i], y = rowY(i), x = colX(i), last = i === 4;
      // s1 lands the rows one at a time; later beats arrive whole.
      const d = b === S1 ? 0.15 + i * 0.55 : 0;
      let row;
      if (!last) {
        row = C.label(x, y, `${n}! = ${C.fact(n)}`, { size, anchor: 'end' });
      } else if (!filled) {
        row = C.label(x, y, `${n}! = ?`, { size, anchor: 'end' });
      } else {
        const hs = P ? 52 : 56;
        const head = C.label(x - hs * 0.75, y, `${n}! =`, { size, anchor: 'end' });
        const h = C.hero(x - hs * 0.3, y - hs * 0.84, C.fact(n), { f: F, size: hs });
        row = head + C.pop(h.svg, m, { d: 0.75 });
      }
      if (i === 0) row = named('strip-top', row);
      if (b === S1 && i > 0) row = C.appear(row, m, { d: d + 0.35, dur: 0.3 });
      if (b === A2 && last) row = C.appear(row, m, { d: 0.15, dur: 0.4 });
      rows += row;
      if (i === 0) continue;
      // The step from row k to row i: its own arrow, clear of both rows' text, the divisor at its bulge.
      const k = i - 1, mid = (rowY(k) + y) / 2 - size * 0.35;
      // The last arrow ends 8 px short, clear of the hero 1.
      const xa = colX(k) + 14, ya = rowY(k) - size * 0.35 + 9, xb = colX(i) + (last ? 22 : 14), yb = y - size * 0.35 - 9;
      const path = `M${xa} ${ya}Q${bulge} ${mid} ${xb} ${yb}M${xb + 5} ${yb - 13}L${xb} ${yb}L${xb + 14} ${yb + 1}`;
      const tag = C.tag(tagX, mid, `${DIV} ${last && !filled ? '?' : ROWS[k]}`, { size: P ? 26 : 28, tone: C.TONE.group, lit: (b === A1 && k === 0) || (b === S2 && last) });
      const unknown = last && !filled;
      let s = C.drawn(path, 'var(--sim-label)', 3, null) + tag.svg;
      if (b === S1) s = C.appear(s, m, { d: d + 0.05, dur: 0.3 });
      else if ((b === A1 && k === 0) || (b === A3 && last)) s = C.pop(s, m, { d: 0.15 });
      else if (b === A2 && last) s = C.appear(s, m, { d: 0.3, dur: 0.4 });
      else if (b === S2 && last) s = C.pop(s, m, { d: 0.2 });
      steps += unknown ? s : named(`step-${k}`, s);
    }
    const stair = rows + steps;
    if (b !== S3) return { svg: stair };
    // s3: the empty row, a wide dashed tray (the option tone of the FourBooks tray) beside the stair, which dims.
    const tw = P ? 240 : 140, th = P ? 66 : 76, cx = P ? F.cx : 452, ty = P ? rowY(4) + 40 : 196 - th / 2;
    const tray = C.ring({ x: cx - tw / 2, y: ty, w: tw, h: th }, { pad: 0, round: 18, dashed: true, tone: C.TONE.option });
    const way = C.label(cx, ty + th + (P ? 42 : 38), '1 way', { size: P ? 30 : 34 });
    const empty = named('empty', C.appear(tray.svg + way, m, { d: 0.35, dur: 0.5 }));
    return { svg: dim(stair) + empty };
  }

  testState() { return { step: this.stepIndex, zero: this.stepIndex >= S2 ? C.fact(0) : null }; }
}
