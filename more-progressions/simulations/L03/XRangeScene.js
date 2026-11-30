/**
 * XRangeScene - L03 blk-l03-s06 (2 beats). For which x does 1 + (x - 5)/5 + ((x - 5)/5)^2 + ... have a sum to infinity?
 *   Two aligned number lines: r = (x - 5)/5 from -1.4 to 1.4 on top, x from -2 to 12 below, so x = 0 sits under
 *   r = -1, x = 5 under r = 0 and x = 10 under r = 1 (one scale: x = 5 + 5r).
 *   b0 the r band -1 < r < 1 shaded (series-2) with open circles at -1 and 1; r = (x - 5)/5 as the top line; the x line
 *      dimmed; hero -1 < (x - 5)/5 < 1.
 *   b1 the band carried straight down to the x line: 0 < x < 10 with open circles at 0 and 10; x = 5 a hollow ring with
 *      r = 0 (left out); the step -5 < x - 5 < 5 as the top line; hero 0 < x < 10, x not 5. The r line dimmed.
 * Every beat paints from its own state. Skip / Replay inside the figure. ProgKit colours only. ASCII only.
 */
import { SvgScene, fill } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, DIM, mathText, mathW, roleCol, roleInk, pkButton, REPLAY_ICON } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const RUN = [1.7, 2.1];
const NE = '\u2260';

