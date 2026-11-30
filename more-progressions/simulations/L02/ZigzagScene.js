/**
 * ZigzagScene - L02 blk-l02-s08 (2 beats). 8 - 4 + 2 - 1 + ... = 16/3 (a = 8, r = -1/2).
 *   b0 the series as chips (minus joiners in the ratio colour); a = 8, r = -1/2; the hero S = 8/(1 + 1/2) = 16/3, about
 *      5.33; a number line 3 to 9 (dimmed) with a dashed accent mark at 16/3.
 *   b1 the running totals 8, 4, 6, 5, 5.5, 5.25 as points on the line; each jump an arc (a term: series-1), above and
 *      below the line in turn, each half the one before, to scale; the points sit on alternate sides of the 16/3 mark.
 *      An inset zooms 4.85 to 6.1 so the small jumps show.
 * Every beat paints from its own state. Skip / Replay inside the figure. ProgKit colours only. ASCII only.
 */
import { SvgScene, fill, shade } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, DIM, mathText, mathW, termChips, roleCol, roleInk, pkButton, REPLAY_ICON } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const TOTALS = [8, 4, 6, 5, 5.5, 5.25];
const S = 16 / 3, LO = 3, HI = 9, ZLO = 4.85, ZHI = 6.1;
const T0 = 0.3, STEP = 0.5;
const RUN = [1.6, T0 + 5 * STEP + 0.5];

