/**
 * SquareStackScene - L05 blk-l05-s05 (2 beats). The square stack by the sum formula.
 *   b0 the square layers 1, 4, 9, 16 as plates, each standing over its own count in the terms row of a small staggered
 *      table: first differences 3, 5, 7, second differences 2, 2; tags b = 1, a = 3, d = 2 on the first cells.
 *   b1 S_10 as column addition: three rows b = 1 | 1 x C(10, 1) | 10, a = 3 | 3 x C(10, 2) | 135, d = 2 | 2 x C(10, 3) | 240,
 *      each in its row colour (series-1 / -4 / -5), a rule, and the hero S_10 = 385 (series-3).
 * Cast: LaddooBase plates, DiffKit diffTable. Every view paints from its own state. Tokens only. ASCII only.
 */
import { LaddooBase, stackSvg, plateRow } from './LaddooBase.js';
import { mathText, mathW } from '../shared/ProgKit.js';
import { diffTable } from '../shared/DiffKit.js';

const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const T = [1, 4, 9, 16], D1 = [3, 5, 7], D2 = [2, 2];
const PARTS = [
  { tag: 'b = 1', prod: '1 x C(10, 1)', val: '10', tone: 'term' },
  { tag: 'a = 3', prod: '3 x C(10, 2)', val: '135', tone: 'd1' },
  { tag: 'd = 2', prod: '2 x C(10, 3)', val: '240', tone: 'd2' },
];

export class SquareStackScene extends LaddooBase {
  static RUN = [2.6, 2.7];
  static PORTRAIT_HEIGHT = 330;
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 2: MAIN };
  static ARIA_LABEL = 'The square stack. Layers of 1, 4, 9 and 16 laddoos have first differences 3, 5, 7 and second differences 2, 2, so b = 1, a = 3, d = 2. For 10 layers: 1 times C(10, 1) plus 3 times C(10, 2) plus 2 times C(10, 3) is 10 + 135 + 240 = 385 laddoos.';

  paintView(v, k) {
    const { W, P, add } = k;
    if (v === 0) {
      const g = P ? { x: 90, y: 126, size: 28, colW: 80, dy: 60, base: 96, h: 86 } : { x: 160, y: 214, size: 38, colW: 112, dy: 82, base: 172, h: 136 };
      const delay = (r, i) => k.d(r === 0 ? 0.1 + i * 0.25 : r === 1 ? 1.15 + i * 0.25 : 1.95 + i * 0.25);
      const tab = diffTable([T, D1, D2], { x: g.x, y: g.y, size: g.size, colW: g.colW, dy: g.dy, tags: true, delay });
      const cxs = T.map((_, i) => tab.cell(0, i).cx);
      const row = plateRow('sq', T.map((_, i) => [i + 1]), { cxs, base: g.base, h: g.h, gapPx: P ? 10 : 16, kmax: 30 });
      row.items.forEach((it, i) => {
        add(stackSvg('sq', it.sizes, { k: row.k, cx: it.cx, base: g.base, layerCls: () => (k.a ? { cls: 'ld-drop', style: `--d:${(0.1 + i * 0.25).toFixed(2)}s` } : {}) }));
      });
      add(tab);
      return;
    }
    // b1: the three parts, added in a column.
    const g = P
      ? { y0: 44, dy: 60, size: 28, vsize: 36, xt: 12, xp: 100, xv: 364, rule: 214, hy: 258, hsize: 58, lsize: 30 }
      : { y0: 92, dy: 84, size: 36, vsize: 50, xt: 40, xp: 170, xv: 520, rule: 330, hy: 392, hsize: 84, lsize: 40 };
    PARTS.forEach((p, i) => {
      const y = g.y0 + i * g.dy, t = 0.15 + i * 0.6;
      add(mathText(g.xt, y, `{${p.tone}:${p.tag}}`, { size: g.size, anchor: 'start', ...k.fade(t) }));
      add(mathText(g.xp, y, p.prod, { size: g.size, anchor: 'start', color: 'var(--sim-label)', ...k.fade(t + 0.15) }));
      add(mathText(g.xv, y, (i ? '+ ' : '') + `{${p.tone}:${p.val}}`, { size: g.vsize, anchor: 'end', ...k.fade(t + 0.3) }));
    });
    const rx0 = g.xv - (P ? 120 : 170);
    add({ svg: `<path${k.a ? ' class="ld-fade"' : ''} d="M${rx0} ${g.rule}H${g.xv}" style="${k.a ? '--d:1.9s;' : ''}fill:none;stroke:var(--sim-label);stroke-width:3;stroke-linecap:round"/>` });
    add(mathText(g.xv, g.hy, '{total:385}', { size: g.hsize, anchor: 'end', ...k.fade(2.05) }));
    add(mathText(g.xv - mathW('385', g.hsize) - (P ? 12 : 18), g.hy, 'S_10 =', { size: g.lsize, anchor: 'end', tone: 'total', ...k.fade(2.05) }));
    k.btn = { x: P ? 40 : 62, y: P ? 276 : 452 };
  }
}