export class XRangeScene extends SvgScene {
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
  static ARIA_LABEL = 'Two number lines lined up: r = (x - 5)/5 from -1.4 to 1.4 on top, x from -2 to 12 below, with x = 0 under r = -1, x = 5 under r = 0 and x = 10 under r = 1. First the band -1 < r < 1 is shaded. Then it is carried down: -5 < x - 5 < 5, so 0 < x < 10, with x = 5 left out because there r = 0.';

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
    this.paintBeat(k, this.view);
    const P = k.P, x = st.W - (P ? 30 : 62), y = 30;
    out.over += this.going
      ? pkButton('skip', 'Skip', P ? st.W - 46 : x, y, { aria: 'Skip' })
      : pkButton('replay', P ? REPLAY_ICON : 'Replay', x, y, { icon: P, aria: 'Replay' });
    this.anim = false;
    return out;
  }

  fade(k, d) { return k.a ? { cls: 'pk-in', style: `--d:${d.toFixed(2)}s` } : {}; }

  /** A number line at y from x0 to x1: base, minor ticks at every whole x (every 0.2 of r), major ticks at `major`. */
  axis(x0, x1, y, xOf, major, dim) {
    const ink = 'var(--sim-label-muted)';
    let svg = `<g style="${dim ? `opacity:${DIM}` : ''}"><path d="M${n1(x0 - 12)} ${n1(y)}H${n1(x1 + 12)}" style="fill:none;stroke:${ink};stroke-width:3"/>`;
    for (let v = -2; v <= 12; v++) {
      const big = major.includes(v), t = big ? 11 : 6;
      svg += `<path d="M${n1(xOf(v))} ${n1(y - t)}v${2 * t}" style="fill:none;stroke:${ink};stroke-width:${big ? 3 : 2}"/>`;
    }
    return svg + '</g>';
  }

  /** The shaded band from xa to xb at y with open circles at both ends. */
  band(xa, xb, y, h, a, d, dim) {
    const c = roleCol('ratio');
    const op = dim ? `opacity:${DIM}` : '';
    return `<g style="${op}"><rect x="${n1(xa)}" y="${n1(y - h / 2)}" width="${n1(xb - xa)}" height="${n1(h)}" rx="${n1(h / 2)}"${a ? ' class="pk-growx"' : ''} ${fill(`color-mix(in oklab, ${c} 38%, var(--sim-bg-surface))`, `stroke:${c};stroke-width:2.5;--d:${d.toFixed(2)}s`)}/>`
      + [xa, xb].map((cx) => `<circle cx="${n1(cx)}" cy="${n1(y)}" r="${n1(h * 0.42)}"${a ? ' class="pk-svgin"' : ''} ${fill('var(--sim-bg-surface)', `stroke:${c};stroke-width:4;--d:${(d + 0.45).toFixed(2)}s`)}/>`).join('')
      + '</g>';
  }

  paintBeat(k, v) {
    const { W, P, a, add } = k;
    const g = P
      ? { X0: 46, X1: 356, ty: 34, ts: 32, ry: 116, xy: 204, hy: 270, hs: 36, ls: 24, ns: 30, bh: 22 }
      : { X0: 64, X1: 532, ty: 56, ts: 44, ry: 184, xy: 324, hy: 420, hs: 52, ls: 30, ns: 38, bh: 30 };
    const xOf = (x) => g.X0 + (x + 2) / 14 * (g.X1 - g.X0);
    const rOf = (r) => xOf(5 + 5 * r);
    const muted = 'var(--sim-label-muted)', rInk = roleInk('ratio');
    const b1 = v === 1;
    let svg = '';
    // The aligned guides at x = 0, 5, 10 (r = -1, 0, 1).
    const gc = b1 ? '' : `;opacity:${DIM}`;
    for (const x of [0, 5, 10]) svg += `<path d="M${n1(xOf(x))} ${n1(g.ry + 16)}V${n1(g.xy - 16)}" style="fill:none;stroke:${muted};stroke-width:2;stroke-dasharray:4 5${gc}"/>`;
    // b1: the band carried down, a light column between the lines.
    if (b1) {
      svg += `<rect x="${n1(xOf(0))}" y="${n1(g.ry + 14)}" width="${n1(xOf(10) - xOf(0))}" height="${n1(g.xy - g.ry - 28)}"${a ? ' class="pk-svgin"' : ''} style="fill:color-mix(in oklab, ${roleCol('ratio')} 12%, transparent);stroke:none;--d:0.25s"/>`;
    }
    // The r line (top) and the x line (below).
    svg += this.axis(g.X0, g.X1, g.ry, xOf, [0, 5, 10], b1);
    svg += this.axis(g.X0, g.X1, g.xy, xOf, [0, 5, 10], !b1);
    svg += this.band(rOf(-1), rOf(1), g.ry, g.bh, a && !b1, 0.4, b1);
    if (b1) svg += this.band(xOf(0), xOf(10), g.xy, g.bh, a, 0.55, false);
    // b1: x = 5 left out, a hollow ring.
    if (b1) svg += `<circle cx="${n1(xOf(5))}" cy="${n1(g.xy)}" r="${n1(g.bh * 0.5)}"${a ? ' class="pk-svgin"' : ''} ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-label);stroke-width:4;--d:1.25s')}/>`;
    add({ svg });
    // Line names and tick values: r values above the top line, x values under the bottom line.
    add(mathText(g.X0 - 18, g.ry, 'r', { size: g.ns, anchor: 'end', tone: 'r', dim: b1 }));
    add(mathText(g.X0 - 18, g.xy, 'x', { size: g.ns, anchor: 'end', dim: !b1 }));
    [-1, 0, 1].forEach((r) => add(mathText(rOf(r), g.ry - g.bh / 2 - g.ls * 0.8, String(r), { size: g.ls, color: rInk, dim: b1 })));
    [0, 5, 10].forEach((x) => add(mathText(xOf(x), g.xy + g.bh / 2 + g.ls * 0.8, String(x), { size: g.ls, color: b1 ? 'var(--sim-label)' : muted, dim: !b1 })));
    if (b1) add(mathText(xOf(5) + (P ? 10 : 14), g.xy - g.bh / 2 - g.ls * 0.9, 'r = 0', { size: g.ls, anchor: 'start', parts: ['r'], ...this.fade(k, 1.35) }));
    // The top line and the hero.
    const top = b1 ? '-5 < x - 5 < 5' : '{r:r} = {x - 5}/{5}';
    add(mathText(P ? 170 : 236, g.ty + (b1 ? 0 : 6), top, { size: g.ts, ...this.fade(k, 0.1) }));
    const hero = b1 ? `0 < x < 10,  x ${NE} 5` : '-1 < {x - 5}/{5} < 1';
    let hs = g.hs;
    const room = W - 24;
    if (mathW(hero, hs) > room) hs = Math.floor(hs * room / mathW(hero, hs));
    add(mathText(W / 2, g.hy, hero, { size: hs, ...this.fade(k, b1 ? 1.5 : 1.0) }));
  }
}
