/**
 * QuadrantDragScene - blk-l02-s03 "The signs tell the quadrant" (3 beats). SvgScene + kit SimPlaneSvg + shared/CoordCast.
 * The coordinate plane -6..6 both ways (equal units), numerals I-IV in their quadrants.
 *   b0 P is draggable (snaps to every lattice point, the axes included; arrow keys too). The chip beside the plane
 *      (under it on a phone) is live: "P(x, y)", then the sign pair (first sign x tone, second y tone), then
 *      "quadrant II" or "no quadrant" when P is on an axis (phone: one row each). P's quadrant is tinted and its numeral lit.
 *   b1 the point (-4, 6), fixed (ptEx); quadrant II tinted and lit (q2); the chip reads it.
 *   b2 the tint off; (0, -2) on the y-axis (axisY) and (5, 0) on the x-axis (axisX), each tagged with its pair;
 *      the chip shows their sign pairs, a 0 in each, "no quadrant" under each (kept off the plane, clear of O). Every sign and quadrant is computed from the point.
 * data-narr: ptP chip ptEx q2 axisY axisX. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { planeHit, quadrantsSvg, textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MINUS = '\u2212';
const R = 6;
const LIM = { min: { x: -R, y: -R }, max: { x: R, y: R } };
const START = { x: 3, y: 2 }, EX = { x: -4, y: 6 }, ON_Y = { x: 0, y: -2 }, ON_X = { x: 5, y: 0 };
// Numeral centres: off the start point (3, 2) and the example's tag.
const NUM_AT = { I: [4, 3.5], II: [-4, 3.5], III: [-4, -3.5], IV: [4, -3.5] };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const ink = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';
const L = 'var(--sim-label)';
const sign = (v) => (v > 0 ? '+' : v < 0 ? MINUS : '0');
/** The quadrant of (x, y), or null on an axis. */
const quadOf = (x, y) => (x === 0 || y === 0 ? null : x > 0 ? (y > 0 ? 'I' : 'IV') : (y > 0 ? 'II' : 'III'));

/** Text at (x, y) baseline with tspans [[text, colour]]. */
function txt(x, y, parts, size, anchor = 'middle') {
  const body = parts.map(([t, c]) => `<tspan style="fill:${c}">${t}</tspan>`).join('');
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}" style="font-size:${size}px;font-weight:700;white-space:pre;${HALO}">${body}</text>`;
}
/** "(+, -)": the first sign in the x ink, the second in the y ink. */
const signParts = (x, y) => [['(', L], [sign(x), ink(TONE.x)], [', ', L], [sign(y), ink(TONE.y)], [')', L]];

/** The pair chip "P(x, y)" on a card centred at (cx, cy). */
function pairChip(cx, cy, name, x, y, size, o = {}) {
  const xs = fmtCoord(x), ys = fmtCoord(y);
  const w = textWidth(`${name}(${xs}, ${ys})`, size) * (o.roomy ? 1 : 0.92) + size * (o.roomy ? 1.4 : 0.9), h = size * 1.55;
  return `<rect x="${n1(cx - w / 2)}" y="${n1(cy - h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="14" style="fill:var(--sim-bg-surface);stroke:${o.lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${o.lit ? 4 : 2.5}"/>`
    + `<text x="${n1(cx)}" y="${n1(cy + size * 0.35)}" text-anchor="middle" style="font-size:${size}px;white-space:pre"><tspan style="fill:${L}">${name}(</tspan><tspan style="fill:${ink(TONE.x)}">${xs}</tspan><tspan style="fill:${L}">, </tspan><tspan style="fill:${ink(TONE.y)}">${ys}</tspan><tspan style="fill:${L}">)</tspan></text>`;
}

