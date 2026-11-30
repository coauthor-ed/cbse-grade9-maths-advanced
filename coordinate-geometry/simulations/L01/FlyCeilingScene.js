/**
 * FlyCeilingScene - blk-l01-s05 "Where the idea came from" (3 beats). SvgScene + kit SimPlaneSvg + shared/CoordCast.
 * A ceiling seen from below as plain graph paper; two walls meet at the bottom-left corner (x 0..8, y 0..6 side
 * panel; 0..6 both ways on a phone).
 *   b0 the paper and the two walls: two thick lines at a right angle. No axes, no numbers. The chip slot (beside
 *      the plane; under it on a phone) is there from b0: "Two walls", b1 the live distances "4 and 3", b2 (4, 3).
 *   b1 a fly (body, 6 legs, 2 wings, no face) that you drag (whole units; arrow keys too); a distance arrow from
 *      each wall to the fly at a right angle to that wall, each with its live number (left wall: x colour,
 *      bottom wall: y colour).
 *   b2 the walls become the x-axis and the y-axis (axis letters, O, tick numbers, "x-axis" / "y-axis"); the two
 *      distances become the chip (x, y), live as the fly moves.
 * data-narr: walls fly dist1 dist2 chip. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const START = [4, 3];
const TICK = { side: 24, phone: 22 };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const ink = (t) => (typeof t === 'number' ? `var(--sim-series-${t}-ink, var(--sim-series-${t}))` : `var(--sim-${t})`);
const col = (t) => `var(--sim-series-${t})`;
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';
const BODY = 'color-mix(in oklab, var(--sim-label) 88%, var(--sim-series-2))';
const SHADE = 'color-mix(in oklab, var(--sim-label) 70%, black)';

/** Graph paper only: the card and the square grid (the kit plane look), no axes. */
function paperSvg(f) {
  const Q = f.plot, m = 10;
  let minor = '';
  for (let v = f.x0; v <= f.x1 + 1e-9; v++) minor += `M${n1(f.px(v))} ${n1(Q.y)}V${n1(Q.y + Q.h)}`;
  for (let v = f.y0; v <= f.y1 + 1e-9; v++) minor += `M${n1(Q.x)} ${n1(f.py(v))}H${n1(Q.x + Q.w)}`;
  return `<rect x="${n1(Q.x - m)}" y="${n1(Q.y - m)}" width="${n1(Q.w + 2 * m)}" height="${n1(Q.h + 2 * m)}" rx="10" style="fill:var(--sim-bg-surface);stroke:var(--sim-stroke);stroke-width:2;stroke-opacity:0.5"/>`
    + `<path d="${minor}" style="fill:none;stroke:var(--sim-stroke);stroke-width:1.5;opacity:0.3"/>`;
}

/** The two walls: thick lines along x = 0 and y = 0 meeting at a right angle, a hatched band outside each. */
function wallsSvg(f, soft) {
  const Q = f.plot, ox = f.ox, oy = f.oy, t = 12;
  let hatch = '';
  for (let y = Q.y + 4; y < oy; y += 14) hatch += `M${n1(ox - t)} ${n1(y + 8)}L${n1(ox)} ${n1(y)}`;
  for (let x = ox + 4; x < Q.x + Q.w; x += 14) hatch += `M${n1(x)} ${n1(oy + t)}L${n1(x + 8)} ${n1(oy)}`;
  const band = `<path d="M${n1(ox - t)} ${n1(Q.y)}V${n1(oy + t)}H${n1(Q.x + Q.w)}V${n1(oy)}H${n1(ox)}V${n1(Q.y)}Z" style="fill:var(--sim-stroke);opacity:0.18"/>`
    + `<path d="${hatch}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:2;opacity:0.5"/>`;
  const line = `<path d="M${n1(ox)} ${n1(Q.y)}V${n1(oy)}H${n1(Q.x + Q.w)}" style="fill:none;stroke:var(--sim-label);stroke-width:7;stroke-linejoin:miter;stroke-linecap:square"/>`;
  return `<g style="opacity:${soft ? 0.45 : 1}">${band}${line}</g>`;
}

