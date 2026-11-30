/**
 * PowersScene - L02 blk-l02-s04 (3 beats). The powers x, x^2, ..., x^6 as bars on a value line (flat, square ends, to scale,
 * a value label on every bar; a tiny bar is at least 3 px tall). Landscape: vertical bars side by side; portrait: rows.
 *   b0 x = 0.5: 0.5, 0.25, 0.125, 0.0625, 0.031, 0.016, each smaller; the chain x > x^2 > x^3 > x^4 > ... with a tick.
 *      A small x line (-1 to 2) marks x = 0.5 inside 0 < x < 1.
 *   b1 x = 2: 2, 4, 8, 16, 32, 64 on a new scale (the axis now reads 64); the chain struck through with a cross.
 *   b2 x = -0.5: -0.5, 0.25, -0.125, 0.0625, -0.031, 0.016: the 0 line moves to the middle, bars swap sides and shrink;
 *      "x > x^2" struck (-0.5 < 0.25); the band -1 < x < 1 shaded on the x line (the hero) and "gets closer to 0".
 * Every beat paints from its own state. Skip / Replay inside the figure. ProgKit colours: the powers are terms (series-1).
 * ASCII only.
 */
import { SvgScene, shade } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, mathText, mathW, mark, pkButton, REPLAY_ICON, roleCol } from '../shared/ProgKit.js';
import { word } from './AntRuler.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const XS = [0.5, 2, -0.5];
const XL = ['0.5', '2', '-0.5'];
const LABELS = [
  ['0.5', '0.25', '0.125', '0.0625', '0.031', '0.016'],
  ['2', '4', '8', '16', '32', '64'],
  ['-0.5', '0.25', '-0.125', '0.0625', '-0.031', '0.016'],
];
const MAXV = [0.5, 64, 0.5];
const BAR_T = 0.3;
const RUN = [0.2 + 6 * BAR_T + 0.6, 0.2 + 6 * BAR_T + 0.6, 0.2 + 6 * BAR_T + 0.8];
const CHAIN = 'x > x^2 > x^3 > x^4 > ...';

const CSS = `
svg .pw-up, svg .pw-down, svg .pw-left { transform-box: fill-box; animation: pw-y 0.4s ease-out both; animation-delay: var(--d, 0s); }
svg .pw-up { transform-origin: bottom; }
svg .pw-down { transform-origin: top; }
svg .pw-left { transform-origin: right; animation-name: pw-x; }
@keyframes pw-y { from { transform: scaleY(0); } }
@keyframes pw-x { from { transform: scaleX(0); } }
@media (prefers-reduced-motion: reduce) { svg .pw-up, svg .pw-down, svg .pw-left { animation: none; } }
`;

