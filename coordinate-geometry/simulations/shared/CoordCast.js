/**
 * CoordCast - the course cast for coordinate-geometry (SVG for an SvgScene). Doc: CoordCast.md (read that, not this).
 * Built on the kit plane (kit/SimPlaneSvg.js): this file holds the course look and wording only.
 *   TONE, CAST_SIZE, TEXT        role colours, frame sizes, design text sizes
 *   planeFor(st, xr, yr, o)      the plane preset for the layout (side panel landscape / phone portrait / predict)
 *       o.tick: tick number px (a number, or { side, phone }); default TEXT tick (22 / 18)
 *   plane(f, o)                  graph paper, axes, x / y / O, tick numbers
 *   pointChip(f, name, x, y, o)  a point and its tag "P(x, y)", x and y in their role colours
 *   stepTri(f, P, Q, o)          the step triangle P -> corner -> Q: run leg, rise leg, labels
 *   slopeReadout(x, y, rise, run, o)   "m = rise/run" stacked (kit slopeSvg), on an optional card
 *   workingLines(x, y, w, lines, o)    numbered working, one move a line, a reason each, a check row with a tick
 *   narr(id, svg, o)             wrap markup in a data-narr group
 *   COORD_CAST_CSS               add to the scene's css()
 * Colours are tokens only. ASCII only.
 */
import {
  planeFrame, planeSvg, pointSvg, placeTag, textWidth, fmtCoord, mathSvg, slopeSvg,
} from 'simulations/base/kit/SimPlaneSvg.js';
import { esc } from 'simulations/base/SimUi.js';

/** Series numbers by role: x and the run share series-5, y and the rise series-3; lines 1 and 2; marks. */
export const TONE = { x: 5, y: 3, run: 5, rise: 3, line1: 1, line2: 2, point: 'accent', mirror: 6, theta: 8, cut: 7, tri2: 4 };
/** Frame sizes (side panel 680 x 420 at scale >= 0.84; phone 380 wide, > 475 tall). STAGE: the svg stage height
 * inside that frame (the host adds 24 px round it): stageHeight() returns it. */
export const CAST_SIZE = { WIDTH: 680, HEIGHT: 420, STAGE: 396, PORTRAIT_WIDTH: 380, PORTRAIT_HEIGHT: 520, PORTRAIT_STAGE: 496 };
/** Design text px: labels / readouts and tick numbers, per layout. */
export const TEXT = { side: { label: 26, tick: 22, small: 22 }, phone: { label: 20, tick: 18, small: 19 } };
export const DIM = 0.38;

const n1 = (v) => (Math.round(v * 10) / 10).toString();
const col = (t) => (typeof t === 'number' ? `var(--sim-series-${t})` : `var(--sim-${t})`);
const ink = (t) => (typeof t === 'number' ? `var(--sim-series-${t}-ink, var(--sim-series-${t}))` : `var(--sim-${t})`);
const MINUS = '\u2212';
const rm = (s) => String(s).replace(/-(?=[\d.])/g, MINUS);
const ptOf = (P) => (Array.isArray(P) ? { x: P[0], y: P[1] } : { x: P.x, y: P.y });

export const COORD_CAST_CSS = `
svg .cc-in { animation: cc-in 0.5s ease both; animation-delay: var(--d, 0s); }
@keyframes cc-in { from { opacity: 0; transform: translateX(-10px); } to { opacity: 1; transform: none; } }
svg .cc-pop { transform-box: fill-box; transform-origin: center; animation: cc-pop 0.45s var(--look-spring-soft, ease-out) both; animation-delay: var(--d, 0s); }
@keyframes cc-pop { from { opacity: 0; transform: scale(0.6); } to { opacity: 1; transform: none; } }
svg .cc-draw { stroke-dasharray: 1; stroke-dashoffset: 1; animation: cc-draw var(--dur, 0.5s) ease-in-out forwards; animation-delay: var(--d, 0s); }
@keyframes cc-draw { to { stroke-dashoffset: 0; } }
@media (prefers-reduced-motion: reduce) { svg .cc-in, svg .cc-pop { animation: none; } svg .cc-draw { animation: none; stroke-dashoffset: 0; } }
`;

