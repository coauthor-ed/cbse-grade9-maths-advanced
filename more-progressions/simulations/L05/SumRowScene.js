/**
 * SumRowScene - L05 blk-l05-s03 (2 beats). A row for the sums: the running totals of 3, 4, 9, 18, 31.
 *   b0 the terms 3, 4, 9, 18, 31 and, above them, the running totals 3, 7, 16, 34, 65 (S row, series-3, tagged S_1 .. S_5)
 *      building left to right. Each total gets two short arrows: one from the total before it, one from the term it adds
 *      (7 = 3 + 4: from 3 on its left and from 4 below); the case 7 = 3 + 4 is written large.
 *   b1 the S row, now starting with S_0 = 0, on top of the whole table you know (terms; 1, 5, 9, 13; 4, 4, 4 dimmed). From
 *      each pair of totals two subtraction strokes run down to the term between them: the differences of the totals are
 *      4, 9, 18, 31, the terms from the second on (0 to 3 gives b, dimmed). One case worked large: 16 - 7 = 9.
 * Cast: DiffKit diffTable (b0 sumRow RIGHT: S_1 between t_1 and t_2; b1 sumRow LEFT with S_0 = 0: S_j and S_(j+1) sit over
 * t_(j+1)); the S-row strokes are drawn here (DiffKit adds / links do not cover the S row). Every beat paints from its own state. ProgKit colours only. ASCII only.
 */
import { DiffBase } from '../L04/DiffBase.js';
import { mathText, roleCol, DIM } from '../shared/ProgKit.js';
import { diffTable } from '../shared/DiffKit.js';

const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const TERMS = [3, 4, 9, 18, 31];
const SUMS = [3, 7, 16, 34, 65];
const SUMS0 = [0, ...SUMS];
const TABLE = [TERMS, [1, 5, 9, 13], [4, 4, 4]];
const STEP = 0.4;
const n1 = (v) => (Math.round(v * 10) / 10).toString();

/** A stroke path (SVG), optionally drawn in at delay d. */
function stroke(d, col, w, delay, dim) {
  const anim = delay != null ? ' class="pk-svgin"' : '';
  return `<path d="${d}"${anim} style="fill:none;stroke:${col};stroke-width:${w};stroke-linecap:round;stroke-linejoin:round${delay != null ? `;--d:${delay.toFixed(2)}s` : ''}${dim ? `;opacity:${DIM}` : ''}"/>`;
}