export class QuadrantDragScene extends SvgScene {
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
  static ARIA_LABEL = 'The coordinate plane from -6 to 6 on both axes, with the quadrants I to IV. A point P that you can drag to any lattice point, or move with the arrow keys. Beside the plane, P(x, y), the signs of x and y, and the quadrant they give: the quadrant P is in is shaded. Then the point (-4, 6): x negative, y positive, so quadrant II. Then (0, -2) on the y-axis and (5, 0) on the x-axis: one coordinate is 0, so each lies in no quadrant.';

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

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  enter() {
    this.grab = false;
    this.pt = (this.stepIndex ?? 0) >= 1 ? { ...EX } : { ...START };
  }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, [-R, R], [-R, R], { tick: { side: 24, phone: 22 }, labelEvery: 2, alignX: 0 });
  }

  moveTo(x, y) {
    const nx = Math.max(LIM.min.x, Math.min(LIM.max.x, Math.round(x)));
    const ny = Math.max(LIM.min.y, Math.min(LIM.max.y, Math.round(y)));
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
    const h = planeHit(this._f, p, { snap: 1, ...LIM, slop: 80 });
    return h ? this.moveTo(h.x, h.y) : false;
  }

  pointerUp() {
    if (!this.grab) return;
    this.grab = false;
    this.repaint();
  }

  /** Where the chip goes: beside the plane (side panel) or under it (phone). */
  slot(st, f) {
    if (st.portrait) return { cx: st.W / 2, top: f.bottom, bot: CAST_SIZE.PORTRAIT_STAGE, por: true };
    const left = f.plot.x + f.plot.w + f.arrow + 34;
    return { cx: (left + st.W) / 2, top: f.plot.y, bot: f.plot.y + f.plot.h, por: false };
  }

  paint(st) {
    const v = this.view, f = this.frame(st), por = st.portrait, T = f.text;
    this._f = f;
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const { x, y } = v === 2 ? ON_Y : this.pt;
    const q = v === 2 ? null : quadOf(x, y);

    // Tick numbers a point on an axis would cover are cleared (its tag carries the number).
    const onAxis = v === 2 ? [ON_Y, ON_X] : [this.pt];
    const hide = { x: onAxis.filter((p) => p.y === 0).map((p) => p.x), y: onAxis.filter((p) => p.x === 0).map((p) => p.y) };
    let svg = '';
    // The quadrant of P tinted, its numeral lit; the other numerals muted.
    svg += plane(f, { hideNumbers: hide });
    if (v < 2) {
      const qs = quadrantsSvg(f, { at: NUM_AT, tint: q ? [q] : false, lit: q ? [q] : [], narr: v === 1 ? { II: 'q2' } : undefined });
      svg += fresh && v === 1 ? `<g class="cc-in" style="--d:0.5s">${qs}</g>` : qs;
    }

    const s = this.slot(st, f);
    if (v < 2) {
      const id = v === 0 ? 'ptP' : 'ptEx';
      svg += pointChip(f, v === 0 ? 'P' : '', x, y, { coords: v === 1, drag: v === 0, lit: this.grab, place: v === 1 ? 'se' : x > 0 ? 'nw' : 'ne', narr: id, r: 10, ...pop(0.1) }).svg;
      // The chip: the pair, its signs, the quadrant they give.
      const cs = por ? 30 : 36, ss = por ? 28 : 38, qsz = por ? 26 : 28;
      const qtxt = q ? `quadrant ${q}` : 'no quadrant';
      let chip;
      if (por) {
        // Phone: one row per item (the pair card, the signs, the quadrant), spread over the slot under the plane.
        const a = s.bot - s.top, y1 = s.top + a * 0.22, y2 = s.top + a * 0.62, y3 = s.top + a * 0.9;
        chip = pairChip(s.cx, y1, v === 0 ? 'P' : '', x, y, cs, { lit: v === 0, roomy: true })
          + txt(s.cx, y2, signParts(x, y), ss)
          + txt(s.cx, y3, [[qtxt, 'var(--sim-accent)']], qsz);
      } else {
        const y1 = s.top + 44, y2 = y1 + 76, y3 = y2 + 56;
        chip = pairChip(s.cx, y1, v === 0 ? 'P' : '', x, y, cs, { lit: v === 0 })
          + txt(s.cx, y2, signParts(x, y), ss)
          + txt(s.cx, y3, [[qtxt, 'var(--sim-accent)']], qsz);
        if (v === 0) chip += txt(s.cx, s.bot - 6, [['Drag P', 'var(--sim-label-muted)']], T.small);
      }
      svg += narr('chip', chip, pop(0.6));
    } else {
      // b2: the two points on the axes, each tagged with its pair only (the plane stays clear round O); the chip
      // carries "no quadrant" under each point's sign pair.
      // Phone: below-right, clear of the x-axis tick number 2 (one unit is about 25 px there).
      const pY = pointChip(f, '', ON_Y.x, ON_Y.y, { place: por ? 'se' : 'e', r: 10 }).svg;
      svg += `<g data-narr="axisY">${pY}</g>`;
      const tagX = pointChip(f, '', ON_X.x, ON_X.y, { place: 'n', r: 10 }).svg;
      svg += `<g data-narr="axisX">${tagX}</g>`;
      // The chip: the sign pairs of the two points, a 0 in each, "no quadrant" under each.
      const ss = por ? 28 : 36, qsz = por ? 22 : 26;
      const noQ = [['no quadrant', 'var(--sim-accent)']];
      let chip;
      if (por) {
        const y1 = s.top + 28, y2 = y1 + 34, y3 = y2 + 32;
        chip = txt(s.cx - 82, y1, signParts(ON_Y.x, ON_Y.y), ss) + txt(s.cx + 82, y1, signParts(ON_X.x, ON_X.y), ss)
          + txt(s.cx - 82, y2, noQ, qsz) + txt(s.cx + 82, y2, noQ, qsz)
          + txt(s.cx, y3, [['0 is neither + nor ' + MINUS, L]], qsz);
      } else {
        const y1 = s.top + 52, y2 = y1 + 104, y3 = y2 + 98;
        chip = txt(s.cx, y1, signParts(ON_Y.x, ON_Y.y), ss) + txt(s.cx, y1 + 38, noQ, qsz)
          + txt(s.cx, y2, signParts(ON_X.x, ON_X.y), ss) + txt(s.cx, y2 + 38, noQ, qsz)
          + txt(s.cx, y3, [['0: neither', L]], qsz) + txt(s.cx, y3 + qsz * 1.3, [['+ nor ' + MINUS, L]], qsz);
      }
      svg += narr('chip', chip, pop(0.8));
    }
    return { svg };
  }

  testState() {
    const p = this.view === 2 ? null : this.pt;
    return {
      view: this.view,
      P: p ? [p.x, p.y] : null,
      signs: p ? [sign(p.x), sign(p.y)] : null,
      quadrant: p ? quadOf(p.x, p.y) : null,
      onAxes: this.view === 2 ? [[ON_Y.x, ON_Y.y, quadOf(ON_Y.x, ON_Y.y)], [ON_X.x, ON_X.y, quadOf(ON_X.x, ON_X.y)]] : null,
    };
  }
}
