/**
 * CoinDropScene - blk-l01-s01 "Two numbers for one place" (3 beats). SvgScene + kit SimPlaneSvg + shared/CoordCast.
 * The coordinate plane on graph paper; first quadrant only (x 0..8, y 0..6 side panel; 0..6 both ways on a phone).
 *   b0 graph paper with one point P (tag "P") and the chip "P(?, ?)" in the chip slot. No axes, no numbers.
 *   b1 the x-axis draws in, then the y-axis, then O is ringed; tick numbers come with their axis.
 *   b2 from O an arrow 3 units right (x colour), then 2 units up (y colour) to P; the chip turns to P(3, 2) with 3 and 2 in
 *      those colours. Every arrow and number is computed from P.
 * Side panel: the plane on the left, the chip in the space on its right. Phone: the chip under the plane.
 * data-narr: ptP xaxis yaxis origin across up chipP. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { translateSvg, pointSvg, textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const P = [3, 2];
const TICK = { side: 24, phone: 22 };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const ink = (t) => (typeof t === 'number' ? `var(--sim-series-${t}-ink, var(--sim-series-${t}))` : 'var(--sim-label)');
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';

/** Graph paper only: the card and the square grid (the kit plane look), no axes. */
function paperSvg(f) {
  const Q = f.plot, m = 10;
  let minor = '', major = '';
  for (let v = f.x0; v <= f.x1 + 1e-9; v++) { const d = `M${n1(f.px(v))} ${n1(Q.y)}V${n1(Q.y + Q.h)}`; if (v % 5 === 0) major += d; else minor += d; }
  for (let v = f.y0; v <= f.y1 + 1e-9; v++) { const d = `M${n1(Q.x)} ${n1(f.py(v))}H${n1(Q.x + Q.w)}`; if (v % 5 === 0) major += d; else minor += d; }
  return `<rect x="${n1(Q.x - m)}" y="${n1(Q.y - m)}" width="${n1(Q.w + 2 * m)}" height="${n1(Q.h + 2 * m)}" rx="10" style="fill:var(--sim-bg-surface);stroke:var(--sim-stroke);stroke-width:2;stroke-opacity:0.5"/>`
    + `<path d="${minor}" style="fill:none;stroke:var(--sim-stroke);stroke-width:1.5;opacity:0.3"/>`
    + `<path d="${major}" style="fill:none;stroke:var(--sim-stroke);stroke-width:2.5;opacity:0.55"/>`;
}

/** The two axes as separate parts (positive arrows; the kit plane look), each with its letter, ticks and numbers. */
function axesSvg(f) {
  const Q = f.plot, A = f.arrow, s = f.size, c = 'var(--sim-label)';
  const head = (x, y, dx, dy) => { const bx = x - dx * 14, by = y - dy * 14, nx = -dy, ny = dx; return `M${n1(x)} ${n1(y)}L${n1(bx + nx * 8)} ${n1(by + ny * 8)}L${n1(bx - nx * 8)} ${n1(by - ny * 8)}Z`; };
  const txt = (t, x, y, o = {}) => `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${o.a ?? 'middle'}" style="fill:${o.c ?? 'var(--sim-label-muted)'};font-size:${o.s ?? s}px${o.i ? ';font-style:italic' : ''};${HALO}">${t}</text>`;
  const xe = Q.x + Q.w + A, ye = Q.y - A;
  let x = `<path class="cc-axis" pathLength="1" d="M${n1(f.ox)} ${n1(f.oy)}H${n1(xe - 12)}" style="fill:none;stroke:${c};stroke-width:3;stroke-linecap:round"/>`
    + `<path d="${head(xe, f.oy, 1, 0)}" style="fill:${c};stroke:${c};stroke-width:2;stroke-linejoin:round"/>`;
  let y = `<path class="cc-axis" pathLength="1" d="M${n1(f.ox)} ${n1(f.oy)}V${n1(ye + 12)}" style="fill:none;stroke:${c};stroke-width:3;stroke-linecap:round"/>`
    + `<path d="${head(f.ox, ye, 0, -1)}" style="fill:${c};stroke:${c};stroke-width:2;stroke-linejoin:round"/>`;
  let tx = '', ty = '', nx = '', ny = '';
  for (let v = 1; v <= f.x1; v++) { tx += `M${n1(f.px(v))} ${n1(f.oy - 6)}v12`; nx += txt(fmtCoord(v), f.px(v), f.oy + s + 6); }
  for (let v = 1; v <= f.y1; v++) { ty += `M${n1(f.ox - 6)} ${n1(f.py(v))}h12`; ny += txt(fmtCoord(v), f.ox - 9, f.py(v) + s * 0.36, { a: 'end' }); }
  x += `<path d="${tx}" style="fill:none;stroke:${c};stroke-width:2.5;stroke-linecap:round"/>` + nx + txt('x', xe + 7, f.oy + s * 0.34, { a: 'start', c, i: true });
  y += `<path d="${ty}" style="fill:none;stroke:${c};stroke-width:2.5;stroke-linecap:round"/>` + ny + txt('y', f.ox, ye - 7, { c, i: true });
  return { x, y, O: txt('O', f.ox - 5, f.oy + s + 3, { a: 'end', c }) };
}

