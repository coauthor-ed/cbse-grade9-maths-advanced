/**
 * DetourPaperScene - blk-l06-d3: the learner picks six, then one more, and counts the picks.
 *   0 two rows in that count, built in two pick orders: six, then a different one added to each
 *   1 the ask: both rows lit with a question mark, still in pick order. No sign, no verdict.
 *   2 both rows re-sort and land as the same row, column under column: one paper. Each added question keeps its tone.
 * The retry comes after this, so the scene draws no answer, no case and no case count, and no tone stands for A or for B.
 * Focus ids: row-0, row-1, group. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const PART_A = 7, PART_B = 5, EACH = 3;
// The learner's supposed count: pick from each part, then any one of the rest.
const SUPPOSED = C.times([C.nCr(PART_A, EACH), C.nCr(PART_B, EACH), PART_A + PART_B - 2 * EACH]);
const ROWS = [
  { six: ['A1', 'A2', 'A3', 'B1', 'B2', 'B3'], added: 'A4' },
  { six: ['A2', 'A3', 'A4', 'B1', 'B2', 'B3'], added: 'A1' },
];
const SORTED = [...ROWS[0].six, ROWS[0].added].sort();
const MAP = [0, 1, 2].map((idx) => [{ idx, dwellMs: null }]);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

export class DetourPaperScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: [MAP[0], MAP[2]], 3: MAP };
  static ARIA_LABEL = 'Two rows of exam questions from your count, each built by picking six questions and then adding one more. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), L = this._places(F);
    return { svg: this.stepIndex === 2 ? this._sorted(F, m, L) : this._picked(F, m, L, this.stepIndex === 1) };
  }

  // Where every question stands in pick order: the six, then the added one after a plus.
  _places(F) {
    const P = F.phone, r = P ? 21 : 27, step = 2 * r + (P ? 6 : 7);
    const x0 = P ? F.cx - 2.5 * step : 12 + r + 8, ys = P ? [172, 350] : [174, 310];
    return {
      r,
      rows: ys.map((y) => ({
        six: Array.from({ length: 6 }, (_, i) => ({ x: x0 + i * step, y })),
        added: P ? { x: F.cx, y: y + 70 } : { x: 478, y },
      })),
    };
  }

  _picked(F, m, L, ask) {
    const P = F.phone, hero = C.hero(F.cx, P ? 10 : 6, SUPPOSED, { f: F, size: P ? 56 : 62, label: 'your count', dim: ask, narr: 'count' });
    const rows = ROWS.map((row, i) => {
      const p = L.rows[i], a = p.added, d = 0.15 + i * 0.75;
      const six = C.row((p.six[0].x + p.six[5].x) / 2, p.six[0].y - L.r, row.six.map((v) => ({ v, tone: C.TONE.filled })), {
        f: F, r: L.r, gap: p.six[1].x - p.six[0].x - 2 * L.r,
      }).svg;
      // On the ask the whole row is lit, the added one inside it: nothing in a row is singled out.
      const lane = ask
        ? C.ring(C.boxOf([...p.six, a], L.r), { pad: 7, tone: C.TONE.option }).svg
        : C.ring(C.boxOf(p.six, L.r), { pad: 7, dashed: true, tone: C.TONE.filled }).svg;
      const token = C.token(a.x, a.y, row.added, { r: L.r, tone: C.TONE.option }).svg;
      const plus = C.label(P ? a.x - 48 : a.x - 49, a.y + 12, '+', { size: 34, weight: 800 });
      const tag = ask ? '' : C.label(P ? a.x + 76 : a.x, P ? a.y + 7 : a.y + L.r + 28, '1 more', { size: F.label });
      if (ask) return named(`row-${i}`, C.pop(lane + six + plus + token, m, { d: 0.1 + i * 0.15 }));
      const come = { x: a.x, y: a.y + (i ? 60 : -60) };
      return named(`row-${i}`, C.appear(lane + six, m, { d }) + C.appear(plus + tag, m, { d: d + 0.35 })
        + C.appear(C.fly(token, come, a, m, { d: d + 0.4, dur: 0.55, arc: 0 }), m, { d: d + 0.4, dur: 0.2 }));
    }).join('');
    const mid = { x: F.cx, y: P ? 316 : 264 };
    const mark = ask ? C.pop(C.label(mid.x, mid.y, '?', { size: P ? 48 : 64, weight: 800, col: 'var(--sim-accent)' }), m, { d: 0.5 }) : '';
    return hero.svg + rows + mark;
  }

  _sorted(F, m, L) {
    const P = F.phone, r = P ? 20 : 29, gap = P ? 7 : 10, cy = P ? [160, 326] : [140, 282], pad = P ? 11 : 20;
    const rows = ROWS.map((row, i) => {
      const was = [...L.rows[i].six, L.rows[i].added], order = [...row.six, row.added];
      // The one added last stays blue: the same paper, built with a different last pick.
      return C.row(F.cx, cy[i] - r, SORTED.map((v) => ({ v, tone: v === row.added ? C.TONE.option : C.TONE.filled })), {
        f: F, r, gap, fromPts: SORTED.map((v) => was[order.indexOf(v)]), m, d: 0.15 + i * 0.2,
      });
    });
    const landed = 1.15;
    const links = rows[0].pts.map((a, k) => {
      const b = rows[1].pts[k], x = a.x, y0 = a.y + r + 10, y1 = b.y - r - 8;
      return C.drawn(`M${x} ${y0}V${y1}`, 'var(--sim-series-3)', 4, m, { d: landed + k * 0.05 });
    }).join('');
    const top = cy[0] - r - 12, box = { x: rows[0].box.x, y: top, w: rows[0].box.w, h: cy[1] + r - top };
    const ring = C.ring(box, { pad, label: 'one paper', size: F.text, m, d: landed + 0.3 });
    const again = C.appear(C.label(F.cx, ring.box.y + ring.box.h + (P ? 44 : 48), 'counted again', { size: P ? 28 : 30, weight: 700 }), m, { d: landed + 0.7 });
    return named('group', ring.svg + links + rows.map((row, i) => named(`row-${i}`, row.svg)).join('')) + again;
  }

  testState() { return { step: this.stepIndex, rows: ROWS.length, sorted: this.stepIndex === 2 }; }
}