/** Wrap markup in a group with data-narr (and o.dim, o.cls, o.delay for an arrival class). */
export function narr(id, svg, o = {}) {
  // The arrival class sits on an inner group: its animation (opacity to 1) must not override the dim.
  const inner = o.cls ? `<g class="${o.cls}"${o.delay != null ? ` style="--d:${o.delay}s"` : ''}>${svg}</g>` : svg;
  const at = [];
  if (id) at.push(`data-narr="${esc(id)}"`);
  if (o.dim) at.push(`style="opacity:${DIM}"`);
  return at.length ? `<g ${at.join(' ')}>${inner}</g>` : (o.cls ? inner : `<g>${inner}</g>`);
}

/**
 * The plane preset. Landscape (side panel): the rect is the stage width by o.h (default CAST_SIZE.STAGE) minus
 * o.top; tick text TEXT.side.tick. Portrait (phone): the stage width by o.ph (default: the height that the
 * ranges need at full width), tick text TEXT.phone.tick. o.right / o.top / o.alignX / o.alignY / o.labelEvery pass on.
 * Returns the kit frame f plus f.text (this layout's TEXT row) and f.bottom (px under the tick numbers).
 */
export function planeFor(st, xr, yr, o = {}) {
  const P = st.portrait, top = o.top ?? 0;
  const tk = o.tick == null ? null : typeof o.tick === 'number' ? o.tick : (P ? o.tick.phone : o.tick.side);
  const T = tk ? { ...(P ? TEXT.phone : TEXT.side), tick: tk } : (P ? TEXT.phone : TEXT.side);
  let rect;
  if (P) {
    const pad = T.tick * 2 + 40, unit = (st.W - (o.right ?? 0) - pad) / (xr[1] - xr[0]);
    rect = { x: 0, y: top, w: st.W - (o.right ?? 0), h: o.ph ?? Math.round(unit * (yr[1] - yr[0]) + pad) };
  } else {
    rect = { x: o.left ?? 0, y: top, w: st.W - (o.right ?? 0) - (o.left ?? 0), h: (o.h ?? CAST_SIZE.STAGE) - top };
  }
  const f = planeFrame(rect, xr, yr, { size: T.tick, alignX: o.alignX, alignY: o.alignY, labelEvery: o.labelEvery, fit: o.fit });
  f.text = T;
  f.bottom = f.plot.y + f.plot.h + T.tick + 14;
  return f;
}

/** Graph paper, axes, x / y / O, tick numbers. Arrows on the positive ends only when the range starts at 0. */
export function plane(f, o = {}) {
  return planeSvg(f, { arrows: f.x0 >= 0 && f.y0 >= 0 ? 'positive' : 'both', ...o });
}

/**
 * A point and its tag "P(x, y)" (name optional): x in TONE.x ink, y in TONE.y ink. o = { tone (dot, 'accent'),
 * coords (true; false: the name only), roles (true; false: the tag in the dot ink), place, avoid, size (f.text.label),
 * r, lit, dim, drag, narr, cls, delay, out }. Returns { svg, box }.
 */
export function pointChip(f, name, x, y, o = {}) {
  const size = o.size ?? f.text?.label ?? 24, t = o.tone ?? TONE.point;
  let svg = pointSvg(f, x, y, { tone: t, r: o.r ?? 8, lit: o.lit, drag: o.drag });
  const xs = fmtCoord(x), ys = fmtCoord(y);
  const coords = o.coords !== false, nm = name ?? '';
  const text = coords ? `${nm}(${xs}, ${ys})` : nm;
  let box = null;
  if (text) {
    const at = placeTag(f, f.toPx(x, y), text, { place: o.place, avoid: o.avoid, size, r: (o.r ?? 8) * (o.lit ? 1.25 : 1) + 2 });
    box = at.box;
    const ti = ink(t), xi = o.roles === false ? ti : ink(TONE.x), yi = o.roles === false ? ti : ink(TONE.y);
    const body = coords
      ? `<tspan style="fill:${ti}">${esc(nm)}(</tspan><tspan style="fill:${xi}">${xs}</tspan><tspan style="fill:${ti}">, </tspan><tspan style="fill:${yi}">${ys}</tspan><tspan style="fill:${ti}">)</tspan>`
      : `<tspan style="fill:${ti}">${esc(nm)}</tspan>`;
    svg += `<text x="${n1(at.x)}" y="${n1(at.y)}" text-anchor="middle" style="font-size:${size}px;white-space:pre;stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round">${body}</text>`;
  }
  if (o.out) o.out.box = box;
  return { svg: narr(o.narr, svg, { dim: o.dim, cls: o.cls, delay: o.delay }), box };
}