/** A surface card with one line of text in parts [[text, tone]] centred on (cx, cy). Returns { svg, box }. */
function chipSvg(cx, cy, parts, size, o = {}) {
  const w = textWidth(parts.map((p) => p[0]).join(''), size) + size * 0.8, h = size * 1.5;
  const box = { x: cx - w / 2, y: cy - h / 2, w, h };
  const body = parts.map(([t, tn]) => `<tspan style="fill:${ink(tn)}">${t}</tspan>`).join('');
  const svg = `<rect x="${n1(box.x)}" y="${n1(box.y)}" width="${n1(w)}" height="${n1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${o.lit ? 4 : 2.5}"/>`
    + `<text x="${n1(cx)}" y="${n1(cy + size * 0.35)}" text-anchor="middle" style="font-size:${size}px">${body}</text>`;
  return { svg, box };
}

export class CoinDropScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper with one point P. An x-axis is drawn across and a y-axis up; they cross at the origin O, where both read 0, and a unit is the same size on both. From O, 3 units to the right and then 2 units up reach P, so P has the coordinates (3, 2).';

  css() {
    return COORD_CAST_CSS + `
svg .cc-axis-in .cc-axis { stroke-dasharray: 1; stroke-dashoffset: 1; animation: cc-draw 0.6s ease-in-out forwards; animation-delay: var(--d, 0s); }
@media (prefers-reduced-motion: reduce) { svg .cc-axis-in .cc-axis { animation: none; stroke-dashoffset: 0; } }
`;
  }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) { return st.portrait ? planeFor(st, [0, 6], [0, 6], { tick: TICK }) : planeFor(st, [0, 8], [0, 6], { alignX: 0, tick: TICK }); }

  paint(st) {
    const v = this.view, f = this.frame(st), por = st.portrait;
    const fresh = this.arrivalStep() === v;
    const at = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    // The space beside the plane (side panel) or under it (phone), for the chip.
    const gx = por ? st.W / 2 : (f.plot.x + f.plot.w + f.arrow + 30 + st.W) / 2;
    const gy = por ? (f.bottom + st.H) / 2 : f.py(4);
    let svg = paperSvg(f);

    if (v >= 1) {
      const ax = axesSvg(f);
      const draw = (id, body, d) => (fresh && v === 1
        ? `<g data-narr="${id}"><g class="cc-axis-in" style="--d:${d}s">${body}</g></g>` : narr(id, body));
      svg += draw('xaxis', ax.x, 0.1) + draw('yaxis', ax.y, 0.8);
      const ring = v === 1 ? `<circle cx="${n1(f.ox)}" cy="${n1(f.oy)}" r="13" style="fill:none;stroke:var(--sim-accent);stroke-width:4"/>` : '';
      svg += narr('origin', ring + ax.O, fresh && v === 1 ? { cls: 'cc-pop', delay: 1.5 } : {});
    }
    if (v === 2) {
      // Across from O along the x-axis, then up to P (labels above the axis, clear of the tick numbers).
      svg += narr(null, translateSvg(f, [0, 0], P[0], 0, { points: false, runTone: TONE.x, narr: { run: 'across' } }), fresh ? { cls: 'cc-in', delay: 0.1 } : {});
      svg += narr(null, translateSvg(f, [P[0], 0], 0, P[1], { points: false, riseTone: TONE.y, narr: { rise: 'up' } }), fresh ? { cls: 'cc-in', delay: 0.8 } : {});
    }
    // P is tagged "P"; the chip slot holds "P(?, ?)" from b0 until the arrows reach P, then "P(3, 2)".
    svg += narr('ptP', pointSvg(f, ...P, { tone: TONE.point, r: 10 })
      + tagSvg(f, P, 'P', por ? 24 : 28));
    const size = por ? 34 : 44;
    const c = v === 2
      ? chipSvg(gx, gy, [['P(', 'label'], [fmtCoord(P[0]), TONE.x], [', ', 'label'], [fmtCoord(P[1]), TONE.y], [')', 'label']], size, { lit: true })
      : chipSvg(gx, gy, [['P(?, ?)', 'label']], size);
    svg += narr('chipP', c.svg, v === 2 ? at(1.5) : {});
    return { svg };
  }

  testState() { return { view: this.view, P, across: P[0], up: P[1], axes: this.view >= 1 }; }
}

/** The point's tag up and left of it (clear of the up arrow on its right). */
function tagSvg(f, p, text, size) {
  const q = f.toPx(p[0], p[1]);
  return `<text x="${n1(q.x - 14)}" y="${n1(q.y - 16)}" text-anchor="end" style="fill:var(--sim-accent);font-size:${size}px;${HALO}">${text}</text>`;
}
