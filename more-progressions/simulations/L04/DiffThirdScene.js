/**
 * DiffThirdScene - L04 blk-l04-s10 (3 beats). Third differences: 1, 3, 8, 20, 43.
 *   b0 the table row by row: terms 1, 3, 8, 20, 43; first differences 2, 5, 12, 23; second 3, 7, 11; third 4, 4 (ringed).
 *      Each difference drawn with its two subtraction strokes. Row labels (landscape at the left, phone at the right end).
 *   b1 the table small at the top with the tags b = 1, a = 2, d = 3, d_1 = 4 (first cells ringed, the rest dimmed); the formula
 *      t_n = b + a C(n - 1, 1) + d C(n - 1, 2) + d_1 C(n - 1, 3) in three lines, each letter in its row colour; the new part
 *      (d_1 C(n - 1, 3)) comes last, larger, underlined in the third-difference colour.
 *   b2 the table extended by dashed cells 4, 15, 38, 81 (adding back up, add strokes; 81 ringed, labelled t_6); the hero
 *      t_6 = 1 + 10 + 30 + 40 = 81 (each part in its letter's colour) and t_10 = 463 under it.
 * Cast: DiffKit diffTable, ProgKit mathText. Every beat paints from its own state. ProgKit colours only. ASCII only.
 */
import { DiffBase } from './DiffBase.js';
import { mathText, mathW, roleInk, roleCol } from '../shared/ProgKit.js';
import { diffTable } from '../shared/DiffKit.js';

const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const ROWS = [[1, 3, 8, 20, 43], [2, 5, 12, 23], [3, 7, 11], [4, 4]];
const MORE = [[1, 3, 8, 20, 43, 81], [2, 5, 12, 23, 38], [3, 7, 11, 15], [4, 4, 4]];
const EXTRA = { 0: [5], 1: [4], 2: [3], 3: [2] };
const ROLES = ['term', 'd1', 'd2', 'd3'];
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const STEP = 0.4;

/** A plain word label (no italics) in a row colour, left-anchored at (x, y). */
function word(x, y, text, role, size, f = {}) {
  return { svg: '', over: `<span class="pk-lab${f.cls ? ' ' + f.cls : ''}" style="left:${n1(x)}px;top:${n1(y)}px;transform:translate(0,-50%);font-size:${size}px;color:${roleInk(role)}${f.style ? ';' + f.style : ''}">${text}</span>` };
}

export class DiffThirdScene extends DiffBase {
  static PORTRAIT_HEIGHT = 340;
  static RUN = [0.2 + 3 * 0.7 + 0.2 + 0.8, 0.2 + 3 * 0.25 + 0.4 + 2 * 0.5 + 0.4, 0.2 + 4 * STEP + 0.4 + 0.5];
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 3: MAIN };
  static ARIA_LABEL = 'Take 1, 3, 8, 20, 43. First differences 2, 5, 12, 23; second differences 3, 7, 11; third differences 4, 4. With b = 1, a = 2, d = 3 and d_1 = 4: t_n = b + a C(n - 1, 1) + d C(n - 1, 2) + d_1 C(n - 1, 3). The table extended: 4, 15, 38 and 43 + 38 = 81, so t_6 = 1 + 10 + 30 + 40 = 81; and t_10 = 463.';

  paintView(v, k) {
    if (v === 0) this.paintTable(k);
    else if (v === 1) this.paintLetters(k);
    else this.paintTerms(k);
  }

  paintTable(k) {
    const { P, add } = k;
    const t0 = (r, i) => 0.2 + r * 0.7 + i * 0.12;
    const t = diffTable(ROWS, {
      ...(P ? { cx: 176, y: 40, size: 26, colW: 60, dy: 66 }
        : { x: 222, y: 70, size: 32, colW: 70, dy: 92, labels: ['terms', '1st\ndifferences', '2nd\ndifferences', '3rd\ndifferences'] }),
      ring: [3], links: (r) => r > 0, delay: (r, i) => k.d(t0(r, i)),
    });
    add(t);
    if (P) {
      // Phone: no room on the left, so a short label after the last cell of each difference row.
      ['1st', '2nd', '3rd'].forEach((w, j) => {
        const r = j + 1, c = t.cell(r, ROWS[r].length - 1);
        add(word(c.right + (r === 3 ? 24 : 12), c.cy, w, ROLES[r], 26, k.fade(t0(r, 0))));
      });
    }
  }

  paintLetters(k) {
    const { W, P, add } = k;
    const firsts = [[0, 0], [1, 0], [2, 0], [3, 0]];
    add(diffTable(ROWS, {
      ...(P ? { cx: 214, y: 26, size: 26, colW: 54, dy: 42 } : { cx: 312, y: 44, size: 28, colW: 66, dy: 52 }),
      tags: true, lit: firsts, hero: firsts, narr: (r, i) => (r === 3 && i === 0 ? 'table d1' : 'table'), delay: (r, i) => (i === 0 ? k.d(0.2 + r * 0.25) : null),
    }));
    const s = P ? 28 : 36, x = P ? 14 : 70, ind = x + mathW('t_n ', s), t1 = 0.2 + 4 * 0.25;
    const ys = P ? [208, 250, 294] : [280, 344, 416];
    add(mathText(x, ys[0], 't_n = {term:b} + {d1:a} C(n - 1, 1)', { size: s, anchor: 'start', ...k.fade(t1) }));
    add(mathText(ind, ys[1], '+ {d2:d} C(n - 1, 2)', { size: s, anchor: 'start', ...k.fade(t1 + 0.5) }));
    // The new part: last, larger, underlined.
    const hs = P ? 32 : 44, src = '+ {d3:d_1} C(n - 1, 3)', w = mathW(src, hs), f = k.fade(t1 + 1.0);
    add(mathText(ind, ys[2], src, { size: hs, anchor: 'start', ...f }));
    const uy = ys[2] + hs * 0.72, ux = ind + mathW('+ ', hs);
    add({ svg: `<path d="M${n1(ux)} ${n1(uy)}H${n1(ind + w)}"${k.a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:${roleCol('d3')};stroke-width:5;stroke-linecap:round${k.a ? `;--d:${(t1 + 1.2).toFixed(2)}s` : ''}"/>`, over: '' });
    if (P) k.btn = { x: W - 30, y: ys[1] };
  }

  paintTerms(k) {
    const { W, P, add } = k;
    const tn = (r) => 0.2 + (3 - r) * STEP;
    add(diffTable(MORE, {
      ...(P ? { cx: 195, y: 64, size: 26, colW: 52, cellW: 42, dy: 44 } : { cx: 280, y: 68, size: 30, colW: 74, dy: 66 }),
      extra: EXTRA, hero: [[0, 5]], above: { '0,5': 't_6' }, adds: { 0: [5], 1: [4], 2: [3] }, narr: 'table',
      lit: (r, i) => i >= MORE[r].length - 2,
      delay: (r, i) => (i === MORE[r].length - 1 ? k.d(tn(r)) : null),
    }));
    const tl = 0.2 + 4 * STEP;
    const src6 = 't_6 = {term:1} + {d1:10} + {d2:30} + {d3:40} = {term:81}';
    if (P) {
      add(mathText(W / 2, 246, src6, { size: 27, ...k.fade(tl) }));
      add(mathText(W / 2 - 40, 292, 't_10 = 463', { size: 30, ...k.fade(tl + 0.5) }));
    } else {
      add(mathText(W / 2, 360, src6, { size: 40, ...k.fade(tl) }));
      add(mathText(W / 2, 436, 't_10 = 463', { size: 36, ...k.fade(tl + 0.5) }));
    }
  }
}
