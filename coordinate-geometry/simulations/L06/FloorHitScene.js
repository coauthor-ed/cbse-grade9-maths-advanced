/**
 * FloorHitScene - blk-l06-s05 "Where a line cuts the axes" (3 beats). SvgScene + kit SimPlaneSvg + shared/CoordCast.
 * Plane -4..5 by -7..3 (equal units). The line y = 3x - 6 (series 1) writes in at b0, tagged with its equation.
 *   b0 the y-axis lit; the cut (0, -6) ringed and tagged (computed: x = 0 in the equation). Chip "x = 0, y = -6".
 *   b1 the x-axis lit; the cut (2, 0) ringed and tagged (computed: y = 0). Chip "y = 0, x = 2"; the b0 chip dims.
 *   b2 the names on the plane: "y-intercept -6" beside (0, -6) (y tone) and "x-intercept 2" beside (2, 0) (x tone);
 *      both chips dim.
 * Landscape: the plane on the left, the chips on the right (stacked). Portrait: the plane on top, the chips in a row.
 * data-narr: line yint xint ylab xlab cy cx. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { mathSvg, fmtCoord, textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const XR = [-4, 5], YR = [-7, 3];
const M = 3, C = -6;                              // y = 3x - 6
const YI = [0, M * 0 + C];                        // x = 0: (0, -6)
const XI = [-C / M, 0];                           // y = 0: (2, 0)
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const ink = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';

function txt(x, y, s, size, c, anchor = 'start') {
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}" style="fill:${c};font-size:${size}px;font-weight:800;${HALO}">${s}</text>`;
}

/** The line y = a x + b clipped to the plot, as a px segment. */
function clip(f, a, b) {
  const pts = [];
  for (const x of [f.x0, f.x1]) { const y = a * x + b; if (y >= f.y0 - 1e-9 && y <= f.y1 + 1e-9) pts.push([x, y]); }
  for (const y of [f.y0, f.y1]) { const x = (y - b) / a; if (x > f.x0 + 1e-9 && x < f.x1 - 1e-9) pts.push([x, y]); }
  pts.sort((p, q) => p[0] - q[0]);
  return [f.toPx(...pts[0]), f.toPx(...pts[pts.length - 1])];
}

/** A chip card centred at (cx, cy) with one line of maths; o.lit accent rim; o.tone text tone. */
function chipCard(cx, cy, src, size, o = {}) {
  const m0 = mathSvg(0, 0, src, { size });
  const pad = size * 0.45, w = m0.w + 2 * pad, h = size * 1.7;
  const m = mathSvg(cx, cy - (m0.top + m0.bottom) / 2, src, { size, anchor: 'middle', tone: o.tone });
  return `<rect x="${n1(cx - w / 2)}" y="${n1(cy - h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${o.lit ? 4 : 2.5}"/>` + m.svg;
}

