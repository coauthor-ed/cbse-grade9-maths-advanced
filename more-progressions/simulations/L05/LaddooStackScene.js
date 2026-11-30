/**
 * LaddooStackScene - L05 blk-l05-s01 (2 beats) and blk-l05-s02 (predict, role setup). Laddoo stacks.
 *   setup a square stack, its top 4 layers drawn apart (1, 4, 9, 16 beside them), dots for the layers below; a side card
 *         "10 layers" and "bottom layer 100". No total.
 *   b0 the triangle layers 1, 3, 6, 10 as separate plates side by side, the count under each (series-1); dots after 10.
 *   b1 stacks of 1, 2, 3, 4 triangle layers (layers drawn apart so they can be counted), "layers" 1, 2, 3, 4 and
 *      "in all" 1, 4, 10, 20 (series-3) under them.
 * Cast: LaddooBase (iso plates and stacks). Every view paints from its own state. Tokens only. ASCII only.
 */
import { LaddooBase, stackSvg, plateRow, moreDots, plain } from './LaddooBase.js';
import { mathText } from '../shared/ProgKit.js';

const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const SETUP = 2;
const TRI = [1, 3, 6, 10], TOT = [1, 4, 10, 20];

export class LaddooStackScene extends LaddooBase {
  static RUN = [1.6, 1.9, 0];
  static SETUP = SETUP;
  static PORTRAIT_HEIGHT = 330;
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 2: MAIN, [Number.MAX_SAFE_INTEGER]: [[{ idx: SETUP, dwellMs: null }]] };
  static ARIA_LABEL = 'Laddoo stacks. A pyramid of laddoos has layers of 1, 3, 6 and 10 laddoos, the triangular numbers, shown as separate plates. Stacks of 1, 2, 3 and 4 such layers hold 1, 4, 10 and 20 laddoos in all.';

  paintView(v, k) {
    const { W, P, add } = k;
    const drop = (t) => (k.a ? { cls: 'ld-drop', style: `--d:${t.toFixed(2)}s` } : {});
    if (v === SETUP) {
      // The question's start: a square stack, 4 layers seen, 10 in all, bottom layer 100. No total.
      const gap = 0.6, sizes = [1, 2, 3, 4];
      const row = plateRow('sq', [sizes], P ? { x0: 14, x1: 214, base: 236, h: 216, gap } : { x0: 40, x1: 330, base: 360, h: 300, gap, kmax: 46 });
      const { svg, g } = stackSvg('sq', sizes, { k: row.k, cx: row.items[0].cx, base: P ? 236 : 360, gap });
      add({ svg });
      const cx = g.right + (P ? 30 : 40);
      g.layers.forEach((L, i) => add(mathText(cx, L.cy, String(sizes[i] * sizes[i]), { size: P ? 28 : 36, tone: 'term' })));
      add({ svg: moreDots((g.left + g.right) / 2, g.bottom + (P ? 14 : 18), P ? 10 : 13) });
      const X = P ? 318 : 462;
      add(mathText(X, P ? 56 : 120, '10', { size: P ? 40 : 52, color: 'var(--sim-label)' }));
      add(plain(X, P ? 104 : 170, 'layers', { size: 26, color: 'var(--sim-label-muted)' }));
      add(plain(X, P ? 158 : 250, P ? 'bottom' : 'bottom layer', { size: 26, color: 'var(--sim-label-muted)' }));
      if (P) add(plain(X, 188, 'layer', { size: 26, color: 'var(--sim-label-muted)' }));
      add(mathText(X, P ? 232 : 300, '100', { size: P ? 40 : 52, tone: 'term' }));
      return;
    }
    if (v === 0) {
      // The layers apart: 1, 3, 6, 10.
      const base = P ? 196 : 290;
      const row = plateRow('tri', TRI.map((n, i) => [i + 1]), P ? { x0: 8, x1: 334, base, h: 170, gapPx: 16 } : { x0: 20, x1: 488, base, h: 250, gapPx: 28, kmax: 48 });
      row.items.forEach((it, i) => {
        const { svg } = stackSvg('tri', it.sizes, { k: row.k, cx: it.cx, base, layerCls: () => drop(0.15 + i * 0.32) });
        add({ svg });
        add(mathText(it.cx, base + (P ? 34 : 46), String(TRI[i]), { size: P ? 32 : 44, tone: 'term', ...k.fade(0.25 + i * 0.32) }));
      });
      add(mathText(P ? 360 : 522, base + (P ? 34 : 46), '...', { size: P ? 32 : 44, color: 'var(--sim-label-muted)', ...k.fade(1.4) }));
      return;
    }
    // b1: stacks of 1, 2, 3, 4 layers and their totals.
    const base = P ? 166 : 286, gap = 0.6;
    const list = [[1], [1, 2], [1, 2, 3], [1, 2, 3, 4]];
    const row = plateRow('tri', list, P ? { x0: 96, x1: 384, base, h: 158, gapPx: 12, gap } : { x0: 150, x1: 540, base, h: 240, gapPx: 26, gap, kmax: 40 });
    const yL = base + (P ? 32 : 46), yT = base + (P ? 82 : 116);
    const LX = P ? 8 : 24;
    add(plain(LX, yL, 'layers', { anchor: 'start', color: 'var(--sim-label-muted)' }));
    add(plain(LX, yT, 'in all', { anchor: 'start' }));
    k.btn = P ? { x: 54, y: 34 } : { x: 62, y: 452 };
    row.items.forEach((it, i) => {
      const t = 0.15 + i * 0.4;
      const { svg } = stackSvg('tri', it.sizes, { k: row.k, cx: it.cx, base, gap, layerCls: (j) => drop(t + (it.sizes.length - 1 - j) * 0.08) });
      add({ svg });
      add(mathText(it.cx, yL, String(i + 1), { size: P ? 28 : 32, color: 'var(--sim-label-muted)', ...k.fade(t) }));
      add(mathText(it.cx, yT, String(TOT[i]), { size: P ? 40 : 52, tone: 'total', ...k.fade(t + 0.25) }));
    });
  }
}
