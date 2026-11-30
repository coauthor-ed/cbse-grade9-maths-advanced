/**
 * TriangleStackScene - L05 blk-l05-s10 (1 beat). The triangle stack by the sum formula.
 *   b0 the triangle layers 1, 3, 6, 10 as plates with their counts (series-1); b = 1, a = 2, d = 1 in their row colours;
 *      the formula S_n = n + 2 x C(n, 2) + C(n, 3); for 4 layers 4 + 12 + 4 = 20 (as counted); the hero: for 10 layers
 *      10 + 90 + 120 = 220 (series-3). They arrive top to bottom; at rest the 220 line is the biggest thing.
 * Cast: LaddooBase plates. Paints from its own state. Tokens only. ASCII only.
 */
import { LaddooBase, stackSvg, plateRow } from './LaddooBase.js';
import { mathText, mathW } from '../shared/ProgKit.js';

const MAIN = [[{ idx: 0, dwellMs: null }]];
const TRI = [1, 3, 6, 10];
const TAGS = [['b = 1', 'term'], ['a = 2', 'd1'], ['d = 1', 'd2']];

export class TriangleStackScene extends LaddooBase {
  static RUN = [3.2];
  static PORTRAIT_HEIGHT = 340;
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 1: MAIN };
  static ARIA_LABEL = 'The triangle stack. Layers of 1, 3, 6 and 10 laddoos have b = 1, a = 2, d = 1, so S_n = n + 2 C(n, 2) + C(n, 3). For 4 layers 4 + 12 + 4 = 20, as counted. For 10 layers 10 + 90 + 120 = 220 laddoos.';

  paintView(v, k) {
    const { W, P, add } = k;
    const g = P
      ? { x0: 8, x1: 292, base: 74, h: 66, cy: 98, csz: 26, ty: 140, tsz: 28, fy: 184, fsz: 26, s4y: 226, s4sz: 26, hy: 284, hsz: 26, hero: 46 }
      : { x0: 24, x1: 446, base: 128, h: 108, cy: 162, csz: 32, ty: 222, tsz: 32, fy: 284, fsz: 34, s4y: 346, s4sz: 30, hy: 420, hsz: 34, hero: 64 };
    const row = plateRow('tri', TRI.map((_, i) => [i + 1]), { x0: g.x0, x1: g.x1, base: g.base, h: g.h, gapPx: P ? 14 : 26, kmax: 40 });
    row.items.forEach((it, i) => {
      const t = 0.1 + i * 0.2;
      add(stackSvg('tri', it.sizes, { k: row.k, cx: it.cx, base: g.base, layerCls: () => (k.a ? { cls: 'ld-drop', style: `--d:${t.toFixed(2)}s` } : {}) }));
      add(mathText(it.cx, g.cy, String(TRI[i]), { size: g.csz, tone: 'term', ...k.fade(t + 0.1) }));
    });
    const tx = P ? [64, 190, 316] : [130, 280, 430];
    TAGS.forEach(([src, tone], i) => add(mathText(tx[i], g.ty, `{${tone}:${src}}`, { size: g.tsz, ...k.fade(1.0 + i * 0.15) })));
    add(mathText(W / 2, g.fy, 'S_n = n + 2 x C(n, 2) + C(n, 3)', { size: g.fsz, color: 'var(--sim-label)', ...k.fade(1.6) }));
    add(mathText(W / 2, g.s4y, 'S_4 = 4 + 12 + 4 = {total:20}', { size: g.s4sz, color: 'var(--sim-label-muted)', ...k.fade(2.1) }));
    // The hero line: S_10 = 10 + 90 + 120 = 220, the 220 big.
    const lead = 'S_10 = 10 + 90 + 120 =', lw = mathW(lead, g.hsz), hw = mathW('220', g.hero), gap = P ? 8 : 12;
    const x0 = W / 2 - (lw + gap + hw) / 2;
    add(mathText(x0, g.hy, lead, { size: g.hsz, anchor: 'start', color: 'var(--sim-label)', ...k.fade(2.6) }));
    add(mathText(x0 + lw + gap, g.hy, '{total:220}', { size: g.hero, anchor: 'start', ...k.fade(2.6) }));
    k.btn = { x: W - (P ? 30 : 46), y: P ? 32 : 44 };
  }
}