export class FloorHitScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper, x from -4 to 5, y from -7 to 3, with the line y = 3x - 6. On the y-axis x = 0, so y = -6: the line cuts the y-axis at (0, -6). On the x-axis y = 0, so x = 2: the line cuts the x-axis at (2, 0). The y-intercept is -6 and the x-intercept is 2.';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, XR, YR, { tick: { side: 24, phone: 22 }, alignX: 0, ph: 414 });
  }

  paint(st) {
    const v = this.view, f = this.frame(st), por = st.portrait, T = f.text;
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const ts = T.label;
    // The cuts sit on tick numbers 2 (x) and -6 (y): those are cleared; the tags carry them.
    let svg = plane(f, { hideNumbers: { x: [XI[0]], y: [YI[1]] } });

    // The lit axis of this beat: a broad accent band under the axis line.
    const band = (d) => `<path d="${d}" style="fill:none;stroke:var(--sim-accent);stroke-width:12;stroke-linecap:round;opacity:0.4"/>`;
    if (v === 0) svg += narr('yaxis', band(`M${n1(f.ox)} ${n1(f.plot.y)}V${n1(f.plot.y + f.plot.h)}`), pop(0.1));
    if (v === 1) svg += narr('xaxis', band(`M${n1(f.plot.x)} ${n1(f.oy)}H${n1(f.plot.x + f.plot.w)}`), pop(0.1));

    // The line, writing in at b0; its equation on the empty paper right of it.
    const e = clip(f, M, C), dr = fresh && v === 0;
    const eq = f.toPx(f.x1 - 0.1, -5.1);
    svg += narr('line', `<path${dr ? ' class="cc-draw" pathLength="1"' : ''} d="M${n1(e[0].x)} ${n1(e[0].y)}L${n1(e[1].x)} ${n1(e[1].y)}" style="fill:none;stroke:var(--sim-series-${TONE.line1});stroke-width:5;stroke-linecap:round${dr ? ';--d:0.2s;--dur:0.8s' : ''}"/>`
      + mathSvg(eq.x, eq.y, `y = ${fmtCoord(M)}x - ${fmtCoord(-C)}`, { size: ts, tone: TONE.line1, anchor: 'end', halo: true }).svg);

    // The two cuts: a ring and the point's tag; b2 adds the names.
    const ring = (P, lit) => { const p = f.toPx(...P); return `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="${lit ? 16 : 13}" style="fill:none;stroke:var(--sim-accent);stroke-width:${lit ? 4 : 3}"/>`; };
    const avoidLine = [{ a: M, b: C }];
    const yTag = pointChip(f, null, ...YI, { place: 'w', avoid: avoidLine, size: ts, r: 8 });
    svg += narr('yint', ring(YI, v === 0) + yTag.svg, { ...pop(1.1), dim: v === 1 });
    if (v >= 1) {
      const xTag = pointChip(f, null, ...XI, { place: 'nw', avoid: avoidLine, size: ts, r: 8 });
      svg += narr('xint', ring(XI, v === 1) + xTag.svg, { ...pop(0.6), dim: false });
    }
    if (v === 2) {
      // "y-intercept -6": below and right of (0, -6), clear of the line; "x-intercept" / "2" right of (2, 0), under the axis.
      const ls = por ? 21 : 24;
      const py = f.toPx(YI[0] + 0.4, YI[1] - 0.62);
      svg += narr('ylab', txt(py.x, py.y + ls * 0.35, `y-intercept ${fmtCoord(YI[1])}`, ls, ink(TONE.y)), pop(0.2));
      const px = f.toPx(XI[0] + 0.15, XI[1] - 2.4);
      svg += narr('xlab', txt(px.x, px.y, 'x-intercept', ls, ink(TONE.x)) + txt(px.x, px.y + ls * 1.45, fmtCoord(XI[0]), ls + 4, ink(TONE.x)), pop(1.0));
    }

    // The chips: x = 0 gives y; y = 0 gives x (computed from the equation).
    const cs = por ? 24 : 28;
    const c0 = `x = 0, y = ${fmtCoord(YI[1])}`, c1 = `y = 0, x = ${fmtCoord(XI[0])}`;
    let p0, p1;
    if (por) {
      const y = (f.bottom + CAST_SIZE.PORTRAIT_STAGE) / 2;
      const w0 = textWidth(c0, cs) * 0.8 + cs, w1 = textWidth(c1, cs) * 0.8 + cs, gap = Math.max(8, (st.W - w0 - w1) / 3);
      p0 = { x: gap + w0 / 2, y }; p1 = { x: st.W - gap - w1 / 2, y };
    } else {
      const left = f.plot.x + f.plot.w + f.arrow + 24, cx = (left + st.W - 8) / 2;
      p0 = { x: cx, y: f.plot.y + f.plot.h * 0.3 }; p1 = { x: cx, y: f.plot.y + f.plot.h * 0.62 };
    }
    svg += narr('cy', chipCard(p0.x, p0.y, c0, cs, { lit: v === 0 }), { ...pop(0.7), dim: v !== 0 });
    if (v >= 1) svg += narr('cx', chipCard(p1.x, p1.y, c1, cs, { lit: v === 1 }), { ...pop(0.3), dim: v === 2 });
    return { svg };
  }

  testState() {
    return { view: this.view, line: { m: M, c: C }, yint: YI, xint: XI, onLine: [YI, XI].every(([x, y]) => Math.abs(M * x + C - y) < 1e-9) };
  }
}