export class PowersScene extends SvgScene {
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
  static ARIA_LABEL = 'Bars for the powers of x, from x to x to the 6. For x = 0.5 they are 0.5, 0.25, 0.125, 0.0625, 0.031, 0.016, each smaller, so x > x squared > x cubed and so on. For x = 2 they are 2, 4, 8, 16, 32, 64 and grow, so that chain is false. For x = -0.5 they are -0.5, 0.25, -0.125, 0.0625 and so on: they swap between below and above 0 and shrink. x > x squared is false, as -0.5 < 0.25, but for -1 < x < 1 the powers get closer and closer to 0.';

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
    this._onAnimEnd = () => {
      if (!this.going) return;
      const live = (this.root.getAnimations?.({ subtree: true }) ?? []).some((an) => an.playState === 'running');
      if (!live) { this.stopGo?.(); this.going = false; this.anim = false; this.repaint(); }
    };
    this.root.addEventListener('animationend', this._onAnimEnd);
  }

  destroy() {
    this.root?.removeEventListener('click', this._onClick);
    this.root?.removeEventListener('animationend', this._onAnimEnd);
    super.destroy();
  }

  css() { return PROG_KIT_CSS + CSS; }

  get view() { return Math.max(0, Math.min(2, this.stepIndex ?? 0)); }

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
    const v = this.view, P = st.portrait;
    const k = { W: st.W, H: st.H, P, a: this.anim, add, v };
    this.paintHead(k);
    if (P) this.paintRows(k); else this.paintCols(k);
    const x = st.W - (P ? 30 : 62), y = 30;
    out.over += this.going
      ? pkButton('skip', 'Skip', P ? st.W - 46 : x, y, { aria: 'Skip' })
      : pkButton('replay', P ? REPLAY_ICON : 'Replay', x, y, { icon: P, aria: 'Replay' });
    this.anim = false;
    return out;
  }

  fade(k, d) { return k.a ? { cls: 'pk-in', style: `--d:${d.toFixed(2)}s` } : {}; }

  /** x = .., the chain (tick / struck), the band and the small x line. */
  paintHead(k) {
    const { W, P, v, add } = k;
    const hd = 0.2 + 6 * BAR_T;
    add(mathText(P ? 14 : 24, P ? 26 : 40, `x = ${XL[v]}`, { size: P ? 34 : 44, anchor: 'start' }));
    if (v === 2) add(mathText(P ? 14 : 532, P ? 290 : 100, '-1 < x < 1', { size: P ? 28 : 36, anchor: P ? 'start' : 'end', color: 'var(--sim-accent)', ...this.fade(k, hd + 0.2) }));
    // The chain line.
    const cy = P ? 66 : 100, cs = P ? 28 : 30, cx = P ? 14 : 24;
    const src = v === 2 ? 'x > x^2' : CHAIN, cw = mathW(src, cs);
    add(mathText(cx, cy, src, { size: cs, anchor: 'start', dim: v === 1, narr: v === 2 ? 'chain' : null, ...this.fade(k, hd) }));
    const mx = cx + cw + (P ? 22 : 26);
    add(mark(mx, cy, v === 0 ? 'fits' : 'fails', { r: P ? 14 : 17, d: k.a ? hd + 0.2 : undefined, cls: k.a ? 'pk-mark' : '' }));
    if (v > 0) add({ svg: `<path d="M${cx - 4} ${cy + 2}L${n1(cx + cw + 4)} ${cy - 4}"${v === 2 ? ' data-narr="chain"' : ''}${k.a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:var(--sim-label);stroke-width:3;--d:${(hd + 0.2).toFixed(2)}s"/>` });
    if (v === 2) add(mathText(mx + (P ? 24 : 30), cy, '{t:-0.5} < 0.25', { size: cs, anchor: 'start', ...this.fade(k, hd + 0.3) }));
    if (P) return;
    // The x line, -1 to 2, landscape only, beside x = ..: the band of this beat shaded, a dot at x.
    const l = 214, r = 398, X = (u) => l + ((u + 1) / 3) * (r - l), y = 36;
    let svg = '';
    if (v !== 1) {
      const b0 = v === 0 ? 0 : -1, c = v === 0 ? 'var(--sim-series-1)' : 'var(--sim-accent)';
      svg += `<rect x="${n1(X(b0))}" y="${y - 9}" width="${n1(X(1) - X(b0))}" height="18" style="fill:color-mix(in oklab, ${c} 30%, transparent)"/>`;
    }
    svg += `<path d="M${l} ${y}H${r}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:2"/>`;
    [-1, 0, 1, 2].forEach((u) => { svg += `<path d="M${n1(X(u))} ${y - 7}v14" style="fill:none;stroke:var(--sim-label-muted);stroke-width:2"/>`; });
    svg += `<circle cx="${n1(X(XS[v]))}" cy="${y}" r="7" style="fill:var(--sim-series-1);stroke:${shade('var(--sim-series-1)', 70)};stroke-width:2"/>`;
    add({ svg });
    [-1, 0, 1, 2].forEach((u) => add(mathText(X(u), y + 24, String(u), { size: 26, color: 'var(--sim-label-muted)' })));
    void W;
  }

  bar(k, x, y, w, h, cls, d) {
    const c = roleCol('term');
    return `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}"${k.a ? ` class="${cls}"` : ''} style="fill:color-mix(in oklab, ${c} 34%, var(--sim-bg-surface));stroke:${shade(c, 70)};stroke-width:2;--d:${d.toFixed(2)}s"/>`;
  }

  /** Landscape: six vertical bars. */
  paintCols(k) {
    const { v, add } = k;
    const neg = v === 2, zy = neg ? 292 : 414, span = neg ? 100 : 236;
    const x0 = 72, colW = 78, bw = 46, axX = 56;
    const Y = (val) => zy - (val / MAXV[v]) * span;
    let svg = `<path d="M${axX} ${neg ? zy - span - 8 : zy - span - 8}V${neg ? zy + span + 8 : zy}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:2"/>`
      + `<path d="M${axX - 6} ${n1(Y(MAXV[v]))}H${axX}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:2"/>`
      + `<path d="M${axX - 6} ${zy}H${x0 + colW * 6}" style="fill:none;stroke:var(--sim-label);stroke-width:2.5"/>`;
    add(mathText(axX - 10, zy, '0', { size: 26, anchor: 'end', color: 'var(--sim-label-muted)' }));
    if (!neg) add(mathText(axX - 10, Y(MAXV[v]), MAXV[v] === 64 ? '64' : '0.5', { size: 26, anchor: 'end', color: 'var(--sim-label-muted)' }));
    for (let i = 0; i < 6; i++) {
      const val = Math.pow(XS[v], i + 1), cx = x0 + colW * i + colW / 2, d = 0.2 + i * BAR_T;
      const h = Math.max(3, Math.abs(Y(val) - zy)), up = val > 0;
      svg += this.bar(k, cx - bw / 2, up ? zy - h : zy, bw, h, up ? 'pw-up' : 'pw-down', d);
      add(mathText(cx, up ? zy - h - 18 : zy + h + 18, LABELS[v][i], { size: i === 0 ? 30 : 26, ...this.fade(k, d + 0.2) }));
      add(mathText(cx, 450, i ? `x^${i + 1}` : 'x', { size: 26, color: 'var(--sim-label-muted)' }));
    }
    add({ svg });
    if (neg) add(word(532, 206, 'gets closer to 0', { size: 28, anchor: 'end', color: 'var(--sim-accent)', ...this.fade(k, RUN[2] - 0.6) }));
  }

  /** Portrait: six rows, bars to the right (or left of 0 for a negative power). */
  paintRows(k) {
    const { v, add } = k;
    const neg = v === 2, zx = neg ? 236 : 76, span = neg ? 112 : 236;
    const y0 = 102, row = 31, bh = 20, X = (val) => zx + (val / MAXV[v]) * span;
    let svg = `<path d="M${zx} ${y0 - row / 2 - 4}V${y0 + 5 * row + row / 2}" style="fill:none;stroke:var(--sim-label);stroke-width:2.5"/>`;
    for (let i = 0; i < 6; i++) {
      const val = Math.pow(XS[v], i + 1), y = y0 + i * row, d = 0.2 + i * BAR_T;
      const w = Math.max(3, Math.abs(X(val) - zx)), right = val > 0;
      svg += this.bar(k, right ? zx : zx - w, y - bh / 2, w, bh, right ? 'pk-growx' : 'pw-left', d);
      add(mathText(right ? zx + w + 8 : zx - w - 8, y, LABELS[v][i], { size: 26, anchor: right ? 'start' : 'end', ...this.fade(k, d + 0.2) }));
      add(mathText(16, y, i ? `x^${i + 1}` : 'x', { size: 26, anchor: 'start', color: 'var(--sim-label-muted)' }));
    }
    add({ svg });
    const by = y0 + 6 * row + 4;
    if (neg) add(word(358, by + 4, 'gets closer to 0', { size: 26, anchor: 'end', color: 'var(--sim-accent)', ...this.fade(k, RUN[2] - 0.6) }));
    else {
      add(mathText(zx, by, '0', { size: 26, color: 'var(--sim-label-muted)' }));
      add(mathText(zx + span, by, v === 1 ? '64' : '0.5', { size: 26, color: 'var(--sim-label-muted)' }));
      svg = `<path d="M${zx + span} ${y0 - row / 2}V${by - 14}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:1.5;stroke-dasharray:4 5"/>`;
      add({ svg });
    }
  }
}
