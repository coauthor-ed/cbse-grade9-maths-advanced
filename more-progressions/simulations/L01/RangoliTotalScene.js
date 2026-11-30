/**
 * RangoliTotalScene - L01 blk-l01-s07 (2 beats). The 8 rangoli areas on one running-total bar (ProgKit totalBar), 0 to 800.
 *   b0 the bar fills in 8 segments (400, 200, 100, 50, 25, 12.5, 6.25, 3.125, to scale) up to 796.875; a dashed line at 800;
 *      S_8 = 796.875 cm2 the hero.
 *   b1 the bar dims; a magnifier on its end opens an inset (the last stretch of the bar, about 20 times bigger): the last
 *      segment (the smallest square, 3.125, series-1 bracket) and the gap up to 800 (3.125) are the same length, and a dashed
 *      copy of that last piece slides into the gap and fills it exactly. The small square itself sits over its piece.
 *      S_n < 800 the hero (any n).
 * Every length is to scale; the two tiny segments (6.25, 3.125) are drawn at their true width (no minimum), so the bar never
 * crosses the 800 line. Every beat paints from its own state. Skip / Replay inside the figure. ProgKit colours only. ASCII only.
 */
import { SvgScene, shade } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, mathHtml, totalBar, pkButton, REPLAY_ICON, roleCol } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const SQ2 = '\u00b2';
const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const TERMS = [400, 200, 100, 50, 25, 12.5, 6.25, 3.125];
const CUM = TERMS.map((_, i) => TERMS.slice(0, i + 1).reduce((a, b) => a + b, 0));
const RUN = [3.3, 1.9];

const CSS = `
.rt-lab { position: absolute; white-space: nowrap; line-height: 1; pointer-events: none; font-family: var(--sim-font-display, var(--sim-font)); font-weight: 800; color: var(--sim-label); }
.rt-unit { font-weight: 700; font-size: 0.7em; }
svg .rt-slide { animation: rt-slide 0.7s ease-in-out both; animation-delay: var(--d, 0s); }
@keyframes rt-slide { from { transform: translateX(var(--dx, 0px)); opacity: 0.2; } 30% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { svg .rt-slide { animation: none; } }
`;

