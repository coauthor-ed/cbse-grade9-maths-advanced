/**
 * FillSquareScene - L02 blk-l02-s07 (2 beats). 3/4 + 3/16 + 3/64 + ... = 1.
 *   b0 the series as chips with x 1/4 arcs; a = 3/4, r = 1/4; the hero S = (3/4)/(1 - 1/4) = (3/4)/(3/4) = 1.
 *   b1 a unit square (sides labelled 1) shaded in steps, all to scale: 3/4 of it (an L), then 3/4 of the quarter left,
 *      and so on (each step a lighter tint of series-1). An inset zooms the top-right corner so the small steps show;
 *      the unshaded corner shrinks to a speck.
 * Every beat paints from its own state. Skip / Replay inside the figure. ProgKit colours only. ASCII only.
 */
import { SvgScene, fill, shade } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, mathText, mathW, termChips, ratioArc, roleCol, pkButton, REPLAY_ICON } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const STEPS = 7, T0 = 0.3, STEP = 0.42;
const RUN = [1.6, T0 + STEPS * STEP + 0.5];
const LABELS = ['3/4', '3/16', '3/64'];

export class FillSquareScene extends SvgScene {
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
  static ARIA_LABEL = '3/4 + 3/16 + 3/64 + ..., a = 3/4, r = 1/4, so S = (3/4) over (1 - 1/4) = (3/4) over (3/4) = 1. A square of side 1: shade 3/4 of it, then 3/4 of the quarter left, and so on; the unshaded corner gets smaller and smaller.';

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
    if (this.view === 0) this.paintSum(k); else this.paintSquare(k);
    const P = k.P, x = st.W - (P ? 30 : 62), y = 30;
    out.over += this.going
      ? pkButton('skip', 'Skip', P ? st.W - 46 : x, y, { aria: 'Skip' })
      : pkButton('replay', P ? REPLAY_ICON : 'Replay', x, y, { icon: P, aria: 'Replay' });
    this.anim = false;
    return out;
  }

  fade(k, d) { return k.a ? { cls: 'pk-in', style: `--d:${d.toFixed(2)}s` } : {}; }

  paintSum(k) {
    const { W, P, a, add } = k;
    const size = P ? 34 : 46, cy = P ? 84 : 110, cls = {}, style = {};
    if (a) { [0, 1, 2, 3].forEach((i) => { cls[i] = 'pk-pop'; style[i] = `--d:${(i * 0.12).toFixed(2)}s`; }); cls.join = 'pk-in'; }
    const ch = termChips(['3/4', '3/16', '3/64', '...'], { x: P ? 20 : 34, anchor: 'start', y: cy, size, joiner: '+', cls, style, narr: 'series' });
    add(ch);
    const lift = P ? 22 : 28, ls = P ? 26 : 28;
    add(ratioArc({ x: ch.at(0).cx, y: ch.at(0).top }, { x: ch.at(1).cx, y: ch.at(1).top }, 'x 1/4', { lift, size: ls, draw: a, d: 0.45 }));
    add(ratioArc({ x: ch.at(1).cx, y: ch.at(1).top }, { x: ch.at(2).cx, y: ch.at(2).top }, 'x 1/4', { lift, size: ls, draw: a, d: 0.6 }));
    // a and r.
    const ay = P ? 160 : 210, as = P ? 34 : 42;
    add(mathText(W / 2 - (P ? 80 : 110), ay, 'a = 3/4', { size: as, parts: ['a'], ...this.fade(k, 0.7) }));
    add(mathText(W / 2 + (P ? 80 : 110), ay, 'r = 1/4', { size: as, parts: ['r'], ...this.fade(k, 0.8) }));
    // The hero: S = (3/4)/(1 - 1/4) = (3/4)/(3/4) = 1, sized to fit.
    const hero = '{S:S} = {3/4}/{1 - 1/4} = {3/4}/{3/4} = {total:1}';
    let hs = P ? 40 : 54;
    const room = W - (P ? 24 : 40);
    if (mathW(hero, hs) > room) hs = Math.floor(hs * room / mathW(hero, hs));
    add(mathText(W / 2, P ? 248 : 330, hero, { size: hs, ...this.fade(k, 1.0) }));
  }

  paintSquare(k) {
    const { P, a, add } = k;
    // Layout: the square (side s, top-left x, y); the inset zooms the region left after LV steps.
    const g = P ? { x: 36, y: 34, s: 226, LV: 3, ix: 280, iy: 74, iw: 88 } : { x: 46, y: 76, s: 304, LV: 2, ix: 380, iy: 76, iw: 152 };
    const c = roleCol('term'), edge = shade(c, 70);
    const tint = (j) => `color-mix(in oklab, ${c} ${Math.max(26, 100 - j * 13)}%, var(--sim-bg-surface))`;
    // Region j (0 = the whole square): the top-right square of side s / 2^j.
    const reg = (j, o) => { const side = o.s / 2 ** j; return { l: o.x + o.s - side, t: o.y, side }; };
    const ell = (r) => {
      const q = r.side / 2;
      return `M${n1(r.l)} ${n1(r.t)}H${n1(r.l + q)}V${n1(r.t + q)}H${n1(r.l + r.side)}V${n1(r.t + r.side)}H${n1(r.l)}Z`;
    };
    const draw = (o, from, sw) => {
      let svg = `<rect data-narr="square" x="${n1(o.x)}" y="${n1(o.y)}" width="${n1(o.s)}" height="${n1(o.s)}" ${fill('var(--sim-bg-surface)', `stroke:${edge};stroke-width:${sw + 1}`)}/>`;
      for (let j = from; j < STEPS; j++) {
        const r = reg(j, o);
        svg += `<path data-narr="shaded" d="${ell(r)}"${a ? ' class="pk-svgin"' : ''} ${fill(tint(j), `stroke:${edge};stroke-width:${sw};stroke-linejoin:round;--d:${(T0 + j * STEP).toFixed(2)}s`)}/>`;
      }
      return svg;
    };
    let svg = draw(g, 0, 2);
    // Labels inside the first L-shapes (bottom-left quarter of each region).
    const lab = (o, j, size, d) => {
      const r = reg(j, o), q = r.side / 2;
      add(mathText(r.l + q / 2, r.t + q * 1.5, LABELS[j], { size, ...(a ? { cls: 'pk-in', style: `--d:${d.toFixed(2)}s` } : {}) }));
    };
    lab(g, 0, P ? 40 : 52, T0 + 0.2);
    lab(g, 1, P ? 28 : 34, T0 + STEP + 0.2);
    // Side labels: 1.
    add(mathText(g.x + g.s / 2, g.y + g.s + 22, '1', { size: P ? 28 : 34 }));
    add(mathText(g.x - 20, g.y + g.s / 2, '1', { size: P ? 28 : 34 }));
    // The zoom: a frame round region LV, a leader to the inset, the inset drawn from step LV on.
    const z = reg(g.LV, g), ink = 'var(--sim-label-muted)';
    svg += `<rect x="${n1(z.l - 2)}" y="${n1(z.t - 2)}" width="${n1(z.side + 4)}" height="${n1(z.side + 4)}" style="fill:none;stroke:var(--sim-label);stroke-width:2.5;stroke-dasharray:5 4"/>`;
    svg += `<path d="M${n1(z.l + z.side + 2)} ${n1(z.t - 2)}L${n1(g.ix)} ${n1(g.iy)}M${n1(z.l + z.side + 2)} ${n1(z.t + z.side + 2)}L${n1(g.ix)} ${n1(g.iy + g.iw)}" style="fill:none;stroke:${ink};stroke-width:2"/>`;
    // In the inset, region LV fills the frame: a square of side iw * 2^LV whose top-right region LV is the frame.
    const big = g.iw * 2 ** g.LV, io = { x: g.ix + g.iw - big, y: g.iy, s: big };
    svg += `<defs><clipPath id="fs-clip"><rect x="${n1(g.ix)}" y="${n1(g.iy)}" width="${n1(g.iw)}" height="${n1(g.iw)}"/></clipPath></defs>`;
    let inner = '';
    for (let j = g.LV; j < STEPS; j++) {
      const r = reg(j, io);
      inner += `<path d="${ell(r)}"${a ? ' class="pk-svgin"' : ''} ${fill(tint(j), `stroke:${edge};stroke-width:2;stroke-linejoin:round;--d:${(T0 + j * STEP).toFixed(2)}s`)}/>`;
    }
    svg += `<rect x="${n1(g.ix)}" y="${n1(g.iy)}" width="${n1(g.iw)}" height="${n1(g.iw)}" ${fill('var(--sim-bg-surface)')}/>`;
    svg += `<g clip-path="url(#fs-clip)">${inner}</g>`;
    svg += `<rect x="${n1(g.ix)}" y="${n1(g.iy)}" width="${n1(g.iw)}" height="${n1(g.iw)}" style="fill:none;stroke:var(--sim-label);stroke-width:2.5"/>`;
    if (g.LV === 2) lab(io, 2, 28, T0 + 2 * STEP + 0.2);
    // The part still unshaded (after the last step), ringed in the inset.
    const left = reg(STEPS, io), lr = Math.max(9, left.side * 0.9);
    svg += `<circle cx="${n1(left.l + left.side / 2)}" cy="${n1(left.t + left.side / 2)}" r="${n1(lr)}"${a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:var(--sim-label);stroke-width:2.5;--d:${(T0 + STEPS * STEP).toFixed(2)}s"/>`;
    add({ svg });
  }
}
