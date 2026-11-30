/**
 * LimitBarsScene - L02 blk-l02-s05 (2 beats). The sum to infinity of 3 + 1.5 + 0.75 + ... (a = 3, r = 1/2).
 *   b0 a column chart on graph paper: the running totals S_1..S_8 (3, 4.5, 5.25, 5.625, 5.8125, 5.906, 5.953, 5.977)
 *      rise one by one, to scale, under a dashed accent line at 6. Under each bar r^n (1/2, 1/4, ... 1/256) in the
 *      ratio colour; the gap from each bar to the line (6 x r^n) is a thin ratio-coloured stroke, so the gap shrinks
 *      with r^n.
 *   b1 the formula S = a / (1 - r) is the hero card, -1 < r < 1 under it; the chart shrinks and dims beside it, the line
 *      stays lit and carries 3 / (1 - 1/2) = 6.
 * Every beat paints from its own state. Skip / Replay inside the figure. ProgKit colours only. ASCII only.
 */
import { SvgScene, fill, shade } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, DIM, mathText, formulaCard, roleCol, pkButton, REPLAY_ICON } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const LIMIT = 6;
const TOTALS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => LIMIT * (1 - 0.5 ** n));
const POWERS = ['1/2', '1/4', '1/8', '1/16', '1/32', '1/64', '1/128', '1/256'];
const T0 = 0.3, STEP = 0.36;
const RUN = [T0 + 8 * STEP + 0.4, 1.2];

const CSS = `
svg .lb-growy { transform-box: fill-box; transform-origin: bottom; animation: lb-growy 0.4s ease-out both; animation-delay: var(--d, 0s); }
@keyframes lb-growy { from { transform: scaleY(0); } }
@media (prefers-reduced-motion: reduce) { svg .lb-growy { animation: none; } }
`;

