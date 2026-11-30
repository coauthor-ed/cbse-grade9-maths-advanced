/**
 * CoinReadSceneEdge - blk-l01-s09 "Left of O and below O" (3 beats). SvgScene + kit SimPlaneSvg + shared/CoordCast.
 * Plane -5..5 by -5..5 (equal units). The negative tick numbers are drawn here (the kit's are hidden) so a beat
 * can light them in the role tone.
 *   b0 The x-axis left of O lit thick in the x tone (a band, no arrowhead: it is the half-axis, not a move), its
 *      numbers -1..-5 in the x tone, tag "left of O"; the chip "x < 0". O sits above-right of the origin, clear of
 *      both axes and of the -1 corner.
 *      The negative y numbers are not shown yet.
 *   b1 The y-axis below O lit thick in the y tone (no arrowhead), its numbers -1..-5 in the y tone, tag "below O";
 *      the chip "y < 0".
 *      The x half goes back to plain (numbers muted; its -1 hidden: the y -1 takes that corner).
 *   b2 The point (-2, 3): a leg 2 units left from O along the x-axis (x tone, "2 left"), then 3 up (y tone,
 *      "3 up"); the chip (-2, 3) beside / under the plane, computed from the point.
 * The chip slot is filled in every beat. Landscape: the plane on the left, the chip on the right. Portrait: the
 * plane on top, the chip under it. Tick numbers 24 px side / 22 px phone; leg arrowheads narrow (clear of the numbers).
 * data-narr: negx negy ptN. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const XR = [-5, 5], YR = [-5, 5];
const PN = [-2, 3];
const TICK = { side: 24, phone: 22 };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const col = (t) => `var(--sim-series-${t})`;
const ink = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';

/** A thick leg from A to B (data) with an arrowhead at B (o.head false: none; o.hw its half width); o.draw (s): draws
 * in from then; o.trim (px) stops short of B. */
function legSvg(f, A, B, tone, o = {}) {
  const a = f.toPx(A[0], A[1]), b0 = f.toPx(B[0], B[1]);
  let len = Math.hypot(b0.x - a.x, b0.y - a.y);
  if (len < 2) return '';
  const ux = (b0.x - a.x) / len, uy = (b0.y - a.y) / len, trim = o.trim ?? 0;
  const b = { x: b0.x - ux * trim, y: b0.y - uy * trim };
  len -= trim;
  const hl = Math.min(18, len * 0.45), hw = o.hw ?? 10, w = o.width ?? 7;
  const e = { x: b.x - ux * hl, y: b.y - uy * hl };
  const dr = o.draw != null, dur = o.dur ?? 0.6;
  let svg = `<path${dr ? ' class="cc-draw" pathLength="1"' : ''} d="M${n1(a.x)} ${n1(a.y)}L${n1(o.head === false ? b.x : e.x + ux * 2)} ${n1(o.head === false ? b.y : e.y + uy * 2)}" style="fill:none;stroke:${col(tone)};stroke-width:${w};stroke-linecap:round${dr ? `;--d:${o.draw}s;--dur:${dur}s` : ''}"/>`;
  const head = `<path d="M${n1(b.x)} ${n1(b.y)}L${n1(e.x - uy * hw)} ${n1(e.y + ux * hw)}L${n1(e.x + uy * hw)} ${n1(e.y - ux * hw)}Z" style="fill:${col(tone)};stroke:${col(tone)};stroke-width:2;stroke-linejoin:round"/>`;
  if (o.head === false) return svg;
  svg += dr ? `<g class="cc-pop" style="--d:${o.draw + dur - 0.1}s">${head}</g>` : head;
  return svg;
}

/** A sign chip "x < 0" on a card centred at (cx, cy): the letter in its role ink. */
function signChip(cx, cy, letter, tone, size, o = {}) {
  const text = `${letter} < 0`, w = textWidth(text, size) * 0.92 + size * 0.9, h = size * 1.55;
  let svg = `<rect x="${n1(cx - w / 2)}" y="${n1(cy - h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="14" style="fill:var(--sim-bg-surface);stroke:var(--sim-accent);stroke-width:4"/>`;
  svg += `<text x="${n1(cx)}" y="${n1(cy + size * 0.35)}" text-anchor="middle" style="font-size:${size}px"><tspan style="fill:${ink(tone)};font-style:italic">${letter}</tspan><tspan style="fill:var(--sim-label)"> &lt; 0</tspan></text>`;
  return narr(null, svg, { cls: o.cls, delay: o.delay });
}

/** The big pair chip "(x, y)" on a card centred at (cx, cy): x in the x ink, y in the y ink. */
function pairChip(cx, cy, name, x, y, size, o = {}) {
  const xs = fmtCoord(x), ys = fmtCoord(y), text = `${name}(${xs}, ${ys})`;
  const w = textWidth(text, size) * 0.92 + size * 0.9, h = size * 1.55;
  const L = 'var(--sim-label)';
  let svg = `<rect x="${n1(cx - w / 2)}" y="${n1(cy - h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="14" style="fill:var(--sim-bg-surface);stroke:${o.lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${o.lit ? 4 : 2.5}"/>`;
  svg += `<text x="${n1(cx)}" y="${n1(cy + size * 0.35)}" text-anchor="middle" style="font-size:${size}px"><tspan style="fill:${L}">${name}(</tspan><tspan style="fill:${ink(TONE.x)}">${xs}</tspan><tspan style="fill:${L}">, </tspan><tspan style="fill:${ink(TONE.y)}">${ys}</tspan><tspan style="fill:${L}">)</tspan></text>`;
  return narr(o.narr, svg, { dim: o.dim, cls: o.cls, delay: o.delay });
}

