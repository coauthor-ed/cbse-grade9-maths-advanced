/**
 * BallBounceScene - L03 blk-l03-s01 (2 beats) and the setup picture of the predict blk-l03-s02.
 * A ball dropped from 60 m; each bounce rises 2/3 of the height it fell from. Side view on graph paper:
 * a height scale 0-60 m on the left, a ground line, a flat ball (series-1). Heights to scale; arc widths grow as the
 * square root of the height (as a real bounce does).
 *   setup (hostRole 'setup', or the MAX_SAFE_INTEGER beat map): the ball at 60 m, the first fall dashed, the first
 *         bounce dashed and faint with a "x 2/3 each bounce" note. No total, no 300, no bounce heights.
 *   b0 the path: first fall (ink) then 8 bounces to 40, 80/3, 160/9, ... (up legs series-1, down legs a lighter
 *      series-1, arrows on the first three); apex labels 40, 80/3, 160/9; hero line 60 + 2(40 + 80/3 + 160/9 + ...).
 *   b1 the bracket summed: a = 40, r = 2/3, 40/(1 - 2/3) = 120 (series-3); a bar to scale 0-300 m made of the first
 *      fall 60, all the up legs 120 and all the down legs 120; hero 60 + 2 x 120 = 300 m.
 * Every beat paints from its own state. Skip while it draws, Replay after, inside the figure. ASCII only.
 */
import { SvgScene, shade } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, mathHtml, mathText, mathW, pkButton, REPLAY_ICON, roleCol, roleInk } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const SETUP = 2;
const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const NB = 8;
const T_FALL = 0.3, T_LEG = 0.12;
const RUN = [T_FALL + NB * 2 * T_LEG + 0.15, 2.0, 0];
const HEIGHTS = Array.from({ length: NB }, (_, k) => 60 * Math.pow(2 / 3, k + 1));
const APEX = ['40', '80/3', '160/9'];

const CSS = `
.bb-word { position: absolute; white-space: nowrap; line-height: 1; text-align: center; pointer-events: none; font-family: var(--sim-font-display, var(--sim-font)); font-weight: 800; }
.bb-unit { font-weight: 700; font-size: 0.78em; }
`;