/** A house fly seen from below, centred on (x, y), s px long: 2 wings, 6 jointed legs, head, thorax, abdomen. */
function flySvg(x, y, s) {
  const u = s / 40;
  const P = (a, b) => `${n1(x + a * u)} ${n1(y + b * u)}`;
  // Wings: two veined ovals swept back, pale and see-through.
  const WING = 'color-mix(in oklab, var(--sim-series-6) 22%, var(--sim-bg-surface))';
  const wing = (k) => `<ellipse cx="${n1(x + k * 13 * u)}" cy="${n1(y + 9 * u)}" rx="${n1(8.5 * u)}" ry="${n1(18 * u)}" transform="rotate(${k * -28} ${n1(x + k * 13 * u)} ${n1(y + 9 * u)})" style="fill:${WING};fill-opacity:0.92;stroke:var(--sim-label-muted);stroke-width:${n1(2 * u)}"/>`
    + `<path d="M${P(k * 5, -1)}Q${P(k * 14, 8)} ${P(k * 21, 23)}M${P(k * 9, 4)}L${P(k * 11, 18)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:${n1(1.3 * u)};opacity:0.8"/>`;
  const legs = [[[5, -6], [13, -12], [15, -22]], [[6, -3], [16, -2], [22, 5]], [[5, 1], [14, 9], [16, 21]]];
  let lp = '';
  for (const k of [-1, 1]) for (const [h, kn, ft] of legs) lp += `M${P(k * h[0], h[1])}L${P(k * kn[0], kn[1])}L${P(k * ft[0], ft[1])}`;
  const legSvg = `<path d="${lp}" style="fill:none;stroke:${BODY};stroke-width:${n1(2.2 * u)};stroke-linecap:round;stroke-linejoin:round"/>`;
  // Body: abdomen, thorax, head; a shade on the right side of each (flat fills).
  const part = (cx, cy, rx, ry) => `<ellipse cx="${n1(x + cx * u)}" cy="${n1(y + cy * u)}" rx="${n1(rx * u)}" ry="${n1(ry * u)}" style="fill:${BODY}"/>`
    + `<path d="M${P(cx, cy - ry)}A${n1(rx * u)} ${n1(ry * u)} 0 0 1 ${P(cx, cy + ry)}A${n1(rx * 0.45 * u)} ${n1(ry * u)} 0 0 0 ${P(cx, cy - ry)}Z" style="fill:${SHADE}"/>`;
  return `<g>${wing(-1)}${wing(1)}${legSvg}${part(0, 12, 7.5, 11)}${part(0, -3, 7, 7)}${part(0, -14, 5.5, 4.6)}</g>`;
}

/** A two-headed distance arrow p -> q (px) in tone t. */
function distArrow(p, q, t) {
  const L = Math.hypot(q.x - p.x, q.y - p.y);
  if (L < 4) return '';
  const ux = (q.x - p.x) / L, uy = (q.y - p.y) / L, h = Math.min(13, L * 0.4), c = col(t);
  const head = (a, sx) => { const bx = a.x + sx * ux * h, by = a.y + sx * uy * h; return `M${n1(a.x)} ${n1(a.y)}L${n1(bx - uy * h * 0.6)} ${n1(by + ux * h * 0.6)}L${n1(bx + uy * h * 0.6)} ${n1(by - ux * h * 0.6)}Z`; };
  return `<path d="M${n1(p.x + ux * h)} ${n1(p.y + uy * h)}L${n1(q.x - ux * h)} ${n1(q.y - uy * h)}" style="fill:none;stroke:${c};stroke-width:5;stroke-linecap:round"/>`
    + `<path d="${head(p, 1)}${head(q, -1)}" style="fill:${c};stroke:${c};stroke-width:2;stroke-linejoin:round"/>`;
}

export class FlyCeilingScene extends SvgScene {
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
  static ARIA_LABEL = 'A ceiling seen from below, drawn as graph paper, with two walls meeting at a right angle in the bottom-left corner. A fly sits on the ceiling; drag it, or use the arrow keys. Two arrows show its distance from each wall, at a right angle to the wall. Then the walls become the x-axis and the y-axis, and the two distances become the coordinates (x, y) of the fly, for example (4, 3).';

