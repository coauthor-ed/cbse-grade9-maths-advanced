/**
 * SumEightScene - L05 blk-l05-s06 (1 beat). The sum of the first 8 terms of 3, 4, 9, 18, 31, ...
 *   b0 a small table of 3, 4, 9, 18, 31 with the tags b = 3, a = 1, d = 4 (first cells ringed, the rest dimmed); under it a
 *      column sum, one row per letter, each row in its letter's colour: 3 x C(8, 1) = 3 x 8 = 24, 1 x C(8, 2) = 1 x 28 = 28,
 *      4 x C(8, 3) = 4 x 56 = 224; a rule, and the hero S_8 = 276.
 * Cast: DiffKit diffTable, ProgKit mathText. Every beat paints from its own state. ProgKit colours only. ASCII only.
 */
import { DiffBase } from '../L04/DiffBase.js';
import { mathText, mathW } from '../shared/ProgKit.js';
import { diffTable } from '../shared/DiffKit.js';

const MAIN = [[{ idx: 0, dwellMs: null }]];
const ROWS = [[3, 4, 9, 18, 31], [1, 5, 9, 13], [4, 4, 4]];
const FIRSTS = [[0, 0], [1, 0], [2, 0]];
const LINES = [
  ['{term:b}', '{term:3} x C(8, 1)', '{term:3} x 8', '{term:24}'],
  ['{d1:a}', '{d1:1} x C(8, 2)', '{d1:1} x 28', '+ {d1:28}'],
  ['{d2:d}', '{d2:4} x C(8, 3)', '{d2:4} x 56', '+ {d2:224}'],
];
const STEP = 0.5;
const n1 = (v) => (Math.round(v * 10) / 10).toString();

export class SumEightScene extends DiffBase {
  static PORTRAIT_HEIGHT = 330;
  static RUN = [0.3 + 3 * STEP + 0.6];
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 1: MAIN };
  static ARIA_LABEL = 'For 3, 4, 9, 18, 31: b = 3, a = 1, d = 4. The sum of the first 8 terms: 3 x C(8, 1) = 3 x 8 = 24; 1 x C(8, 2) = 1 x 28 = 28; 4 x C(8, 3) = 4 x 56 = 224. Adding, S_8 = 24 + 28 + 224 = 276.';

  paintView(v, k) {
    const { W, P, add } = k;
    add(diffTable(ROWS, {
      ...(P ? { x: 104, y: 22, size: 26, colW: 50, dy: 38, tagSize: 26 } : { x: 236, y: 44, size: 28, colW: 62, dy: 48, tagSize: 30 }),
      tags: true, lit: FIRSTS, hero: FIRSTS,
    }));
    const g = P
      ? { s: 26, y0: 152, dy: 40, lx: 16, ax: 170, e1: 184, bx: 198, e2: 296, cx: 372, ry: 256, hy: 286, hs: 30, hn: 42 }
      : { s: 32, y0: 214, dy: 58, lx: 36, ax: 226, e1: 246, bx: 266, e2: 392, cx: 486, ry: 374, hy: 420, hs: 40, hn: 58 };
    LINES.forEach(([l, a, b, c], j) => {
      const y = g.y0 + j * g.dy, f = k.fade(0.3 + j * STEP);
      add(mathText(g.lx, y, l, { size: g.s, anchor: 'start', ...f }));
      add(mathText(g.ax, y, a, { size: g.s, anchor: 'end', ...f }));
      add(mathText(g.e1, y, '=', { size: g.s, ...f }));
      add(mathText(g.bx, y, b, { size: g.s, anchor: 'start', ...f }));
      add(mathText(g.e2, y, '=', { size: g.s, ...f }));
      add(mathText(g.cx, y, c, { size: g.s, anchor: 'end', ...f }));
    });
    const tz = 0.3 + 3 * STEP, f = k.fade(tz);
    add({ svg: `<path d="M${n1(g.e2 + 14)} ${g.ry}H${n1(g.cx + 4)}"${k.a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:var(--sim-label);stroke-width:3;stroke-linecap:round${k.a ? `;--d:${tz.toFixed(2)}s` : ''}"/>`, over: '' });
    add(mathText(g.cx - mathW('276', g.hn) - 14, g.hy, '{total:S_8} =', { size: g.hs, anchor: 'end', ...f }));
    add(mathText(g.cx, g.hy, '{total:276}', { size: g.hn, anchor: 'end', ...f }));
    k.btn = P ? { x: W - 30, y: 108 } : { x: 62, y: 44 };
  }
}