export class RangoliTotalScene extends SvgScene {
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
  static ARIA_LABEL = 'A bar from 0 to 800 fills in 8 pieces, 400, 200, 100 and so on down to 3.125, and stops at 796.875, just short of a dashed line at 800. Magnified, the gap up to 800 is 3.125, exactly as long as the last piece, the area of the smallest square. However many squares, the total stays less than 800.';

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
    if (this.view === 0) this.paintFill(k); else this.paintGap(k);
    const P = k.P, x = st.W - (P ? 30 : 62), y = st.H - 30;
    out.over += this.going
      ? pkButton('skip', 'Skip', P ? st.W - 46 : x, y, { aria: 'Skip' })
      : pkButton('replay', P ? REPLAY_ICON : 'Replay', x, y, { icon: P, aria: 'Replay' });
    this.anim = false;
    return out;
  }

  lab(x, y, html, o = {}) {
    const tr = o.anchor === 'start' ? 'translate(0,-50%)' : o.anchor === 'end' ? 'translate(-100%,-50%)' : 'translate(-50%,-50%)';
    const anim = o.d != null && o.a;
    return { over: `<span class="rt-lab${anim ? ' pk-in' : ''}" style="left:${n1(x)}px;top:${n1(y)}px;transform:${tr};font-size:${o.size ?? 30}px`
      + `${o.color ? ';color:' + o.color : ''}${anim ? `;--d:${o.d.toFixed(2)}s` : ''}${o.op ? ';opacity:' + o.op : ''}">${html}</span>` };
  }

  /** The 8 segments: totalBar draws the first 6 (each wider than 5 px), the last two are drawn here at their true width. */
  bar(k, o) {
    const { a } = k;
    const tb = totalBar(CUM[5], { x: o.x, y: o.y, w: o.w, h: o.h, max: 800, ticks: o.ticks ?? [0], segments: TERMS.slice(0, 6), line: 800, lineLabel: o.lineLabel ?? '800', label: '', grow: o.grow && a, d: o.d ?? 0, dim: o.dim });
    let svg = '';
    const c = roleCol('total');
    for (const i of [6, 7]) {
      const x0 = tb.xOf(CUM[i - 1]), w = tb.xOf(CUM[i]) - x0;
      svg += `<rect x="${n1(x0)}" y="${o.y}" width="${w.toFixed(2)}" height="${o.h}"${o.grow && a ? ' class="pk-growx"' : ''} style="${o.dim ? 'opacity:0.45;' : ''}fill:color-mix(in oklab, ${c} 30%, var(--sim-bg-surface));stroke:${shade(c, 70)};stroke-width:0.8;--d:${((o.d ?? 0) + i * 0.4).toFixed(2)}s"/>`;
    }
    k.add(tb); k.add({ svg });
    return tb;
  }

  paintFill(k) {
    const { W, P, a, add } = k;
    const x = P ? 26 : 44, w = P ? 320 : 440, y = P ? 92 : 160, h = P ? 46 : 60;
    const tb = this.bar(k, { x, y, w, h, grow: true, d: 0.2 });
    // The first three pieces named above the bar (the rest are too thin for a number).
    const sz = P ? 26 : 28;
    [0, 1, 2].forEach((i) => {
      if (P && i === 2) return;
      const cx = (tb.xOf(i ? CUM[i - 1] : 0) + tb.xOf(CUM[i])) / 2;
      add(this.lab(cx, y - (P ? 20 : 24), String(TERMS[i]), { size: sz, color: 'var(--sim-label-muted)', a, d: 0.2 + i * 0.4 }));
    });
    const hy = P ? 228 : 330;
    add(this.lab(W / 2 - (P ? 12 : 0), hy, `${mathHtml('S_8 = {total:796.875}', { parts: true })} <span class="rt-unit" style="color:var(--sim-series-3-ink, var(--sim-label))">cm${SQ2}</span>`, { size: P ? 40 : 56, a, d: 3.0 }));
  }

  paintGap(k) {
    const { W, P, a, add } = k;
    const x = P ? 26 : 44, w = P ? 320 : 440, y = P ? 44 : 64, h = P ? 26 : 34;
    const tb = this.bar(k, { x, y, w, h, dim: true, ticks: [], lineLabel: '800' });
    // Magnifier ring on the bar's end, joined to the inset.
    const ex = tb.xOf(796), ey = y + h / 2, rr = P ? 20 : 26;
    const ix = P ? 14 : 34, iw = W - ix * 2, iy = P ? 100 : 150, ih = P ? 130 : 170;
    let svg = `<g${a ? ' class="pk-svgin"' : ''} style="--d:0s"><circle cx="${n1(ex)}" cy="${n1(ey)}" r="${rr}" style="fill:none;stroke:var(--sim-label);stroke-width:2.5"/>`
      + `<path d="M${n1(ex - rr * 0.7)} ${n1(ey + rr * 0.7)}L${ix + 14} ${iy}M${n1(ex + rr * 0.7)} ${n1(ey + rr * 0.7)}L${ix + iw - 14} ${iy}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:1.5;stroke-dasharray:5 5"/>`
      + `<rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" rx="12" style="fill:var(--sim-bg-surface);stroke:var(--sim-label);stroke-width:2.5"/></g>`;
    // Inside the inset: the bar from v0 to 801, about 20 times the scale above.
    const v0 = P ? 792 : 788, pad = P ? 10 : 18, X = (v) => ix + pad + ((v - v0) / (801 - v0)) * (iw - pad * 2);
    const by = iy + (P ? 48 : 62), bh = P ? 40 : 50, c = roleCol('total');
    const segAt = (lo, hi, tint) => hi <= v0 ? "" : `<rect x="${n1(X(Math.max(lo, v0)))}" y="${by}" width="${n1(X(hi) - X(Math.max(lo, v0)))}" height="${bh}" style="fill:color-mix(in oklab, ${c} ${tint}%, var(--sim-bg-surface));stroke:${shade(c, 70)};stroke-width:1.5"/>`;
    svg += `<g${a ? ' class="pk-svgin"' : ''} style="--d:0.3s">`
      + `<path d="M${n1(X(v0) - pad + 2)} ${by}H${n1(X(800))}V${by + bh}H${n1(X(v0) - pad + 2)}" style="fill:var(--sim-bg-surface);stroke:var(--sim-stroke);stroke-width:2"/>`
      + segAt(CUM[4], CUM[5], 30) + segAt(CUM[5], CUM[6], 30) + segAt(CUM[6], CUM[7], 30)
      + `<path d="M${n1(X(800))} ${by - 14}V${by + bh + 14}" style="fill:none;stroke:var(--sim-accent);stroke-width:3;stroke-dasharray:8 6"/></g>`;
    // The last piece (the smallest square): series-1 outline over it; its dashed copy slides into the gap.
    const p0 = X(CUM[6]), p1 = X(CUM[7]), g1 = X(800), pw = p1 - p0;
    svg += `<rect x="${n1(p0 + 1.5)}" y="${by + 1.5}" width="${n1(pw - 3)}" height="${bh - 3}"${a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:var(--sim-series-1);stroke-width:3;--d:0.6s"/>`;
    svg += `<rect x="${n1(p1 + 1.5)}" y="${by + 1.5}" width="${n1(g1 - p1 - 3)}" height="${bh - 3}"${a ? ' class="rt-slide"' : ''} style="fill:color-mix(in oklab, var(--sim-series-1) 18%, transparent);stroke:var(--sim-series-1);stroke-width:3;stroke-dasharray:7 5;--dx:${n1(-pw)}px;--d:0.8s"/>`;
    // The smallest square itself, small, over its piece (a diamond: square 8 is turned 45 degrees).
    const sq = P ? 16 : 20, sx = (p0 + p1) / 2, sy = iy + (P ? 22 : 28);
    svg += `<path d="M${n1(sx)} ${n1(sy - sq)}L${n1(sx + sq)} ${n1(sy)}L${n1(sx)} ${n1(sy + sq)}L${n1(sx - sq)} ${n1(sy)}Z"${a ? ' class="pk-svgin"' : ''} style="fill:color-mix(in oklab, var(--sim-series-1) 22%, var(--sim-bg-surface));stroke:var(--sim-series-1);stroke-width:2.5;--d:0.6s"/>`;
    // Two equal brackets under the piece and under the gap, each 3.125.
    const bk = by + bh + (P ? 10 : 12), tk = 8;
    const brk = (l, r, col) => `<path d="M${n1(l + 2)} ${bk}v${tk}H${n1(r - 2)}V${bk}" style="fill:none;stroke:${col};stroke-width:2.5;stroke-linejoin:round"/>`;
    svg += `<g${a ? ' class="pk-svgin"' : ''} style="--d:1.5s">${brk(p0, p1, 'var(--sim-series-1)')}${brk(p1, g1, 'var(--sim-label)')}</g>`;
    add({ svg });
    const ly = bk + tk + (P ? 18 : 22), sz = P ? 26 : 30;
    add(this.lab((p0 + p1) / 2, ly, '3.125', { size: sz, color: 'var(--sim-series-1-ink, var(--sim-label))', a, d: 1.5 }));
    add(this.lab((p1 + g1) / 2, ly, '3.125', { size: sz, a, d: 1.5 }));
    add(this.lab(X(800) - 8, iy + (P ? 22 : 28), '800', { size: P ? 26 : 28, anchor: 'end', color: 'var(--sim-accent)', a, d: 0.3 }));
    const hy = P ? 272 : 400;
    add(this.lab(W / 2 - (P ? 14 : 0), hy, mathHtml('{total:S_n} < 800'), { size: P ? 42 : 56, a, d: 1.8 }));
  }
}
