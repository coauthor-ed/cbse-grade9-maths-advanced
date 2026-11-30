/**
 * AntSumScene - L02 blk-l02-s03 (2 beats). The ant's hops as a GP and the sum of n hops.
 *   b0 the series 3 + 1.5 + 0.75 + ... (term chips, arcs x 1/2); a = 3, r = 1/2; the formula with a and r put in,
 *      then S_n = 6(1 - (1/2)^n) the hero.
 *   b1 five rows, n = 1 to 5: (1/2)^n as a bar (series-2, to scale, shrinking 1/2 to 1/32 towards the 0 line) and S_n as a
 *      bar (series-3, to scale, 3, 4.5, 5.25, 5.625, 5.8125) growing towards a dashed line at 6 (the hero).
 * Bars to scale with square ends; the smallest (1/32) is 6 px or more and keeps its label. Every beat paints from its own
 * state. Skip / Replay inside the figure. ProgKit colours only. ASCII only.
 */
import { SvgScene, shade } from 'simulations/base/kit/SimSvg.js';
import { word } from './AntRuler.js';
import { PROG_KIT_CSS, mathText, termChips, ratioArc, pkButton, REPLAY_ICON, roleCol } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const POW = ['1/2', '1/4', '1/8', '1/16', '1/32'];
const S = [3, 4.5, 5.25, 5.625, 5.8125];
const ROW_T = 0.35;
const RUN = [1.8, 0.2 + 5 * ROW_T + 0.5];