const LEG_LABELS = {
  num: (run, rise) => ({ run: fmtCoord(Math.abs(run)), rise: fmtCoord(Math.abs(rise)) }),
  signed: (run, rise) => ({ run: fmtCoord(run), rise: fmtCoord(rise) }),
  delta: () => ({ run: 'Delta x', rise: 'Delta y' }),
  diff: () => ({ run: 'x_2 - x_1', rise: 'y_2 - y_1' }),
};

/**
 * The step triangle from P to Q: run leg (TONE.run) and rise leg (TONE.rise) meeting at a right-angle corner,
 * a soft tint. Corner (Q.x, P.y): run first, the triangle under a rising line (default); o.riseFirst: corner
 * (P.x, Q.y), the triangle above it. o = { labels ('num' | 'signed' | 'delta' | 'diff' | { run, rise } | false),
 * runAt / riseAt ([x, y] data: a label's centre instead of the default place outside the leg), legTone
 * ({ run, rise } series numbers: another triangle in another tone), tint (fill tone, TONE.rise; false: none),
 * dash (legs dashed), width (5), size (f.text.label), dim (whole), dimRun, dimRise, draw (seconds: the legs draw
 * in from then, run then rise, 0.5 s each, labels pop after), narr { tri, run, rise }, cls, delay }.
 * Returns { svg, boxes, corner }.
 */
