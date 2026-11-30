/**
 * SumFormulaScene - L05 blk-l05-s04 (2 beats). The sum formula, one step up from the term formula.
 *   b0 two cards side by side, row for row: t_n = b C(n - 1, 0) + a C(n - 1, 1) + d C(n - 1, 2) + d_1 C(n - 1, 3) + ...
 *      (dimmed, the formula you know) and the hero S_n = b C(n, 1) + a C(n, 2) + d C(n, 3) + d_1 C(n, 4) + ... (series-3 card).
 *      An arrow on each row: C(n, 1) takes the place of C(n - 1, 0), and so on. Letters in their row colours.
 *   b1 the small cases. A small table b, b + a, ... with a between them (first two terms ringed); S_1 = b (tick);
 *      S_2 = 2b + a = b + (b + a) (tick): the first term, then the first two terms.
 * Cast: ProgKit mathText + mark, DiffKit diffTable. Every beat paints from its own state. ProgKit colours only. ASCII only.
 */
import { DiffBase } from '../L04/DiffBase.js';
import { mathText, mark, roleCol, DIM } from '../shared/ProgKit.js';
import { diffTable } from '../shared/DiffKit.js';

const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const LET = ['{term:b}', '{d1:a}', '{d2:d}', '{d3:d_1}'];
const T_ROWS = LET.map((l, j) => `${j ? '+ ' : ''}${l} C(n - 1, ${j})`).concat(['+ ...']);
const S_ROWS = LET.map((l, j) => `${j ? '+ ' : ''}${l} C(n, ${j + 1})`).concat(['+ ...']);
const STEP = 0.4;
const n1 = (v) => (Math.round(v * 10) / 10).toString();

/** A flat card frame (SVG rect) in an edge colour. */
function frame(x, y, w, h, edge, o = {}) {
  return { svg: `<rect${o.narr ? ` data-narr="${o.narr}"` : ''} x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="14" style="fill:var(--sim-bg-surface);stroke:${edge};stroke-width:${o.sw ?? 3}${o.dim ? `;opacity:${DIM}` : ''}"/>`, over: '' };
}

export class SumFormulaScene extends DiffBase {
  static PORTRAIT_HEIGHT = 330;
  static RUN = [0.3 + 4 * STEP + 0.5, 0.3 + 2 * 0.6 + 0.5];
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 2: MAIN };
  static ARIA_LABEL = 'Two formulas row for row. The term: t_n = b C(n - 1, 0) + a C(n - 1, 1) + d C(n - 1, 2) + d_1 C(n - 1, 3) + ... The sum: S_n = b C(n, 1) + a C(n, 2) + d C(n, 3) + d_1 C(n, 4) + ... Check: S_1 = b, the first term; S_2 = 2b + a = b + (b + a), the first two terms.';

  paintView(v, k) {
    if (v === 0) this.paintCards(k);
    else this.paintChecks(k);
  }

  paintCards(k) {
    const { P, add } = k;
    const g = P
      ? { lx: 14, rx: 232, ax: [200, 224], hy: 28, y0: 68, dy: 40, ls: 26, rs: 28, top: 6, bot: 250, lw: 200, rw: 154 }
      : { lx: 40, rx: 300, ax: [240, 288], hy: 62, y0: 122, dy: 60, ls: 26, rs: 36, top: 30, bot: 400, lw: 214, rw: 222 };
    if (P) k.btn = { x: k.W - 30, y: 280 };
    add(frame(g.lx - 12, g.top, g.lw, g.bot - g.top, 'var(--sim-stroke)', { dim: true, sw: 2.5 }));
    add(frame(g.rx - 14, g.top, g.rw, g.bot - g.top, roleCol('total'), { sw: 4, narr: 'sum-formula' }));
    add(mathText(g.lx, g.hy, 't_n =', { size: g.ls, anchor: 'start', dim: true }));
    add(mathText(g.rx, g.hy, '{total:S_n} =', { size: g.rs + 4, anchor: 'start', narr: 'sum-formula', ...k.fade(0.1) }));
    let svg = '';
    T_ROWS.forEach((src, j) => {
      const y = g.y0 + j * g.dy, d = 0.3 + j * STEP, f = k.fade(d);
      add(mathText(g.lx, y, src, { size: g.ls, anchor: 'start', dim: true }));
      add(mathText(g.rx, y, S_ROWS[j], { size: g.rs, anchor: 'start', narr: 'sum-formula', ...f }));
      if (j < 4) {
        const [a, b] = g.ax, an = k.a ? ` class="pk-svgin"` : '';
        svg += `<path d="M${a} ${y}L${b} ${y}M${b - 8} ${y - 7}L${b} ${y}L${b - 8} ${y + 7}"${an} style="fill:none;stroke:${roleCol('total')};stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round${k.a ? `;--d:${d.toFixed(2)}s` : ''}"/>`;
      }
    });
    add({ svg, over: '' });
  }

  paintChecks(k) {
    const { W, P, add } = k;
    add(diffTable([['b', 'b + a', '...'], ['a', '...']], {
      ...(P ? { cx: 180, y: 34, size: 28, colW: 100, dy: 54 } : { cx: W / 2, y: 60, size: 34, colW: 130, dy: 70 }),
      hero: [[0, 0], [0, 1]],
    }));
    const t1 = 0.3, t2 = 0.3 + 0.6;
    if (P) {
      add(mathText(40, 158, '{total:S_1} = {term:b}', { size: 36, anchor: 'start', ...k.fade(t1) }));
      add(mark(196, 158, 'fits', { r: 18, d: k.a ? t1 + 0.3 : null }));
      add(mathText(40, 220, '{total:S_2} = 2{term:b} + {d1:a}', { size: 32, anchor: 'start', ...k.fade(t2) }));
      add(mathText(96, 270, '= {term:b} + ({term:b} + {d1:a})', { size: 32, anchor: 'start', ...k.fade(t2 + 0.3) }));
      add(mark(330, 270, 'fits', { r: 18, d: k.a ? t2 + 0.6 : null }));
      k.btn = { x: W - 30, y: 34 };
    } else {
      add(mathText(80, 236, '{total:S_1} = {term:b}', { size: 44, anchor: 'start', ...k.fade(t1) }));
      add(mark(270, 236, 'fits', { r: 20, d: k.a ? t1 + 0.3 : null }));
      add(mathText(80, 330, '{total:S_2} = 2{term:b} + {d1:a} = {term:b} + ({term:b} + {d1:a})', { size: 38, anchor: 'start', ...k.fade(t2) }));
      add(mark(80 + 440, 330, 'fits', { r: 20, d: k.a ? t2 + 0.3 : null }));
    }
  }
}