export class BallBounceScene extends SvgScene {
  static WIDTH = 560;
  static HEIGHT = 490;
  static PORTRAIT_WIDTH = 390;
  static PORTRAIT_HEIGHT = 330;
  static MIN_SCALE = 0.62;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 2: MAIN, [Number.MAX_SAFE_INTEGER]: [[{ idx: SETUP, dwellMs: null }]] };
  static ARIA_LABEL = 'A ball is dropped from 60 m. Each bounce rises 2/3 of the height it fell from: 40 m, 80/3 m, 160/9 m and so on. After the first fall every height is travelled twice, up and down, so the distance is 60 + 2(40 + 80/3 + 160/9 + ...). The bracket is a GP with a = 40 and r = 2/3; its sum is 40/(1 - 2/3) = 120. The total distance is 60 + 2 x 120 = 300 m.';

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

  /** 0..1 the beats, 2 the predict setup. A setup mount never leaves the setup picture. */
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
    if (v === 1) this.paintSum(k);
    else this.paintPath(k, v === SETUP);
    if (v !== SETUP) {
      const P = k.P;
      const x = st.W - (P ? 32 : 50);
      const y = v === 0 ? (P ? 118 : 150) : (P ? 32 : st.H - 34);
      out.over += this.going
        ? pkButton('skip', 'Skip', P ? st.W - 46 : st.W - 62, y, { aria: 'Skip' })
        : pkButton('replay', P || v === 0 ? REPLAY_ICON : 'Replay', v === 0 || P ? x : st.W - 62, y, { icon: P || v === 0, aria: 'Replay' });
    }
    this.anim = false;
    return out;
  }

  /** A plain word label (upright), optionally with a maths part before it. */
  word(x, y, text, o = {}) {
    const tr = o.anchor === 'start' ? 'translate(0,-50%)' : o.anchor === 'end' ? 'translate(-100%,-50%)' : 'translate(-50%,-50%)';
    const anim = o.d != null && this._a ? ` pk-in" style="--d:${o.d.toFixed(2)}s;` : '" style="';
    const math = o.math ? mathHtml(o.math) + ' ' : '';
    return { over: `<span class="bb-word${anim}left:${n1(x)}px;top:${n1(y)}px;transform:${tr};font-size:${o.size ?? 26}px;color:${o.color ?? 'var(--sim-label-muted)'}">${math}${text}</span>` };
  }

  /** The frame for setup and b0: scale, ground, geometry. */
  frame(k) {
    const { W, P } = k;
    const top = P ? 104 : 118, g = P ? 286 : 400, ax = P ? 50 : 70, x0 = P ? 82 : 108;
    const pm = (g - top) / 60;
    const right = W - (P ? 14 : 18);
    const c = (right - x0) / HEIGHTS.reduce((s, h) => s + Math.sqrt(h), 0);
    return { top, g, ax, x0, pm, right, c };
  }

  /** Scale 0-60 m, ground band. */
  scale(k, f) {
    const { P, add } = k;
    let svg = `<rect x="${n1(f.ax)}" y="${n1(f.g)}" width="${n1(f.right - f.ax + 4)}" height="${P ? 10 : 14}" style="fill:color-mix(in oklab, var(--sim-label-muted) 22%, transparent)"/>`
      + `<path d="M${n1(f.ax)} ${n1(f.g)}H${n1(f.right + 4)}" style="fill:none;stroke:var(--sim-label);stroke-width:3;stroke-linecap:round"/>`
      + `<path d="M${n1(f.ax)} ${n1(f.g)}V${n1(f.top - 10)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:2.5"/>`;
    for (const m of [0, 20, 40, 60]) {
      const y = f.g - m * f.pm;
      svg += `<path d="M${n1(f.ax - 8)} ${n1(y)}H${n1(f.ax)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:2.5"/>`;
      add(mathText(f.ax - 12, y, String(m), { size: 26, anchor: 'end', color: 'var(--sim-label-muted)' }));
    }
    add({ svg });
    add(this.word(f.ax - 12, f.top - 34, 'm', { size: 26, anchor: 'end' }));
  }

  ball(x, y, r) {
    const c = roleCol('term');
    return `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" style="fill:${c};stroke:${shade(c, 70)};stroke-width:2"/>`;
  }

  /** A chevron at the middle of a half-arc (quadratic from p0 via q to p1), pointing along the path. */
  chevron(p0, q, p1, col, dl) {
    const t = 0.5, x = (1 - t) * (1 - t) * p0[0] + 2 * t * (1 - t) * q[0] + t * t * p1[0], y = (1 - t) * (1 - t) * p0[1] + 2 * t * (1 - t) * q[1] + t * t * p1[1];
    let dx = 2 * (1 - t) * (q[0] - p0[0]) + 2 * t * (p1[0] - q[0]), dy = 2 * (1 - t) * (q[1] - p0[1]) + 2 * t * (p1[1] - q[1]);
    const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const s = 9, a = [x - s * dx + s * 0.7 * dy, y - s * dy - s * 0.7 * dx], b = [x - s * dx - s * 0.7 * dy, y - s * dy + s * 0.7 * dx];
    return `<path d="M${n1(a[0])} ${n1(a[1])}L${n1(x)} ${n1(y)}L${n1(b[0])} ${n1(b[1])}"${dl != null ? ' class="pk-svgin"' : ''} style="fill:none;stroke:${col};stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round;--d:${dl ?? 0}s"/>`;
  }

  /** setup and b0. */
  paintPath(k, setup) {
    const { W, P, add } = k;
    const a = k.a && !setup;
    this._a = a;
    const f = this.frame(k);
    this.scale(k, f);
    const br = P ? 10 : 14, ink = 'var(--sim-label)';
    const up = roleCol('term'), down = `color-mix(in oklab, ${roleCol('term')} 55%, var(--sim-bg-surface))`;
    let svg = '';
    // First fall: from the ball's bottom at 60 m to the ground.
    const fall = f.g - f.top;
    svg += `<path d="M${n1(f.x0)} ${n1(f.top)}V${n1(f.g)}"${a ? ' class="sv-draw"' : ''} style="fill:none;stroke:${ink};stroke-width:${setup ? 3 : 4};stroke-linecap:round;${setup ? 'stroke-dasharray:9 8;' : ''}--len:${Math.ceil(fall)};--dur:${T_FALL}s;--d:0s"/>`;
    if (!setup) svg += this.chevron([f.x0, f.top], [f.x0, (f.top + f.g) / 2], [f.x0, f.g], ink, a ? 0.1 : null);
    let xs = f.x0;
    const apexes = [];
    const nb = setup ? 1 : NB;
    for (let i = 0; i < nb; i++) {
      const h = HEIGHTS[i] * f.pm, w = f.c * Math.sqrt(HEIGHTS[i]), xm = xs + w / 2, ty = f.g - h;
      const qU = [xs + w / 4, ty], qD = [xm + w / 4, ty];
      const len = Math.ceil(Math.hypot(w / 2, h) * 1.15) + 2;
      const dU = T_FALL + i * 2 * T_LEG, dD = dU + T_LEG;
      const sw = i < 4 ? 4 : 3;
      if (setup) {
        svg += `<path d="M${n1(xs)} ${n1(f.g)}Q${n1(qU[0])} ${n1(qU[1])} ${n1(xm)} ${n1(ty)}" style="opacity:0.55;fill:none;stroke:${up};stroke-width:3;stroke-dasharray:8 7;stroke-linecap:round"/>`;
      } else {
        svg += `<path d="M${n1(xs)} ${n1(f.g)}Q${n1(qU[0])} ${n1(qU[1])} ${n1(xm)} ${n1(ty)}"${a ? ' class="sv-draw"' : ''} style="fill:none;stroke:${up};stroke-width:${sw};stroke-linecap:round;--len:${len};--dur:${T_LEG}s;--d:${dU.toFixed(2)}s"/>`
          + `<path d="M${n1(xm)} ${n1(ty)}Q${n1(qD[0])} ${n1(qD[1])} ${n1(xs + w)} ${n1(f.g)}"${a ? ' class="sv-draw"' : ''} style="fill:none;stroke:${down};stroke-width:${sw};stroke-linecap:round;--len:${len};--dur:${T_LEG}s;--d:${dD.toFixed(2)}s"/>`;
        if (i < 3) {
          svg += this.chevron([xs, f.g], qU, [xm, ty], up, a ? dU + T_LEG : null);
          svg += this.chevron([xm, ty], qD, [xs + w, f.g], down, a ? dD + T_LEG : null);
        }
      }
      apexes.push({ x: xm, y: ty, d: dU + T_LEG });
      xs += w;
    }
    // A dotted guide from the scale at 40 m to the first apex.
    if (!setup) svg += `<path d="M${n1(f.ax)} ${n1(apexes[0].y)}H${n1(apexes[0].x - 6)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:2;stroke-dasharray:2 6;stroke-linecap:round"/>`;
    svg += this.ball(f.x0, f.top - br, br);
    add({ svg });
    if (setup) {
      // The rule only: x 2/3 each bounce, next to the faint first bounce.
      const ap = apexes[0];
      add(mathText(ap.x + (P ? 18 : 26), ap.y - (P ? 4 : 2), '{r:* 2/3}', { size: P ? 32 : 40, anchor: 'start' }));
      add(this.word(ap.x + (P ? 18 : 26), ap.y + (P ? 32 : 42), 'each bounce', { size: P ? 26 : 30, anchor: 'start', color: roleInk('r') }));
      add(this.word(f.x0 + (P ? 22 : 30), f.top + (P ? 6 : 10), 'drop', { size: P ? 26 : 30, anchor: 'start', color: 'var(--sim-label)' }));
      return;
    }
    // Apex labels for the first three bounces (series-1).
    const lsz = P ? 28 : 34;
    apexes.slice(0, 3).forEach((ap, i) => {
      const lx = ap.x + (i === 0 ? 0 : i === 1 ? (P ? 4 : 6) : (P ? 8 : 10)), ly = ap.y - (i === 0 ? lsz * 0.8 : lsz * 1.05);
      add(mathText(lx, ly, `{a:${APEX[i]}}`, { size: lsz, cls: a ? 'pk-in' : '', style: `--d:${ap.d.toFixed(2)}s` }));
    });
    // Hero: the distance as one line.
    add(mathText(W / 2, P ? 32 : 46, '60 + 2({a:40 + 80/3 + 160/9 + ...})', { size: P ? 29 : 38 }));
  }

  /** b1: the bracket summed and the total as a bar to scale. */
  paintSum(k) {
    const { W, P, add } = k;
    const a = k.a;
    this._a = a;
    const cx = W / 2;
    const fade = (d) => ({ cls: a ? 'pk-in' : '', style: `--d:${d.toFixed(2)}s` });
    if (P) {
      // Phone: a and r start at the left edge so Skip / Replay (top right) never cover r = 2/3.
      const ax = 20, rx = ax + mathW('{a:a = 40}', 30) + 34;
      add(mathText(ax, 30, '{a:a = 40}', { size: 30, anchor: 'start', ...fade(0) }));
      add(mathText(rx, 30, '{r:r = 2/3}', { size: 30, anchor: 'start', ...fade(0.15) }));
    } else {
      add(mathText(cx - 96, 46, '{a:a = 40}', { size: 38, ...fade(0) }));
      add(mathText(cx + 96, 46, '{r:r = 2/3}', { size: 38, ...fade(0.15) }));
    }
    add(mathText(cx, P ? 86 : 132, '{40}/{1 - 2/3} = {total:120}', { size: P ? 36 : 46, frac: false, ...fade(0.4) }));
    // The bar: 0-300 m to scale, first fall 60, up legs 120, down legs 120.
    const x = P ? 20 : 40, w = W - 2 * x, y = P ? 152 : 228, h = P ? 30 : 42, pm = w / 300;
    const tC = roleCol('total');
    const segs = [
      { v: 60, fillC: 'color-mix(in oklab, var(--sim-label-muted) 30%, var(--sim-bg-surface))', edge: 'var(--sim-label-muted)', lab: '60', word: 'first<br>fall', ink: 'var(--sim-label)' },
      { v: 120, fillC: `color-mix(in oklab, ${tC} 70%, var(--sim-bg-surface))`, edge: shade(tC, 70), lab: '120', word: 'all ups', ink: roleInk('total') },
      { v: 120, fillC: `color-mix(in oklab, ${tC} 40%, var(--sim-bg-surface))`, edge: shade(tC, 70), lab: '120', word: 'all downs', ink: roleInk('total') },
    ];
    let svg = '', at = x;
    segs.forEach((s, i) => {
      const sw = s.v * pm, d = 0.8 + i * 0.35;
      svg += `<rect x="${n1(at)}" y="${n1(y)}" width="${n1(sw)}" height="${h}"${a ? ' class="pk-growx"' : ''} style="fill:${s.fillC};stroke:${s.edge};stroke-width:2;--d:${d.toFixed(2)}s"/>`;
      add(mathText(at + sw / 2, y - (P ? 18 : 24), s.lab, { size: P ? 26 : 32, color: s.ink, ...fade(d) }));
      add(this.word(at + sw / 2, y + h + (P ? 18 : 24) + (i === 0 ? 13 : 0), s.word, { size: 26, d }));
      at += sw;
    });
    add({ svg });
    // Hero: the total.
    const hs = P ? 34 : 46;
    add({ over: `<span class="pk-lab${a ? ' pk-in' : ''}" style="left:${n1(cx)}px;top:${P ? 268 : 374}px;transform:translate(-50%,-50%);font-size:${hs}px;color:var(--sim-label);--d:1.8s">`
      + `${mathHtml('60 + 2 x {total:120} =')} <span style="color:${roleInk('total')};font-size:1.3em">300<span class="bb-unit"> m</span></span></span>` });
  }
}
