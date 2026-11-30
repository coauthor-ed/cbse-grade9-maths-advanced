/**
 * SumThirdScene - L05 blk-l05-s07 (2 beats). Sums with third differences: 1, 3, 8, 20, 43, ...
 *   b0 the table (terms; 2, 5, 12, 23; 3, 7, 11; 4, 4) small, with the tags b = 1, a = 2, d = 3, d_1 = 4 (first cells ringed,
 *      the rest dimmed); S_5 = 5 + 2 x 10 + 3 x 10 + 4 x 5, each part in its letter's colour, = 75 large; under it the check
 *      by adding directly, 1 + 3 + 8 + 20 + 43 = 75, with a tick.
 *   b1 no table: a column sum for ten terms, one row per letter in its colour: 1 x 10 = 10, 2 x 45 = 90, 3 x 120 = 360,
 *      4 x 210 = 840; a rule; the hero S_10 = 1300.
 * Cast: DiffKit diffTable, ProgKit mathText + mark. Every beat paints from its own state. ProgKit colours only. ASCII only.
 */
import { DiffBase } from '../L04/DiffBase.js';
import { mathText, mark } from '../shared/ProgKit.js';
import { diffTable } from '../shared/DiffKit.js';

const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const ROWS = [[1, 3, 8, 20, 43], [2, 5, 12, 23], [3, 7, 11], [4, 4]];
const FIRSTS = [[0, 0], [1, 0], [2, 0], [3, 0]];
const TEN = [
  ['{term:b}', '{term:1} x 10', '{term:10}'],
  ['{d1:a}', '{d1:2} x 45', '+ {d1:90}'],
  ['{d2:d}', '{d2:3} x 120', '+ {d2:360}'],
  ['{d3:d_1}', '{d3:4} x 210', '+ {d3:840}'],
];
const STEP = 0.45;
const n1 = (v) => (Math.round(v * 10) / 10).toString();

export class SumThirdScene extends DiffBase {
  static PORTRAIT_HEIGHT = 330;
  static RUN = [0.3 + 2 * 0.6 + 0.6, 0.3 + 4 * STEP + 0.6];
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 2: MAIN };
  static ARIA_LABEL = 'For 1, 3, 8, 20, 43: b = 1, a = 2, d = 3, d_1 = 4. S_5 = 5 + 2 x 10 + 3 x 10 + 4 x 5 = 75, and adding directly 1 + 3 + 8 + 20 + 43 = 75. Ten terms: 1 x 10 = 10, 2 x 45 = 90, 3 x 120 = 360, 4 x 210 = 840, so S_10 = 1300.';

  paintView(v, k) {
    if (v === 0) this.paintFive(k);
    else this.paintTen(k);
  }

  paintFive(k) {
    const { W, P, add } = k;
    add(diffTable(ROWS, {
      ...(P ? { x: 100, y: 22, size: 26, colW: 50, dy: 36, tagSize: 26 } : { x: 200, y: 34, size: 26, colW: 58, dy: 40, tagSize: 28 }),
      tags: true, lit: FIRSTS, hero: FIRSTS,
    }));
    const t1 = 0.3, t2 = t1 + 0.6, t3 = t2 + 0.6;
    const S5 = '{total:S_5} = {term:5} + {d1:2} x 10 + {d2:3} x 10 + {d3:4} x 5';
    const CHK = '{term:1} + {term:3} + {term:8} + {term:20} + {term:43} = {total:75}';
    if (P) {
      add(mathText(16, 184, '{total:S_5} = {term:5} + {d1:2} x 10', { size: 28, anchor: 'start', ...k.fade(t1) }));
      add(mathText(60, 228, '+ {d2:3} x 10 + {d3:4} x 5', { size: 28, anchor: 'start', ...k.fade(t1) }));
      add(mathText(278, 228, '= {total:75}', { size: 40, anchor: 'start', ...k.fade(t2) }));
      add(mathText(16, 284, CHK, { size: 27, anchor: 'start', ...k.fade(t3) }));
      add(mark(358, 284, 'fits', { r: 16, d: k.a ? t3 + 0.3 : null }));
      k.btn = { x: W - 30, y: 128 };
    } else {
      add(mathText(W / 2, 244, S5, { size: 31, ...k.fade(t1) }));
      add(mathText(W / 2, 308, '= {total:75}', { size: 54, ...k.fade(t2) }));
      add(mathText(W / 2 - 14, 392, CHK, { size: 32, ...k.fade(t3) }));
      add(mark(W / 2 + 196, 392, 'fits', { r: 20, d: k.a ? t3 + 0.3 : null }));
    }
  }

  paintTen(k) {
    const { P, add } = k;
    if (P) k.btn = { x: 56, y: 252 };
    const g = P
      ? { s: 30, y0: 34, dy: 48, lx: 26, ax: 200, eq: 222, cx: 330, ry: 204, hy: 250, hs: 34, hn: 50 }
      : { s: 36, y0: 64, dy: 66, lx: 64, ax: 300, eq: 330, cx: 472, ry: 318, hy: 382, hs: 44, hn: 64 };
    TEN.forEach(([l, a, c], j) => {
      const y = g.y0 + j * g.dy, f = k.fade(0.3 + j * STEP);
      add(mathText(g.lx, y, l, { size: g.s, ...f }));
      add(mathText(g.ax, y, a, { size: g.s, anchor: 'end', ...f }));
      add(mathText(g.eq, y, '=', { size: g.s, ...f }));
      add(mathText(g.cx, y, c, { size: g.s, anchor: 'end', ...f }));
    });
    const tz = 0.3 + 4 * STEP, f = k.fade(tz);
    add({ svg: `<path d="M${n1(g.eq + 16)} ${g.ry}H${n1(g.cx + 4)}"${k.a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:var(--sim-label);stroke-width:3;stroke-linecap:round${k.a ? `;--d:${tz.toFixed(2)}s` : ''}"/>`, over: '' });
    add(mathText(g.eq + 4, g.hy, '{total:S_10} =', { size: g.hs, anchor: 'end', ...f }));
    add(mathText(g.cx, g.hy, '{total:1300}', { size: g.hn, anchor: 'end', ...f }));
  }
}