export class ZigzagScene extends SvgScene {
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
  static ARIA_LABEL = '8 - 4 + 2 - 1 + ..., a = 8, r = -1/2, so S = 8 over 1 + 1/2 = 16/3, about 5.33, marked on a number line from 3 to 9. The running totals 8, 4, 6, 5, 5.5, 5.25 jump above and below 16/3, each jump half the one before.';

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
    if (this.view === 0) this.paintSum(k); else this.paintJumps(k);
    const P = k.P, x = st.W - (P ? 30 : 62), y = 30;
    out.over += this.going
      ? pkButton('skip', 'Skip', P ? st.W - 46 : x, y, { aria: 'Skip' })
      : pkButton('replay', P ? REPLAY_ICON : 'Replay', x, y, { icon: P, aria: 'Replay' });
    this.anim = false;
    return out;
  }

  fade(k, d) { return k.a ? { cls: 'pk-in', style: `--d:${d.toFixed(2)}s` } : {}; }

  /** line(k, g): a number line from g.lo to g.hi between g.x0 and g.x1 at g.y; o.labels (tick values with a number), o.dim. */
  line(k, g, o = {}) {
    const xOf = (v) => g.x0 + (v - g.lo) / (g.hi - g.lo) * (g.x1 - g.x0), ink = 'var(--sim-label-muted)';
    let svg = `<g style="${o.dim ? `opacity:${DIM}` : ''}"><path d="M${n1(g.x0 - 10)} ${n1(g.y)}H${n1(g.x1 + 10)}" style="fill:none;stroke:${ink};stroke-width:3"/>`;
    for (let v = Math.ceil(g.lo); v <= g.hi; v++) svg += `<path d="M${n1(xOf(v))} ${n1(g.y - 8)}v16" style="fill:none;stroke:${ink};stroke-width:2.5"/>`;
    svg += '</g>';
    for (const v of o.labels ?? []) k.add(mathText(xOf(v), g.y + 30, String(v), { size: o.size ?? 26, color: ink, dim: o.dim }));
    return { svg, xOf };
  }

  /** The dashed accent mark at 16/3 from y0 to y1. */
  markS(x, y0, y1) {
    return `<path d="M${n1(x)} ${n1(y0)}V${n1(y1)}" style="fill:none;stroke:var(--sim-accent);stroke-width:3.5;stroke-dasharray:8 6"/>`;
  }

  paintSum(k) {
    const { W, P, a, add } = k;
    const size = P ? 26 : 36, cls = {}, style = {};
    if (a) { [0, 1, 2, 3, 4].forEach((i) => { cls[i] = 'pk-pop'; style[i] = `--d:${(i * 0.1).toFixed(2)}s`; }); cls.join = 'pk-in'; }
    add(termChips(['8', '-4', '2', '-1', '...'], { x: P ? 10 : 24, anchor: 'start', y: P ? 34 : 50, size, joiner: '+', gap: P ? 22 : 30, cls, style }));
    const ay = P ? 90 : 136, as = P ? 34 : 42;
    add(mathText(W / 2 - (P ? 80 : 110), ay, 'a = 8', { size: as, parts: ['a'], ...this.fade(k, 0.5) }));
    add(mathText(W / 2 + (P ? 80 : 110), ay, 'r = -1/2', { size: as, parts: ['r'], ...this.fade(k, 0.6) }));
    const hero = '{S:S} = {8}/{1 + 1/2} = {total:16/3} \u2248 5.33';
    let hs = P ? 40 : 52;
    const room = W - (P ? 24 : 40);
    if (mathW(hero, hs) > room) hs = Math.floor(hs * room / mathW(hero, hs));
    add(mathText(W / 2, P ? 154 : 250, hero, { size: hs, ...this.fade(k, 0.8) }));
    // The number line 3 to 9, dimmed; the dashed mark at 16/3 lit.
    const g = P ? { x0: 30, x1: 360, y: 266, lo: LO, hi: HI } : { x0: 50, x1: 510, y: 380, lo: LO, hi: HI };
    const ln = this.line(k, g, { labels: [3, 4, 5, 6, 7, 8, 9], dim: true });
    const sx = ln.xOf(S);
    add({ svg: ln.svg + `<g${a ? ' class="pk-svgin"' : ''} style="--d:1.10s">${this.markS(sx, g.y - (P ? 26 : 34), g.y + 14)}</g>` });
    add(mathText(sx, g.y - (P ? 44 : 56), '16/3', { size: P ? 28 : 32, color: 'var(--sim-accent)', ...this.fade(k, 1.1) }));
  }

  /** hops(g, xOf, from, to, f): arcs for jumps from..to-1 (above for even jumps, below for odd); height f x length. */
  hops(a, g, xOf, from, to, f, w) {
    const c = roleCol('term'), edge = shade(c, 75);
    let svg = '';
    for (let i = from; i < to; i++) {
      const x1 = xOf(TOTALS[i]), x2 = xOf(TOTALS[i + 1]), len = Math.abs(x2 - x1), up = i % 2 === 0 ? -1 : 1;
      const h = up * Math.max(6, len * f), mx = (x1 + x2) / 2, d = T0 + i * STEP;
      const dir = Math.sign(x2 - x1), ah = Math.min(10, len * 0.3);
      svg += `<g${a ? ' class="pk-svgin"' : ''} style="--d:${d.toFixed(2)}s">`
        + `<path d="M${n1(x1)} ${n1(g.y)}Q${n1(mx)} ${n1(g.y + 2 * h)} ${n1(x2)} ${n1(g.y)}" style="fill:none;stroke:${c};stroke-width:${w};stroke-linecap:round"/>`
        + `<path d="M${n1(x2 - dir * ah)} ${n1(g.y + up * ah * 1.1)}L${n1(x2)} ${n1(g.y)}L${n1(x2 - dir * ah * 0.1)} ${n1(g.y + up * ah * 1.3)}" style="fill:none;stroke:${edge};stroke-width:${w};stroke-linecap:round;stroke-linejoin:round"/></g>`;
    }
    return svg;
  }

  dots(a, g, xOf, from, to, r) {
    const c = roleCol('total');
    let svg = '';
    for (let i = from; i < to; i++) {
      svg += `<circle cx="${n1(xOf(TOTALS[i]))}" cy="${n1(g.y)}" r="${r}"${a ? ' class="pk-svgin"' : ''} ${fill(c, `stroke:${shade(c, 70)};stroke-width:2;--d:${(T0 + (i - 1) * STEP + 0.4).toFixed(2)}s`)}/>`;
    }
    return svg;
  }

  paintJumps(k) {
    const { P, a, add } = k;
    // Main line 3 to 9.
    const g = P ? { x0: 26, x1: 364, y: 112, lo: LO, hi: HI } : { x0: 44, x1: 516, y: 196, lo: LO, hi: HI };
    const ln = this.line(k, g, { labels: [3, 9], size: P ? 26 : 28 });
    let svg = ln.svg;
    const sx = ln.xOf(S);
    svg += this.markS(sx, g.y - (P ? 44 : 64), g.y + (P ? 30 : 40));
    add(mathText(sx + (P ? 5 : 7), g.y - (P ? 58 : 84), '16/3', { size: P ? 26 : 30, anchor: 'start', color: 'var(--sim-accent)' }));
    svg += this.hops(a, g, ln.xOf, 0, 3, P ? 0.34 : 0.4, 4);
    svg += this.dots(a, g, ln.xOf, 0, 4, P ? 7 : 9);
    // Values of the first four totals, above the line.
    TOTALS.slice(0, 4).forEach((v, i) => {
      const d = i === 0 ? 0 : T0 + (i - 1) * STEP + 0.4;
      add(mathText(ln.xOf(v) + (i === 3 ? -(P ? 12 : 14) : 0), g.y - (P ? 22 : 28), String(v), { size: P ? 26 : 30, color: roleInk('total'), ...this.fade(k, d) }));
    });
    // The zoom frame on the main line and the inset below.
    const zx0 = ln.xOf(ZLO), zx1 = ln.xOf(ZHI), zh = P ? 22 : 30, ink = 'var(--sim-label-muted)';
    const ig = P ? { x0: 40, x1: 350, y: 236, lo: ZLO, hi: ZHI, top: 182, bot: 296 } : { x0: 70, x1: 500, y: 372, lo: ZLO, hi: ZHI, top: 300, bot: 458 };
    svg += `<rect x="${n1(zx0)}" y="${n1(g.y - zh)}" width="${n1(zx1 - zx0)}" height="${n1(2 * zh)}" rx="6" style="fill:none;stroke:var(--sim-label);stroke-width:2.5;stroke-dasharray:5 4"/>`;
    svg += `<path d="M${n1(zx0)} ${n1(g.y + zh)}L${n1(ig.x0 - 24)} ${n1(ig.top)}M${n1(zx1)} ${n1(g.y + zh)}L${n1(ig.x1 + 24)} ${n1(ig.top)}" style="fill:none;stroke:${ink};stroke-width:2"/>`;
    svg += `<rect x="${n1(ig.x0 - 24)}" y="${n1(ig.top)}" width="${n1(ig.x1 - ig.x0 + 48)}" height="${n1(ig.bot - ig.top)}" rx="10" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-label);stroke-width:2.5')}/>`;
    const il = this.line(k, ig, {});
    svg += il.svg;
    svg += this.markS(il.xOf(S), ig.y - (P ? 34 : 50), ig.y + (P ? 34 : 50));
    svg += this.hops(a, ig, il.xOf, 2, 5, P ? 0.1 : 0.12, 3.5);
    svg += this.dots(a, ig, il.xOf, 2, 6, P ? 7 : 8);
    // Inset values: 6 and 5 above, 5.5 and 5.25 below (5.25 under the 5 to 5.5 arc).
    const iv = (v, i, below) => add(mathText(il.xOf(v) - (v === 5.25 ? (P ? 14 : 20) : 0), ig.y + (below ? 1 : -1) * (P ? 40 : 54), String(v), { size: P ? 26 : 30, color: roleInk('total'), ...this.fade(k, T0 + (i - 1) * STEP + 0.4) }));
    iv(6, 2, false); iv(5, 3, false); iv(5.5, 4, true); iv(5.25, 5, true);
    add({ svg });
  }
}