export function stepTri(f, P, Q, o = {}) {
  const p = ptOf(P), q = ptOf(Q), run = q.x - p.x, rise = q.y - p.y, rf = !!o.riseFirst;
  const c = rf ? { x: p.x, y: q.y } : { x: q.x, y: p.y };
  const A = f.toPx(p.x, p.y), C = f.toPx(c.x, c.y), B = f.toPx(q.x, q.y), w = o.width ?? 5;
  const size = o.size ?? f.text?.label ?? 24, nr = o.narr ?? {};
  const tr = o.legTone?.run ?? TONE.run, tu = o.legTone?.rise ?? TONE.rise;
  const L = o.labels === false ? null : typeof o.labels === 'object' ? o.labels : LEG_LABELS[o.labels ?? 'num'](run, rise);
  // The legs as px segments: run is horizontal, rise vertical, whichever comes first.
  const runSeg = rf ? [C, B] : [A, C], riseSeg = rf ? [A, C] : [C, B];
  let tri = '';
  if (o.tint !== false) tri += `<path d="M${n1(A.x)} ${n1(A.y)}L${n1(C.x)} ${n1(C.y)}L${n1(B.x)} ${n1(B.y)}Z" style="fill:${col(o.tint ?? TONE.rise)};opacity:0.14"/>`;
  // Right-angle mark: from the corner towards the two other vertices.
  const ux = Math.sign((rf ? B.x : A.x) - C.x) || 1, uy = Math.sign((rf ? A.y : B.y) - C.y) || 1;
  const k = Math.min(14, Math.abs(B.x - A.x) / 3, Math.abs(B.y - A.y) / 3);
  if (k > 3) tri += `<path d="M${n1(C.x + ux * k)} ${n1(C.y)}V${n1(C.y + uy * k)}H${n1(C.x)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:2.5;stroke-linejoin:round"/>`;
  const dr = o.draw != null, d0 = o.draw ?? 0;
  const anim = dr && !o.dash;     // a dashed leg keeps its own dasharray: it does not draw in
  const leg = ([u, v], t, d) => `<path${anim ? ' class="cc-draw" pathLength="1"' : ''} d="M${n1(u.x)} ${n1(u.y)}L${n1(v.x)} ${n1(v.y)}"`
    + ` style="fill:none;stroke:${col(t)};stroke-width:${w};stroke-linecap:round${o.dash ? ';stroke-dasharray:12 8' : ''}${anim ? `;--d:${d}s` : ''}"/>`;
  const pop = (svg, d) => (dr ? `<g class="cc-pop" style="--d:${d}s">${svg}</g>` : svg);
  const tRun = rf ? d0 + 0.5 : d0, tRise = rf ? d0 : d0 + 0.5;
  let runG = leg(runSeg, tr, tRun), riseG = leg(riseSeg, tu, tRise);
  const boxes = [];
  if (L) {
    const at = (txt, xy, tone) => { const m0 = mathSvg(0, 0, txt, { size }); const p2 = f.toPx(xy[0], xy[1]); return mathSvg(p2.x, p2.y - (m0.top + m0.bottom) / 2, txt, { size, tone, anchor: 'middle' }); };
    // Run label: outside the triangle, beyond the run leg.
    const [r0, r1] = runSeg, mx = (r0.x + r1.x) / 2, out = Math.sign(r0.y - (rf ? A.y : B.y)) || 1;
    const m1 = mathSvg(0, 0, L.run, { size });
    const lr = o.runAt ? at(L.run, o.runAt, tr) : mathSvg(mx, out > 0 ? r0.y + 10 - m1.top : r0.y - 10 - m1.bottom, L.run, { size, tone: tr, anchor: 'middle' });
    runG += pop(lr.svg, tRun + 0.35); boxes.push(lr.box);
    // Rise label: beyond the rise leg, away from the triangle.
    const [u0, u1] = riseSeg, side = Math.sign(u0.x - (rf ? B.x : A.x)) || 1;
    const m2 = mathSvg(0, 0, L.rise, { size });
    const lu = o.riseAt ? at(L.rise, o.riseAt, tu) : mathSvg(u0.x + side * 12, (u0.y + u1.y) / 2 - (m2.top + m2.bottom) / 2, L.rise, { size, tone: tu, anchor: side > 0 ? 'start' : 'end' });
    riseG += pop(lu.svg, tRise + 0.35); boxes.push(lu.box);
  }
  const svg = narr(nr.tri, tri) + narr(nr.run, runG, { dim: o.dimRun }) + narr(nr.rise, riseG, { dim: o.dimRise });
  return { svg: narr(null, svg, { dim: o.dim, cls: o.cls, delay: o.delay }), boxes, corner: c };
}

/**
 * The slope readout "m = rise/run" (kit slopeSvg: stacked fraction, '= 1/2' reduced, 'm undefined' for run 0).
 * x, y: the baseline start (o.anchor 'middle' / 'end' too). o = { size (32), tone (text; default label), lead,
 * reduce, src (any mathSvg source instead, e.g. 'm = {Delta y/Delta x}'), cols, card (true: a surface card with a rim behind), lit (an accent rim on the card), dim, narr, cls, delay }.
 * Returns { svg, box }.
 */
export function slopeReadout(x, y, rise, run, o = {}) {
  const size = o.size ?? 32;
  const mo = { size, tone: o.tone, lead: o.lead, reduce: o.reduce, anchor: o.anchor, undef: o.undef, cols: o.cols };
  const m = o.src ? mathSvg(x, y, o.src, mo) : slopeSvg(x, y, rise, run, mo);
  let svg = '';
  const pad = size * 0.32, b = { x: m.box.x - pad, y: m.box.y - pad * 0.7, w: m.box.w + 2 * pad, h: m.box.h + pad * 1.4 };
  if (o.card !== false) {
    svg += `<rect x="${n1(b.x)}" y="${n1(b.y)}" width="${n1(b.w)}" height="${n1(b.h)}" rx="${n1(12 * 1)}" style="fill:var(--sim-bg-surface);stroke:${o.lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${o.lit ? 4 : 2.5}"/>`;
  }
  svg += m.svg;
  return { svg: narr(o.narr, svg, { dim: o.dim, cls: o.cls, delay: o.delay }), box: b };
}

