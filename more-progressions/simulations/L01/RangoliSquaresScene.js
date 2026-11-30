/**
 * RangoliSquaresScene - L01 blk-l01-s02 (3 beats) and the setup picture of the predict blk-l01-s04.
 * Asha's floor rangoli: square 1 has side 20 cm (400 cm2); each next square joins the midpoints of the one before, 8 squares.
 *   setup (hostRole 'setup', or the host's MAX_SAFE_INTEGER count): squares 1 and 2 with area labels, side 20 cm marked,
 *         squares 3-8 as faint dashed outlines. No total, no 800 anywhere.
 *   b0 squares 1 and 2 only; the four midpoints of square 1 marked (equal-half ticks); the two midlines (dashed) cut
 *      square 1 into 8 equal triangles, 4 of them inside square 2 (lightly filled): half. Labels 400 cm2 and 200 cm2.
 *   b1 all 8 squares drawn one by one (0.4 s each), each with its area chip: 400, 200, 100, 50 / 25, 12.5, 6.25, 3.125;
 *      a = 400 (series-1) and r = 1/2 (series-2).
 *   b2 the chips joined by + (a series), "8 terms"; the squares dim to 0.45.
 * Squares are drawn to scale (side halves its area each time: side x 1/sqrt(2)). Every beat paints from its own state.
 * Skip while it draws, Replay after, inside the figure. Colours: ProgKit roles only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, mathHtml, mathText, termChips, pkButton, REPLAY_ICON, DIM } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const SQ2 = '\u00b2';
const AREAS = ['400', '200', '100', '50', '25', '12.5', '6.25', '3.125'];
const SETUP = 3;
const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const T_SQ = 0.4;
const RUN = [1.4, 8 * T_SQ + 0.7, 1.0, 0];

const CSS = `
.rq-lab { position: absolute; white-space: nowrap; line-height: 1; pointer-events: none; font-family: var(--sim-font-display, var(--sim-font)); font-weight: 800; color: var(--sim-label); }
.rq-unit { font-weight: 700; font-size: 0.8em; }
.rq-patch { padding: 0.1em 0.25em; border-radius: calc(8px * var(--look-radius, 1)); background: color-mix(in oklab, var(--sim-series-1) 22%, var(--sim-bg-surface)); }
`;

/** The 4 corners of square k (k = 0 is the big one), centre (cx, cy), side s0 of square 1, in px. */
function corners(cx, cy, s0, k) {
  const R = (s0 / Math.SQRT2) * Math.pow(Math.SQRT1_2, k), a0 = Math.PI / 4 + (k * Math.PI) / 4;
  return [0, 1, 2, 3].map((j) => [cx + R * Math.cos(a0 + (j * Math.PI) / 2), cy - R * Math.sin(a0 + (j * Math.PI) / 2)]);
}
const pathOf = (p) => `M${p.map(([x, y]) => `${n1(x)} ${n1(y)}`).join('L')}Z`;