/** The negative tick numbers on one axis, at the kit's own places (lit: the role ink). o.one: draw -1 too (it shares
 * the corner by O with the other axis's -1, so only one of them shows at a time). */
function negNumbers(f, axis, lit, tone, o = {}) {
  const s = f.size;
  let svg = '';
  for (let v = o.one ? -1 : -2; v >= (axis === 'x' ? f.x0 : f.y0); v--) {
    const t = fmtCoord(v), c = lit ? ink(tone) : 'var(--sim-label-muted)';
    if (axis === 'x') svg += `<text x="${n1(f.px(v))}" y="${n1(f.oy + s + 6)}" text-anchor="middle" style="fill:${c};font-size:${s}px;${HALO}">${t}</text>`;
    else svg += `<text x="${n1(f.ox - 9)}" y="${n1(f.py(v) + s * 0.36)}" text-anchor="end" style="fill:${c};font-size:${s}px;${HALO}">${t}</text>`;
  }
  return svg;
}

export class CoinReadSceneEdge extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper with the x-axis and the y-axis running both ways from the origin O, from -5 to 5. First the x-axis left of O is lit, with the numbers -1 to -5: left of O, x is negative. Then the y-axis below O is lit, with the numbers -1 to -5: below O, y is negative. Last, the point (-2, 3): a leg 2 units left from O along the x-axis, then 3 units up.';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) { return planeFor(st, XR, YR, { alignX: 0, labelEvery: 1, tick: TICK }); }

  paint(st) {
    const P = st.portrait, v = this.view, f = this.frame(st), T = f.text;
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    let svg = plane(f, { hideNumbers: (w) => w < 0, originLabel: null });
    const ls = T.label;
    const cs = P ? 34 : 40;
    let cx, cy;
    if (P) { cx = st.W / 2; cy = (f.bottom + CAST_SIZE.PORTRAIT_STAGE) / 2; }
    else { const left = f.plot.x + f.plot.w + f.arrow + 34; cx = (left + st.W) / 2; cy = f.plot.y + f.plot.h * 0.45; }
    // O above-right of the origin, clear of both axes: below-left is where the two -1 numbers meet, above-left the y tick 1.
    svg += `<text x="${n1(f.ox + 11)}" y="${n1(f.oy - 11)}" text-anchor="start" style="fill:var(--sim-label);font-size:${f.size}px;${HALO}">O</text>`;

    // The left half of the x-axis: lit in b0, plain after.
    {
      const lit = v === 0;
      let g = '';
      if (lit) {
        g += legSvg(f, [0, 0], [f.x0, 0], TONE.x, { width: 8, head: false, draw: fresh ? 0.1 : undefined });
        const at = f.toPx(f.x0 * 0.62, 0);
        g += narr(null, `<text x="${n1(at.x)}" y="${n1(at.y - 20)}" text-anchor="middle" style="fill:${ink(TONE.x)};font-size:${ls}px;${HALO}">left of O</text>`, pop(0.8));
        g += signChip(cx, cy, 'x', TONE.x, cs, pop(1.0));
      }
      g += narr(null, negNumbers(f, 'x', lit, TONE.x, { one: v === 0 }), lit ? pop(0.5) : {});
      svg += narr('negx', g);
    }
    // The lower half of the y-axis: from b1; lit in b1.
    if (v >= 1) {
      const lit = v === 1;
      let g = '';
      if (lit) {
        g += legSvg(f, [0, 0], [0, f.y0], TONE.y, { width: 8, head: false, draw: fresh ? 0.1 : undefined });
        const at = f.toPx(0, f.y0 / 2);
        g += narr(null, `<text x="${n1(at.x + 18)}" y="${n1(at.y + ls * 0.35)}" text-anchor="start" style="fill:${ink(TONE.y)};font-size:${ls}px;${HALO}">below O</text>`, pop(0.8));
        g += signChip(cx, cy, 'y', TONE.y, cs, pop(1.0));
      }
      g += narr(null, negNumbers(f, 'y', lit, TONE.y, { one: true }), lit ? pop(0.5) : {});
      svg += narr('negy', g);
    }
    // b2: the point (-2, 3), legs computed from it.
    if (v === 2) {
      const [x, y] = PN, a = fresh;
      let g = legSvg(f, [0, 0], [x, 0], TONE.x, { width: 7, hw: 7, draw: a ? 0.1 : undefined });
      g += legSvg(f, [x, 0], [x, y], TONE.y, { trim: 10, draw: a ? 0.7 : undefined });
      const la = f.toPx(x, 0), lu = f.toPx(x, y / 2 + 0.6);
      g += narr(null, `<text x="${n1(la.x - 14)}" y="${n1(la.y - 14)}" text-anchor="end" style="fill:${ink(TONE.x)};font-size:${ls}px;${HALO}">${fmtCoord(Math.abs(x))} left</text>`, pop(0.6));
      g += narr(null, `<text x="${n1(lu.x - 16)}" y="${n1(lu.y + ls * 0.35)}" text-anchor="end" style="fill:${ink(TONE.y)};font-size:${ls}px;${HALO}">${fmtCoord(Math.abs(y))} up</text>`, pop(1.2));
      g += pointChip(f, '', x, y, { coords: false, lit: true, r: 9, ...pop(1.3) }).svg;
      g += pairChip(cx, cy, '', x, y, cs, { lit: true, ...pop(1.5) });
      svg += narr('ptN', g);
    }
    return { svg };
  }

  testState() {
    const v = this.view;
    return { view: v, point: v === 2 ? PN : null, chip: v === 2 ? PN : null, leftNegative: PN[0] < 0 };
  }
}
