/**
 * ShiftSubtractLettersScene - L01 s05 (blk-l01-s05, 3 beats). Shift and subtract with letters: the same picture as
 * ShiftSubtractScene (s03), with letter chips.
 *   b0 row S_n = a + ar + ar^2 + ... + ar^(n-1); row rS_n = ar + ar^2 + ... + ar^(n-1) + ar^n fades in under it and slides
 *      one place right; arrows 'x r' (series-2) from each term to the term below and right of it.
 *   b1 the middle columns fade and are struck; a and ar^n stay bright (ringed); S_n - rS_n = a - ar^n.
 *   b2 rows dimmed; S_n(1 - r) = a(1 - r^n); the hero card S_n = a(1 - r^n)/(1 - r), r not 1 (stacked fraction).
 * Columns: each as wide as its widest chip (ProgKit shiftRows has one width for all columns, too wide for ar^(n-1)).
 * A phone too narrow for six columns drops the ar^2 column (the dots still stand for it).
 * Every beat paints from its own state (cold start safe). Replay inside the figure. Colours: ProgKit roles only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, mathHtml, mathText, mathW, termChips, formulaCard, pkButton, REPLAY_ICON } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const NE = '\u2260';

const CSS = `
.ss-slide { position: absolute; inset: 0; pointer-events: none; }
.ss-slide.ss-go { animation: ss-slide 1s ease both; animation-delay: var(--d, 0s); }
@keyframes ss-slide { 0% { opacity: 0; transform: translateX(var(--sx)); } 35% { opacity: 1; transform: translateX(var(--sx)); } 100% { opacity: 1; transform: none; } }
.ss-fade { animation: ss-fade 0.5s ease both; animation-delay: var(--d, 0s); }
@keyframes ss-fade { from { opacity: 1; } }
.ss-fade::after { transform-origin: left; animation: ss-strike 0.4s ease both; animation-delay: var(--d, 0s); }
@keyframes ss-strike { from { transform: rotate(-14deg) scaleX(0); } }
.pk-card .ss-cond { font-size: 0.62em; margin-left: 0.7em; }
@media (prefers-reduced-motion: reduce) { .ss-slide.ss-go, .ss-fade, .ss-fade::after { animation: none; } }
`;

export class ShiftSubtractLettersScene extends SvgScene {
  static WIDTH = 560;
  static HEIGHT = 490;
  static PORTRAIT_WIDTH = 390;
  static PORTRAIT_HEIGHT = 330;
  static MIN_SCALE = 0.62;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 3: MAIN };
  static ARIA_LABEL = 'Shift and subtract for any GP. Row S n is a + ar + ar squared + ... + ar to the n - 1. Row r S n is ar + ar squared + ... + ar to the n - 1 + ar to the n, written one place to the right. The middle terms cancel: S n - r S n = a - ar to the n. So S n = a(1 - r to the n) over (1 - r), when r is not 1.';

  async setup() {
    this.anim = false;
    await super.setup();
    this._onClick = (e) => {
      const b = e.target?.closest?.('[data-act]');
      if (!b || b.disabled) return;
      if (b.dataset.act === 'replay') { this.anim = !reduced(); this.repaint(); }
    };
    this.root.addEventListener('click', this._onClick);
  }

  destroy() {
    this.root?.removeEventListener('click', this._onClick);
    super.destroy();
  }

  css() { return PROG_KIT_CSS + CSS; }

  get view() { return Math.max(0, Math.min(2, this.stepIndex ?? 0)); }

  enter() { this.anim = !reduced(); }

  stageHeight(st) { return st.portrait ? (this.constructor.PORTRAIT_HEIGHT - 24) : (this.constructor.HEIGHT - 24); }

  /** Column layout: { cols: [{ x, w }], A, B, x0 } for rows A (from column 0) and B (from column 1). */
  layout(W, size, jw, labW, full) {
    const A = full ? ['a', 'ar', 'ar^2', '...', 'ar^(n-1)'] : ['a', 'ar', '...', 'ar^(n-1)'];
    const B = full ? ['ar', 'ar^2', '...', 'ar^(n-1)', 'ar^n'] : ['ar', '...', 'ar^(n-1)', 'ar^n'];
    const pad = size * 0.24, cw = (t) => (t === '...' ? size * 1.4 : Math.max(size * 1.4, mathW(t, size) + pad * 2));
    const n = A.length + 1, ws = [];
    for (let c = 0; c < n; c++) ws.push(Math.max(c < A.length ? cw(A[c]) : 0, c >= 1 ? cw(B[c - 1]) : 0));
    const total = labW + ws.reduce((s, w) => s + w, 0) + jw * (n - 1);
    let x = (W - total) / 2 + labW;
    const cols = ws.map((w) => { const c = { x: x + w / 2, w }; x += w + jw; return c; });
    return { A, B, cols, total, x0: (W - total) / 2 + labW };
  }

  /** One row of chips at its columns, with '+' joiners. Returns { over, boxes }. */
  row(terms, L, c0, y, o) {
    let over = '';
    const boxes = [];
    terms.forEach((t, i) => {
      const c = L.cols[c0 + i];
      const cls = o.cls?.[i] ?? '', style = o.style?.[i] ?? '';
      const r = termChips([t], { x: c.x, y, size: o.size, colW: c.w, dotsW: c.w, dim: o.dim, cls: { 0: cls }, style: { 0: style } });
      over += r.over;
      boxes.push(r.at(0));
      if (i > 0) {
        const p = L.cols[c0 + i - 1];
        over += mathText((p.x + p.w / 2 + c.x - c.w / 2) / 2, y, '+', { size: o.size, dim: o.dim }).over;
      }
    });
    return { over, boxes };
  }

  paint(st) {
    const out = { svg: '', over: '' };
    const add = (r) => { out.svg += r.svg ?? ''; out.over += r.over ?? ''; };
    const P = st.portrait, v = this.view, a = this.anim, W = st.W;
    const size = P ? 26 : 28, jw = P ? 20 : 22, labs = P ? ['S_n', 'rS_n'] : ['S_n =', 'rS_n ='];
    const labW = mathW(labs[1], size) + 10;
    let L = this.layout(W, size, jw, labW, true);
    if (L.total > W - 8) L = this.layout(W, size, jw, labW, false);
    const ya = P ? 50 : 120, yb = ya + (P ? 78 : 106), last = L.B.length - 1;
    const mid = (k) => k >= 1 && k <= L.A.length - 1;      // a column where both rows have a term
    const cA = {}, sA = {}, cB = {}, sB = {};
    if (v === 0 && a) L.A.forEach((_, i) => { cA[i] = 'pk-pop'; sA[i] = `--d:${(i * 0.08).toFixed(2)}s`; });
    if (v >= 1) {
      L.A.forEach((_, i) => { if (mid(i)) cA[i] = 'pk-chip--gone'; });
      L.B.forEach((_, i) => { if (i < last) cB[i] = 'pk-chip--gone'; });
      cA[0] = 'pk-chip--hero'; cB[last] = 'pk-chip--hero';
      if (v === 1 && a) L.A.forEach((_, i) => { if (mid(i)) { const d = `--d:${(0.1 + (i - 1) * 0.12).toFixed(2)}s`; cA[i] += ' ss-fade'; cB[i - 1] += ' ss-fade'; sA[i] = sB[i - 1] = d; } });
    }
    const dim = v === 2;
    const rA = this.row(L.A, L, 0, ya, { size, cls: cA, style: sA, dim });
    const rB = this.row(L.B, L, 1, yb, { size, cls: cB, style: sB, dim });
    out.over += rA.over;
    const step = L.cols[1].x - L.cols[0].x;
    out.over += `<div class="ss-slide${v === 0 && a ? ' ss-go' : ''}" style="--sx:${n1(-step)}px;--d:0.35s">${rB.over}</div>`;
    labs.forEach((l, k) => add(mathText(L.x0 - 10, k ? yb : ya, l, { size, anchor: 'end', parts: true, dim })));
    const A = rA.boxes, B = rB.boxes;

    if (v === 0) {
      // Each term times r is the term below and one place right (no arrow from or to the dots).
      const t0 = a ? 1.35 : 0, col = 'var(--sim-series-2)';
      A.forEach((c, i) => {
        if (L.A[i] === '...' || L.B[i] === '...') return;
        const b = B[i], x1 = c.cx + c.w * 0.18, y1 = c.bottom + 5, x2 = b.cx - b.w * 0.18, y2 = b.top - 5;
        const ux = x2 - x1, uy = y2 - y1, ul = Math.hypot(ux, uy), hx = ux / ul, hy = uy / ul, hl = 10;
        const p1 = `${n1(x2 - hl * hx + hl * 0.55 * hy)} ${n1(y2 - hl * hy - hl * 0.55 * hx)}`, p2 = `${n1(x2 - hl * hx - hl * 0.55 * hy)} ${n1(y2 - hl * hy + hl * 0.55 * hx)}`;
        const d = (t0 + i * 0.08).toFixed(2);
        out.svg += `<path d="M${n1(x1)} ${n1(y1)}L${n1(x2)} ${n1(y2)}"${a ? ' class="sv-draw"' : ''} style="fill:none;stroke:${col};stroke-width:3.5;stroke-linecap:round;--len:${Math.round(ul)};--dur:0.3s;--d:${d}s"/>`
          + `<path d="M${p1}L${n1(x2)} ${n1(y2)}L${p2}"${a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:${col};stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round;--d:${(+d + 0.25).toFixed(2)}s"/>`;
      });
      const f = A[0], g = B[0];
      add(mathText((f.cx + g.cx) / 2 - f.w * 0.5, (f.bottom + g.top) / 2, '* r', { size: P ? 26 : 30, tone: 'r', anchor: 'end', cls: a ? 'pk-in' : '', style: a ? `--d:${(t0 + 0.2).toFixed(2)}s` : '' }));
    } else if (v === 1) {
      const d = a ? 0.8 : 0;
      add(mathText(W / 2, P ? 222 : 330, 'S_n - rS_n = a - ar^n', { size: P ? 34 : 46, parts: true, cls: a ? 'pk-in' : '', style: a ? `--d:${d}s` : '' }));
    } else {
      const d = a ? 0.2 : 0;
      add(mathText(W / 2, P ? 186 : 290, 'S_n(1 - r) = a(1 - r^n)', { size: P ? 26 : 32, parts: true, cls: a ? 'pk-in' : '', style: a ? `--d:${d}s` : '' }));
      const fs = P ? 34 : 46, line = mathHtml('S_n = {a(1 - r^n)}/{1 - r}', { parts: true }) + `<span class="ss-cond">${mathHtml(`r ${NE} 1`, { parts: true })}</span>`;
      add(formulaCard([line], { html: true, cx: P ? (W - 60) / 2 : 236, y: P ? 208 : 318, w: P ? 270 : 360, size: fs, tone: 'total', hero: true, cls: a ? 'pk-in' : '' }));
      if (a) out.over = out.over.replace('class="pk-card pk-card--hero pk-in" style="', `class="pk-card pk-card--hero pk-in" style="--d:${(d + 0.4).toFixed(2)}s;`);
    }
    out.over += pkButton('replay', P ? REPLAY_ICON : 'Replay', W - (P ? 30 : 62), st.H - 30, { icon: P, aria: 'Replay' });
    this.anim = false;
    return out;
  }
}
