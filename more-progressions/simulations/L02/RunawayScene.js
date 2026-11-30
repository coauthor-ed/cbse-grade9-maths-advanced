/**
 * RunawayScene - L02 blk-l02-s06 (2 beats). Outside -1 < r < 1 there is no sum to infinity.
 *   b0 r = 1.5 (2 + 3 + 4.5 + 6.75 + ...): the running totals 2, 5, 9.5, 16.25, 26.375 as bars on graph paper. A dashed
 *      line you set (buttons 10 / 20) is passed. On entry the axis is 0 to 12: three bars rise, the fourth runs off the
 *      top, the axis rescales once to 0 to 30 and a tag says so; the fifth bar rises past the line. Bars under the line
 *      dim; the bars that pass it stay lit.
 *   b1 r = -1 (1 - 1 + 1 - 1 + ...): chips with minus joiners; the running totals 1, 0, 1, 0, 1, 0 as dots on two levels
 *      joined by a zigzag, bouncing between 0 and 1.
 * No sum is drawn in either beat. Every beat paints from its own state. Skip / Replay inside the figure. ProgKit colours only. ASCII only.
 */
import { SvgScene, fill, shade } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, DIM, mathText, termChips, roleCol, pkButton, REPLAY_ICON } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const GROW = [2, 5, 9.5, 16.25, 26.375];
const BOUNCE = [1, 0, 1, 0, 1, 0];
const STEP = 0.4, ZOOM_AT = 1.5, ZOOM_END = 2.4;

const CSS = `
svg .rw-growy { transform-box: fill-box; transform-origin: bottom; animation: rw-growy 0.4s ease-out both; animation-delay: var(--d, 0s); }
@keyframes rw-growy { from { transform: scaleY(0); } }
svg .rw-zoom { transform-box: view-box; animation: rw-zoom ${ZOOM_END}s ease-in-out both; }
@keyframes rw-zoom { 0%, ${Math.round(ZOOM_AT / ZOOM_END * 100)}% { transform: scaleY(var(--z)); } 100% { transform: none; } }
.rw-out { animation: rw-out 0.35s ease both; animation-delay: var(--d, 0s); }
@keyframes rw-out { to { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { svg .rw-growy, svg .rw-zoom { animation: none; } .rw-out { display: none; } }
`;

export class RunawayScene extends SvgScene {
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
  static ARIA_LABEL = 'r = 1.5: the running totals 2, 5, 9.5, 16.25, 26.375 as bars pass a dashed line at 10 or 20; the scale grows from 0 to 12 to 0 to 30. r = -1: the running totals of 1 - 1 + 1 - 1 + ... are 1, 0, 1, 0, 1, 0, bouncing between 0 and 1.';

  async setup() {
    this.anim = false;
    this.going = false;
    this.line = 10;
    this.stopGo = null;
    await super.setup();
    this._onClick = (e) => {
      const b = e.target?.closest?.('[data-act]');
      if (!b || b.disabled) return;
      const act = b.dataset.act;
      if (act === 'replay') { this.kick(); this.repaint(); }
      if (act === 'skip') { this.halt(); this.repaint(); }
      if (act === 'line') { this.line = Number(b.dataset.val) || 10; this.kick('rise'); this.repaint(); }
    };
    this.root.addEventListener('click', this._onClick);
  }

  destroy() {
    this.root?.removeEventListener('click', this._onClick);
    super.destroy();
  }

  css() { return PROG_KIT_CSS + CSS; }

  get view() { return Math.max(0, Math.min(1, this.stepIndex ?? 0)); }

  enter() { this.line = 10; this.kick(); }

  halt() {
    this.stopGo?.();
    this.stopGo = null;
    this.going = false;
    this.anim = false;
  }

  /** kick(mode): start the beat's move. 'full' (entry, Replay): b0 rises on the 0 to 12 scale, then zooms out to 0 to 30. 'rise' (a line button): bars rise on 0 to 30. */
  kick(mode = 'full') {
    this.halt();
    if (reduced()) return;
    this.anim = this.view === 0 ? mode : 'full';
    this.going = true;
    const run = this.view === 1 ? 6 * STEP + 0.6 : mode === 'full' ? ZOOM_END + 0.4 : 5 * STEP + 0.6;
    this.stopGo = this.after(run, () => { this.going = false; this.anim = false; this.repaint(); });
  }

