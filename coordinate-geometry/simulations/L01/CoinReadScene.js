/**
 * CoinReadScene - blk-l01-s06 "Reading a point" (2 beats). SvgScene + kit SimPlaneSvg + shared/CoordCast.
 * Plane -1..7 by -1..6 (equal units; portrait -1..7 by -1..7 so the plane fills the phone frame); the negative
 *   half is paper only (no numbers, no axis there). Tick numbers 24 px side / 22 px phone.
 *   b0 P is draggable (snaps to the lattice points, 0..7 by 0..6, axes included; arrow keys too). From O the
 *      across leg runs along the x-axis to (x, 0) in the x tone, then the up leg rises to P in the y tone.
 *      The chip "P(x, y)" beside the plane is live: x in the x tone, y in the y tone (computed from P).
 *   b1 P at (6, 4), fixed. The across leg tagged "abscissa 6", the up leg tagged "ordinate 4" (from P).
 * Landscape: the plane on the left, the chip on the right. Portrait: the plane on top, the chip under it.
 * data-narr: ptP chip abscissa ordinate. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { planeHit, textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const XR = [-1, 7], YR = [-1, 6];
const YRP = [-1, 7];
const TICK = { side: 24, phone: 22 };
/** Portrait plane height: the plane fills the 380 width; the chip slot under it (no empty band). */
const PH = 400;
const START = { x: 3, y: 2 }, EX = { x: 6, y: 4 };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const col = (t) => `var(--sim-series-${t})`;
const ink = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';

/** Tick marks on the positive halves only (the axes start at O here). */
function posTicks(f) {
  let d = '';
  for (let v = 1; v <= f.x1; v++) d += `M${n1(f.px(v))} ${n1(f.oy - 6)}v12`;
  for (let v = 1; v <= f.y1; v++) d += `M${n1(f.ox - 6)} ${n1(f.py(v))}h12`;
  return `<path d="${d}" style="fill:none;stroke:var(--sim-label);stroke-width:2.5;stroke-linecap:round"/>`;
}

/** A thick leg from A to B (data) with an arrowhead at B; o.draw (s): draws in from then; o.trim (px) stops short of B. */
function legSvg(f, A, B, tone, o = {}) {
  const a = f.toPx(A[0], A[1]), b0 = f.toPx(B[0], B[1]);
  let len = Math.hypot(b0.x - a.x, b0.y - a.y);
  if (len < 2) return '';
  const ux = (b0.x - a.x) / len, uy = (b0.y - a.y) / len, trim = o.trim ?? 0;
  const b = { x: b0.x - ux * trim, y: b0.y - uy * trim };
  len -= trim;
  const hl = Math.min(18, len * 0.45), hw = 10, w = o.width ?? 7;
  const e = { x: b.x - ux * hl, y: b.y - uy * hl };
  const dr = o.draw != null, dur = o.dur ?? 0.6;
  let svg = `<path${dr ? ' class="cc-draw" pathLength="1"' : ''} d="M${n1(a.x)} ${n1(a.y)}L${n1(e.x + ux * 2)} ${n1(e.y + uy * 2)}" style="fill:none;stroke:${col(tone)};stroke-width:${w};stroke-linecap:round${dr ? `;--d:${o.draw}s;--dur:${dur}s` : ''}"/>`;
  const head = `<path d="M${n1(b.x)} ${n1(b.y)}L${n1(e.x - uy * hw)} ${n1(e.y + ux * hw)}L${n1(e.x + uy * hw)} ${n1(e.y - ux * hw)}Z" style="fill:${col(tone)};stroke:${col(tone)};stroke-width:2;stroke-linejoin:round"/>`;
  svg += dr ? `<g class="cc-pop" style="--d:${o.draw + dur - 0.1}s">${head}</g>` : head;
  return svg;
}

/** The big pair chip "P(x, y)" on a card centred at (cx, cy): x in the x ink, y in the y ink. */
function pairChip(cx, cy, name, x, y, size, o = {}) {
  const xs = fmtCoord(x), ys = fmtCoord(y), text = `${name}(${xs}, ${ys})`;
  const w = textWidth(text, size) * 0.92 + size * 0.9, h = size * 1.55;
  const L = 'var(--sim-label)';
  let svg = `<rect x="${n1(cx - w / 2)}" y="${n1(cy - h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="14" style="fill:var(--sim-bg-surface);stroke:${o.lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${o.lit ? 4 : 2.5}"/>`;
  svg += `<text x="${n1(cx)}" y="${n1(cy + size * 0.35)}" text-anchor="middle" style="font-size:${size}px"><tspan style="fill:${L}">${name}(</tspan><tspan style="fill:${ink(TONE.x)}">${xs}</tspan><tspan style="fill:${L}">, </tspan><tspan style="fill:${ink(TONE.y)}">${ys}</tspan><tspan style="fill:${L}">)</tspan></text>`;
  return narr(o.narr, svg, { dim: o.dim, cls: o.cls, delay: o.delay });
}

