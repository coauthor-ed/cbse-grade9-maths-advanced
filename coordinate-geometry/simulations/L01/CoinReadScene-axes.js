/**
 * CoinReadSceneAxes - blk-l01-s07 "Points on the axes" (3 beats). SvgScene + kit SimPlaneSvg + shared/CoordCast.
 * Plane -1..7 by -1..6 (equal units; portrait -1..7 by -1..7 so the plane fills the phone frame); the negative
 *   half is paper only (no numbers, no axis there). Tick numbers 24 px side / 22 px phone. A dot on an axis hides
 *   the tick number under it (x 4 from b0, y 3 from b1): the chip / tag carries it. One O label (b2: the ringed one).
 *   b0 The across leg from O runs 4 units along the x-axis (x tone, thick over the axis); the point (4, 0) lands
 *      at its end; the big chip reads (4, 0) with 0 in the y tone (it has not gone up).
 *   b1 The up leg from O runs 3 units along the y-axis (y tone); the point (0, 3); chip (0, 3). b0's point stays,
 *      dimmed, with a small tag.
 *   b2 O ringed; chip O(0, 0). Both earlier points dimmed.
 * The chip reads the current point (computed from it); earlier points keep a small tag on the plane.
 * Landscape: the plane on the left, the chip on the right. Portrait: the plane on top, the chip under it.
 * data-narr: ptX ptY origin. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const XR = [-1, 7], YR = [-1, 6], YRP = [-1, 7];
const TICK = { side: 24, phone: 22 };
/** Portrait plane height: the plane fills the 380 width; the chip slot under it (no empty band). */
const PH = 410;
const PX = [4, 0], PY = [0, 3], PO = [0, 0];
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const col = (t) => `var(--sim-series-${t})`;
const ink = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;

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

/** The big pair chip "name(x, y)" on a card centred at (cx, cy): x in the x ink, y in the y ink. */
function pairChip(cx, cy, name, x, y, size, o = {}) {
  const xs = fmtCoord(x), ys = fmtCoord(y), text = `${name}(${xs}, ${ys})`;
  const w = textWidth(text, size) * 0.92 + size * 0.9, h = size * 1.55;
  const L = 'var(--sim-label)';
  let svg = `<rect x="${n1(cx - w / 2)}" y="${n1(cy - h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="14" style="fill:var(--sim-bg-surface);stroke:${o.lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${o.lit ? 4 : 2.5}"/>`;
  svg += `<text x="${n1(cx)}" y="${n1(cy + size * 0.35)}" text-anchor="middle" style="font-size:${size}px"><tspan style="fill:${L}">${name}(</tspan><tspan style="fill:${ink(TONE.x)}">${xs}</tspan><tspan style="fill:${L}">, </tspan><tspan style="fill:${ink(TONE.y)}">${ys}</tspan><tspan style="fill:${L}">)</tspan></text>`;
  return narr(o.narr, svg, { dim: o.dim, cls: o.cls, delay: o.delay });
}

export class CoinReadSceneAxes extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper with the x-axis, the y-axis and the origin O. First a leg runs 4 units from O along the x-axis to the point (4, 0): it has not gone up, so its y-coordinate is 0. Then a leg runs 3 units up the y-axis to the point (0, 3): it has not gone across, so its x-coordinate is 0. Last, a ring marks the origin O, the point (0, 0), which lies on both axes.';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) { return planeFor(st, XR, st.portrait ? YRP : YR, { alignX: 0, labelEvery: 1, tick: TICK, ph: PH }); }

  paint(st) {
    const P = st.portrait, v = this.view, f = this.frame(st), T = f.text;
    const fresh = this.arrivalStep() === v;
    let svg = plane(f, { arrows: 'positive', ticks: false, hideNumbers: (w, ax) => w < 0 || (ax === 'x' && w === PX[0]) || (ax === 'y' && v >= 1 && w === PY[1]), originLabel: v === 2 ? null : 'O' }) + posTicks(f);

    // The chip place: beside the plane (landscape), under it (portrait).
    const cs = P ? 34 : 40;
    let cx, cy;
    if (P) { cx = st.W / 2; cy = (f.bottom + CAST_SIZE.PORTRAIT_STAGE) / 2; }
    else { const left = f.plot.x + f.plot.w + f.arrow + 34; cx = (left + st.W) / 2; cy = f.plot.y + f.plot.h * 0.45; }
    const small = T.label;

    // b0's point: on the x-axis.
    {
      const cur = v === 0, a = fresh && cur;
      let g = legSvg(f, PO, PX, TONE.x, { width: 8, trim: 10, draw: a ? 0.1 : undefined });
      g += pointChip(f, '', ...PX, { coords: !cur, size: small, place: 'n', lit: cur, r: 9, ...(a ? { cls: 'cc-pop', delay: 0.7 } : {}) }).svg;
      if (cur) g += pairChip(cx, cy, '', ...PX, cs, { lit: true, ...(a ? { cls: 'cc-pop', delay: 0.9 } : {}) });
      svg += narr('ptX', g, { dim: !cur });
    }
    // b1's point: on the y-axis.
    if (v >= 1) {
      const cur = v === 1, a = fresh && cur;
      let g = legSvg(f, PO, PY, TONE.y, { width: 8, trim: 10, draw: a ? 0.1 : undefined });
      g += pointChip(f, '', ...PY, { coords: !cur, size: small, place: 'e', lit: cur, r: 9, ...(a ? { cls: 'cc-pop', delay: 0.7 } : {}) }).svg;
      if (cur) g += pairChip(cx, cy, '', ...PY, cs, { lit: true, ...(a ? { cls: 'cc-pop', delay: 0.9 } : {}) });
      svg += narr('ptY', g, { dim: !cur });
    }
    // b2: the origin ringed.
    if (v === 2) {
      const o = f.toPx(0, 0), pop = fresh ? { cls: 'cc-pop', delay: 0.2 } : {};
      let g = `<circle cx="${n1(o.x)}" cy="${n1(o.y)}" r="17" style="fill:none;stroke:var(--sim-accent);stroke-width:4"/>`;
      g += pointChip(f, 'O', 0, 0, { coords: false, size: small, place: 'sw', lit: true, r: 9 }).svg;
      g += narr(null, pairChip(cx, cy, 'O', ...PO, cs, { lit: true }), fresh ? { cls: 'cc-pop', delay: 0.6 } : {});
      svg += narr('origin', g, pop);
    }
    return { svg };
  }

  testState() {
    const v = this.view, pt = [PX, PY, PO][v];
    return { view: v, point: pt, chip: pt, onXAxis: PX[1] === 0, onYAxis: PY[0] === 0 };
  }
}