  stageHeight(st) { return st.portrait ? (this.constructor.PORTRAIT_HEIGHT - 24) : (this.constructor.HEIGHT - 24); }

  paint(st) {
    const out = { svg: '', over: '' };
    const add = (r) => { out.svg += r.svg ?? ''; out.over += r.over ?? ''; };
    const k = { W: st.W, H: st.H, P: st.portrait, a: this.anim, add };
    if (this.view === 0) this.paintGrow(k); else this.paintBounce(k);
    const P = k.P, x = st.W - (P ? 30 : 62), y = 30;
    out.over += this.going
      ? pkButton('skip', 'Skip', P ? st.W - 46 : x, y, { aria: 'Skip' })
      : pkButton('replay', P ? REPLAY_ICON : 'Replay', x, y, { icon: P, aria: 'Replay' });
    this.anim = false;
    return out;
  }

  fade(on, d) { return on ? { cls: 'pk-in', style: `--d:${d.toFixed(2)}s` } : {}; }

  paintGrow(k) {
    const { P, a, add } = k;
    const full = a === 'full', rise = !!a, max = 30, zoom = 30 / 12;
    const g = P ? { x0: 70, x1: 344, yb: 238, top: 92 } : { x0: 104, x1: 500, yb: 386, top: 124 };
    const u = (g.yb - g.top) / max, yOf = (v) => g.yb - v * u, slot = (g.x1 - g.x0) / 5, bw = slot * 0.62;
    const c = roleCol('total'), ink = 'var(--sim-label-muted)', ts = P ? 26 : 28;
    // One final state (0 to 30). On entry the chart group starts stretched 2.5 times about the base line (the 0 to 12
    // view, clipped at the top) and zooms out to 0 to 30: the scale changes once, by CSS only.
    let inner = '';
    [0, 10, 20, 30].forEach((t) => { inner += `<path d="M${n1(g.x0 - 8)} ${n1(yOf(t))}h8" style="fill:none;stroke:${ink};stroke-width:2.5" vector-effect="non-scaling-stroke"/>`; });
    GROW.forEach((v, i) => {
      const cx = g.x0 + slot * (i + 0.5), top = yOf(v), dim = v <= this.line, d = 0.2 + i * (full ? 0.25 : STEP);
      inner += `<rect x="${n1(cx - bw / 2)}" y="${n1(top)}" width="${n1(bw)}" height="${n1(g.yb - top)}"${rise ? ' class="rw-growy"' : ''} vector-effect="non-scaling-stroke" ${fill(c, `stroke:${shade(c, 70)};stroke-width:1.5;--d:${d.toFixed(2)}s${dim ? `;opacity:${DIM}` : ''}`)}/>`;
      add(mathText(cx, top - (P ? 18 : 20), String(v), { size: ts, tone: 'total', dim, ...this.fade(rise, full ? ZOOM_END : d + 0.3) }));
    });
    inner += `<path d="M${n1(g.x0)} ${n1(yOf(this.line))}H${n1(g.x1 + 4)}" vector-effect="non-scaling-stroke" style="fill:none;stroke:var(--sim-accent);stroke-width:3.5;stroke-dasharray:10 7"/>`;
    let svg = `<defs><clipPath id="rw-clip"><rect x="${n1(g.x0 - 10)}" y="${n1(g.top - 14)}" width="${n1(g.x1 - g.x0 + 20)}" height="${n1(g.yb - g.top + 16)}"/></clipPath></defs>`;
    svg += `<g clip-path="url(#rw-clip)"><g${full ? ' class="rw-zoom"' : ''} style="transform-origin:0 ${n1(g.yb)}px;--z:${zoom}">${inner}</g></g>`;
    svg += `<path d="M${n1(g.x0)} ${n1(g.top - 6)}V${n1(g.yb)}H${n1(g.x1)}" style="fill:none;stroke:${ink};stroke-width:2.5"/>`;
    add({ svg });
    // Tick numbers: 0, 4, 8, 12 fade out as the zoom starts; 0, 10, 20, 30 fade in at its end.
    if (full) [4, 8, 12].forEach((t) => add(mathText(g.x0 - 16, g.yb - t * u * zoom, String(t), { size: ts, anchor: 'end', color: ink, cls: 'rw-out', style: `--d:${ZOOM_AT}s` })));
    [0, 10, 20, 30].forEach((t) => add(mathText(g.x0 - 16, yOf(t), String(t), { size: ts, anchor: 'end', color: ink, ...this.fade(full && t > 0, ZOOM_END - 0.3) })));
    add(mathText(P ? 20 : 30, 30, 'r = 1.5', { size: P ? 34 : 40, anchor: 'start', parts: ['r'] }));
    // The tag is plain words (not maths: no italic letters).
    const tf = this.fade(full, ZOOM_END - 0.2), tx = P ? 84 : g.x0 + 12, ty = P ? 64 : g.top + 26;
    add({ over: `<span class="pk-lab${tf.cls ? ' ' + tf.cls : ''}" style="left:${tx}px;top:${ty}px;transform:translate(0,-50%);font-size:26px;color:${ink}${tf.style ? ';' + tf.style : ''}">new scale: 0 to 30</span>` });
    // Line buttons (named cases) at the bottom.
    const by = P ? 280 : 434, bx = P ? 150 : 220;
    add(mathText(bx - 16, by, 'line', { size: ts, anchor: 'end', color: 'var(--sim-accent)' }));
    [10, 20].forEach((v, j) => add({ over: pkButton('line', String(v), bx + 34 + j * 78, by, { val: v, pressed: v === this.line, aria: `Dashed line at ${v}` }) }));
  }

