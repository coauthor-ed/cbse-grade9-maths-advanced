/**
 * FunctionGPScene - blk-l03-s09 "A GP from a Function" (content-block, 2 beats). ProgKit cast.
 *   b0 Three terms: f(x) = 3x + 2; chips f(x) = 3x + 2, f(2x) = 6x + 2, f(4x) = 12x + 2 (names as tags); the middle
 *      chip ringed and a bracket from it to the outer two; (6x + 2)^2 = (3x + 2)(12x + 2) big, its left side under
 *      the middle chip's colour of ring (label) and the right side under the bracket.
 *   b1 Solve: 36x^2 + 24x + 4 over 36x^2 + 30x + 4 in columns ('=' in the gutter); the equal columns faded and struck,
 *      24x and 30x lit; 24x = 30x -> x = 0 (hero, ringed); the terms 2, 2, 2 as chips with arcs 'x 1' and r = 1.
 * Every beat paints from its own state (cold start safe). Replay inside the figure. Colours: ProgKit roles only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, mathText, mathW, termChips, ratioArc, pkButton, REPLAY_ICON, DIM } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];

const CSS = `
.fg-ring { position: absolute; transform: translate(-50%, -50%); box-sizing: border-box; pointer-events: none;
  border: 3px solid var(--sim-label); border-radius: calc(14px * var(--look-radius, 1)); }
.fg-strike { position: absolute; height: 0; border-top: 3.5px solid var(--sim-label); transform: translate(-50%, -50%) rotate(-12deg); pointer-events: none; }
.fg-under { position: absolute; height: 0; border-top: 4px solid var(--sim-accent); transform: translate(-50%, 0); pointer-events: none; border-radius: 2px; }
`;

export class FunctionGPScene extends SvgScene {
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
  static ARIA_LABEL = 'f(x) = 3x + 2. The three terms f(x) = 3x + 2, f(2x) = 6x + 2 and f(4x) = 12x + 2 are in a geometric progression when the middle term squared equals the product of the other two: (6x + 2) squared = (3x + 2)(12x + 2). Expanding, 36x squared + 24x + 4 = 36x squared + 30x + 4, so 24x = 30x and x = 0. The terms are then 2, 2, 2, with r = 1.';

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
    k.add(mathText(x, y, src, { ...o, cls: k.a ? 'pk-in' : '', style: [o.style, k.a ? `--d:${(o.d ?? 0).toFixed(2)}s` : ''].filter(Boolean).join(';') }));
  }

  ring(k, x, y, w, h, d) {
    k.add({ over: `<span class="fg-ring${k.a ? ' pk-in' : ''}" style="left:${n1(x)}px;top:${n1(y)}px;width:${n1(w)}px;height:${n1(h)}px;--d:${d}s"></span>` });
  }

  /* b0: the function, the three terms, the condition. */
  beat0(k) {
    const { W, P } = k;
    this.line(k, W / 2, P ? 30 : 52, 'f(x) = 3x + 2', { size: P ? 30 : 40 });
    const cz = P ? 27 : 36, cy = P ? 122 : 196, cls = {}, style = {};
    const terms = ['3x + 2', '6x + 2', '12x + 2'];
    if (k.a) terms.forEach((_, i) => { cls[i] = 'pk-pop'; style[i] = `--d:${(0.2 + i * 0.15).toFixed(2)}s`; });
    const chips = termChips(terms, { x: W / 2, y: cy, size: cz, gap: P ? 28 : 34, joiner: ',', tags: ['f(x)', 'f(2x)', 'f(4x)'],
      tagSize: P ? 26 : 30, tagColor: 'var(--sim-label)', cls: k.a ? { ...cls, join: 'pk-in' } : null, style });
    k.add(chips);
    // The middle chip ringed; a bracket from it down to a bar that joins the outer two.
    const c0 = chips.at(0), c1 = chips.at(1), c2 = chips.at(2), d = 0.8;
    this.ring(k, c1.cx, c1.cy, c1.w + (P ? 10 : 16), c1.h + (P ? 10 : 16), d);
    const b = c0.bottom + 10, by = c0.bottom + (P ? 30 : 40), st = 'fill:none;stroke:var(--sim-label-muted);stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round';
    const cl = k.a ? ' class="pk-svgin"' : '';
    k.add({ svg: `<path d="M${n1(c0.cx)} ${n1(b)}V${n1(by)}H${n1(c2.cx)}V${n1(b)}"${cl} style="${st};--d:${d + 0.1}s"/>`
      + `<path d="M${n1(c1.cx)} ${n1(c1.bottom + 14)}V${n1(by)}"${cl} style="${st};--d:${d + 0.1}s"/>` });
    // The condition, under the bracket.
    const ez = P ? 26 : 40, ey = P ? 240 : 360;
    const L = '(6x + 2)^2', R = '(3x + 2)(12x + 2)', wl = mathW(L, ez), we = mathW(' = ', ez), wr = mathW(R, ez);
    const x0 = W / 2 - (wl + we + wr) / 2;
    this.line(k, x0, ey, `${L} = ${R}`, { size: ez, anchor: 'start', d: d + 0.3 });
    // Two short leads: from the bracket stem to the left side (the square), from the bar end to the right side.
    const lx = x0 + wl / 2, rx = x0 + wl + we + wr / 2, top = ey - ez * 0.85;
    k.add({ svg: `<path d="M${n1(c1.cx)} ${n1(by)}L${n1(lx)} ${n1(top)}"${cl} style="${st};stroke-dasharray:3 7;--d:${d + 0.2}s"/>`
      + `<path d="M${n1(Math.min(c2.cx, rx + 30))} ${n1(by)}L${n1(rx)} ${n1(top)}"${cl} style="${st};stroke-dasharray:3 7;--d:${d + 0.2}s"/>` });
  }

  /* b1: the two expansions in columns, the struck equal parts, x = 0, the terms 2, 2, 2. */
  beat1(k) {
    const { W, P } = k;
    const z = P ? 28 : 38, y1 = P ? 34 : 60, y2 = P ? 88 : 132;
    const cols = [['36x^2', '24x', '4'], ['36x^2', '30x', '4']];
    const cw = cols[0].map((_, c) => Math.max(mathW(cols[0][c], z), mathW(cols[1][c], z)));
    const pw = mathW(' + ', z), gw = mathW('= ', z);
    const total = gw + cw[0] + pw + cw[1] + pw + cw[2];
    const x0 = W / 2 - total / 2 + gw;
    const cx = [x0 + cw[0] / 2, x0 + cw[0] + pw + cw[1] / 2, x0 + cw[0] + pw + cw[1] + pw + cw[2] / 2];
    const plusX = [x0 + cw[0] + pw / 2, x0 + cw[0] + pw + cw[1] + pw / 2];
    [y1, y2].forEach((y, r) => {
      cols[r].forEach((t, c) => {
        const same = c !== 1;
        this.line(k, cx[c], y, t, { size: z, style: same ? `opacity:${DIM}` : '', d: r * 0.2 });
        if (same) k.add({ over: `<span class="fg-strike${k.a ? ' pk-in' : ''}" style="left:${n1(cx[c])}px;top:${n1(y)}px;width:${n1(cw[c] + 14)}px;--d:${0.6 + c * 0.1}s"></span>` });
      });
      plusX.forEach((x) => this.line(k, x, y, '+', { size: z, style: `opacity:${DIM}`, d: r * 0.2 }));
      if (r === 1) this.line(k, x0 - gw / 2, y, '=', { size: z, d: 0.2 });
    });
    // 24x over 30x: underlined in accent (the parts that differ).
    const uw = cw[1] + 8;
    [y1, y2].forEach((y) => k.add({ over: `<span class="fg-under${k.a ? ' pk-in' : ''}" style="left:${n1(cx[1])}px;top:${n1(y + z * 0.62)}px;width:${n1(uw)}px;--d:0.8s"></span>` }));
    // 24x = 30x, then the hero x = 0.
    const ly = P ? 166 : 254, hz = P ? 44 : 60;
    const xl = W * (P ? 0.29 : 0.3), xh = W * (P ? 0.72 : 0.7);
    this.line(k, xl, ly, '24x = 30x', { size: P ? 30 : 40, d: 1.0 });
    k.add({ svg: `<path d="M${n1(xl + (P ? 80 : 104))} ${n1(ly)}H${n1(xh - (P ? 66 : 90))}m-10 -9l10 9l-10 9"${k.a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:var(--sim-label-muted);stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round;--d:1.1s"/>` });
    this.line(k, xh, ly, 'x = 0', { size: hz, d: 1.2 });
    this.ring(k, xh, ly, mathW('x = 0', hz) + hz * 0.7, hz * 1.45, 1.3);
    // The terms 2, 2, 2 with arcs 'x 1' and r = 1.
    const cz = P ? 30 : 40, cy = P ? 270 : 384, t0 = 1.3, cls = {}, style = {};
    if (k.a) [0, 1, 2].forEach((i) => { cls[i] = 'pk-pop'; style[i] = `--d:${(t0 + i * 0.1).toFixed(2)}s`; });
    const chips = termChips(['2', '2', '2'], { x: W * (P ? 0.33 : 0.36), y: cy, size: cz, gap: P ? 24 : 44, joiner: ',', cls: k.a ? { ...cls, join: 'pk-in' } : null, style });
    k.add(chips);
    for (let i = 0; i < 2; i++) {
      const A = chips.at(i), B = chips.at(i + 1);
      k.add(ratioArc({ x: A.cx, y: A.top }, { x: B.cx, y: B.top }, 'x 1', { lift: P ? 18 : 24, size: P ? 24 : 28, draw: k.a, d: t0 + 0.35 + i * 0.12 }));
    }
    this.line(k, chips.at(-1).right + (P ? 22 : 34), cy, '{r:r = 1}', { size: P ? 30 : 42, anchor: 'start', d: t0 + 0.6 });
  }

  testState() { return { view: this.view }; }
}