const TICK_ICON = (x, y, r) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" style="fill:var(--sim-good)"/>`
  + `<path d="M${n1(x - r * 0.45)} ${n1(y + r * 0.02)}L${n1(x - r * 0.1)} ${n1(y + r * 0.38)}L${n1(x + r * 0.5)} ${n1(y - r * 0.36)}" style="fill:none;stroke:var(--sim-bg-surface);stroke-width:${n1(r * 0.28)};stroke-linecap:round;stroke-linejoin:round"/>`;

/**
 * Working lines at (x, y top), w wide: numbered, one move a line (kit mathSvg source: '{a/b}', '_1', 'Delta'),
 * its reason in a few words (muted) beside the maths, or under it when o.stack (default w < 470).
 * lines [{ math, why, narr }]. o = { size (26 side / 24 phone), whySize (0.82 x size, >= 19), shown (rows
 * visible; default all), fresh (rows from this index write in one by one, 0.6 s apart), lit (index: an accent
 * bar at its left), check ({ math, why, narr }: a row with a tick, under a rule; shown with the last row),
 * checkFresh, narr (the block) }. Returns { svg, height }.
 */
export function workingLines(x, y, w, lines, o = {}) {
  const size = o.size ?? 26, ws = o.whySize ?? Math.max(19, Math.round(size * 0.82)), stack = o.stack ?? w < 470;
  const shown = Math.min(o.shown ?? lines.length, lines.length), numW = size * 1.3, gap = size * 0.5;
  let svg = '', cy = y, k = 0;
  const row = (r, i, isCheck, fresh) => {
    const m0 = mathSvg(0, 0, r.math, { size });
    const base = cy - m0.top;
    let g = '';
    if (isCheck) g += TICK_ICON(x + numW * 0.42, base - size * 0.32, size * 0.42);
    else g += `<text x="${n1(x + numW * 0.42)}" y="${n1(base)}" text-anchor="middle" style="fill:var(--sim-label-muted);font-size:${size}px">${i + 1}</text>`;
    if (o.lit === i && !isCheck) g += `<rect x="${n1(x - 8)}" y="${n1(cy)}" width="5" height="${n1(m0.h)}" rx="2.5" style="fill:var(--sim-accent)"/>`;
    const m = mathSvg(x + numW, base, r.math, { size, col: isCheck ? 'var(--sim-good)' : 'var(--sim-label)' });
    g += m.svg;
    let h = m0.h;
    if (r.why) {
      const why = rm(r.why);
      if (stack) {
        g += `<text x="${n1(x + numW)}" y="${n1(cy + m0.h + ws * 1.3)}" style="fill:var(--sim-label-muted);font-size:${ws}px;font-weight:700">${esc(why)}</text>`;
        h += ws * 1.55;
      } else {
        const wx = Math.max(x + numW + m.w + size * 0.8, x + w - textWidth(why, ws));
        g += `<text x="${n1(wx)}" y="${n1(base)}" style="fill:var(--sim-label-muted);font-size:${ws}px;font-weight:700">${esc(why)}</text>`;
      }
    }
    const cls = fresh ? 'cc-in' : null;
    svg += narr(r.narr, g, { cls, delay: fresh ? 0.15 + 0.6 * k++ : null });
    cy += h + gap;
  };
  lines.slice(0, shown).forEach((r, i) => row(r, i, false, o.fresh != null && i >= o.fresh));
  if (o.check && shown === lines.length) {
    const fresh = o.checkFresh ?? (o.fresh != null);
    svg += narr(null, `<path d="M${n1(x)} ${n1(cy - gap * 0.5)}H${n1(x + w)}" style="fill:none;stroke:var(--sim-stroke);stroke-width:2;stroke-dasharray:6 6"/>`, { cls: fresh ? 'cc-in' : null, delay: fresh ? 0.15 + 0.6 * k : null });
    row(o.check, lines.length, true, fresh);
  }
  return { svg: narr(o.narr, svg), height: cy - gap - y };
}
