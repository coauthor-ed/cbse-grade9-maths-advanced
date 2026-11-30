/**
 * ShiftSubtractScene - L01 s03 (blk-l01-s03, 3 beats). Shift and subtract with numbers, on ProgKit shiftRows.
 *   b0 row S = 1 + 2 + 4 + 8 + 16; row 2S = 2 + 4 + 8 + 16 + 32 fades in under it and slides one place to the right
 *      (0.6 s); arrows 'x 2' (series-2) from each term of S to the term of 2S under and right of it.
 *   b1 the matching columns 2, 4, 8, 16 are ringed in pairs (series-1), one after another; 1 and 32 dimmed.
 *   b2 the matches fade and are struck; 1 and 32 stay bright (ringed); 2S - S = 32 - 1; S = 31 (31 the hero, series-3).
 * Every beat paints from its own state (cold start safe). Replay inside the figure. Colours: ProgKit roles only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { tagTop } from 'simulations/base/kit/SimNarration.js';
import { PROG_KIT_CSS, mathText, shiftRows, pkButton, REPLAY_ICON, DIM } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const ROW_S = ['1', '2', '4', '8', '16'];
const ROW_2S = ['2', '4', '8', '16', '32'];
const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];

const CSS = `
.ss-slide { position: absolute; inset: 0; pointer-events: none; }
.ss-slide.ss-go { animation: ss-slide 1s ease both; animation-delay: var(--d, 0s); }
@keyframes ss-slide { 0% { opacity: 0; transform: translateX(var(--sx)); } 35% { opacity: 1; transform: translateX(var(--sx)); } 100% { opacity: 1; transform: none; } }
.ss-pair { position: absolute; transform: translate(-50%, -50%); box-sizing: border-box; pointer-events: none;
  border: 3.5px solid var(--sim-series-1); border-radius: calc(14px * var(--look-radius, 1)); }
.ss-fade { animation: ss-fade 0.5s ease both; animation-delay: var(--d, 0s); }
@keyframes ss-fade { from { opacity: 1; } }
.ss-fade::after { transform-origin: left; animation: ss-strike 0.4s ease both; animation-delay: var(--d, 0s); }
@keyframes ss-strike { from { transform: rotate(-14deg) scaleX(0); } }
@media (prefers-reduced-motion: reduce) { .ss-slide.ss-go, .ss-fade, .ss-fade::after { animation: none; } }
`;

export class ShiftSubtractScene extends SvgScene {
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
  static ARIA_LABEL = 'Shift and subtract. Row S is 1 + 2 + 4 + 8 + 16. Row 2S is 2 + 4 + 8 + 16 + 32, written one place to the right, so 2, 4, 8 and 16 sit one under the other. Subtracting, the matching numbers cancel and only 32 and 1 are left: 2S - S = 32 - 1, so S = 31.';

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

  paint(st) {
    const out = { svg: '', over: '' };
    const add = (r) => { out.svg += r.svg ?? ''; out.over += r.over ?? ''; };
    const P = st.portrait, v = this.view, a = this.anim;
    // Layout: landscape size 28, labels 'S =' / '2S ='; portrait size 26, labels 'S' / '2S' (six columns fill 390).
    const L = P
      ? { size: 26, colW: 36, jw: 22, labW: 40, ya: 56, dy: 80, labs: ['S', '2S'] }
      : { size: 30, colW: 54, jw: 28, labW: 73, ya: 140, dy: 110, labs: ['S =', '2S ='] };
    L.x0 = (st.W - (L.labW + 6 * L.colW + 5 * L.jw)) / 2 + L.labW;
    const yb = L.ya + L.dy, step = L.colW + L.jw;
    const base = { x: L.x0, y: L.ya, dy: L.dy, size: L.size, colW: L.colW, jw: L.jw };
    const sA = {}, sB = {}, cA = {}, cB = {};
    if (v === 1) { sA[0] = `opacity:${DIM}`; sB[4] = `opacity:${DIM}`; }
    if (v === 0 && a) ROW_S.forEach((_, i) => { cA[i] = 'pk-pop'; sA[i] = `--d:${(i * 0.08).toFixed(2)}s`; });
    if (v === 2 && a) [0, 1, 2, 3].forEach((i) => { cA[i + 1] = 'ss-fade'; cB[i] = 'ss-fade'; sA[i + 1] = sB[i] = `--d:${(0.1 + i * 0.12).toFixed(2)}s`; });
    const cancel = v === 2 ? [1, 2, 3, 4] : null, left = v === 2 ? [[0, 0], [1, 4]] : null;
    // Row S and row 2S come from two calls (same columns), so row 2S can slide on its own.
    const rA = shiftRows(ROW_S, [], { ...base, cancel, left, cls: { a: cA }, style: { a: sA } });
    const rB = shiftRows([], ROW_2S, { ...base, cancel, left, cls: { b: cB }, style: { b: sB } });
    // b0 names the second row and b2 the first; b1 (the matching columns) leaves both untagged.
    if (v !== 1) { rA.over = tagTop(rA.over, 'first-row'); rB.over = tagTop(rB.over, 'second-row'); }
    add(rA);
    const slide = v === 0 && a;
    add({ over: `<div class="ss-slide${slide ? ' ss-go' : ''}" style="--sx:${n1(-step)}px;--d:0.35s">${rB.over}</div>` });
    // Row labels (S in series-3 by parts).
    const lx = L.x0 - L.size * 0.3;
    L.labs.forEach((l, k) => add(mathText(lx, k ? yb : L.ya, l, { size: L.size, anchor: 'end', parts: true, dim: v === 1 })));
    const A = rA.A, B = rB.B;

    if (v === 0) {
      // Each term of S times 2 is the term of 2S below and one place right.
      const t0 = a ? 1.35 : 0, col = 'var(--sim-series-2)';
      A.forEach((c, i) => {
        const b = B[i], x1 = c.cx + L.colW * 0.12, y1 = c.bottom + 5, x2 = b.cx - L.colW * 0.12, y2 = b.top - 5;
        const ux = x2 - x1, uy = y2 - y1, ul = Math.hypot(ux, uy), hx = ux / ul, hy = uy / ul, hl = 10;
        const p1 = `${n1(x2 - hl * hx + hl * 0.55 * hy)} ${n1(y2 - hl * hy - hl * 0.55 * hx)}`, p2 = `${n1(x2 - hl * hx - hl * 0.55 * hy)} ${n1(y2 - hl * hy + hl * 0.55 * hx)}`;
        const d = (t0 + i * 0.08).toFixed(2);
        out.svg += `<path d="M${n1(x1)} ${n1(y1)}L${n1(x2)} ${n1(y2)}"${a ? ' class="sv-draw"' : ''} style="fill:none;stroke:${col};stroke-width:3.5;stroke-linecap:round;--len:${Math.round(ul)};--dur:0.3s;--d:${d}s"/>`
          + `<path d="M${p1}L${n1(x2)} ${n1(y2)}L${p2}"${a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:${col};stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round;--d:${(+d + 0.25).toFixed(2)}s"/>`;
      });
      // One label for all arrows, left of the first arrow (in the empty place the shift leaves).
      const f = A[0], g = B[0];
      add(mathText((f.cx + g.cx) / 2 - L.colW * 0.55, (f.bottom + g.top) / 2, '* 2', { size: P ? 26 : 30, tone: 'r', anchor: 'end', cls: a ? 'pk-in' : '', style: a ? `--d:${(t0 + 0.2).toFixed(2)}s` : '' }));
    } else if (v === 1) {
      // The four matching columns, ringed in pairs one after another.
      [1, 2, 3, 4].forEach((c, k) => {
        const x = A[c].cx, top = A[c].top - 8, bot = B[c - 1].bottom + 8;
        add({ over: `<span class="ss-pair${a ? ' pk-in' : ''}" style="left:${n1(x)}px;top:${n1((top + bot) / 2)}px;width:${n1(L.colW + 14)}px;height:${n1(bot - top)}px;--d:${(0.2 + k * 0.45).toFixed(2)}s"></span>` });
      });
    } else {
      const d = a ? 0.8 : 0;
      add(mathText(st.W / 2, P ? 206 : 332, '2S - S = 32 - 1', { size: P ? 30 : 40, parts: true, cls: a ? 'pk-in' : '', style: a ? `--d:${d}s` : '' }));
      add(mathText(st.W / 2 - (P ? 14 : 0), P ? 264 : 414, 'S = {total:31}', { size: P ? 50 : 68, parts: true, cls: a ? 'pk-in' : '', style: a ? `--d:${(d + 0.35).toFixed(2)}s` : '' }));
    }
    out.over += pkButton('replay', P ? REPLAY_ICON : 'Replay', st.W - (P ? 30 : 62), st.H - 30, { icon: P, aria: 'Replay' });
    this.anim = false;
    return out;
  }
}