export class RangoliSquaresScene extends SvgScene {
  static WIDTH = 560;
  static HEIGHT = 490;
  static PORTRAIT_WIDTH = 390;
  static PORTRAIT_HEIGHT = 330;
  static MIN_SCALE = 0.62;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 3: MAIN, [Number.MAX_SAFE_INTEGER]: [[{ idx: SETUP, dwellMs: null }]] };
  static ARIA_LABEL = 'Asha\'s rangoli: a square of side 20 cm, area 400 square cm. Joining the midpoints of its sides gives a square of area 200 square cm, exactly half. Eight squares in all, with areas 400, 200, 100, 50, 25, 12.5, 6.25 and 3.125: a GP with a = 400 and r = 1/2. Their total is the sum of these 8 terms.';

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

  /** 0..2 the beats, 3 the predict setup. A setup mount never leaves the setup picture. */
  get view() {
    if (this.hostRole === 'setup') return SETUP;
    return Math.max(0, Math.min(SETUP, this.stepIndex ?? 0));
  }

  enter() { this.kick(); }

  kick() {
    this.stopGo?.();
    this.anim = !reduced() && RUN[this.view] > 0;
    this.going = this.anim;
    if (this.going) this.stopGo = this.after(RUN[this.view], () => { this.going = false; this.anim = false; this.repaint(); });
  }

  stageHeight(st) { return st.portrait ? (this.constructor.PORTRAIT_HEIGHT - 24) : (this.constructor.HEIGHT - 24); }

  paint(st) {
    const out = { svg: '', over: '' };
    const add = (r) => { out.svg += r.svg ?? ''; out.over += r.over ?? ''; };
    const k = { W: st.W, H: st.H, P: st.portrait, a: this.anim, add };
    const v = this.view;
    if (v === 0 || v === SETUP) this.paintPair(k, v === SETUP);
    else this.paintAll(k, v === 2);
    if (v !== SETUP) {
      const P = k.P, x = st.W - (P ? 30 : 62), y = P && v > 0 ? 30 : st.H - 30;
      out.over += this.going
        ? pkButton('skip', 'Skip', P ? st.W - 46 : x, y, { aria: 'Skip' })
        : pkButton('replay', P ? REPLAY_ICON : 'Replay', x, y, { icon: P, aria: 'Replay' });
    }
    this.anim = false;
    return out;
  }

  /** A label of maths plus a unit (cm2), on the overlay. */
  lab(x, y, src, o = {}) {
    const tr = o.anchor === 'start' ? 'translate(0,-50%)' : 'translate(-50%,-50%)';
    const d = o.d != null && this._a ? ` pk-in" style="--d:${o.d.toFixed(2)}s;` : '" style="';
    const unit = o.unit ? ` <span class="rq-unit">${o.unit}</span>` : '';
    return { over: `<span class="rq-lab${o.cls ? ' ' + o.cls : ''}${d}left:${n1(x)}px;top:${n1(y)}px;transform:${tr};font-size:${o.size ?? 30}px${o.color ? ';color:' + o.color : ''}">${mathHtml(src)}${unit}</span>` };
  }

  /** One square outline (+ corner dots). o: fill, dash, dim, draw (delay s), w, narr (a data-narr id). */
  square(cx, cy, s0, i, o = {}) {
    const p = corners(cx, cy, s0, i), side = s0 * Math.pow(Math.SQRT1_2, i);
    const op = o.dim ? `opacity:${o.dim};` : '';
    const fillC = o.fill ? 'color-mix(in oklab, var(--sim-series-1) 22%, transparent)' : 'none';
    const draw = o.draw != null;
    let svg = `<path d="${pathOf(p)}"${o.narr ? ` data-narr="${o.narr}"` : ''}${draw ? ' class="sv-draw"' : ''} style="${op}fill:${fillC};stroke:var(--sim-series-1);stroke-width:${o.w ?? 3};stroke-linejoin:round;`
      + `${o.dash ? 'stroke-dasharray:7 6;' : ''}--len:${Math.ceil(side * 4) + 2};--dur:${T_SQ}s;--d:${draw ? o.draw.toFixed(2) : 0}s"/>`;
    if (!o.dash) {
      const r = Math.max(2.5, Math.min(4.5, side / 22));
      svg += `<g${draw ? ' class="pk-svgin"' : ''} style="${op}--d:${draw ? (o.draw + T_SQ * 0.8).toFixed(2) : 0}s">`
        + p.map(([x, y]) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" style="fill:var(--sim-series-1)"/>`).join('') + '</g>';
    }
    return svg;
  }

  /** setup and b0: squares 1 and 2 with their areas, the side marked. */
  paintPair(k, setup) {
    const { P, add } = k;
    this._a = k.a;
    const s0 = P ? 186 : 296, x0 = P ? 16 : 34, y0 = P ? 22 : 34, cx = x0 + s0 / 2, cy = y0 + s0 / 2;
    const a = k.a, t2 = a ? 0.6 : null;
    let svg = '';
    const bigNarr = setup ? null : 'big', innerNarr = setup ? null : 'inner';
    if (setup) for (let i = 7; i >= 2; i--) svg += this.square(cx, cy, s0, i, { dash: true, w: 2, dim: DIM });
    svg += this.square(cx, cy, s0, 0, { draw: a ? 0 : null, narr: bigNarr });
    if (!setup) {
      // The two midlines: they cut square 1 into 8 equal triangles, 4 inside square 2.
      const h = s0 / 2;
      svg += `<path d="M${n1(cx - h)} ${n1(cy)}H${n1(cx + h)}M${n1(cx)} ${n1(cy - h)}V${n1(cy + h)}"${a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:var(--sim-label-muted);stroke-width:2;stroke-dasharray:6 6;--d:0.9s"/>`;
    }
    svg += this.square(cx, cy, s0, 1, { fill: true, draw: t2, narr: innerNarr });
    // Midpoints of square 1: equal-half ticks on each side and a ring at the midpoint.
    const tk = P ? 7 : 9, q = s0 / 4;
    let ticks = '', rings = '';
    for (const [mx, my, hz] of [[cx, y0, 1], [cx, y0 + s0, 1], [x0, cy, 0], [x0 + s0, cy, 0]]) {
      for (const sgn of [-1, 1]) {
        const tx = hz ? mx + sgn * q : mx, ty = hz ? my : my + sgn * q;
        ticks += hz ? `M${n1(tx)} ${n1(ty - tk)}V${n1(ty + tk)}` : `M${n1(tx - tk)} ${n1(ty)}H${n1(tx + tk)}`;
      }
      rings += `<circle cx="${n1(mx)}" cy="${n1(my)}" r="${P ? 6 : 7.5}" style="fill:var(--sim-bg-surface);stroke:var(--sim-label);stroke-width:2.5"/>`;
    }
    svg += `<g${a ? ' class="pk-svgin"' : ''} style="--d:0.35s"><path d="${ticks}" style="fill:none;stroke:var(--sim-label);stroke-width:2.5;stroke-linecap:round"/>${rings}</g>`;
    // Side 20 cm: a dimension line under square 1.
    const dy = y0 + s0 + (P ? 16 : 20), e = 7;
    svg += `<path d="M${n1(x0)} ${n1(dy - e)}V${n1(dy + e)}M${n1(x0)} ${n1(dy)}H${n1(x0 + s0)}M${n1(x0 + s0)} ${n1(dy - e)}V${n1(dy + e)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:2"/>`;
    add({ svg });
    add(this.lab(cx, dy + (P ? 22 : 28), '20', { size: P ? 26 : 30, unit: 'cm', color: 'var(--sim-label-muted)' }));
    // Area labels to the right, each with a leader to its own square.
    const lx = x0 + s0 + (P ? 22 : 34), ly1 = y0 + s0 * 0.16, ly2 = cy + s0 * 0.2;
    const e1 = [x0 + s0 - 5, y0 + s0 * 0.16], e2 = [cx + s0 * 0.3, cy + s0 * 0.06];
    const lead = (from, to, d) => `<path d="M${n1(from[0])} ${n1(from[1])}L${n1(to[0])} ${n1(to[1])}"${a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:var(--sim-label);stroke-width:2;--d:${d}s"/>`
      + `<circle cx="${n1(to[0])}" cy="${n1(to[1])}" r="4"${a ? ' class="pk-svgin"' : ''} style="fill:var(--sim-label);--d:${d}s"/>`;
    add({ svg: lead([lx - 6, ly1], e1, 0.4) + lead([lx - 6, ly2], e2, 0.9) });
    const sz = P ? 28 : 36;
    add(this.lab(lx, ly1, '400', { anchor: 'start', size: sz, unit: 'cm' + SQ2, d: 0.4 }));
    add(this.lab(lx, ly2, '200', { anchor: 'start', size: sz, unit: 'cm' + SQ2, d: 0.9, cls: 'rq-patch' }));
  }

  /** b1 (sequence) and b2 (series): the 8 squares and their area chips. */
  paintAll(k, series) {
    const { W, P, add } = k;
    const a = k.a;
    const s0 = P ? 152 : 206, x0 = P ? 16 : 40, y0 = P ? 12 : 18, cx = x0 + s0 / 2, cy = y0 + s0 / 2;
    let svg = '';
    for (let i = 0; i < 8; i++) svg += this.square(cx, cy, s0, i, { draw: a && !series ? i * T_SQ : null, dim: series ? DIM : null, w: i > 4 ? 2.5 : 3 });
    add({ svg });
    // Chips: two rows of four, the row joined to the next by a trailing joiner.
    const size = P ? 26 : 34, y1 = P ? 210 : 304, y2 = P ? 268 : 378, joiner = series ? '+' : ',';
    const rowOpt = (i0) => {
      const cls = {}, style = {};
      if (a && !series) for (let j = 0; j < 4; j++) { cls[j] = 'pk-pop'; style[j] = `--d:${((i0 + j) * T_SQ + 0.2).toFixed(2)}s`; }
      if (a && series) cls.join = 'pk-in';
      return { x: W / 2, size, joiner, cls, style };
    };
    const r1 = termChips(AREAS.slice(0, 4), { ...rowOpt(0), y: y1 });
    const r2 = termChips(AREAS.slice(4), { ...rowOpt(4), y: y2 });
    add(r1); add(r2);
    const jx = r1.at(-1).right + (series ? size * 0.55 : size * 0.2), jy = series ? y1 : y1 + size * 0.3;
    add({ over: `<span class="pk-join${a && series ? ' pk-in' : ''}" style="left:${n1(jx)}px;top:${n1(jy)}px;font-size:${size}px;color:var(--sim-label)">${joiner}</span>` });
    const rx = x0 + s0 + (P ? 26 : 50), tsz = P ? 32 : 44;
    if (!series) {
      const d = a ? 8 * T_SQ + 0.1 : 0;
      add(mathText(rx, cy - (P ? 30 : 42), '{a:a = 400}', { size: tsz, anchor: 'start', cls: a ? 'pk-in' : '', style: `--d:${d.toFixed(2)}s` }));
      add(mathText(rx, cy + (P ? 34 : 46), '{r:r = 1/2}', { size: tsz, anchor: 'start', cls: a ? 'pk-in' : '', style: `--d:${(d + 0.2).toFixed(2)}s` }));
    } else {
      add(mathText(rx, cy, '8 terms', { size: P ? 28 : 34, anchor: 'start', color: 'var(--sim-label-muted)', cls: a ? 'pk-in' : '', style: '--d:0.4s' }));
    }
  }
}
