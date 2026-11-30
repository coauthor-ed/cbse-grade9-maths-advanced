/**
 * LaserAimScene - blk-l06-s01 predict (host role "setup") AND blk-l06-s02 "Slope-intercept form" (3 beats).
 * SvgScene + kit SimPlaneSvg + shared/CoordCast. Plane -4..4 by -1..9 (portrait -3..4), equal units.
 * The line y = 2x + 4 (m = 2, c = 4) throughout.
 *   setup  An empty plane and the chip "y = 2x + 4" (eq). No line, no ring, nothing that gives the answer.
 *   b0 The line draws in; (0, 4) ringed (yint); the step triangle from (0, 4): run 1, rise 2 (step).
 *   b1 The triangle from (0, c) to P grows with P (tri): P(x, y) is draggable along the line (ptP; lattice points
 *      x = -2, -1, 1, 2; arrow keys too). Legs labelled x (run) and y - c (rise); the chip computes
 *      m = (y - c)/x from the drawn P, always 2.
 *   b2 The chip "y = mx + c" with m and c coloured, and their values m = 2, c = 4 (from the drawn line); a dashed
 *      vertical line x = 3 tagged "no slope" (vert).
 * Landscape: the plane on the left, the chip on the right. Portrait: the plane on top, the chip under it.
 * data-narr: eq yint step ptP tri form vert. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { interceptSvg, mathSvg, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, stepTri, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const M = 2, C = 4;                       // y = M x + C
const yOf = (x) => M * x + C;
const XS = [-2, -1, 1, 2];                // where P may stop (never x = 0: the run would be 0)
const P0 = 2;
const VX = 3;                             // the vertical line x = 3 (b2)
const YR = [-1, 9];
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';
const ink = (t) => (typeof t === 'number' ? `var(--sim-series-${t}-ink, var(--sim-series-${t}))` : `var(--sim-${t})`);
const col = (t) => (typeof t === 'number' ? `var(--sim-series-${t})` : `var(--sim-${t})`);

/** The part of y = m x + c inside the frame, as two data points (null when it misses). */
function clipLine(f, m, c) {
  const pts = [];
  const push = (x, y) => { if (x >= f.x0 - 1e-9 && x <= f.x1 + 1e-9 && y >= f.y0 - 1e-9 && y <= f.y1 + 1e-9) pts.push([x, y]); };
  push(f.x0, m * f.x0 + c); push(f.x1, m * f.x1 + c);
  if (m) { push((f.y0 - c) / m, f.y0); push((f.y1 - c) / m, f.y1); }
  pts.sort((a, b) => a[0] - b[0]);
  return pts.length >= 2 ? [pts[0], pts[pts.length - 1]] : null;
}

/** A line segment in px (a series tone); o.draw (seconds) writes it in. */
function segSvg(f, A, B, o = {}) {
  const a = f.toPx(...A), b = f.toPx(...B), w = o.width ?? 5;
  const anim = o.draw != null;
  return `<path${anim ? ' class="cc-draw" pathLength="1"' : ''} d="M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}" style="fill:none;stroke:${col(o.tone ?? TONE.line1)};stroke-width:${w};stroke-linecap:round${o.dash ? ';stroke-dasharray:14 10' : ''}${anim ? `;--d:${o.draw}s;--dur:${o.dur ?? 0.6}s` : ''}"/>`;
}

/** A surface card behind a box (px). */
function card(b, lit, pad = 14) {
  return `<rect x="${n1(b.x - pad)}" y="${n1(b.y - pad * 0.6)}" width="${n1(b.w + 2 * pad)}" height="${n1(b.h + pad * 1.2)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${lit ? 4 : 2.5}"/>`;
}

