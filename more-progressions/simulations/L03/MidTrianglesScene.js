/**
 * MidTrianglesScene - L03 blk-l03-s03 (2 beats). An equilateral triangle of side 12 cm; each next triangle has its
 * corners exactly at the midpoints of the sides of the one before (it points down, then up, ...). Drawn to scale.
 *   b0 triangles 1 and 2 only: midpoint rings and equal-half ticks on triangle 1, sides "12 cm" and "6 cm",
 *      triangle 2 lightly filled; the perimeters as chips 36, 18, 9, ... cm with "x 1/2" arcs (series-2).
 *   b1 all 6 levels drawn one by one; the chips joined by + (a series, a = 36 tagged); hero
 *      S = 36/(1 - 1/2) = 72 cm (72 cm series-3).
 * Every beat paints from its own state. Skip while it draws, Replay after, inside the figure. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, mathText, termChips, ratioArc, pkButton, REPLAY_ICON, roleCol, roleInk } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const LEVELS = 6;
const T_TRI = 0.3;
const RUN = [1.6, LEVELS * T_TRI + 0.9];

const CSS = `
.mt-word { position: absolute; white-space: nowrap; line-height: 1; pointer-events: none; font-family: var(--sim-font-display, var(--sim-font)); font-weight: 800; transform: translate(-50%, -50%); }
`;

/** Corners of the 6 levels: level 0 points up with its base from (x0, yb), side s0. */
function levels(x0, yb, s0) {
  const out = [[[x0, yb], [x0 + s0, yb], [x0 + s0 / 2, yb - (s0 * Math.sqrt(3)) / 2]]];
  for (let k = 1; k < LEVELS; k++) {
    const [p, q, r] = out[k - 1];
    const mid = (u, v) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
    out.push([mid(p, q), mid(q, r), mid(r, p)]);
  }
  return out;
}
const pathOf = (t) => `M${t.map(([x, y]) => `${n1(x)} ${n1(y)}`).join('L')}Z`;