  async setup() {
    this.flyAt = [...START];
    this.grab = false;
    await super.setup();
    if (!this.root.hasAttribute('tabindex')) this.root.setAttribute('tabindex', '0');
    this._key = (e) => {
      if (this.view < 1) return;
      const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!d) return;
      e.preventDefault();
      if (this.moveTo(this.flyAt[0] + d[0], this.flyAt[1] + d[1])) this.repaint();
    };
    this.root.addEventListener('keydown', this._key);
  }

  destroy() {
    this.root?.removeEventListener('keydown', this._key);
    super.destroy();
  }

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  enter(step) {
    this.grab = false;
    if ((step ?? 0) <= 1) this.flyAt = [...START];
  }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) { return st.portrait ? planeFor(st, [0, 6], [0, 6], { tick: TICK }) : planeFor(st, [0, 8], [0, 6], { alignX: 0, tick: TICK }); }

  /** Move the fly to the whole-unit point nearest (x, y), kept off the walls. */
  moveTo(x, y) {
    const f = this._f;
    const x1 = f ? f.x1 : 6, y1 = f ? f.y1 : 6;
    const nx = Math.max(1, Math.min(x1 - 1, Math.round(x))), ny = Math.max(1, Math.min(y1 - 1, Math.round(y)));
    if (nx === this.flyAt[0] && ny === this.flyAt[1]) return false;
    this.flyAt = [nx, ny];
    return true;
  }

  pointerDown(p) {
    if (this.view < 1 || !this._f) return false;
    const q = this._f.toPx(...this.flyAt);
    if (Math.hypot(q.x - p.x, q.y - p.y) > 40) return false;
    this.grab = true;
    return true;
  }

  pointerMove(p) {
    if (!this.grab || !this._f) return false;
    const d = this._f.toData(p.x, p.y);
    return this.moveTo(d.x, d.y);
  }

  pointerUp() { this.grab = false; }

  paint(st) {
    const v = this.view, f = this.frame(st), por = st.portrait;
    this._f = f;
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    let gx = por ? st.W / 2 : (f.plot.x + f.plot.w + f.arrow + 30 + st.W) / 2;
    const gy = por ? (f.bottom + st.H) / 2 : st.H * 0.42;
    const ls = por ? 26 : 30;
    const [fx, fy] = this.flyAt, F = f.toPx(fx, fy), fr = f.unit * 0.5;

    // b0, b1: plain paper and the walls. b2: the walls turn into the axes (the plane), the walls soft under them.
    let svg = v === 2 ? paperSvg(f) + wallsSvg(f, true) + plane(f, { panel: false }) : paperSvg(f);
    if (v < 2) svg += narr('walls', wallsSvg(f, false), fresh && v === 0 ? { cls: 'cc-in', delay: 0.1 } : {});
    else {
      const t = (s, x, y, a) => `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${a}" style="fill:var(--sim-label);font-size:${f.text.small}px;${HALO}">${s}</text>`;
      svg += narr(null, t('x-axis', f.px(f.x1) - 4, f.oy - 12, 'end') + t('y-axis', f.ox + 12, f.py(f.y1) + f.text.small + 6, 'start'), pop(0.1));
    }

    if (v >= 1) {
      // Distances, at a right angle to each wall: left wall -> fly (x colour), bottom wall -> fly (y colour).
      const W1 = f.toPx(0, fy), W2 = f.toPx(fx, 0);
      const m1 = { x: F.x - fr, y: F.y }, m2 = { x: F.x, y: F.y + fr };
      const l1 = `<text x="${n1((W1.x + m1.x) / 2)}" y="${n1(F.y - 14)}" text-anchor="middle" style="fill:${ink(TONE.x)};font-size:${ls}px;${HALO}">${fmtCoord(fx)}</text>`;
      const l2 = `<text x="${n1(F.x + 14)}" y="${n1((W2.y + m2.y) / 2 + ls * 0.36)}" text-anchor="start" style="fill:${ink(TONE.y)};font-size:${ls}px;${HALO}">${fmtCoord(fy)}</text>`;
      svg += narr('dist1', distArrow(W1, m1, TONE.x) + l1, pop(0.7));
      svg += narr('dist2', distArrow(W2, m2, TONE.y) + l2, pop(1.1));
      const halo = this.grab ? `<circle cx="${n1(F.x)}" cy="${n1(F.y)}" r="${n1(fr + 10)}" style="fill:var(--sim-accent);opacity:0.2"/>` : '';
      svg += narr('fly', `<g class="sv-drag">${halo}<circle cx="${n1(F.x)}" cy="${n1(F.y)}" r="${n1(fr + 8)}" style="fill:transparent"/>${flySvg(F.x, F.y + fr * 0.1, fr * 2.1)}</g>`, pop(0.1));
    }

    // The chip slot is there from b0: "Two walls", then the two live distances, then the pair (x, y).
    const size = v === 2 ? (por ? 34 : 46) : v === 1 ? (por ? 28 : 36) : (por ? 28 : 32);
    const cy = por ? (v === 1 ? f.bottom + size * 0.75 + 8 : gy) : gy;
    const parts = v === 0 ? [['Two walls', 'label']]
      : v === 1 ? [[fmtCoord(fx), TONE.x], [' and ', 'label-muted'], [fmtCoord(fy), TONE.y]]
        : [['(', 'label'], [fmtCoord(fx), TONE.x], [', ', 'label'], [fmtCoord(fy), TONE.y], [')', 'label']];
    const w = textWidth(parts.map((p) => p[0]).join(''), size) + size * 0.8, h = size * 1.5;
    const body = parts.map(([t, tn]) => `<tspan style="fill:${ink(tn)}">${t}</tspan>`).join('');
    gx = Math.min(gx, st.W - w / 2 - 10);
    const chip = `<rect x="${n1(gx - w / 2)}" y="${n1(cy - h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${v === 2 ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${v === 2 ? 4 : 2.5}"/>`
      + `<text x="${n1(gx)}" y="${n1(cy + size * 0.35)}" text-anchor="middle" style="font-size:${size}px">${body}</text>`;
    svg += v === 2 ? narr('chip', chip, pop(0.9)) : chip;
    if (v === 1) {
      const sy = cy + h / 2 + f.text.small + 10;
      svg += `<text x="${n1(gx)}" y="${n1(sy)}" text-anchor="middle" style="fill:var(--sim-label-muted);font-size:${f.text.small}px">Drag the fly</text>`;
    }
    return { svg };
  }

  testState() { return { view: this.view, fly: [...this.flyAt], dist1: this.flyAt[0], dist2: this.flyAt[1] }; }
}