export class LimitBarsScene extends SvgScene {
  static WIDTH = 560;
  static HEIGHT = 490;
  static PORTRAIT_WIDTH = 390;
  static PORTRAIT_HEIGHT = 330;
  static MIN_SCALE = 0.62;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 2: MAIN };
  static ARIA_LABEL = 'Bars for the running totals of 3 + 1.5 + 0.75 + ..., a = 3, r = 1/2: 3, 4.5, 5.25, 5.625 and on, each closer to a dashed line at 6. Under the bars r to the n: 1/2, 1/4, 1/8 down to 1/256. Then the formula S = a over 1 - r, only when -1 < r < 1; 3 over 1 - 1/2 = 6.';

  async setup() {
    this.anim = false;
    this.going = false;
    this.stopGo = null;
    await super.setup();
    this._onClick = (e) => {
      const b = e.target?.closest?.('[data-act]');
      if (!b || b.disabled) return;
      if (b.dataset.act === 'replay') { this.kick(); this.repaint(); }
      if (b.dataset.act === 'skip') { this.stopGo?.(); this.going = false; this.anim = false; this.repaint(); }
    };
    this.root.addEventListener('click', this._onClick);
  }

  destroy() {
    this.root?.removeEventListener('click', this._onClick);
    super.destroy();
  }

  css() { return PROG_KIT_CSS + CSS; }

  get view() { return Math.max(0, Math.min(1, this.stepIndex ?? 0)); }

  enter() { this.kick(); }

  kick() {
    this.stopGo?.();
    this.anim = !reduced();
    this.going = this.anim;
    if (this.going) this.stopGo = this.after(RUN[this.view], () => { this.going = false; this.anim = false; this.repaint(); });
  }

  stageHeight(st) { return st.portrait ? (this.constructor.PORTRAIT_HEIGHT - 24) : (this.constructor.HEIGHT - 24); }

  paint(st) {
    const out = { svg: '', over: '' };
    const add = (r) => { out.svg += r.svg ?? ''; out.over += r.over ?? ''; };
    const k = { W: st.W, H: st.H, P: st.portrait, a: this.anim, add };
    if (this.view === 0) this.paintBars(k); else this.paintFormula(k);
    const P = k.P, x = st.W - (P ? 30 : 62), y = 30;
    out.over += this.going
      ? pkButton('skip', 'Skip', P ? st.W - 46 : x, y, { aria: 'Skip' })
      : pkButton('replay', P ? REPLAY_ICON : 'Replay', x, y, { icon: P, aria: 'Replay' });
    this.anim = false;
    return out;
  }

  fade(k, d) { return k.a ? { cls: 'pk-in', style: `--d:${d.toFixed(2)}s` } : {}; }

  /**
   * chart(k, g): bars for S_1..S_8 between g.x0 and g.x1, baseline g.yb, g.u px per unit; the dashed line at 6.
   * g.gaps: the ratio-coloured gap strokes; g.dim: bars at DIM; g.grow: animate.
   */
  chart(k, g) {
    const { add } = k;
    const slot = (g.x1 - g.x0) / 8, bw = slot * g.bar, c = roleCol('total'), yOf = (v) => g.yb - v * g.u;
    let svg = '';
    // Axis: a base line and the dashed line at 6 (accent).
    svg += `<path d="M${n1(g.x0 - 8)} ${n1(g.yb)}H${n1(g.x1)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:2.5"/>`;
    TOTALS.forEach((t, i) => {
      const cx = g.x0 + slot * (i + 0.5), top = yOf(t), d = T0 + i * STEP;
      const anim = g.grow ? ` class="lb-growy"` : '';
      svg += `<rect x="${n1(cx - bw / 2)}" y="${n1(top)}" width="${n1(bw)}" height="${n1(g.yb - top)}"${anim} ${fill(c, `stroke:${shade(c, 70)};stroke-width:1.5;--d:${d.toFixed(2)}s${g.dim ? `;opacity:${DIM}` : ''}`)}/>`;
      if (g.gaps) {
        svg += `<path d="M${n1(cx)} ${n1(top - 3)}V${n1(yOf(LIMIT) + 3)}"${g.grow ? ' class="pk-svgin"' : ''} style="fill:none;stroke:var(--sim-series-2);stroke-width:4;stroke-linecap:round;--d:${(d + 0.3).toFixed(2)}s"/>`;
      }
      if (g.powers) add(mathText(cx, g.yb + g.pDy, POWERS[i], { size: g.pSize, tone: 'r', ...(g.grow ? this.fade(k, d + 0.2) : {}) }));
    });
    svg += `<path d="M${n1(g.x0 - 8)} ${n1(yOf(LIMIT))}H${n1(g.x1)}" style="fill:none;stroke:var(--sim-accent);stroke-width:3.5;stroke-dasharray:10 7"/>`;
    add({ svg });
    return { yOf, slot };
  }

  paintBars(k) {
    const { P, a, add } = k;
    const g = P
      ? { x0: 62, x1: 366, yb: 214, u: 24, bar: 0.66, pDy: 46, pSize: 34 }
      : { x0: 84, x1: 540, yb: 360, u: 44, bar: 0.66, pDy: 50, pSize: 42 };
    const ch = this.chart(k, { ...g, gaps: true, powers: true, grow: a });
    // The line's value and the r^n row's name, at the left.
    add(mathText(g.x0 - 22, ch.yOf(LIMIT), '6', { size: P ? 32 : 40, color: 'var(--sim-accent)' }));
    add(mathText(g.x0 - 22, g.yb, '0', { size: 28, color: 'var(--sim-label-muted)' }));
    add(mathText(g.x0 - (P ? 34 : 42), g.yb + g.pDy, 'r^n', { size: P ? 30 : 36, tone: 'r' }));
  }

  paintFormula(k) {
    const { P, add } = k;
    // The hero card: S = a / (1 - r), the condition under it.
    const cf = this.fade(k, 0.1);
    add(formulaCard(['S = {a}/{1 - r}', '-1 < r < 1'], P
      ? { cx: 172, y: 10, w: 250, size: 36, tone: 'total', hero: true, cls: cf.cls }
      : { x: 18, y: 104, w: 290, size: 48, tone: 'total', hero: true, cls: cf.cls }));
    // The chart, small and dimmed; the line lit, carrying 3 / (1 - 1/2) = 6.
    const g = P
      ? { x0: 34, x1: 214, yb: 296, u: 17, bar: 0.6 }
      : { x0: 340, x1: 540, yb: 446, u: 40, bar: 0.6 };
    const ch = this.chart(k, { ...g, dim: true });
    const ly = ch.yOf(LIMIT), lab = '{3}/{1 - 1/2} = 6', lf = this.fade(k, 0.6);
    if (P) add(mathText(g.x1 + 12, ly, lab, { size: 30, anchor: 'start', color: 'var(--sim-accent)', ...lf }));
    else add(mathText((g.x0 + g.x1) / 2 - 6, ly - 70, lab, { size: 46, color: 'var(--sim-accent)', ...lf }));
  }
}