export class CoinReadScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static DRAGGABLE = true;
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static ARIA_LABEL = 'Graph paper with the x-axis, the y-axis and the origin O. A point P that you can drag to any lattice point, or move with the arrow keys. A leg runs from O along the x-axis to below P, then a leg runs up to P. Beside the plane the pair P(x, y) changes as P moves: the first number counts the units across from O, the second the units up. Then P sits at (6, 4): the across leg is tagged abscissa 6 and the up leg ordinate 4.';

  async setup() {
    this.pt = { ...START };
    this.grab = false;
    await super.setup();
    if (!this.root.hasAttribute('tabindex')) this.root.setAttribute('tabindex', '0');
    this._key = (e) => {
      if (this.view !== 0) return;
      const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!k) return;
      e.preventDefault();
      if (this.moveTo(this.pt.x + k[0], this.pt.y + k[1])) this.repaint();
    };
    this.root.addEventListener('keydown', this._key);
  }

  destroy() {
    this.root?.removeEventListener('keydown', this._key);
    super.destroy();
  }

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 1); }

  enter() {
    this.grab = false;
    this.pt = (this.stepIndex ?? 0) >= 1 ? { ...EX } : { ...START };
  }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, XR, st.portrait ? YRP : YR, { alignX: 0, labelEvery: 1, tick: TICK, ph: PH });
  }

  /** Drag limits: the lattice points of the positive quarter shown (0..7 by 0..6, portrait 0..7). */
  get lim() { return { min: { x: 0, y: 0 }, max: { x: XR[1], y: this._f ? this._f.y1 : YR[1] } }; }

  moveTo(x, y) {
    const L = this.lim;
    const nx = Math.max(L.min.x, Math.min(L.max.x, Math.round(x)));
    const ny = Math.max(L.min.y, Math.min(L.max.y, Math.round(y)));
    if (nx === this.pt.x && ny === this.pt.y) return false;
    this.pt = { x: nx, y: ny };
    return true;
  }

  pointerDown(p) {
    if (this.view !== 0 || !this._f) return false;
    const q = this._f.toPx(this.pt.x, this.pt.y);
    if (Math.hypot(q.x - p.x, q.y - p.y) > 36) return false;
    this.grab = true;
    this.repaint();
    return true;
  }

  pointerMove(p) {
    if (!this.grab || !this._f) return false;
    const h = planeHit(this._f, p, { snap: 1, ...this.lim, slop: 80 });
    return h ? this.moveTo(h.x, h.y) : false;
  }

  pointerUp() {
    if (!this.grab) return;
    this.grab = false;
    this.repaint();
  }

  paint(st) {
    const P = st.portrait, v = this.view, f = this.frame(st), T = f.text;
    this._f = f;
    const fresh = this.arrivalStep() === v;
    const { x, y } = this.pt;
    let svg = plane(f, { arrows: 'positive', ticks: false, hideNumbers: (w) => w < 0 }) + posTicks(f);

    // The legs: across from O along the x-axis, then up to P (both from the point itself).
    const draw = fresh && v === 1;
    const across = x > 0 ? legSvg(f, [0, 0], [x, 0], TONE.x, { draw: draw ? 0.1 : undefined }) : '';
    const up = y > 0 ? legSvg(f, [x, 0], [x, y], TONE.y, { trim: 10, draw: draw ? 0.7 : undefined }) : '';
    if (v === 0) {
      svg += across + up;
    } else {
      // b1: the legs carry the book's names, computed from P.
      const ls = T.label, ax = f.toPx(x / 2, 0), uy = f.toPx(x, y / 2);
      const tagA = `<text x="${n1(ax.x)}" y="${n1(ax.y - 16)}" text-anchor="middle" style="fill:${ink(TONE.x)};font-size:${ls}px;${HALO}">abscissa ${fmtCoord(x)}</text>`;
      const tagO = `<text x="${n1(uy.x - 16)}" y="${n1(uy.y + ls * 0.35)}" text-anchor="end" style="fill:${ink(TONE.y)};font-size:${ls}px;${HALO}">ordinate ${fmtCoord(y)}</text>`;
      const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
      svg += narr('abscissa', across + narr(null, tagA, pop(0.7)));
      svg += narr('ordinate', up + narr(null, tagO, pop(1.3)));
    }

    // The point (a name only: the chip carries the pair).
    svg += pointChip(f, 'P', x, y, { coords: false, drag: v === 0, lit: this.grab, place: x >= 6 ? 'nw' : 'ne', narr: 'ptP', r: 9 }).svg;

    // The live chip: beside the plane (landscape), under it (portrait).
    const cs = P ? 34 : 40;
    let cx, cy, sy;
    if (P) {
      cx = st.W / 2; cy = (f.bottom + CAST_SIZE.PORTRAIT_STAGE) / 2 - 18; sy = cy + cs * 1.5;
    } else {
      const left = f.plot.x + f.plot.w + f.arrow + 34;
      cx = (left + st.W) / 2; cy = f.plot.y + f.plot.h * 0.45; sy = cy + cs * 1.65;
    }
    svg += pairChip(cx, cy, 'P', x, y, cs, { narr: 'chip', lit: v === 0 });
    if (v === 0) svg += `<text x="${n1(cx)}" y="${n1(sy)}" text-anchor="middle" style="fill:var(--sim-label-muted);font-size:${T.small}px;${HALO}">Drag P</text>`;
    return { svg };
  }

  testState() {
    return { view: this.view, P: [this.pt.x, this.pt.y], chip: [this.pt.x, this.pt.y], abscissa: this.pt.x, ordinate: this.pt.y };
  }
}
