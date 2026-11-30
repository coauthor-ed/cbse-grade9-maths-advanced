/**
 * AntRulerScene - L02 blk-l02-s02 (predict, role setup) and blk-l02-s01 (3 beats). An ant walks along a ruler, 0 to 8 cm,
 * hops 3, 1.5, 0.75, 0.375 cm (each half the one before); a flag at 7 cm.
 *   setup (hostRole 'setup', or the host's MAX_SAFE_INTEGER count): the ruler, the ant at 0, the flag at 7; the first hop as a
 *      dashed arc labelled 3 cm. Nothing about 6.
 *   b0 the four hops drawn as arcs (0.6 s each), the ant follows them and stops at 5.625; its places after minutes 1 to 4
 *      (3, 4.5, 5.25, 5.625) in a row above, each joined to its point on the ruler. The flag dimmed.
 *   b1 the hops dimmed; a dashed mark at 6; the gaps from each place to 6 as a staircase of brackets 3, 1.5, 0.75, 0.375
 *      (each one half the one above), the ant at 5.625.
 *   b2 a magnified inset of the ruler near 6: the ant keeps hopping, each hop half the last, and a small gap to 6 is always
 *      left. On the ruler: 6 ringed by the magnifier, the stretch 6 to 7 shaded, the flag lit; 6 cm the hero.
 * Lengths are to scale (cm on the ruler). Every beat paints from its own state. Skip / Replay inside the figure.
 * ProgKit colours: hops (terms) series-1, places (running total) series-3, the 6 mark accent dashed. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, mathText, pkButton, REPLAY_ICON } from '../shared/ProgKit.js';
import { X, ruler, ant, antAt, flag, hop, hopH, hopLen, walkCss, word } from './AntRuler.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const SETUP = 3;
const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const PLACES = [0, 3, 4.5, 5.25, 5.625];
const MORE = [5.625, 5.8125, 5.90625, 5.953125, 5.9765625];
const HOP_T = 0.6, T0 = 0.3;
const RUN = [T0 + 4 * HOP_T + 0.4, 2.2, 2.8, 0];

const CSS = `
svg .ar-walk { animation-duration: var(--dur); animation-timing-function: linear; animation-fill-mode: both; animation-delay: var(--d, 0s); }
@media (prefers-reduced-motion: reduce) { svg .ar-walk { animation: none; } }
`;

export class AntRulerScene extends SvgScene {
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
  static ARIA_LABEL = 'An ant on a ruler from 0 to 8 cm, a flag at 7 cm. It hops 3 cm, then 1.5, 0.75 and 0.375 cm, each hop half the one before, and is at 3, 4.5, 5.25 and 5.625 cm after 1, 2, 3 and 4 minutes. The gap to the 6 cm mark is 3, then 1.5, 0.75, 0.375: it halves each minute and never becomes 0. Magnified near 6, the ant keeps hopping and a small gap is always left, so it never reaches 6 cm, and never reaches the flag at 7 cm.';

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

  /** The ruler geometry for this orientation. */
  geo(P) { return P ? { x0: 20, cm: 39, top: 196, h: 44 } : { x0: 34, cm: 56, top: 318, h: 52 }; }

  paint(st) {
    const out = { svg: '', over: '' };
    const add = (r) => { out.svg += r.svg ?? ''; out.over += r.over ?? ''; };
    const P = st.portrait, R = this.geo(P);
    const k = { W: st.W, H: st.H, P, R, a: this.anim, add, gy: R.top };
    const v = this.view;
    if (v === SETUP) this.paintSetup(k);
    else if (v === 0) this.paintHops(k);
    else if (v === 1) this.paintGaps(k);
    else this.paintNever(k);
    if (v !== SETUP) {
      const x = st.W - (P ? 30 : 62), y = st.H - 30;
      out.over += this.going
        ? pkButton('skip', 'Skip', P ? st.W - 46 : x, y, { aria: 'Skip' })
        : pkButton('replay', P ? REPLAY_ICON : 'Replay', x, y, { icon: P, aria: 'Replay' });
    }
    this.anim = false;
    return out;
  }

  fade(k, d) { return k.a ? { cls: 'pk-in', style: `--d:${d.toFixed(2)}s` } : {}; }

  hops(k, list, o = {}) {
    const { R, gy, a } = k, max = k.P ? 50 : 70;
    let svg = '';
    for (let i = 0; i + 1 < list.length; i++) {
      const xa = X(R, list[i]), xb = X(R, list[i + 1]), h = hopH(xb - xa, max);
      const draw = a && o.draw;
      svg += `<path d="${hop(xa, xb, gy, h)}"${draw ? ' class="sv-draw"' : ''} style="${o.dim ? 'opacity:0.45;' : ''}fill:none;stroke:var(--sim-series-1);stroke-width:3;`
        + `--len:${hopLen(xa, xb, h)};--dur:${HOP_T}s;--d:${(T0 + i * HOP_T).toFixed(2)}s"/>`;
    }
    return svg;
  }

  paintSetup(k) {
    const { R, gy, P, add } = k;
    let svg = ruler(R, {}) + flag(X(R, 7), gy, { h: P ? 76 : 96 });
    const xa = X(R, 0), xb = X(R, 3), h = hopH(xb - xa, P ? 50 : 70);
    svg += `<path d="${hop(xa, xb, gy, h)}" style="fill:none;stroke:var(--sim-series-1);stroke-width:3;stroke-dasharray:8 7"/>`;
    svg += `<path d="M${n1(xb - 9)} ${n1(gy - 12)}L${n1(xb)} ${n1(gy - 2)}L${n1(xb + 4)} ${n1(gy - 15)}" style="fill:none;stroke:var(--sim-series-1);stroke-width:3;stroke-linejoin:round"/>`;
    svg += ant(X(R, 0) + 6, gy, P ? 1.3 : 1.6);
    add({ svg });
    add(word((xa + xb) / 2, gy - h - (P ? 22 : 26), '3 cm', { size: P ? 30 : 34, color: 'var(--sim-series-1-ink, var(--sim-label))' }));
  }

  paintHops(k) {
    const { R, gy, P, a, add } = k;
    let svg = ruler(R, {}) + flag(X(R, 7), gy, { h: P ? 76 : 96, dim: true });
    svg += this.hops(k, PLACES, { draw: true });
    // The places after minutes 1 to 4: a row above, each joined to its point on the ruler.
    const xs = P ? [46, 132, 220, 314] : [86, 198, 312, 436];
    const ly = P ? 70 : 122, my = P ? 26 : 62;
    PLACES.slice(1).forEach((p, i) => {
      const d = T0 + (i + 1) * HOP_T, px = X(R, p), last = i === 3;
      svg += `<path d="M${xs[i]} ${ly + (P ? 20 : 26)}L${n1(px)} ${gy - 3}"${a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:var(--sim-series-3);stroke-width:2;stroke-dasharray:3 4;--d:${d.toFixed(2)}s"/>`;
      svg += `<circle cx="${n1(px)}" cy="${gy}" r="4.5"${a ? ' class="pk-svgin"' : ''} style="fill:var(--sim-series-3);--d:${d.toFixed(2)}s"/>`;
      add(word(xs[i], my, `${i + 1} min`, { size: 26, color: 'var(--sim-label-muted)', ...this.fade(k, d) }));
      add(mathText(xs[i], ly, String(p), { size: last ? (P ? 36 : 48) : (P ? 28 : 36), tone: 'total', ...this.fade(k, d) }));
    });
    // The ant walks the four hops (nose on the landing point), then rests at 5.625.
    const end = X(R, 5.625), s = P ? 1.3 : 1.6;
    if (a) {
      const list = PLACES.map((p) => X(R, p)), max = P ? 50 : 70;
      const hs = list.slice(1).map((xb, i) => ({ xa: list[i], xb, h: hopH(xb - list[i], max) }));
      const name = `ar-walk-${P ? 'p' : 'l'}0`;
      svg += `<style>${walkCss(name, hs, gy)}</style>`;
      svg += `<g class="ar-walk" style="animation-name:${name};--dur:${4 * HOP_T}s;--d:${T0}s;transform:translate(${n1(end)}px,${gy}px)">${antAt(s)}</g>`;
    } else svg += ant(end, gy, s);
    add({ svg });
  }

  paintGaps(k) {
    const { R, gy, P, a, add } = k;
    const x6 = X(R, 6), top = P ? 34 : 96;
    let svg = ruler(R, {}) + flag(X(R, 7), gy, { h: P ? 76 : 96, dim: true });
    svg += this.hops(k, PLACES, { dim: true });
    svg += `<path d="M${n1(x6)} ${top}V${gy + R.h}"${a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:var(--sim-accent);stroke-width:3;stroke-dasharray:9 6;--d:0.1s"/>`;
    // A staircase of gaps to 6: rows from the top, each bracket half the one above, right ends on the 6 mark.
    const row = P ? 33 : 48, y0 = top + (P ? 16 : 26), tk = P ? 7 : 9;
    PLACES.slice(1).forEach((p, i) => {
      const y = y0 + i * row, l = X(R, p), d = 0.4 + i * 0.4;
      const cls = a ? ' class="pk-svgin"' : '';
      svg += `<path d="M${n1(l)} ${n1(y + 10)}V${gy - 2}"${cls} style="fill:none;stroke:var(--sim-label-muted);stroke-width:1.5;stroke-dasharray:2 4;--d:${d.toFixed(2)}s"/>`;
      svg += `<path d="M${n1(l + 1.5)} ${n1(y + tk)}V${n1(y)}H${n1(x6 - 1.5)}V${n1(y + tk)}" data-narr="gap"${cls} style="fill:none;stroke:var(--sim-label);stroke-width:3;stroke-linejoin:round;--d:${d.toFixed(2)}s"/>`;
      add(mathText(l - 10, y + 2, String(6 - p), { size: P ? 28 : 34, anchor: 'end', narr: 'gap', ...this.fade(k, d) }));
    });
    svg += ant(X(R, 5.625), gy, P ? 1.3 : 1.6);
    add({ svg });
  }

  paintNever(k) {
    const { R, gy, P, W, a, add } = k;
    const x6 = X(R, 6), x7 = X(R, 7);
    let svg = `<rect x="${n1(x6)}" y="${gy}" width="${n1(x7 - x6)}" height="${R.h}"${a ? ' class="pk-svgin"' : ''} style="fill:color-mix(in oklab, var(--sim-series-2) 26%, transparent);--d:0.4s"/>`;
    svg = ruler(R, { hot: 6 }) + svg + flag(x7, gy, { h: P ? 76 : 96 });
    svg += `<path d="M${n1(x6)} ${gy - (P ? 14 : 18)}V${gy + R.h}" style="fill:none;stroke:var(--sim-accent);stroke-width:3;stroke-dasharray:9 6"/>`;
    // Magnifier on the 6 mark, joined to an inset above the ruler.
    const rr = P ? 20 : 24, ix = P ? 10 : 24, iw = W - ix * 2, iy = P ? 8 : 24, ih = P ? 150 : 236;
    svg += `<g${a ? ' class="pk-svgin"' : ''} style="--d:0s"><circle cx="${n1(x6)}" cy="${gy}" r="${rr}" style="fill:none;stroke:var(--sim-label);stroke-width:2.5"/>`
      + `<path d="M${n1(x6 - rr * 0.7)} ${n1(gy - rr * 0.7)}L${ix + 16} ${iy + ih}M${n1(x6 + rr * 0.7)} ${n1(gy - rr * 0.7)}L${ix + iw - 16} ${iy + ih}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:1.5;stroke-dasharray:5 5"/>`
      + `<rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" rx="12" style="fill:var(--sim-bg-surface);stroke:var(--sim-label);stroke-width:2.5"/></g>`;
    // Inside the inset: the ruler from 5.5 to 6.1 cm, about 14 times bigger; mm ticks only, the 6 mark dashed.
    const v0 = 5.57, v1 = 6.07, pad = P ? 12 : 18, IX = (v) => ix + pad + ((v - v0) / (v1 - v0)) * (iw - pad * 2);
    const ig = iy + ih - (P ? 34 : 46), bh = P ? 22 : 30;
    let tk = '';
    for (let mm = 56; mm <= 60; mm++) tk += `M${n1(IX(mm / 10))} ${ig}v${mm === 60 ? bh * 0.6 : bh * 0.38}`;
    svg += `<g${a ? ' class="pk-svgin"' : ''} style="--d:0.2s"><rect x="${ix + 2}" y="${ig}" width="${iw - 4}" height="${bh}" style="fill:color-mix(in oklab, var(--sim-label) 6%, var(--sim-bg-surface));stroke:var(--sim-stroke);stroke-width:1.5"/>`
      + `<path d="${tk}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:1.5"/>`
      + `<path d="M${n1(IX(6))} ${iy + (P ? 34 : 44)}V${ig + bh}" style="fill:none;stroke:var(--sim-accent);stroke-width:3;stroke-dasharray:9 6"/></g>`;
    // The hops near 6, each half the last, then the gap left between the ant's nose and 6 (shaded).
    const ht = 0.45, maxH = P ? 34 : 50;
    const hs = MORE.slice(1).map((p, i) => { const xa = IX(MORE[i]), xb = IX(p); return { xa, xb, h: hopH(xb - xa, maxH) }; });
    hs.forEach((h, i) => {
      svg += `<path d="${hop(h.xa, h.xb, ig, h.h)}"${a ? ' class="sv-draw"' : ''} style="fill:none;stroke:var(--sim-series-1);stroke-width:2.5;--len:${hopLen(h.xa, h.xb, h.h)};--dur:${ht}s;--d:${(0.5 + i * ht).toFixed(2)}s"/>`;
    });
    const xe = IX(MORE[4]), s = P ? 1.2 : 1.4;
    svg += `<rect x="${n1(xe)}" y="${ig + 2}" width="${n1(IX(6) - xe)}" height="${bh - 4}"${a ? ' class="pk-svgin"' : ''} style="fill:color-mix(in oklab, var(--sim-accent) 40%, transparent);--d:${(0.5 + 4 * ht).toFixed(2)}s"/>`;
    if (a) {
      const name = `ar-walk-${P ? 'p' : 'l'}2`;
      svg += `<style>${walkCss(name, hs, ig)}</style>`;
      svg += `<g class="ar-walk" style="animation-name:${name};--dur:${4 * ht}s;--d:0.5s;transform:translate(${n1(xe)}px,${ig}px)">${antAt(s)}</g>`;
    } else svg += ant(xe, ig, s);
    add({ svg });
    add(mathText(IX(6) + (P ? 10 : 14), iy + (P ? 30 : 40), '6', { size: P ? 28 : 34, anchor: 'start', color: 'var(--sim-accent)', ...this.fade(k, 0.2) }));
    add(word(P ? x6 + 12 : x6 - 34, gy + R.h + (P ? 32 : 46), '6 cm', { size: P ? 40 : 52, anchor: P ? 'end' : 'middle', color: 'var(--sim-accent)', ...this.fade(k, 2.4) }));
  }
}
