/**
 * DiffFormulaScene - L04 blk-l04-s07 (2 beats). Put b, a, d of 3, 4, 9, 18, 31 into the formula, then check it.
 *   b0 the table of 3, 4, 9, 18, 31 (differences 1, 5, 9, 13; second differences 4, 4, 4) with the tags b = 3, a = 1, d = 4
 *      (those three ringed, every other cell dimmed); then t_n = 3 + 1 . (n - 1) + 4 . (n - 1)(n - 2)/2 in two lines and the
 *      hero = 2n^2 - 5n + 6.
 *   b1 the terms only, 3, 4, 9, 18, 31, ..., 94 (94 a dashed extra cell labelled t_8, 9 labelled t_3; both lit, rest dimmed);
 *      t_8 = 128 - 40 + 6 = 94 (hero) and t_3 = 18 - 15 + 6 = 9, each followed by a tick under its table cell.
 * Cast: DiffKit diffTable, ProgKit mathText + mark. Every beat paints from its own state. ProgKit colours only. ASCII only.
 */
import { DiffBase } from './DiffBase.js';
import { mathText, mathW, mark } from '../shared/ProgKit.js';
import { diffTable } from '../shared/DiffKit.js';

const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const ROWS = [[3, 4, 9, 18, 31], [1, 5, 9, 13], [4, 4, 4]];
const TERMS = [[3, 4, 9, 18, 31, '...', 94]];
const FRAC = '{(n - 1)(n - 2)}/{2}';
const DOT = '\u00b7';

export class DiffFormulaScene extends DiffBase {
  static PORTRAIT_HEIGHT = 340;
  static RUN = [2.4, 2.3];
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 2: MAIN };
  static ARIA_LABEL = 'For 3, 4, 9, 18, 31 the table gives b = 3, a = 1 and d = 4. Put in: t_n = 3 + 1 times (n - 1) + 4 times (n - 1)(n - 2)/2, which simplifies to 2n squared - 5n + 6. Check: t_8 = 128 - 40 + 6 = 94, the same as the table; t_3 = 18 - 15 + 6 = 9, which matches the list.';

  paintView(v, k) {
    if (v === 0) this.paintPut(k);
    else this.paintCheck(k);
  }

  paintPut(k) {
    const { W, P, add } = k;
    const firsts = [[0, 0], [1, 0], [2, 0]];
    add(diffTable(ROWS, {
      ...(P ? { cx: 220, y: 30, size: 26, colW: 56, dy: 50 } : { cx: 300, y: 56, size: 30, colW: 72, dy: 62 }),
      tags: true, lit: firsts, hero: firsts, delay: (r, i) => (i === 0 ? k.d(0.2 + r * 0.25) : null),
    }));
    const s = P ? 28 : 40, x = P ? 14 : 84, ind = x + mathW('t_n ', s);
    const ys = P ? [188, 240, 296] : [264, 336, 424];
    add(mathText(x, ys[0], `t_n = {term:3} + {d1:1} ${DOT} (n - 1)`, { size: s, anchor: 'start', ...k.fade(1.0) }));
    add(mathText(ind, ys[1], `+ {d2:4} ${DOT} ${FRAC}`, { size: s, anchor: 'start', ...k.fade(1.4) }));
    add(mathText(ind, ys[2], '= 2n^2 - 5n + 6', { size: P ? 42 : 62, anchor: 'start', ...k.fade(1.9) }));
    k.btn = { x: W - (P ? 30 : 62), y: ys[1] };
  }

  paintCheck(k) {
    const { W, P, add } = k;
    const t = diffTable(TERMS, {
      ...(P ? { cx: W / 2, y: 74, size: 26, colW: 48, cellW: 40 } : { cx: W / 2, y: 120, size: 34, colW: 70 }),
      extra: [[0, 6]], lit: [[0, 2], [0, 6]], narr: 'table', above: { '0,2': 't_3', '0,6': 't_8' },
      delay: (r, i) => (i === 6 ? k.d(0.6) : i === 2 ? k.d(1.6) : null),
    });
    add(t);
    const mr = P ? 15 : 18;
    const c8 = t.cell(0, 6), c3 = t.cell(0, 2);
    add(mark(c8.cx, c8.bottom + mr + 8, 'fits', { r: mr, d: k.d(0.9) ?? undefined }));
    add(mark(c3.cx, c3.bottom + mr + 8, 'fits', { r: mr, d: k.d(1.9) ?? undefined }));
    if (P) {
      add(mathText(14, 196, 't_8 = 128 - 40 + 6 = {term:94}', { size: 38, anchor: 'start', ...k.fade(0.2) }));
      add(mathText(14, 262, 't_3 = 18 - 15 + 6 = {term:9}', { size: 32, anchor: 'start', ...k.fade(1.3) }));
    } else {
      add(mathText(W / 2, 290, 't_8 = 128 - 40 + 6 = {term:94}', { size: 50, ...k.fade(0.2) }));
      add(mathText(W / 2, 378, 't_3 = 18 - 15 + 6 = {term:9}', { size: 40, ...k.fade(1.3) }));
    }
  }
}
