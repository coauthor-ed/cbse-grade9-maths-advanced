/**
 * RunningTotalScene - L01 blk-l01-s12 (2 beats). 2 + 6 + 18 + ... adds up to 728: how many terms?
 *   b0 term chips 2 + 6 + 18 + ... with arcs x 3; a running-total bar (ProgKit totalBar, to scale, 0 to 728) grows term by
 *      term; the running totals 2, 8, 26, 80, 242, 728 sit in a row above it, each with a leader to its point on the bar
 *      (the first three crowd the left end: that is the growth); a dashed line at 728. The line 3^n = 729.
 *   b1 the six terms 2 + 6 + 18 + 54 + 162 + 486 (t_6 ringed) = 728; 3 x 3 x 3 x 3 x 3 x 3 = 729 with a bracket 3^6;
 *      n = 6 the hero.
 * The bar is to scale: the first two terms share one segment (2 + 6 = 8 is 5 px), so the bar ends exactly on the 728 line.
 * Every beat paints from its own state. Skip / Replay inside the figure. ProgKit colours only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, mathText, mathW, termChips, ratioArc, totalBar, pkButton, REPLAY_ICON } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const TOTALS = [2, 8, 26, 80, 242, 728];
const T0 = 0.7, STEP = 0.4;
const RUN = [T0 + 6 * STEP + 0.3, 1.5];

export class RunningTotalScene extends SvgScene {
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
  static ARIA_LABEL = '2 + 6 + 18 + ..., each term 3 times the one before. The running total grows 2, 8, 26, 80, 242, 728 on a bar up to a dashed line at 728, so 3 to the n = 729. 729 is 3 x 3 x 3 x 3 x 3 x 3, 3 to the 6, so n = 6: 2 + 6 + 18 + 54 + 162 + 486 = 728.';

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

  css() { return PROG_KIT_CSS; }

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
    if (this.view === 0) this.paintGrow(k); else this.paintCount(k);
    const P = k.P, x = st.W - (P ? 30 : 62), y = P ? 30 : st.H - 30;
    out.over += this.going
      ? pkButton('skip', 'Skip', P ? st.W - 46 : x, y, { aria: 'Skip' })
      : pkButton('replay', P ? REPLAY_ICON : 'Replay', x, y, { icon: P, aria: 'Replay' });
    this.anim = false;
    return out;
  }

  fade(k, d) { return k.a ? { cls: 'pk-in', style: `--d:${d.toFixed(2)}s` } : {}; }

  paintGrow(k) {
    const { W, P, a, add } = k;
    // The series, with x 3 arcs.
    const size = P ? 30 : 36, cy = P ? 72 : 104;
    const cls = {}, style = {};
    if (a) { [0, 1, 2, 3].forEach((i) => { cls[i] = 'pk-pop'; style[i] = `--d:${(i * 0.12).toFixed(2)}s`; }); cls.join = 'pk-in'; }
    const ch = termChips(['2', '6', '18', '...'], { x: W / 2 - (P ? 20 : 0), y: cy, size, joiner: '+', gap: size * 1.1, cls, style, narr: 'series' });
    add(ch);
    const lift = P ? 20 : 26, ls = P ? 26 : 28;
    add(ratioArc({ x: ch.at(0).cx, y: ch.at(0).top }, { x: ch.at(1).cx, y: ch.at(1).top }, 'x 3', { lift, size: ls, draw: a, d: 0.4 }));
    add(ratioArc({ x: ch.at(1).cx, y: ch.at(1).top }, { x: ch.at(2).cx, y: ch.at(2).top }, 'x 3', { lift, size: ls, draw: a, d: 0.55 }));
    // The bar, 0 to 728, to scale. Segment k grows at T0 + (k + 1) * STEP (the first one holds 2 and 6).
    const bx = P ? 30 : 50, bw = P ? 326 : 440, by = P ? 192 : 270, bh = P ? 34 : 44;
    const tb = totalBar(728, { x: bx, y: by, w: bw, h: bh, max: 728, ticks: [0], segments: [8, 18, 54, 162, 486], line: 728, label: '', grow: a, d: T0 + STEP });
    add(tb);
    // Running totals in a row above the bar, each with a leader down to its point on the bar.
    const ly = P ? 140 : 204, x0 = bx + (P ? 18 : 30), step = (bx + bw - (P ? 18 : 0) - x0) / 5;
    let svg = '';
    TOTALS.forEach((t, i) => {
      const lx = x0 + i * step, px = tb.xOf(t), d = T0 + i * STEP, last = i === 5;
      svg += `<path d="M${n1(lx)} ${n1(ly + (P ? 16 : 20))}L${n1(px)} ${n1(by - 3)}"${a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:var(--sim-series-3);stroke-width:2;--d:${d.toFixed(2)}s"/>`;
      add(mathText(lx, ly, String(t), { size: last ? (P ? 32 : 38) : (P ? 26 : 28), tone: 'total', ...this.fade(k, d) }));
    });
    add({ svg });
    const eq = this.fade(k, T0 + 6 * STEP);
    add(mathText(W / 2 + (P ? 50 : 0), P ? 278 : 400, '3^n = 729', { size: P ? 36 : 48, ...eq }));
  }

  paintCount(k) {
    const { W, P, a, add } = k;
    const size = P ? 28 : 30, pop = (n, t0) => {
      const cls = {}, style = {};
      if (a) { for (let i = 0; i < n; i++) { cls[i] = 'pk-pop'; style[i] = `--d:${(t0 + i * 0.12).toFixed(2)}s`; } cls.join = 'pk-in'; }
      return { cls, style };
    };
    let last;
    if (P) {
      // Two rows of three: 2 + 6 + 18 + / 54 + 162 + 486 = 728.
      const r1 = termChips(['2', '6', '18'], { x: W / 2 - 40, y: 34, size, joiner: '+', ...pop(3, 0) });
      add(r1);
      add(mathText(r1.at(-1).right + size * 0.55, 34, '+', { size }));
      const r2 = termChips(['54', '162', '486'], { x: W / 2 - 52, y: 92, size, joiner: '+', hero: [2], ...pop(3, 0.36) });
      add(r2); last = r2.at(-1);
    } else {
      const r = termChips(['2', '6', '18', '54', '162', '486'], { x: W / 2, y: 76, size, joiner: '+', tags: ['', '', '', '', '', 't_6'], tagColor: 'var(--sim-label)', hero: [5], ...pop(6, 0) });
      add(r); last = r.at(-1);
    }
    const ty = P ? 92 : 140, tx = P ? last.right + 14 : last.right;
    add(mathText(tx, ty, '= {total:728}', { size: P ? 30 : 36, anchor: P ? 'start' : 'end', ...this.fade(k, 0.8) }));
    // 729 as six threes multiplied: a bracket counts them.
    const ps = P ? 28 : 40, py = P ? 170 : 240, threes = '{r:3} x {r:3} x {r:3} x {r:3} x {r:3} x {r:3}';
    const full = `${threes} = 729`, fw = mathW('3 x 3 x 3 x 3 x 3 x 3 = 729', ps), tw = mathW('3 x 3 x 3 x 3 x 3 x 3', ps);
    const lx = W / 2 - fw / 2;
    add(mathText(lx, py, full, { size: ps, anchor: 'start', ...this.fade(k, 0.9) }));
    const bY = py + ps * 0.62, l = lx + 2, r = lx + tw - 2;
    add({ svg: `<path d="M${n1(l)} ${n1(bY)}v8H${n1(r)}v-8"${a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:var(--sim-series-2);stroke-width:2.5;stroke-linejoin:round;--d:1.1s"/>` });
    add(mathText((l + r) / 2, bY + (P ? 30 : 38), '3^6', { size: P ? 28 : 34, tone: 'r', ...this.fade(k, 1.1) }));
    add(mathText(W / 2 - (P ? 10 : 0), P ? 270 : 390, 'n = 6', { size: P ? 50 : 72, ...this.fade(k, 1.2) }));
  }
}