export class SumRowScene extends DiffBase {
  static PORTRAIT_HEIGHT = 330;
  static RUN = [0.3 + 4 * STEP + 0.5, 0.3 + 4 * STEP + 0.5];
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 2: MAIN };
  static ARIA_LABEL = 'The terms 3, 4, 9, 18, 31 with their running totals 3, 7, 16, 34, 65 written above them: S_1 to S_5. Each total is the total before it plus the next term, for example 7 = 3 + 4. The row of totals starts with S_0 = 0, then b = 3. The differences of the totals are 3, 4, 9, 18, 31, the list itself, so the totals are one more row on top of the difference table. For example 16 - 7 = 9.';

  paintView(v, k) {
    if (v === 0) this.paintTotals(k);
    else this.paintRow(k);
  }

  /** b0: totals build left to right; each with an arrow from the total before and from the term it adds. */
  paintTotals(k) {
    const { W, P, add } = k;
    const at = (j) => 0.3 + j * STEP;
    const t = diffTable([TERMS], {
      ...(P ? { x: 40, y: 228, size: 30, colW: 68, dy: 120 }
        : { x: 130, y: 330, size: 36, colW: 82, dy: 150, labels: ['terms'], sumLabel: 'running\ntotals' }),
      sumRow: SUMS,
      above: Object.fromEntries(SUMS.map((_, j) => [`-1,${j}`, `S_${j + 1}`])),
      delay: (r, i) => (r < 0 ? k.d(at(i)) : null),
    });
    add(t);
    const col = roleCol('total');
    let svg = '';
    SUMS.forEach((_, j) => {
      const s = t.cell(-1, j), u = t.cell(0, j), d = k.d(Math.max(0, at(j) - 0.2));
      // From the term below-left, up into the total.
      const ux = s.cx - s.w * 0.22, uy = s.bottom + 6;
      svg += stroke(`M${n1(u.cx + 4)} ${n1(u.top - 6)}L${n1(ux)} ${n1(uy)}M${n1(ux - 10)} ${n1(uy + 2)}L${n1(ux)} ${n1(uy)}L${n1(ux - 1)} ${n1(uy + 10)}`, col, 3.5, d);
      // From the total before, across.
      if (j > 0) {
        const l = t.cell(-1, j - 1), hx = s.left - 4, hy = s.cy;
        svg += stroke(`M${n1(l.right + 4)} ${n1(hy)}L${n1(hx)} ${n1(hy)}M${n1(hx - 8)} ${n1(hy - 7)}L${n1(hx)} ${n1(hy)}L${n1(hx - 8)} ${n1(hy + 7)}`, col, 3.5, d);
      }
    });
    add({ svg, over: '' });
    if (P) add(mathText(16, 34, 'running totals', { size: 26, anchor: 'start', tone: 'total', ...k.fade(0) }));
    // The worked case: S_2 = S_1 + t_2.
    const f = k.fade(0.3 + 4 * STEP);
    if (P) add(mathText(W / 2, 284, '{total:7} = {total:3} + {term:4}', { size: 36, ...f }));
    else add(mathText(W / 2, 440, '{total:7} = {total:3} + {term:4}', { size: 46, ...f }));
  }

  /** b1: the S row on top of the full table; subtraction strokes from each pair of totals down to the term they make. */
  paintRow(k) {
    const { W, P, add } = k;
    const EX = 2; // the worked case: S_3 - S_2 = 16 - 7 = 9 (S indices 2, 3 over term index 2)
    const t = diffTable(TABLE, {
      ...(P ? { x: 62, y: 124, size: 26, colW: 56, dy: 62 }
        : { x: 184, y: 172, size: 34, colW: 72, dy: 88, labels: ['terms', '1st\ndifferences', '2nd\ndifferences'], sumLabel: 'running\ntotals' }),
      sumRow: SUMS0, sumShift: -1, dimRows: [1, 2],
      dim: [[0, 0]],
      narr: (r) => (r < 0 ? 'totals' : r === 0 ? 'list' : null),
      above: { '-1,0': 'S_0' },
      hero: [[-1, EX], [-1, EX + 1], [0, EX]],
    });
    add(t);
    const col = roleCol('term');
    let svg = '';
    // Pair (S_j, S_(j+1)) sits over term j. The first pair (0, 3) gives b = t_1: drawn dimmed; the rest give 4, 9, 18, 31.
    for (let j = 0; j < SUMS0.length - 1; j++) {
      const p = t.cell(-1, j), q = t.cell(-1, j + 1), b = t.cell(0, j), d = k.d(0.3 + Math.max(0, j - 1) * STEP);
      const w = j === EX ? 5 : 3.5;
      svg += stroke(`M${n1(p.cx + 3)} ${n1(p.bottom + 5)}L${n1(b.cx - b.w * 0.22)} ${n1(b.top - 5)}M${n1(q.cx - 3)} ${n1(q.bottom + 5)}L${n1(b.cx + b.w * 0.22)} ${n1(b.top - 5)}`, col, w, d, j === 0);
    }
    add({ svg, over: '' });
    const f = k.fade(0.3 + 4 * STEP);
    if (P) add(mathText(W / 2, 284, '{total:16} - {total:7} = {term:9}', { size: 36, ...f }));
    else add(mathText(W / 2, 450, '{total:16} - {total:7} = {term:9}', { size: 46, ...f }));
  }
}
