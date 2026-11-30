/**
 * DiffLettersScene - L04 blk-l04-s06 (3 beats). A formula from the table of 3, 4, 9, 18, 31.
 *   b0 the table with the tags b = 3, a = 1, d = 4 on the first cell of each row (those three ringed); every other cell dimmed.
 *   b1 C(4, 2) = 6 with the six ways to choose 2 of 4 dots drawn; then C(n - 1, 0) = 1, C(n - 1, 1) = n - 1 and
 *      C(n - 1, 2) = (n - 1)(n - 2)/2, each in the colour of the letter it will multiply (b, a, d).
 *   b2 b C(n - 1, 0) = b, a C(n - 1, 1) = a(n - 1), d C(n - 1, 2) = d (n - 1)(n - 2)/2 lined up on '=', and the hero
 *      t_n = b + a(n - 1) + d (n - 1)(n - 2)/2 in two lines, each letter in its row colour.
 * Cast: DiffKit diffTable + cnkChip. Every beat paints from its own state. ProgKit colours only. ASCII only.
 */
import { DiffBase } from './DiffBase.js';
import { mathText } from '../shared/ProgKit.js';
import { diffTable, cnkChip } from '../shared/DiffKit.js';

const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const ROWS = [[3, 4, 9, 18, 31], [1, 5, 9, 13], [4, 4, 4]];
const PAIRS = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
const FRAC = '{(n - 1)(n - 2)}/{2}';
const n1 = (v) => (Math.round(v * 10) / 10).toString();

export class DiffLettersScene extends DiffBase {
  static RUN = [1.0, 0.2 + 6 * 0.15 + 0.4 + 3 * 0.4 + 0.3, 0.2 + 3 * 0.4 + 0.8];
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 3: MAIN };
  static ARIA_LABEL = 'The table of 3, 4, 9, 18, 31 with b = 3 (first term), a = 1 (first of the first differences) and d = 4 (first of the second differences). C(4, 2) = 6: six ways to choose 2 of 4. C(n - 1, 0) = 1, C(n - 1, 1) = n - 1, C(n - 1, 2) = (n - 1)(n - 2)/2. So t_n = b + a(n - 1) + d (n - 1)(n - 2)/2.';

  paintView(v, k) {
    if (v === 0) this.paintTags(k);
    else if (v === 1) this.paintChoose(k);
    else this.paintFormula(k);
  }

  paintTags(k) {
    const { P, add } = k;
    const firsts = [[0, 0], [1, 0], [2, 0]];
    add(diffTable(ROWS, {
      ...(P ? { x: 104, y: 62, size: 28, colW: 62, dy: 66, tagSize: 32 } : { x: 136, y: 118, size: 40, colW: 84, dy: 96, tagSize: 42 }),
      tags: true, lit: firsts, hero: firsts, narr: (r, i) => (i === 0 ? 'firsts' : 'others'), delay: (r, i) => (i === 0 ? k.d(0.2 + r * 0.25) : null),
    }));
  }

  /** Six small cards: 4 dots each, the chosen 2 filled. */
  picks(cx, cy, k, P) {
    const per = 3, pitch = P ? 112 : 150, rowH = P ? 44 : 54, fw = P ? 92 : 112, fh = P ? 36 : 42, dot = P ? 20 : 25, r = P ? 7 : 9;
    let svg = '';
    PAIRS.forEach((pr, j) => {
      const col = j % per, row = Math.floor(j / per);
      const gx = cx + (col - (per - 1) / 2) * pitch, gy = cy + row * rowH, d = k.d(0.2 + j * 0.15);
      svg += `<g${d != null ? ' class="pk-svgin"' : ''} style="--d:${d ?? 0}s"><rect x="${n1(gx - fw / 2)}" y="${n1(gy - fh / 2)}" width="${fw}" height="${fh}" rx="8" style="fill:var(--sim-bg-surface);stroke:var(--sim-stroke);stroke-width:2"/>`;
      for (let q = 0; q < 4; q++) {
        const x = gx + (q - 1.5) * dot, on = pr.includes(q);
        svg += `<circle cx="${n1(x)}" cy="${n1(gy)}" r="${r}" style="${on ? 'fill:var(--sim-label);stroke:var(--sim-label)' : 'fill:none;stroke:var(--sim-label-muted)'};stroke-width:2"/>`;
      }
      svg += '</g>';
    });
    return { svg, over: '' };
  }

  paintChoose(k) {
    const { W, P, add } = k;
    const s = P ? 28 : 34, t0 = 0.2 + 6 * 0.15 + 0.4;
    add(cnkChip(4, 2, { x: P ? 112 : W / 2, y: P ? 32 : 58, size: s, value: 6, ...k.fade(0) }));
    add(this.picks(W / 2, P ? 80 : 118, k, P));
    const cs = P ? 26 : 32, x = P ? W / 2 : W / 2 - 60;
    const ys = P ? [168, 214, 272] : [236, 300, 386];
    add(cnkChip('n - 1', 0, { x, y: ys[0], size: cs, value: 1, tone: 'term', ...k.fade(t0) }));
    add(cnkChip('n - 1', 1, { x, y: ys[1], size: cs, value: 'n - 1', tone: 'd1', ...k.fade(t0 + 0.4) }));
    add(cnkChip('n - 1', 2, { x, y: ys[2], size: cs, value: FRAC, tone: 'd2', ...k.fade(t0 + 0.8) }));
    if (P) k.btn = { x: W - 30, y: 32 };
  }


  paintFormula(k) {
    const { W, P, add } = k;
    const s = P ? 26 : 30, xe = P ? 170 : 252, gap = s * 0.55;
    const lines = [
      ['{term:b} C(n - 1, 0)', '{term:b}'],
      ['{d1:a} C(n - 1, 1)', '{d1:a}(n - 1)'],
      ['{d2:d} C(n - 1, 2)', `{d2:d} ${FRAC}`],
    ];
    const ys = P ? [28, 72, 126] : [58, 118, 190];
    lines.forEach(([l, r], j) => {
      const f = k.fade(0.2 + j * 0.4);
      add(mathText(xe - gap, ys[j], l, { size: s, anchor: 'end', ...f }));
      add(mathText(xe, ys[j], '=', { size: s, ...f }));
      add(mathText(xe + gap, ys[j], r, { size: s, anchor: 'start', ...f }));
    });
    // The hero: t_n in two lines.
    const hs = P ? 36 : 48, hf = k.fade(0.2 + 3 * 0.4), hx = P ? 22 : 56;
    add(mathText(hx, P ? 196 : 300, 't_n = {term:b} + {d1:a}(n - 1)', { size: hs, anchor: 'start', ...hf }));
    add(mathText(hx + (P ? 62 : 84), P ? 258 : 384, `+ {d2:d} ${FRAC}`, { size: hs, anchor: 'start', ...hf }));
    if (P) k.btn = { x: W - 30, y: 196 };
  }
}