  paintBounce(k) {
    const { W, P, a, add } = k;
    // 1 - 1 + 1 - 1 + ... as chips (the minus joiners in the ratio colour).
    const cls = {}, style = {};
    if (a) { [0, 1, 2, 3, 4].forEach((i) => { cls[i] = 'pk-pop'; style[i] = `--d:${(i * 0.1).toFixed(2)}s`; }); cls.join = 'pk-in'; }
    add(termChips(['1', '-1', '1', '-1', '...'], { x: P ? 10 : 24, anchor: 'start', y: P ? 34 : 50, size: P ? 26 : 34, joiner: '+', gap: P ? 22 : 30, cls, style }));
    // Two levels, 1 and 0; the running totals as dots joined by a zigzag.
    const g = P ? { x0: 30, x1: 330, y1: 124, y0: 236 } : { x0: 60, x1: 520, y1: 180, y0: 352 };
    const step = (g.x1 - g.x0) / 6, xOf = (i) => g.x0 + step * (i + 0.5), yOf = (v) => (v ? g.y1 : g.y0);
    const c = roleCol('total'), r = P ? 11 : 14;
    let svg = '';
    for (const yy of [g.y1, g.y0]) svg += `<path d="M${n1(g.x0)} ${n1(yy)}H${n1(g.x1)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:2;stroke-dasharray:3 6"/>`;
    BOUNCE.forEach((v, i) => {
      const d = 0.5 + i * STEP, x = xOf(i), y = yOf(v);
      if (i > 0) svg += `<path d="M${n1(xOf(i - 1))} ${n1(yOf(BOUNCE[i - 1]))}L${n1(x)} ${n1(y)}"${a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:${c};stroke-width:4;stroke-linecap:round;--d:${(d - 0.15).toFixed(2)}s"/>`;
    });
    BOUNCE.forEach((v, i) => {
      const d = 0.5 + i * STEP, x = xOf(i), y = yOf(v);
      svg += `<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" data-narr="totals"${a ? ' class="pk-svgin"' : ''} ${fill(c, `stroke:${shade(c, 70)};stroke-width:2;--d:${d.toFixed(2)}s`)}/>`;
      add(mathText(x, y + (v ? -1 : 1) * (P ? 32 : 38), String(v), { size: P ? 30 : 38, tone: 'total', narr: 'totals', ...this.fade(a, d) }));
    });
    add({ svg });
  }
}
