/**
 * SumSquaresScene - blk-l03-s07 "The Sum and the Squares" (content-block, 2 beats). ProgKit cast.
 *   b0 Two facts: the GP a + ar + ar^2 + ... = 4 (arcs 'x r') and its squares a^2 + a^2r^2 + a^2r^4 + ... = 16/3
 *      (arcs 'x r^2', the ratio of the squares lit); the two equations a/(1 - r) = 4 and a^2/(1 - r^2) = 16/3 big.
 *   b1 Divide: 1 - r^2 = (1 - r)(1 + r); a/(1 + r) = 4/3; 3 - 3r = 1 + r; heroes r = 1/2 (series-2) and a = 2
 *      (series-1); the GP 2, 1, 1/2, ... as chips with arcs 'x 1/2'.
 * Every beat paints from its own state (cold start safe). Replay inside the figure. Colours: ProgKit roles only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, mathText, mathW, termChips, ratioArc, pkButton, REPLAY_ICON } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();

const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];

const CSS = `
.ss-ring { position: absolute; transform: translate(-50%, -50%); box-sizing: border-box; pointer-events: none;
  border: 3px solid var(--sim-label); border-radius: calc(14px * var(--look-radius, 1)); }
`;

export class SumSquaresScene extends SvgScene {
  static WIDTH = 560;
  static HEIGHT = 490;
  static PORTRAIT_WIDTH = 390;
  static PORTRAIT_HEIGHT = 340;
  static MIN_SCALE = 0.62;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 2: MAIN };
  static ARIA_LABEL = 'Two facts about one infinite geometric progression: a + ar + ar squared + ... = 4, and the squares a squared + a squared r squared + ... = 16/3, a geometric progression with ratio r squared. So a/(1 - r) = 4 and a squared/(1 - r squared) = 16/3. Dividing gives a/(1 + r) = 4/3, so r = 1/2 and a = 2: the progression 2, 1, 1/2, and so on.';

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

  get view() { return Math.max(0, Math.min(1, this.stepIndex ?? 0)); }

  enter() { this.anim = !reduced(); }

  stageHeight(st) { return st.portrait ? (this.constructor.PORTRAIT_HEIGHT - 24) : (this.constructor.HEIGHT - 24); }

  paint(st) {
    const out = { svg: '', over: '' };
    const add = (r) => { out.svg += r.svg ?? ''; out.over += r.over ?? ''; };
    const k = { W: st.W, H: st.H, P: st.portrait, a: this.anim, add };
    if (this.view === 0) this.beat0(k); else this.beat1(k);
    const P = st.portrait;
    out.over += pkButton('replay', P ? REPLAY_ICON : 'Replay', st.W - (P ? 30 : 62), st.H - 30, { icon: P, aria: 'Replay' });
    this.anim = false;
    return out;
  }

  /** A fading-in maths line. */
  line(k, x, y, src, o = {}) {
    k.add(mathText(x, y, src, { ...o, cls: k.a ? 'pk-in' : '', style: k.a ? `--d:${(o.d ?? 0).toFixed(2)}s` : '' }));
  }

  /**
   * A series row: chips (pop in), '= sum' after the last chip, arcs between the first chips.
   * o: y, size, gap, arcs (label), below, lift, labSize, t0, sum (source), sumSize, dimArcs.
   */
  row(k, terms, o) {
    const t0 = o.t0 ?? 0, cls = {}, style = {}, sumSrc = `= {total:${o.sum}}`, sz = o.size;
    const sumW = mathW(sumSrc, o.sumSize ?? sz) + 14;
    if (k.a) terms.forEach((_, i) => { cls[i] = 'pk-pop'; style[i] = `--d:${(t0 + i * 0.1).toFixed(2)}s`; });
    const chips = termChips(terms, { x: k.W / 2 - sumW / 2, y: o.y, size: sz, gap: o.gap, joiner: '+', parts: true, dotsW: sz * 1.3,
      cls: k.a ? { ...cls, join: 'pk-in' } : null, style });
    k.add(chips);
    const d = t0 + terms.length * 0.1;
    let n = 0;
    for (let i = 0; i + 2 < terms.length; i++) {
      const A = chips.at(i), B = chips.at(i + 1), y = o.below ? 'bottom' : 'top';
      k.add(ratioArc({ x: A.cx, y: A[y] }, { x: B.cx, y: B[y] }, o.arcs, { below: o.below, lift: o.lift, size: o.labSize, draw: k.a, d: d + n * 0.2, dim: o.dimArcs }));
      n++;
    }
    this.line(k, chips.at(-1).right + 10, o.y, sumSrc, { size: o.sumSize ?? sz, anchor: 'start', d: d + n * 0.2 });
    return { chips, end: d + n * 0.2 + 0.2 };
  }

  /* b0: the two facts and the two equations. */
  beat0(k) {
    const { W, P } = k;
    const size = P ? 26 : 34;
    const r1 = this.row(k, ['a', 'ar', 'ar^2', '...'], { y: P ? 72 : 118, size, gap: P ? 26 : 36, arcs: 'x r', lift: P ? 18 : 24, labSize: P ? 24 : 28, sum: '4', dimArcs: true });
    const r2 = this.row(k, ['a^2', 'a^2r^2', 'a^2r^4', '...'], { y: P ? 150 : 226, size, gap: P ? 26 : 36, arcs: 'x r^2', below: true, lift: P ? 18 : 24, labSize: P ? 26 : 30, sum: '{16}/{3}', sumSize: P ? 30 : 38, t0: r1.end - 0.2 });
    // The two equations, side by side (portrait: one under the other would be too tall; they fit at 30).
    const ez = P ? 30 : 44, ey = P ? 252 : 362, d = r2.end;
    const e1 = '{a}/{1 - r} = {total:4}', e2 = '{a^2}/{1 - r^2} = {total:{16}/{3}}';
    const w1 = mathW(e1, ez, { parts: true }), w2 = mathW(e2, ez, { parts: true }), gap = P ? 34 : 56;
    const x0 = P ? Math.min(W / 2 - (w1 + gap + w2) / 2, W - 66 - (w1 + gap + w2)) : W / 2 - (w1 + gap + w2) / 2;
    this.line(k, x0, ey, e1, { size: ez, anchor: 'start', parts: true, d });
    this.line(k, x0 + w1 + gap, ey, e2, { size: ez, anchor: 'start', parts: true, d: d + 0.2 });
  }

  /* b1: divide; r and a; the GP. */
  beat1(k) {
    const { W, P } = k;
    this.line(k, W / 2, P ? 22 : 44, '1 - r^2 = (1 - r)(1 + r)', { size: P ? 26 : 32, parts: ['r'], color: 'var(--sim-label-muted)' });
    this.line(k, W / 2, P ? 74 : 126, '{a}/{1 + r} = {4}/{3}', { size: P ? 32 : 44, parts: true, d: 0.2 });
    this.line(k, W / 2, P ? 130 : 206, '3 - 3r = 1 + r', { size: P ? 28 : 34, parts: ['r'], d: 0.4 });
    // Heroes: r = 1/2 and a = 2, each ringed.
    const hz = P ? 40 : 52, hy = P ? 176 : 290;
    const xr = W * (P ? 0.3 : 0.32), xa = W * (P ? 0.7 : 0.68);
    this.line(k, xr, hy, '{r:r = 1/2}', { size: hz, d: 0.6 });
    this.line(k, xa, hy, '{a:a = 2}', { size: hz, d: 0.7 });
    const ring = (x, src, tall) => {
      const w = mathW(src, hz) + hz * 0.7, h = hz * (tall ? (k.P ? 1.72 : 1.85) : 1.5);
      k.add({ over: `<span class="ss-ring${k.a ? ' pk-in' : ''}" style="left:${n1(x)}px;top:${n1(hy)}px;width:${n1(w)}px;height:${n1(h)}px;--d:0.8s"></span>` });
    };
    ring(xr, 'r = 1/2', true); ring(xa, 'a = 2', true);
    // The GP 2, 1, 1/2, ... with arcs 'x 1/2' over the first two steps.
    const cz = P ? 28 : 36, cy = P ? 298 : 380, t0 = 0.9, cls = {}, style = {};
    const terms = ['2', '1', '1/2', '...'];
    if (k.a) terms.forEach((_, i) => { cls[i] = 'pk-pop'; style[i] = `--d:${(t0 + i * 0.1).toFixed(2)}s`; });
    const chips = termChips(terms, { x: W * (P ? 0.42 : 0.4), y: cy, size: cz, gap: P ? 24 : 34, joiner: ',', dotsW: cz * 1.3, cls: k.a ? { ...cls, join: 'pk-in' } : null, style });
    k.add(chips);
    for (let i = 0; i < 2; i++) {
      const A = chips.at(i), B = chips.at(i + 1);
      const y = P ? 'top' : 'bottom';
      k.add(ratioArc({ x: A.cx, y: A[y] }, { x: B.cx, y: B[y] }, i === 0 ? 'x 1/2' : '', { below: !P, lift: P ? 16 : 16, size: P ? 24 : 26, draw: k.a, d: t0 + 0.4 + i * 0.15 }));
    }
  }

  testState() { return { view: this.view }; }
}
