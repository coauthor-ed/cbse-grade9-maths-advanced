/**
 * SteepnessFanScene - blk-l04-s04 "Angle and slope" (3 beats). SvgScene + kit SimPlaneSvg + shared/CoordCast.
 * Plane -4..4 by -2..4 (equal units). One line through O; its angle of inclination theta (kit angleArcSvg) is
 * measured anticlockwise from the positive x-axis.
 *   b0 The line at 30 degrees, the arc and theta, the readout "theta = 30 deg". No slope shown yet.
 *   b1 The line starts at 0 degrees. Turn it: drag the dot on the line, tap the -15 / +15 chips under the readout,
 *      or arrow keys; it snaps to 0, 15, ..., 90. The m readout is tan(theta) to 2 decimals, computed (0, 0.27, 0.58,
 *      1, 1.73, 3.73); at 90 the line is vertical and the readout says "m undefined". Angles already visited stay
 *      as faint lines (the fan).
 *   b2 The line at 135 degrees, m = -1 (computed), a "falls" arrow along the line; turning goes on up to 165.
 * Portrait: the plane on top, the two readouts and the chips under it.
 * The line is drawn thick over the axes (at 0 deg it lies on the x-axis and must still read). Tick numbers: the
 * kit's, with o.hideNumbers leaving out any number the current line crosses. y numbers every 2 units, so the
 * theta wedge stays off them.
 * data-narr: theta (arc + theta readout), mread (m readout), falling (the falls arrow and tag).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { lineThroughSvg, angleArcSvg, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, slopeReadout, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const START = [30, 0, 135];
const MAXDEG = [30, 90, 165];
const STEP = 15;
const HANDLE_R = 3;   // the drag dot sits 3 units from O along the line
const DEG = '\u00b0';
const MINUS = '\u2212';
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const rad = (d) => d * Math.PI / 180;

/** m = tan(theta) to 2 decimals as text, or null at 90 (undefined). */
function slopeText(deg) {
  if (Math.abs(deg - 90) < 1e-9) return null;
  const m = Math.round(Math.tan(rad(deg)) * 100) / 100;
  return fmtCoord(Math.abs(m) < 1e-9 ? 0 : m);
}

/** Kit hideNumbers predicate: true for a tick number the line through O at deg (width lw) crosses. The kit box
 * carries a 0.12 size descender band; trim it so the test reads the numeral only. */
function crossedBy(f, deg, lw) {
  const th = rad(deg), dx = Math.cos(th), dy = -Math.sin(th), m = lw / 2 + 2;
  return (v, axis, b0) => {
    const b = { x: b0.x, y: b0.y, w: b0.w, h: b0.h - f.size * 0.12 };
    const ds = [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].map(([X, Y]) => (X - f.ox) * -dy + (Y - f.oy) * dx);
    return !(ds.every((d) => d > m) || ds.every((d) => d < -m));
  };
}

export class SteepnessFanScene extends SvgScene {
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
  static ARIA_LABEL = 'Graph paper with a line through the origin O. The angle theta goes anticlockwise from the positive x-axis to the line. Turn the line by dragging its dot, by the minus 15 and plus 15 buttons, or with the arrow keys. From 0 to 90 degrees the slope m grows: 0 at 0 degrees, 0.27 at 15, 0.58 at 30, 1 at 45, 1.73 at 60, 3.73 at 75; at 90 degrees the line is vertical and m is undefined. At 135 degrees the line falls from left to right and m is -1.';

  async setup() {
    this.deg = START[0];
    this.seen = new Set();
    this.grab = false;
    this.chips = [];
    await super.setup();
    if (!this.root.hasAttribute('tabindex')) this.root.setAttribute('tabindex', '0');
    this._key = (e) => {
      const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
      if (!d || this.view < 1) return;
      e.preventDefault();
      if (this.turnTo(this.deg + d * STEP)) this.repaint();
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
    const v = Math.min(step ?? 0, 2);
    this.deg = START[v];
    this.seen = new Set([this.deg]);
    this.grab = false;
  }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    const f = st.portrait
      ? planeFor(st, [-4, 4], [-2, 4], { labelEvery: 1 })
      : planeFor(st, [-4, 4], [-2, 4], { right: 190, alignX: 0, labelEvery: 1 });
    f.labelEvery = { x: 1, y: 2 };
    return f;
  }

