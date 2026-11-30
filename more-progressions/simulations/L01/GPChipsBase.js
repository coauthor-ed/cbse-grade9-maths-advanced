/**
 * GPChipsBase - the shared board of the L01 GP chip slides. A content-block scene gets no mode, so thin subclasses set static MODE:
 *   'intro' GPChipsScene (s01, 3 beats)
 *     b0 chips 5, 15, 45, 135; ratio arcs 'x 3' draw one by one; a = 5 (series-1) and r = 3 (series-2).
 *     b1 chips 4, -2, 1, -1/2 (minus signs in series-2); arcs 'x (-1/2)'; r = -1/2.
 *     b2 chips 3, 6, 12, ..., 384 (t_8, the hero); 7 arcs under them, '7 steps'; t_n = ar^(n-1) big; 3 x 2^7 = 384.
 *   'forms' GPChipsFormsScene (s06, 2 beats)
 *     b0 a(1 - r^n)/(1 - r) = a(r^n - 1)/(r - 1): arrows 'x (-1)' top and bottom; the new form ringed; 'use when r > 1'.
 *     b1 series 5 + 5 + 5 + 5 with arcs 'x 1'; S_n = na; 4 x 5 = 20 (20 the hero, series-3).
 *   'neg' GPChipsNegativeScene (s08, 2 beats)
 *     b0 series 6 - 3 + 3/2 - ... with arcs 'x (-1/2)'; a = 6, r = -1/2; S_n = 4[1 - (-1/2)^n] the hero line.
 *     b1 chips 6 - 3 + 1.5; running totals 6, 3, 4.5 under them (series-3, 4.5 the hero); 4(1 + 1/8) = 4.5 with a tick.
 *   'dec' GPChipsDecimalScene (s09, 1 beat)
 *     b0 series 0.4 + 0.12 + 0.036 + ... with arcs 'x 0.3'; a = 0.4, r = 0.3; 0.4 + 0.12 = 0.52 the hero, on a bar to scale.
 * Every beat paints from its own state (cold start safe). Replay inside the figure. Colours: ProgKit roles only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, mathHtml, mathText, mathW, termChips, ratioArc, totalBar, mark, pkButton, REPLAY_ICON, DIM, roleInk } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const BEATS = { intro: 3, forms: 2, neg: 2, dec: 1 };

const CSS = `
.gp-ring { position: absolute; transform: translate(-50%, -50%); box-sizing: border-box; pointer-events: none;
  border: 3px solid var(--sim-label); border-radius: calc(14px * var(--look-radius, 1)); }
.gp-note { position: absolute; transform: translate(-50%, -50%); white-space: nowrap; line-height: 1; pointer-events: none; padding: 0.18em 0.45em;
  font-family: var(--sim-font-display, var(--sim-font)); font-weight: 800; color: var(--sim-label);
  border-radius: calc(10px * var(--look-radius, 1)); border: 2px solid var(--sim-label-muted); background: var(--sim-bg-surface); }
`;

export class GPChipsBase extends SvgScene {
  static MODE = 'intro';
  static WIDTH = 560;
  static HEIGHT = 490;
  static PORTRAIT_WIDTH = 390;
  static PORTRAIT_HEIGHT = 330;
  static MIN_SCALE = 0.62;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];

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

  get mode() { return this.constructor.MODE; }

  get view() { return Math.max(0, Math.min(BEATS[this.mode] - 1, this.stepIndex ?? 0)); }

  enter() { this.anim = !reduced(); }

  stageHeight(st) { return st.portrait ? (this.constructor.PORTRAIT_HEIGHT - 24) : (this.constructor.HEIGHT - 24); }

  paint(st) {
    const out = { svg: '', over: '' };
    const add = (r) => { out.svg += r.svg ?? ''; out.over += r.over ?? ''; };
    const k = { W: st.W, H: st.H, P: st.portrait, a: this.anim, add };
    this[`paint_${this.mode}`](k, this.view);
    const P = st.portrait;
    out.over += pkButton('replay', P ? REPLAY_ICON : 'Replay', st.W - (P ? 30 : 62), st.H - 30, { icon: P, aria: 'Replay' });
    this.anim = false;
    return out;
  }

  /**
   * strip(k, terms, o): chips (pop in one by one when animating) and ratio arcs between pairs (draw one by one).
   * o: y, size, gap, joiner, arcs (label per pair, null = no arc; or one label for all), below, lift, labSize, t0 (start s), lit, hero, tags, dotsW, dimArcs, narr (a data-narr id on every chip of the strip).
   * Returns { chips, arcEnd } (arcEnd: seconds when the last arc is drawn).
   */
  strip(k, terms, o) {
    const t0 = o.t0 ?? 0, cls = {}, style = {};
    if (k.a) terms.forEach((_, i) => { cls[i] = 'pk-pop'; style[i] = `--d:${(t0 + i * 0.15).toFixed(2)}s`; });
    const chips = termChips(terms, { x: o.x ?? k.W / 2, y: o.y, size: o.size, gap: o.gap, joiner: o.joiner ?? ',', cls: k.a ? { ...cls, join: 'pk-in' } : null, style, lit: o.lit, hero: o.hero, tags: o.tags, dotsW: o.dotsW, dim: o.dim, narr: o.narr });
    k.add(chips);
    let d = t0 + terms.length * 0.15, n = 0;
    for (let i = 0; i + 1 < terms.length; i++) {
      const lab = Array.isArray(o.arcs) ? o.arcs[i] : o.arcs;
      if (lab == null) continue;
      const A = chips.at(i), B = chips.at(i + 1), y = o.below ? 'bottom' : 'top';
      k.add(ratioArc({ x: A.cx, y: A[y] }, { x: B.cx, y: B[y] }, lab, { below: o.below, lift: o.lift, size: o.labSize, draw: k.a, d: d + n * 0.3, dim: o.dimArcs }));
      n++;
    }
    return { chips, arcEnd: d + n * 0.3 + 0.2 };
  }

  /** A fading-in maths line. */
  line(k, x, y, src, o = {}) {
    k.add(mathText(x, y, src, { ...o, cls: [o.cls, k.a ? 'pk-in' : ''].filter(Boolean).join(' '), style: [o.style, k.a ? `--d:${(o.d ?? 0).toFixed(2)}s` : ''].filter(Boolean).join(';') }));
  }

  /* ---------- s01 ---------- */

  paint_intro(k, v) {
    const { W, P } = k;
    if (v === 0) {
      const s = this.strip(k, ['5', '15', '45', '135'], { y: P ? 150 : 236, size: P ? 32 : 48, gap: P ? 30 : 46, arcs: 'x 3', lift: P ? 24 : 30, labSize: P ? 24 : 28, narr: 'list' });
      this.line(k, W / 2, P ? 46 : 92, '{r:r = 3}', { size: P ? 34 : 44, d: s.arcEnd });
      this.line(k, s.chips.at(0).cx + (P ? 10 : 14), P ? 226 : 330, '{a:a = 5}', { size: P ? 34 : 44, d: s.arcEnd + 0.2 });
    } else if (v === 1) {
      const s = this.strip(k, ['4', '-2', '1', '-1/2'], { y: P ? 160 : 250, size: P ? 32 : 48, gap: P ? 44 : 50, arcs: 'x (-1/2)', lift: P ? 24 : 30, labSize: P ? 24 : 28 });
      this.line(k, W / 2, P ? 46 : 92, '{r:r = -1/2}', { size: P ? 36 : 46, d: s.arcEnd });
    } else {
      const size = P ? 30 : 40;
      const s = this.strip(k, ['3', '6', '12', '...', '384'], { y: P ? 84 : 128, size, gap: P ? 18 : 30, dotsW: P ? 72 : 120, arcs: null, hero: [4] });
      const c = s.chips, b = c.at(0).bottom, lift = P ? 16 : 22;
      // The tag t_8 over the hero 384: label colour, big, clear of the hero ring (outline 7 px above the chip).
      const tz = P ? 30 : 36;
      this.line(k, c.at(4).cx, c.at(4).top - tz * 0.95, 't_8', { size: tz, color: 'var(--sim-label)', d: 0.6 });
      // Seven steps: 3 -> 6 -> 12, then five hops over the dots to 384 (the terms 24, 48, 96, 192 are not drawn).
      const xs = [c.at(0).cx, c.at(1).cx, c.at(2).cx];
      for (let j = 1; j <= 5; j++) xs.push(c.at(2).cx + ((c.at(4).cx - c.at(2).cx) * j) / 5);
      const t0 = k.a ? 0.75 : 0;
      for (let j = 0; j < 7; j++) {
        k.add(ratioArc({ x: xs[j], y: b }, { x: xs[j + 1], y: b }, '', { below: true, lift, size: P ? 22 : 26, draw: k.a, d: t0 + j * 0.1 }));
      }
      // The 'x 2' label of the first arc: under the arc, but kept right of chip 3 so it does not read as chip 3's label.
      const lz = P ? 24 : 28, lw = mathW('* 2', lz) + lz * 0.7, mid = (xs[0] + xs[1]) / 2;
      const lx = Math.max(mid, c.at(0).right + lw / 2 + 4), ly = b + 3 + lift + lz * 0.62;
      k.add({ over: `<span class="pk-rlab${k.a ? ' pk-in' : ''}" style="left:${n1(lx)}px;top:${n1(ly)}px;font-size:${lz}px;--c:var(--sim-series-2);color:${roleInk('ratio')};--d:${(t0 + 0.2).toFixed(2)}s">${mathHtml('* 2')}</span>` });
      // The count: a bracket under the seven arcs and '7 steps'.
      const by = b + lift * 2 + (P ? 18 : 26), x0 = c.at(0).cx, x1 = c.at(4).cx;
      k.add({ svg: `<path d="M${n1(x0)} ${n1(by - 8)}V${n1(by)}H${n1(x1)}V${n1(by - 8)}"${k.a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:var(--sim-label-muted);stroke-width:2.5;stroke-linejoin:round;--d:${(t0 + 0.8).toFixed(2)}s"/>` });
      this.line(k, (x0 + x1) / 2, by + (P ? 18 : 24), '7 steps', { size: P ? 24 : 28, color: 'var(--sim-label-muted)', d: t0 + 0.8 });
      this.line(k, W / 2, P ? 216 : 320, 't_n = ar^(n-1)', { size: P ? 38 : 52, parts: true, d: t0 + 1.0 });
      this.line(k, W / 2 - (P ? 20 : 0), P ? 264 : 400, 't_8 = {a:3} x {r:2}^7 = 384', { size: P ? 28 : 36, d: t0 + 1.2 });
    }
  }

  /* ---------- s06 ---------- */

  paint_forms(k, v) {
    const { W, P } = k;
    if (v === 0) {
      const size = P ? 30 : 44, y = P ? 112 : 210, xl = W * (P ? 0.25 : 0.27), xr = W * (P ? 0.75 : 0.73);
      this.line(k, xl, y, '{a(1 - r^n)}/{1 - r}', { size, parts: true, dim: true });
      k.add(mathText(W / 2, y, '=', { size }));
      this.line(k, xr, y, '{a(r^n - 1)}/{r - 1}', { size, parts: true, d: 0.9 });
      const fw = mathW('a(r^n - 1)', size) * 0.84 + 30, fh = size * 2.1;
      k.add({ over: `<span class="gp-ring${k.a ? ' pk-in' : ''}" style="left:${n1(xr)}px;top:${n1(y)}px;width:${n1(fw)}px;height:${n1(fh)}px;--d:1.1s"></span>` });
      // Two arrows: top to top and bottom to bottom, each 'x (-1)'.
      const tone = 'var(--sim-label-muted)', dy = size * 0.62, lift = P ? 26 : 36, lab = P ? 22 : 28;
      k.add(ratioArc({ x: xl + size * 0.6, y: y - dy - 8 }, { x: xr - size * 0.6, y: y - dy - 8 }, 'x (-1)', { tone, lift, size: lab, draw: k.a, d: 0.2 }));
      k.add(ratioArc({ x: xl + size * 0.6, y: y + dy + 8 }, { x: xr - size * 0.6, y: y + dy + 8 }, 'x (-1)', { tone, lift, size: lab, below: true, draw: k.a, d: 0.5 }));
      const ny = P ? 234 : 378;
      k.add({ over: `<span class="gp-note${k.a ? ' pk-in' : ''}" style="left:${n1(P ? W / 2 - 30 : xr)}px;top:${n1(ny)}px;font-size:${P ? 26 : 30}px;--d:1.2s">${mathHtml('use when r > 1', { parts: true })}</span>` });
    } else {
      const s = this.strip(k, ['5', '5', '5', '5'], { y: P ? 110 : 172, size: P ? 32 : 42, joiner: '+', arcs: 'x 1', lift: P ? 22 : 28, labSize: P ? 24 : 28 });
      this.line(k, W / 2, P ? 186 : 286, 'S_n = na', { size: P ? 36 : 48, parts: true, d: s.arcEnd });
      this.line(k, W / 2 - (P ? 24 : 0), P ? 252 : 380, '4 x 5 = {total:20}', { size: P ? 36 : 48, d: s.arcEnd + 0.3, style: '' });
    }
  }

  /* ---------- s08 ---------- */

  paint_neg(k, v) {
    const { W, P } = k;
    const size = P ? 32 : 42, gap = v === 0 && P ? 56 : 50;
    if (v === 0) {
      const s = this.strip(k, ['6', '-3', '3/2', '-...'], { y: P ? 140 : 210, size, gap, joiner: '+', arcs: ['x (-1/2)', 'x (-1/2)', null], lift: P ? 24 : 30, labSize: P ? 24 : 28 });
      this.line(k, W / 2, P ? 26 : 46, '{r:r = -1/2}', { size: P ? 32 : 40, d: s.arcEnd });
      this.line(k, s.chips.at(0).cx + (P ? 8 : 12), P ? 204 : 292, '{a:a = 6}', { size: P ? 32 : 40, d: s.arcEnd + 0.2 });
      this.line(k, W / 2 - (P ? 20 : 0), P ? 260 : 384, 'S_n = 4[1 - (-1/2)^n]', { size: P ? 34 : 50, parts: true, d: s.arcEnd + 0.5 });
    } else {
      const s = this.strip(k, ['6', '-3', '1.5'], { y: P ? 56 : 90, size, gap, joiner: '+', arcs: null });
      const totals = ['6', '3', '4.5'], ty = P ? 140 : 214;
      totals.forEach((t, i) => {
        const c = s.chips.at(i), hero = i === 2, d = 0.5 + i * 0.4;
        k.add({ svg: `<path d="M${n1(c.cx)} ${n1(c.bottom + 6)}V${n1(ty - (hero ? 40 : 30))}"${k.a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:var(--sim-series-3);stroke-width:3;stroke-dasharray:4 5;--d:${d}s${hero ? '' : `;opacity:${DIM}`}"/>` });
        k.add(termChips([t], { x: c.cx, y: ty, size: hero ? (P ? 40 : 52) : (P ? 30 : 38), tone: 'total', hero: hero ? [0] : null, lit: hero ? null : [], cls: k.a ? { 0: 'pk-pop' } : null, style: { 0: `--d:${d}s` } }));
      });
      const ly = P ? 236 : 342, lsz = P ? 32 : 44;
      this.line(k, W / 2 - (P ? 24 : 30), ly, '4(1 + 1/8) = {total:4.5}', { size: lsz, d: 1.8 });
      k.add(mark(W / 2 + (P ? 108 : 150), ly, 'fits', { r: P ? 18 : 22, cls: '', d: k.a ? 2.1 : 0 }));
    }
  }

  /* ---------- s09 ---------- */

  paint_dec(k) {
    const { W, P } = k;
    const s = this.strip(k, ['0.4', '0.12', '0.036', '...'], { y: P ? 126 : 196, size: P ? 28 : 42, gap: P ? 30 : 44, joiner: '+', arcs: ['x 0.3', 'x 0.3', null], lift: P ? 22 : 30, labSize: P ? 24 : 28 });
    this.line(k, W / 2, P ? 26 : 46, '{r:r = 0.3}', { size: P ? 32 : 40, d: s.arcEnd });
    this.line(k, s.chips.at(0).cx + (P ? 10 : 16), P ? 182 : 272, '{a:a = 0.4}', { size: P ? 30 : 40, d: s.arcEnd + 0.2 });
    const d = s.arcEnd + 0.4;
    this.line(k, W / 2, P ? 228 : 336, '0.4 + 0.12 = {total:0.52}', { size: P ? 34 : 48, d });
    // The same two terms on a bar to scale (0 to 1): 0.4 then 0.12.
    const bw = P ? 240 : 320, bx = P ? 30 : 60;
    k.add(totalBar(0.52, { x: bx, y: P ? 252 : 380, w: bw, h: P ? 22 : 30, max: 1, ticks: [0, 1], segments: [0.4, 0.12], label: '', grow: k.a, d: d + 0.3 }));
  }
}