export class LaserAimScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static DRAGGABLE = true;
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper with the line y = 2x + 4. On the y-axis x = 0, so the line cuts the y-axis at (0, 4). Each time x grows by 1, y grows by 2: the slope is 2. Drag P(x, y) along the line, or use the arrow keys: from (0, c) to P the run is x and the rise is y - c, so (y - c)/x = m and y = mx + c. A dashed vertical line has no slope.';

  async setup() {
    this.px = P0;
    this.grab = null;
    await super.setup();
    if (!this.root.hasAttribute('tabindex')) this.root.setAttribute('tabindex', '0');
    this._key = (e) => {
      if (this.isSetup || this.view !== 1) return;
      const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const i = XS.indexOf(this.px) + d;
      if (i >= 0 && i < XS.length) { this.px = XS[i]; this.repaint(); }
    };
    this.root.addEventListener('keydown', this._key);
  }

  destroy() {
    this.root?.removeEventListener('keydown', this._key);
    super.destroy();
  }

  // The predict slide mounts this scene with host role "setup": the empty plane and the equation only.
  get isSetup() {
    const cfg = this.config || {};
    return (this.hostRole ?? cfg.role ?? cfg.simulationRole) === 'setup';
  }

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  enter() {
    this.grab = null;
    if ((this.stepIndex ?? 0) !== 1) this.px = P0;
  }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, st.portrait ? [-3, 4] : [-4, 4], YR, { alignX: st.portrait ? 0.5 : 0, labelEvery: 2, tick: { side: 24, phone: 22 }, ph: 372 });
  }

  slot(st, f) {
    if (st.portrait) return { cx: st.W / 2, top: f.bottom, por: true };
    const left = f.plot.x + f.plot.w + f.arrow + 36;
    return { cx: (left + st.W - 6) / 2, left, top: f.plot.y, mid: f.plot.y + f.plot.h * 0.42, por: false };
  }

  pointerDown(p) {
    if (this.isSetup || this.view !== 1 || !this._f) return false;
    const q = this._f.toPx(this.px, yOf(this.px));
    if (Math.hypot(q.x - p.x, q.y - p.y) > 36) return false;
    this.grab = true;
    return true;
  }

  pointerMove(p) {
    if (!this.grab || !this._f) return false;
    const x = this._f.toData(p.x, p.y).x;
    const nx = XS.reduce((b, v) => (Math.abs(v - x) < Math.abs(b - x) ? v : b), XS[0]);
    if (nx === this.px) return false;
    this.px = nx;
    return true;
  }

  pointerUp() { this.grab = null; }

  paint(st) {
    const setup = this.isSetup, v = setup ? -1 : this.view, f = this.frame(st), T = f.text, S = this.slot(st, f), por = S.por;
    this._f = f;
    const fresh = !setup && this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const ls = por ? 22 : 26;
    // The line crosses the x tick -2 and passes the y tick 4 (the ring's tag carries 4).
    let svg = plane(f, { hideNumbers: setup ? undefined : { x: [-2], y: v === 1 ? [4, yOf(this.px)] : [4] } });

    // The chip text: "y = 2x + 4" built from M and C.
    const eqSrc = `y = ${M}x ${C < 0 ? '-' : '+'} ${fmtCoord(Math.abs(C))}`;
    const cs = por ? 30 : 36;
    if (setup) {
      const cy = por ? S.top + 46 : S.mid;
      const m = mathSvg(S.cx, cy, eqSrc, { size: cs + 4, anchor: 'middle' });
      svg += narr('eq', card(m.box, true, 18) + m.svg);
      return { svg };
    }

    const seg = clipLine(f, M, C);
    svg += narr('line', segSvg(f, seg[0], seg[1], { tone: TONE.line1, width: 5, draw: fresh && v === 0 ? 0 : undefined }));
    const avoid = [{ a: M, b: C }];
    const Y0 = [0, C];

    if (v === 0 || v === 2) {
      // The one-step triangle from (0, 4): run 1, rise M.
      const t = stepTri(f, Y0, [1, yOf(1)], { labels: 'num', size: ls, draw: fresh && v === 0 ? 0.7 : undefined });
      svg += narr('step', t.svg);
      avoid.push(...t.boxes);
    }
    let triBoxes = [];
    if (v === 1) {
      // The growing triangle from (0, c) to P: run x, rise y - c (from the drawn P).
      const P = [this.px, yOf(this.px)];
      const t = stepTri(f, Y0, P, { labels: { run: 'x', rise: 'y - c' }, size: ls + 2 });
      svg += narr('tri', t.svg);
      triBoxes = t.boxes;
    }
    const ring = {};
    svg += narr('yint', interceptSvg(f, C, { tag: v === 1 ? '(0, c)' : undefined, size: ls, avoid: [...avoid, ...triBoxes], out: ring }), pop(0.5));

    if (v === 1) {
      const P = [this.px, yOf(this.px)];
      svg += pointChip(f, 'P', ...P, { place: this.px < 0 ? 'se' : 'e', coords: false, drag: true, lit: !!this.grab, size: ls + 2, narr: 'ptP', avoid: [...avoid, ...triBoxes, ring.box].filter(Boolean) }).svg;
    }

    // The slot.
    if (v === 0) {
      const cy = por ? S.top + 30 : S.mid - 30;
      const m = mathSvg(S.cx, cy, eqSrc, { size: cs, anchor: 'middle' });
      svg += narr('eq', card(m.box, false) + m.svg);
      const sy = por ? S.top + 80 : S.mid + 60;
      svg += narr(null, `<text x="${n1(S.cx)}" y="${n1(sy)}" text-anchor="middle" style="fill:var(--sim-label-muted);font-size:${por ? 21 : 24}px;font-weight:700;${HALO}">x = 0: y = ${fmtCoord(C)}</text>`, pop(0.5));
    } else if (v === 1) {
      const run = this.px, rise = yOf(this.px) - C;
      const src = `m = {y - c/x} = {${fmtCoord(rise)}/${fmtCoord(run)}} = ${fmtCoord(rise / run)}`;
      // P's coordinates, live: x in the x tone, y in the y tone.
      const py = por ? S.top + 14 : S.mid - 86, pfs = por ? 24 : 28;
      svg += narr('ptP', `<text x="${n1(S.cx)}" y="${n1(py)}" text-anchor="middle" style="font-size:${pfs}px;font-weight:800;${HALO}"><tspan style="fill:${ink('accent')}">P(</tspan><tspan style="fill:${ink(TONE.x)}">${fmtCoord(run)}</tspan><tspan style="fill:${ink('accent')}">, </tspan><tspan style="fill:${ink(TONE.y)}">${fmtCoord(yOf(this.px))}</tspan><tspan style="fill:${ink('accent')}">)</tspan></text>`);
      const cy = por ? S.top + 58 : S.mid - 6;
      const m = mathSvg(S.cx, cy, src, { size: por ? 26 : 30, anchor: 'middle' });
      svg += narr('slope', card(m.box, true) + m.svg);
      const sy = S.mid + 92;
      if (!por) svg += `<text x="${n1(S.cx)}" y="${n1(sy)}" text-anchor="middle" style="fill:var(--sim-label-muted);font-size:${por ? 21 : 23}px;font-weight:700;${HALO}">drag P along the line</text>`;
    } else {
      // y = mx + c with m (line tone) and c (accent, the ring's tone) coloured.
      const cy = por ? S.top + 26 : S.mid - 34, fs = por ? 32 : 40;
      const it = (t, c) => `<tspan style="font-style:italic${c ? `;fill:${c}` : ''}">${t}</tspan>`;
      const body = `${it('y')} = ${it('m', ink(TONE.rise))}${it('x')} + ${it('c', ink('accent'))}`;
      const w = fs * 4.6;
      const box = { x: S.cx - w / 2, y: cy - fs * 0.85, w, h: fs * 1.15 };
      let chip = card(box, true) + `<text x="${n1(S.cx)}" y="${n1(cy)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${fs}px;font-weight:800">${body}</text>`;
      const vy = cy + (por ? 50 : 66), vs = por ? 24 : 27;
      const val = (x, name, v2, t) => `<text x="${n1(x)}" y="${n1(vy)}" text-anchor="middle" style="font-size:${vs}px;font-weight:800;fill:${ink(t)};${HALO}">${it(name)} = ${fmtCoord(v2)}</text>`;
      const dx = por ? 70 : 78;
      chip += val(S.cx - dx, 'm', M, TONE.rise) + val(S.cx + dx, 'c', C, 'accent');
      svg += narr('form', chip, pop(0.1));
      // The vertical line x = 3: dashed, tagged "no slope".
      const a = f.toPx(VX, f.y0), b = f.toPx(VX, f.y1);
      let vert = segSvg(f, [VX, f.y0], [VX, f.y1], { tone: TONE.line2, width: 5, dash: true });
      const tp = f.toPx(VX, 5.5), tx = tp.x + ls * 0.95;
      vert += `<text x="${n1(tx)}" y="${n1(tp.y)}" text-anchor="middle" transform="rotate(-90 ${n1(tx)} ${n1(tp.y)})" style="fill:${ink(TONE.line2)};font-size:${ls}px;font-weight:800;${HALO}">no slope</text>`;
      void a; void b;
      svg += narr('vert', vert, pop(0.6));
    }
    return { svg };
  }

  testState() {
    const run = this.px, rise = yOf(this.px) - C;
    return { view: this.view, setup: this.isSetup, m: M, c: C, yint: [0, C], P: [this.px, yOf(this.px)], run, rise, slope: rise / run, vertical: VX };
  }
}