  /** Snap to the 15-degree ladder inside this beat's range; true when it changed. */
  turnTo(d) {
    const lo = 0, hi = MAXDEG[this.view];
    const nd = Math.max(lo, Math.min(hi, Math.round(d / STEP) * STEP));
    if (nd === this.deg) return false;
    this.deg = nd;
    this.seen.add(nd);
    return true;
  }

  handlePx(f) { return f.toPx(HANDLE_R * Math.cos(rad(this.deg)), HANDLE_R * Math.sin(rad(this.deg))); }

  pointerDown(p) {
    if (this.view < 1 || !this._f) return false;
    for (const c of this.chips) {
      if (p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h) {
        if (this.turnTo(this.deg + c.d * STEP)) this.repaint();
        return false;
      }
    }
    const q = this.handlePx(this._f);
    if (Math.hypot(q.x - p.x, q.y - p.y) > 40) return false;
    this.grab = true;
    return true;
  }

  pointerMove(p) {
    if (!this.grab || !this._f) return false;
    const d = this._f.toData(p.x, p.y);
    let a = Math.atan2(d.y, d.x) * 180 / Math.PI;
    if (a < -90) a = 180;      // below the axis on the left: the far end of the range
    else if (a < 0) a = 0;
    return this.turnTo(a);
  }

  pointerUp() { this.grab = false; }

  /** A flat chip with a lip (a woven control): label, px box; d = -1 / +1. */
  chip(x, y, w, h, label, d, size, off) {
    this.chips.push({ x, y, w, h, d });
    const lip = 5;
    return `<g style="opacity:${off ? 0.4 : 1};cursor:pointer">`
      + `<rect x="${n1(x)}" y="${n1(y + lip)}" width="${n1(w)}" height="${n1(h - lip)}" rx="14" style="fill:var(--sim-accent)"/>`
      + `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h - lip)}" rx="14" style="fill:var(--sim-bg-surface);stroke:var(--sim-accent);stroke-width:3"/>`
      + `<text x="${n1(x + w / 2)}" y="${n1(y + (h - lip) / 2 + size * 0.36)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${size}px;font-weight:800">${label}</text></g>`;
  }