export class AntSumScene extends SvgScene {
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
  static ARIA_LABEL = 'The hops 3 + 1.5 + 0.75 + ... form a GP with a = 3 and r = 1/2, so the sum of n hops is S_n = 3(1 - (1/2) to the n) / (1 - 1/2) = 6(1 - (1/2) to the n). For n = 1 to 5, (1/2) to the n is 1/2, 1/4, 1/8, 1/16, 1/32, shrinking towards 0, and S_n is 3, 4.5, 5.25, 5.625, 5.8125, closer and closer to a dashed line at 6.';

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
    if (this.view === 0) this.paintFormula(k); else this.paintRows(k);
    const P = k.P, top = true;
    const x = st.W - (P ? 30 : 62), y = top ? 30 : st.H - 30;
    out.over += this.going
      ? pkButton('skip', 'Skip', P ? st.W - 46 : x, y, { aria: 'Skip' })
      : pkButton('replay', P ? REPLAY_ICON : 'Replay', x, y, { icon: P, aria: 'Replay' });
    this.anim = false;
    return out;
  }

  fade(k, d) { return k.a ? { cls: 'pk-in', style: `--d:${d.toFixed(2)}s` } : {}; }

  paintFormula(k) {
    const { W, P, a, add } = k;
    const size = P ? 30 : 36, cy = P ? 74 : 104;
    const cls = {}, style = {};
    if (a) { [0, 1, 2, 3].forEach((i) => { cls[i] = 'pk-pop'; style[i] = `--d:${(i * 0.12).toFixed(2)}s`; }); cls.join = 'pk-in'; }
    const ch = termChips(['3', '1.5', '0.75', '...'], { x: W / 2 - (P ? 10 : 0), y: cy, size, joiner: '+', gap: size * 1.05, cls, style });
    add(ch);
    const lift = P ? 20 : 26, ls = P ? 26 : 28;
    add(ratioArc({ x: ch.at(0).cx, y: ch.at(0).top }, { x: ch.at(1).cx, y: ch.at(1).top }, 'x 1/2', { lift, size: ls, draw: a, d: 0.4 }));
    add(ratioArc({ x: ch.at(1).cx, y: ch.at(1).top }, { x: ch.at(2).cx, y: ch.at(2).top }, 'x 1/2', { lift, size: ls, draw: a, d: 0.55 }));
    const ay = P ? 138 : 196, as = P ? 30 : 36;
    add(mathText(W / 2 - (P ? 80 : 100), ay, 'a = {a:3}', { size: as, parts: true, ...this.fade(k, 0.8) }));
    add(mathText(W / 2 + (P ? 70 : 100), ay, 'r = {r:1/2}', { size: as, parts: true, frac: false, ...this.fade(k, 0.8) }));
    add(mathText(W / 2, P ? 200 : 290, 'S_n = {3(1 - (1/2)^n)}/{1 - 1/2}', { size: P ? 30 : 36, parts: true, frac: false, ...this.fade(k, 1.0) }));
    add(mathText(W / 2, P ? 268 : 398, 'S_n = 6(1 - (1/2)^n)', { size: P ? 40 : 56, parts: true, frac: false, ...this.fade(k, 1.3) }));
  }

  paintRows(k) {
    const { P, a, add } = k;
    const L = P
      ? { hy: 26, y0: 70, row: 42, bh: 26, nx: 16, px: 40, pw: 176, sx: 192, sw: 168, ly: 278, ns: 26, vs: 26 }
      : { hy: 34, y0: 96, row: 60, bh: 36, nx: 34, px: 70, pw: 300, sx: 296, sw: 222, ly: 420, ns: 30, vs: 30 };
    const c2 = roleCol('ratio'), c3 = roleCol('total');
    const sX = (v) => L.sx + (v / 6) * L.sw, x6 = sX(6), yEnd = L.y0 + 4 * L.row + L.bh / 2 + 12;
    const bar = (x, y, w, c, d) => `<rect x="${n1(x)}" y="${n1(y - L.bh / 2)}" width="${n1(w)}" height="${L.bh}"${a ? ' class="pk-growx"' : ''}`
      + ` style="fill:color-mix(in oklab, ${c} 32%, var(--sim-bg-surface));stroke:${shade(c, 70)};stroke-width:2;--d:${d.toFixed(2)}s"/>`;
    // Headers, the 0 line of the powers, the dashed 6 line of the totals.
    add(mathText(L.nx, L.hy, 'n', { size: L.ns, color: 'var(--sim-label-muted)' }));
    add(mathText(L.px + 2, L.hy, '(1/2)^n', { size: P ? 30 : 34, anchor: 'start', tone: 'r', frac: false }));
    add(mathText(L.sx + 2, L.hy, 'S_n', { size: P ? 30 : 34, anchor: 'start', tone: 'total' }));
    let svg = `<path d="M${L.px} ${L.y0 - L.row / 2 + 4}V${yEnd}" style="fill:none;stroke:var(--sim-label);stroke-width:2.5"/>`
      + `<path d="M${L.sx} ${L.y0 - L.row / 2 + 4}V${yEnd}" style="fill:none;stroke:var(--sim-label);stroke-width:2.5"/>`
      + `<path d="M${n1(x6)} ${L.y0 - L.row / 2 + (P ? 12 : 4)}V${yEnd}" style="fill:none;stroke:var(--sim-accent);stroke-width:3;stroke-dasharray:9 6"/>`;
    for (let i = 0; i < 5; i++) {
      const y = L.y0 + i * L.row, d = 0.2 + i * ROW_T, pw = Math.max(6, L.pw * Math.pow(0.5, i + 1)), sw = sX(S[i]) - L.sx;
      svg += bar(L.px, y, pw, c2, d) + bar(L.sx, y, sw, c3, d);
      add(mathText(L.nx, y, String(i + 1), { size: L.ns, color: 'var(--sim-label-muted)', ...this.fade(k, d) }));
      add(mathText(L.px + pw + 10, y, POW[i], { size: L.vs, anchor: 'start', frac: false, tone: 'r', ...this.fade(k, d + 0.2) }));
      add(mathText(L.sx + sw - 8, y, String(S[i]), { size: L.vs, anchor: 'end', ...this.fade(k, d + 0.2) }));
    }
    add({ svg });
    const hd = 0.2 + 5 * ROW_T;
    add(word(L.px - 4, L.ly, 'closer to <span style="color:var(--sim-series-2-ink, var(--sim-label))">0</span>', { size: P ? 28 : 32, anchor: 'start', ...this.fade(k, hd) }));
    add(mathText(x6, L.ly, '6', { size: P ? 40 : 52, color: 'var(--sim-accent)', ...this.fade(k, hd) }));
    add(word(x6 - (P ? 24 : 32), L.ly, 'closer to', { size: P ? 28 : 32, anchor: 'end', ...this.fade(k, hd) }));
  }
}