export class MidTrianglesScene extends SvgScene {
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
  static ARIA_LABEL = 'An equilateral triangle of side 12 cm. Joining the midpoints of its sides gives a triangle of side 6 cm, pointing down; doing it again and again gives smaller and smaller triangles. The perimeters are 36, 18, 9, ... cm, each half the one before: a GP with a = 36 and r = 1/2. Their sum is 36/(1 - 1/2) = 72 cm.';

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
    if (this.view === 0) this.paintPair(k); else this.paintAll(k);
    const P = k.P, x = st.W - (P ? 30 : 62), y = P ? 26 : st.H - 34;
    out.over += this.going
      ? pkButton('skip', 'Skip', P ? st.W - 46 : x, y, { aria: 'Skip' })
      : pkButton('replay', P ? REPLAY_ICON : 'Replay', x, y, { icon: P, aria: 'Replay' });
    this.anim = false;
    return out;
  }

  word(x, y, text, o = {}) {
    const anim = o.d != null && o.a ? ` pk-in" style="--d:${o.d.toFixed(2)}s;` : '" style="';
    return { over: `<span class="mt-word${anim}left:${n1(x)}px;top:${n1(y)}px;font-size:${o.size ?? 26}px;color:${o.color ?? 'var(--sim-label-muted)'}">${text}</span>` };
  }

  tri(t, o = {}) {
    const c = roleCol('term'), side = Math.hypot(t[1][0] - t[0][0], t[1][1] - t[0][1]);
    const fillC = o.fill ? `color-mix(in oklab, ${c} 22%, transparent)` : 'none';
    const draw = o.draw != null;
    return `<path d="${pathOf(t)}"${draw ? ' class="sv-draw"' : ''} style="fill:${fillC};stroke:${c};stroke-width:${o.w ?? 3.5};stroke-linejoin:round;`
      + `--len:${Math.ceil(side * 3) + 2};--dur:${T_TRI}s;--d:${draw ? o.draw.toFixed(2) : 0}s"/>`;
  }

  /** The perimeter chips with x 1/2 arcs below them. */
  chips(k, x, y, series, size) {
    const { add, a } = k;
    const cls = {}, style = {};
    if (a && !series) [0, 1, 2, 3].forEach((j) => { cls[j] = 'pk-pop'; style[j] = `--d:${(0.5 + j * 0.25).toFixed(2)}s`; });
    if (a && series) cls.join = 'pk-in';
    const row = termChips(['36', '18', '9', '...'], { x, y, size, joiner: series ? '+' : ',', cls, style, tags: series ? ['{a:a}', '', '', ''] : null });
    add(row);
    for (let j = 0; j < 2; j++) {
      const p = row.at(j), q = row.at(j + 1);
      add(ratioArc({ x: p.cx, y: p.bottom }, { x: q.cx, y: q.bottom }, 'x 1/2', { below: true, lift: 22, size: 26, draw: a && !series, d: 1.2 + j * 0.2 }));
    }
    return row;
  }

  /** b0: triangles 1 and 2, the two sides, the perimeters. */
  paintPair(k) {
    const { W, P, add, a } = k;
    const s0 = P ? 174 : 290, x0 = P ? 16 : 34, yb = P ? 292 : 284;
    const L = levels(x0, yb, s0), t0 = L[0], t1 = L[1];
    let svg = this.tri(t0, { draw: a ? 0 : null });
    svg += this.tri(t1, { fill: true, draw: a ? 0.45 : null });
    // Midpoints of triangle 1: equal-half ticks on each side and a ring.
    const tk = P ? 7 : 9;
    let ticks = '', rings = '';
    for (let j = 0; j < 3; j++) {
      const u = t0[j], v = t0[(j + 1) % 3], dx = v[0] - u[0], dy = v[1] - u[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
      for (const f of [0.25, 0.75]) {
        const px = u[0] + dx * f, py = u[1] + dy * f;
        ticks += `M${n1(px - nx * tk)} ${n1(py - ny * tk)}L${n1(px + nx * tk)} ${n1(py + ny * tk)}`;
      }
      rings += `<circle cx="${n1(u[0] + dx / 2)}" cy="${n1(u[1] + dy / 2)}" r="${P ? 6 : 7.5}" style="fill:var(--sim-bg-surface);stroke:var(--sim-label);stroke-width:2.5"/>`;
    }
    svg += `<g${a ? ' class="pk-svgin"' : ''} style="--d:0.3s"><path d="${ticks}" style="fill:none;stroke:var(--sim-label);stroke-width:2.5;stroke-linecap:round"/>${rings}</g>`;
    add({ svg });
    // Side labels: 12 cm by the big triangle, 6 cm just above triangle 2's top side.
    const ink = roleInk('term');
    if (P) add(this.word(t0[1][0] - s0 * 0.25 + 50, (t0[1][1] + t0[2][1]) / 2 - 2, '12 cm', { size: 28, color: ink }));
    else {
      const dy = yb + 18;
      add({ svg: `<path d="M${n1(x0)} ${n1(dy - 7)}V${n1(dy + 7)}M${n1(x0)} ${n1(dy)}H${n1(x0 + s0)}M${n1(x0 + s0)} ${n1(dy - 7)}V${n1(dy + 7)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:2"/>` });
      add(this.word(x0 + s0 / 2, dy + 26, '12 cm', { size: 30, color: ink }));
    }
    add(this.word((t1[1][0] + t1[2][0]) / 2, t1[1][1] - (P ? 18 : 24), '6 cm', { size: P ? 26 : 30, color: ink, a, d: 0.6 }));
    // Perimeters.
    if (P) {
      add(this.word(W / 2 - 20, 22, 'perimeters', { size: 26 }));
      const row = this.chips(k, W / 2 - 20, 62, false, 28);
      add(this.word(row.at(-1).right + 26, 66, 'cm', { size: 26, color: 'var(--sim-label)' }));
    } else {
      const row = this.chips(k, W / 2 + 40, 384, false, 34);
      add(this.word(row.at(0).left - 78, 384, 'perimeters', { size: 28 }));
      add(this.word(row.at(-1).right + 30, 388, 'cm', { size: 30, color: 'var(--sim-label)' }));
    }
  }

  /** b1: all levels and the sum. */
  paintAll(k) {
    const { W, P, add, a } = k;
    const s0 = P ? 172 : 262, x0 = P ? 14 : 28, yb = P ? 292 : 256;
    const L = levels(x0, yb, s0);
    let svg = '';
    L.forEach((t, i) => { svg += this.tri(t, { draw: a ? i * T_TRI : null, w: i < 3 ? 3.5 : 2.5 }); });
    add({ svg });
    const d = a ? LEVELS * T_TRI : 0;
    const hx = P ? 290 : 430;
    add(mathText(hx, P ? 150 : 86, 'S = {36}/{1 - 1/2}', { size: P ? 30 : 42, frac: false, cls: a ? 'pk-in' : '', style: `--d:${d.toFixed(2)}s` }));
    add({ over: `<span class="pk-lab${a ? ' pk-in' : ''}" style="left:${hx}px;top:${P ? 226 : 178}px;transform:translate(-50%,-50%);font-size:${P ? 46 : 60}px;color:${roleInk('total')};--d:${(d + 0.3).toFixed(2)}s">= 72<span style="font-size:0.62em;font-weight:700"> cm</span></span>` });
    this.chips(k, P ? W / 2 - 20 : W / 2 - 40, P ? 62 : 362, true, P ? 28 : 34);
  }
}