  paint(st) {
    const P = st.portrait, v = this.view, f = this.frame(st), T = f.text, deg = this.deg;
    this._f = f;
    this.chips = [];
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const dir = [Math.cos(rad(deg)), Math.sin(rad(deg))];
    const thru = (d) => (Math.abs(d - 90) < 1e-9 ? [0, 1] : [Math.cos(rad(d)), Math.sin(rad(d))]);
    const lw = deg === 0 ? 12 : 8;   // at 0 deg the line lies on the x-axis: thicker, so it reads over the axis
    let svg = plane(f, { hideNumbers: crossedBy(f, deg, lw) });

    // The fan (b1): angles already visited, faint.
    if (v === 1) {
      for (const d of this.seen) if (d !== deg) svg += `<g style="opacity:0.22">${lineThroughSvg(f, [0, 0], thru(d), { tone: TONE.line1, width: 3 })}</g>`;
    }
    // The line, its arc and theta.
    svg += lineThroughSvg(f, [0, 0], thru(deg), { tone: TONE.line1, width: lw });
    const L = Math.abs(deg - 90) < 1e-9 ? { x: 0 } : { a: Math.tan(rad(deg)), b: 0 };
    let arc = deg > 0 ? angleArcSvg(f, L, { r: P ? 40 : 52, size: T.label, label: 'theta' }) : '';
    // The drag dot (b1, b2).
    if (v >= 1) {
      const q = this.handlePx(f);
      svg += `<circle cx="${n1(q.x)}" cy="${n1(q.y)}" r="${this.grab ? 20 : 16}" style="fill:var(--sim-accent);opacity:0.22"/>`
        + `<circle cx="${n1(q.x)}" cy="${n1(q.y)}" r="9" style="fill:var(--sim-accent);stroke:var(--sim-bg-surface);stroke-width:3"/>`;
    }
    // O, a small dot.
    const o = f.toPx(0, 0);
    svg += `<circle cx="${n1(o.x)}" cy="${n1(o.y)}" r="6" style="fill:var(--sim-label)"/>`;

    // b2: the line falls from left to right: an arrow along it in quadrant II, down to the right, and a tag.
    if (v === 2 && deg > 90) {
      const a = f.toPx(3.4 * dir[0], 3.4 * dir[1]);
      const b = f.toPx(1.9 * dir[0], 1.9 * dir[1]);
      const nx = 26 * Math.sin(rad(deg)), ny = 26 * Math.cos(rad(deg));   // px offset to the upper right of the line
      const A = { x: a.x + nx, y: a.y + ny }, Bp = { x: b.x + nx, y: b.y + ny };
      const L2 = Math.hypot(Bp.x - A.x, Bp.y - A.y) || 1, ux = (Bp.x - A.x) / L2, uy = (Bp.y - A.y) / L2, h = 12;
      let fa = `<path d="M${n1(A.x)} ${n1(A.y)}L${n1(Bp.x - ux * 4)} ${n1(Bp.y - uy * 4)}" style="fill:none;stroke:var(--sim-series-6);stroke-width:4;stroke-linecap:round"/>`;
      fa += `<path d="M${n1(Bp.x)} ${n1(Bp.y)}L${n1(Bp.x - ux * h * 1.4 - uy * h)} ${n1(Bp.y - uy * h * 1.4 + ux * h)}L${n1(Bp.x - ux * h * 1.4 + uy * h)} ${n1(Bp.y - uy * h * 1.4 - ux * h)}Z" style="fill:var(--sim-series-6)"/>`;
      const tx = (A.x + Bp.x) / 2 - nx * 2.6, ty = (A.y + Bp.y) / 2 - ny * 2.6 + T.label * 0.36;
      fa += `<text x="${n1(tx)}" y="${n1(ty)}" text-anchor="middle" style="fill:var(--sim-series-6-ink, var(--sim-series-6));font-size:${T.label}px;font-weight:800;stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke">falls</text>`;
      svg += narr('falling', fa, pop(0.4));
    }

    // Readouts: landscape in the right column; portrait in a row under the plane.
    const rs = P ? 24 : 30;
    const col = P ? null : { x: f.plot.x + f.plot.w + f.arrow + 40, w: st.W - (f.plot.x + f.plot.w + f.arrow + 40) - 8 };
    const thAt = P ? { x: 14, y: f.bottom + 40 } : { x: col.x, y: f.toPx(0, 3.4).y };
    const thSrc = `theta = ${deg}${DEG}`;
    const thR = slopeReadout(thAt.x, thAt.y, 0, 1, { src: thSrc, size: rs, tone: TONE.theta, lit: v === 0 });
    svg += narr('theta', arc + thR.svg, pop(0.2));
    if (v >= 1) {
      const s = slopeText(deg);
      const src = s == null ? 'm undefined' : `m = ${s}`;
      const mAt = P ? { x: st.W - 14, y: f.bottom + 40 } : { x: col.x, y: thR.box.y + thR.box.h + rs * 1.6 };
      const mR = slopeReadout(mAt.x, mAt.y, 0, 1, { src, size: rs, anchor: P ? 'end' : 'start', lit: true, tone: TONE.line1 });
      svg += narr('mread', mR.svg, pop(0.5));
      // The turn chips under the readouts.
      const cw = P ? 116 : 80, ch = 58, cs = P ? 24 : 24;
      const cy = P ? f.bottom + 96 : mR.box.y + mR.box.h + 22;
      const cx0 = P ? st.W / 2 - cw - 10 : col.x - 4, cx1 = P ? st.W / 2 + 10 : col.x - 4 + cw + 10;
      svg += this.chip(cx0, cy, cw, ch, `${MINUS}15${DEG}`, -1, cs, deg <= 0);
      svg += this.chip(cx1, cy, cw, ch, `+15${DEG}`, 1, cs, deg >= MAXDEG[v]);
      if (v === 1) {
        const hs = 22, hy = cy + ch + 32, hx = P ? st.W / 2 : col.x - 4;
        const hint = (y, s) => `<text x="${n1(hx)}" y="${n1(y)}" text-anchor="${P ? 'middle' : 'start'}" style="fill:var(--sim-label-muted);font-size:${hs}px;font-weight:700">${s}</text>`;
        svg += P ? hint(hy, 'or drag the dot') : hint(hy, 'or drag') + hint(hy + hs * 1.4, 'the dot');
      }
    }
    return { svg };
  }

  testState() {
    const s = slopeText(this.deg);
    return { view: this.view, deg: this.deg, m: s, mNum: s == null ? null : Math.tan(rad(this.deg)), vertical: this.deg === 90 };
  }
}
