/**
 * RepeatedDigitsScene - L01 blk-l01-s10 (3 beats). 3 + 33 + 333 + ... is not a GP; the GP inside it.
 *   b0 term chips 3 + 33 + 333 + ...; arcs over them: x 11 (fits), then x 11 again with a cross (333 is not 33 x 11: no common
 *      ratio). Under each chip, 9, 99, 999 with an arrow up "x 1/3". Line: 1/3(9 + 99 + 999 + ...).
 *   b1 column subtraction: 10 + 100 + 1000 + ... (series-1, arcs x 10, a GP), minus 1 + 1 + 1 + ... (a bracket: n ones),
 *      a rule, then 9 + 99 + 999 + ...; the line 1/3[(10 + ... + 10^n) - n].
 *   b2 n = 3: 1/3[1110 - 3] = 1/3 x 1107, then = 369 (the hero, series-3); the check 3 + 33 + 333 = 369 with a tick.
 * Every beat paints from its own state. Skip / Replay inside the figure. ProgKit colours only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, mathText, mathW, termChips, ratioArc, mark, pkButton, REPLAY_ICON } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const RUN = [1.6, 1.5, 1.5];

export class RepeatedDigitsScene extends SvgScene {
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
  static ARIA_LABEL = '3 + 33 + 333 is not a GP: 33 is 3 times 11 but 333 is not 33 times 11. Each term is a third of 9, 99, 999. And 9 = 10 - 1, 99 = 100 - 1, 999 = 1000 - 1, so the sum is a third of the GP 10 + 100 + 1000 + ... minus n ones. For n = 3: a third of 1110 - 3 is 369, and 3 + 33 + 333 = 369.';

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
    const k = { W: st.W, H: st.H, P: st.portrait, a: this.anim, add };
    this[['paintThirds', 'paintGP', 'paintCheck'][this.view]](k);
    const P = k.P, x = st.W - (P ? 30 : 62), y = P && this.view > 0 ? 30 : st.H - 30;
    out.over += this.going
      ? pkButton('skip', 'Skip', P ? st.W - 46 : x, y, { aria: 'Skip' })
      : pkButton('replay', P ? REPLAY_ICON : 'Replay', x, y, { icon: P, aria: 'Replay' });
    this.anim = false;
    return out;
  }

  /** A maths line that fades in at d (when animating). */
  line(k, x, y, src, o = {}) {
    k.add(mathText(x, y, src, { ...o, cls: k.a ? 'pk-in' : '', style: k.a ? `--d:${(o.d ?? 0).toFixed(2)}s` : '' }));
  }

  /** Chips in fixed columns (so rows line up); pop in from t0 when animating. */
  row(k, terms, o) {
    const cls = {}, style = {};
    if (k.a && o.t0 != null) terms.forEach((_, i) => { cls[i] = 'pk-pop'; style[i] = `--d:${(o.t0 + i * 0.15).toFixed(2)}s`; });
    if (k.a && o.t0 != null) cls.join = 'pk-in';
    return termChips(terms, { x: o.x ?? k.W / 2, y: o.y, size: o.size, joiner: '+', colW: o.colW, gap: o.gap, dotsW: o.dotsW, tone: o.tone, cls, style, dim: o.dim, hero: o.hero });
  }

  /** An up arrow from (x, y1) to (x, y0), label-muted. */
  upArrow(x, y0, y1, d, a) {
    return `<g${a ? ' class="pk-svgin"' : ''} style="--d:${d.toFixed(2)}s"><path d="M${n1(x)} ${n1(y1)}V${n1(y0 + 2)}M${n1(x - 8)} ${n1(y0 + 12)}L${n1(x)} ${n1(y0 + 2)}L${n1(x + 8)} ${n1(y0 + 12)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:3;stroke-linecap:round;stroke-linejoin:round"/></g>`;
  }

  paintThirds(k) {
    const { W, P, a, add } = k;
    const size = P ? 30 : 42, colW = P ? 74 : 104, gap = P ? 30 : 46, dotsW = P ? 40 : 60;
    const yT = P ? 96 : 150, yB = P ? 204 : 296;
    const top = this.row(k, ['3', '33', '333', '...'], { y: yT, size, colW, gap, dotsW, t0: 0 });
    add(top);
    // No common ratio: x 11 fits once, then fails.
    const A = top.at(0), B = top.at(1), C = top.at(2), lift = P ? 22 : 28, ls = P ? 26 : 28;
    add(ratioArc({ x: A.cx, y: A.top }, { x: B.cx, y: B.top }, 'x 11', { lift, size: ls, draw: a, d: 0.5 }));
    const arc2 = ratioArc({ x: B.cx, y: B.top }, { x: C.cx, y: C.top }, 'x 11', { lift, size: ls, draw: a, d: 0.8 });
    add(arc2);
    add(mark(arc2.apex.x + (P ? 46 : 56), arc2.apex.y - (P ? 12 : 14), 'fails', { r: P ? 14 : 17, d: a ? 1.1 : null }));
    const bot = this.row(k, ['9', '99', '999', '...'], { y: yB, size, colW, gap, dotsW, t0: a ? 1.0 : null });
    add(bot);
    let svg = '';
    [0, 1, 2].forEach((i) => {
      const x = top.at(i).cx;
      svg += this.upArrow(x, top.at(i).bottom + 6, bot.at(i).top - 6, 1.2 + i * 0.1, a);
      add(mathText(x + (P ? 8 : 12), (top.at(i).bottom + bot.at(i).top) / 2, 'x 1/3', { size: P ? 26 : 28, anchor: 'start', color: 'var(--sim-label-muted)', cls: a ? 'pk-in' : '', style: a ? `--d:${(1.2 + i * 0.1).toFixed(2)}s` : '' }));
    });
    add({ svg });
    this.line(k, W / 2 - (P ? 30 : 0), P ? 268 : 400, '1/3(9 + 99 + 999 + ...)', { size: P ? 32 : 42, d: 1.5 });
  }

  paintGP(k) {
    const { W, P, a, add } = k;
    const size = P ? 26 : 34, colW = P ? 76 : 100, gap = P ? 26 : 40, dotsW = P ? 30 : 50;
    const x = W / 2 + (P ? 10 : 14), yA = P ? 78 : 120, yB = P ? 132 : 190, yC = P ? 218 : 302;
    const gp = this.row(k, ['10', '100', '1000', '...'], { x, y: yA, size, colW, gap, dotsW, t0: 0 });
    add(gp);
    const lift = P ? 18 : 24, ls = P ? 26 : 28;
    add(ratioArc({ x: gp.at(0).cx, y: gp.at(0).top }, { x: gp.at(1).cx, y: gp.at(1).top }, 'x 10', { lift, size: ls, draw: a, d: 0.5 }));
    add(ratioArc({ x: gp.at(1).cx, y: gp.at(1).top }, { x: gp.at(2).cx, y: gp.at(2).top }, '', { lift, draw: a, d: 0.7 }));
    // Minus a row of ones, in the same columns.
    const left = gp.at(0).left;
    add(mathText(left - (P ? 14 : 20), yB, '-', { size: size + 4, cls: a ? 'pk-in' : '', style: a ? '--d:0.9s' : '' }));
    let ones = '';
    [0, 1, 2].forEach((i) => { ones += mathText(gp.at(i).cx, yB, '1', { size }).over; if (i < 3) ones += mathText((gp.at(i).right + gp.at(i + 1).left) / 2, yB, '+', { size }).over; });
    ones += mathText(gp.at(3).cx, yB, '...', { size, color: 'var(--sim-label-muted)' }).over;
    ones += mathText(gp.at(0).left + (P ? 4 : 6), yB, '(', { size }).over + mathText(gp.at(3).right - (P ? 2 : 4), yB, ')', { size }).over;
    add({ over: a ? `<span class="pk-in" style="--d:0.9s">${ones}</span>` : ones });
    // The count: a bracket under the ones, n.
    const bY = yB + (P ? 18 : 24), l = gp.at(0).left + 6, r = gp.at(3).right - 4, ruleY = yB + (P ? 50 : 68);
    let svg = `<path d="M${n1(l)} ${n1(bY)}v6H${n1(r)}v-6"${a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:var(--sim-label-muted);stroke-width:2.5;stroke-linejoin:round;--d:1.1s"/>`;
    // The rule of the subtraction.
    svg += `<path d="M${n1(left - (P ? 26 : 34))} ${n1(ruleY)}H${n1(gp.at(3).right)}" style="fill:none;stroke:var(--sim-label);stroke-width:2.5"/>`;
    add({ svg });
    add(mathText((l + r) / 2, bY + (P ? 16 : 20), 'n', { size: P ? 28 : 32, cls: a ? 'pk-in' : '', style: a ? '--d:1.1s' : '' }));
    add(this.row(k, ['9', '99', '999', '...'], { x, y: yC, size, colW, gap, dotsW, dim: true }));
    this.line(k, W / 2 - (P ? 14 : 0), P ? 276 : 398, '1/3[({a:10} + ... + 10^n) - n]', { size: P ? 30 : 40, d: 1.4 });
  }

  paintCheck(k) {
    const { W, P, a, add } = k;
    this.line(k, P ? 20 : 40, P ? 34 : 56, 'n = 3', { size: P ? 30 : 36, anchor: 'start', color: 'var(--sim-label-muted)', d: 0 });
    this.line(k, W / 2, P ? 98 : 150, '1/3[1110 - 3] = 1/3 x 1107', { size: P ? 28 : 40, d: 0.2 });
    this.line(k, W / 2 - (P ? 10 : 0), P ? 168 : 250, '= {total:369}', { size: P ? 56 : 80, d: 0.6 });
    // Check: the chips themselves add up to the same 369.
    const size = P ? 28 : 36, y = P ? 248 : 370;
    const ch = termChips(['3', '33', '333'], { x: 0, y, size, joiner: '+', anchor: 'start' });
    const eqW = size * 1.2, totW = Math.max(size * 1.5, mathW('369', size) + size * 0.64), mW = size * 1.6;
    const x0 = W / 2 - (ch.width + eqW + totW + mW) / 2 - (P ? 8 : 0);
    const cls = {}, style = {};
    if (a) [0, 1, 2].forEach((i) => { cls[i] = 'pk-pop'; style[i] = `--d:${(1.0 + i * 0.15).toFixed(2)}s`; });
    if (a) cls.join = 'pk-in';
    add(termChips(['3', '33', '333'], { x: x0, y, size, joiner: '+', anchor: 'start', cls, style }));
    add(mathText(x0 + ch.width + eqW / 2, y, '=', { size, cls: a ? 'pk-in' : '', style: a ? '--d:1.4s' : '' }));
    add(termChips(['369'], { x: x0 + ch.width + eqW, y, size, anchor: 'start', tone: 'total', cls: a ? { 0: 'pk-pop' } : null, style: { 0: '--d:1.4s' } }));
    add(mark(x0 + ch.width + eqW + totW + mW / 2, y, 'fits', { r: P ? 17 : 20, d: a ? 1.6 : null }));
  }
}
