/**
 * NewDomainScene - blk-l06-s06 "New domains and ranges" (3 beats). SvgScene + shared/RelCast plane parts.
 * y = 2 - |x| and y = sqrt(-x) are computed in code: the table values from the formula, the top of the
 * upside-down V by sampling, each domain / range from sampling (where the formula gives a value, the least /
 * greatest value, and whether it goes on without end), the point (-4, 2) from the formula.
 * One plane per beat. Unequal units (scene-local uFrame, as L05 CubeGraphScene) so each plane fills its stage:
 * side b1 plane 486 px wide (x -4..4) with the chip column on the right; b2-b3 500 px wide (x -9..1), the y unit
 * taller so the root curve fills. Phone: plane full width (b1 x -3.5..3.5, y -3.5..3), chips under it.
 * Bands are thin lanes beside the axes: range lanes left of the y-axis (b1) or in the empty strip right of it
 * (b3: left of it the root curve hugs the axis), domain lane just under the x-axis (between ticks and numbers).
 *   b1 (STEP flip) plane y -2.7..3 (phone -3.5..3); x numbers every 1 (the two under the points on the x-axis hidden), y numbers
 *      every 1 drawn right of the y-axis (2 hidden under the ring), no O label. Table (table) x -2 -1 0 1 2 /
 *      y 0 1 2 1 0: upright in the chip column (side), two rows under the plane (phone); its five points land,
 *      then the upside-down V y = 2 - |x| draws (graph-v, arrows down both ends, tag outside the V by its left
 *      arm), top (0, 2) ringed with tag "(0, 2)"; range lane left of the y-axis from 2 down (ran-v, filled dot
 *      at 2, arrow down) and chip "range = (-inf, 2]".
 *   b2 (STEP root) new plane x -9..1, y -1.5..4.5, no O label (the filled dot marks O). y = sqrt(-x) draws from O
 *      to the left (graph-root, filled dot at O, arrow at the left end, tag); point (-4, 2) lit (pt-m4-2, tag
 *      "(-4, 2)"); domain lane under the x-axis from 0 to the left (dom-root, filled dot at 0, arrow left),
 *      chip "domain = (-inf, 0]". The thin strip right of the y-axis stays empty (the graph never goes there).
 *   b3 (STEP rule) the curve and dom-root stay; range lane [0, inf) right of the y-axis (ran-root, filled dot
 *      at 0, arrow up), chip "range = [0, inf)"; the point (-4, 2) stays as a plain dot.
 * data-narr: table, graph-v, ran-v, graph-root, pt-m4-2, dom-root, ran-root.
 * Narration focus ids: table graph-v ran-v graph-root pt-m4-2 dom-root ran-root.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { planeFrame, mathSvg, textWidth, tickBoxes } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, FRAME, TONE, textOf, arriving, plane, graph, endDot, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MINUS = '\u2212', INF = '\u221e', ROOT_SIGN = '\u221a';
const MARK = '<!--ran-v-->';
const FOCUS_IDS = ['table', 'graph-v', 'ran-v', 'graph-root', 'pt-m4-2', 'dom-root', 'ran-root'];

// The two functions (computed, never typed answers).
const fV = (x) => 2 - Math.abs(x);
const fR = (x) => Math.sqrt(-x);   // NaN for x > 0: no value there
const XS = [-2, -1, 0, 1, 2];
const TABLE = XS.map((x) => [x, fV(x)]);
const r2 = (v) => Math.round(v * 100) / 100 + 0;
/** Domain and range by sampling x in [-1000, 1000]: least / greatest x with a value, least / greatest value. */
function spanOf(fn) {
  let xl = Infinity, xh = -Infinity, yl = Infinity, yh = -Infinity, top = null;
  for (let i = -100000; i <= 100000; i++) {
    const x = i / 100, y = fn(x);
    if (!Number.isFinite(y)) continue;
    if (x < xl) xl = x; if (x > xh) xh = x;
    if (y < yl) yl = y;
    if (y > yh) { yh = y; top = [r2(x), r2(y)]; }
  }
  // An end that reaches the sampling edge goes on without end (the value keeps growing there).
  const far = (v, lim) => Math.abs(v) >= lim - 1e-9;
  return {
    dom: [far(xl, 1000) ? -Infinity : r2(xl), far(xh, 1000) ? Infinity : r2(xh)],
    ran: [yl < -100 ? -Infinity : r2(yl), yh > 30 ? Infinity : r2(yh)],
    top,
  };
}
const SV = spanOf(fV), SR = spanOf(fR);
const PT = [-4, fR(-4)];

const num = (v) => (v < 0 ? MINUS : '') + String(Math.abs(v));
const SM = (s) => `<tspan style="font-family:'Sim Math', var(--sim-font), sans-serif">${s}</tspan>`;
const IT = (s) => `<tspan style="font-style:italic">${s}</tspan>`;
/** Interval text: closed at a finite end (the end value is a value), open at an infinite one. */
const ivl = ([lo, hi]) => `${lo === -Infinity ? '(' + MINUS + SM(INF) : '[' + num(lo)}, ${hi === Infinity ? SM(INF) + ')' : num(hi) + ']'}`;
const ivlPlain = ([lo, hi]) => `${lo === -Infinity ? '(-oo' : '[' + lo}, ${hi === Infinity ? 'oo)' : hi + ']'}`;
const INK = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const f1 = (v) => v.toFixed(1);
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';
const pop = (d, inner) => (d == null ? inner : `<g class="spl-pop" style="--d:${d.toFixed(2)}s">${inner}</g>`);
const fade = (d, inner) => (d == null ? inner : `<g class="spl-in" style="--d:${d.toFixed(2)}s">${inner}</g>`);
const hits = (a, b, m = 0) => a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;
const boxDist = (b, p) => Math.hypot(Math.max(b.x - p.x, 0, p.x - (b.x + b.w)), Math.max(b.y - p.y, 0, p.y - (b.y + b.h)));

/** A plane frame with its own x and y units (o.uy: a fixed y unit, else the rect height; capped at o.cap * ux). */
function uFrame(rect, xr, yr, size, o = {}) {
  const arrow = 16;
  const pad = { l: arrow + 8, r: arrow + 12 + textWidth('x', size), t: arrow + 8 + size, b: arrow + 8 };
  const f = planeFrame(rect, xr, yr, { size, pad, labelEvery: 1 });
  const [x0, x1] = xr, [y0, y1] = yr;
  const aw = rect.w - pad.l - pad.r, ah = rect.h - pad.t - pad.b;
  const ux = aw / (x1 - x0);
  const uy = Math.min(ah / (y1 - y0), o.uy ?? Infinity, (o.cap ?? Infinity) * ux);
  const plot = { x: rect.x + pad.l, y: rect.y + pad.t + (ah - uy * (y1 - y0)) / 2, w: aw, h: uy * (y1 - y0) };
  const px = (x) => plot.x + (x - x0) * ux, py = (y) => plot.y + (y1 - y) * uy;
  const vx = (X) => x0 + (X - plot.x) / ux, vy = (Y) => y1 - (Y - plot.y) / uy;
  Object.assign(f, {
    plot, ux, uy, unit: Math.min(ux, uy), px, py, vx, vy,
    toPx: (x, y) => ({ x: px(x), y: py(y) }), toData: (X, Y) => ({ x: vx(X), y: vy(Y) }),
    ox: px(Math.min(Math.max(0, x0), x1)), oy: py(Math.min(Math.max(0, y0), y1)),
    labelEvery: { x: o.ex ?? 1, y: o.ey ?? 1 }, major: 1000, bottom: plot.y + plot.h + arrow + 8,
  });
  f.text = { tick: size };
  return f;
}

function samplePx(f, fn) {
  const out = [];
  for (let x = f.x0; x <= f.x1 + 1e-9; x += 0.03) { const y = fn(x); if (Number.isFinite(y) && y >= f.y0 - 0.05 && y <= f.y1 + 0.05) out.push(f.toPx(x, y)); }
  return out;
}

/** The free box (w x h) nearest pref: inside area, clear of boxes, within [min, max] px of own, >= clear px of others. */
function findSpot(w0, h, o) {
  const P = o.area, w = w0 * 1.08 + 4;
  let best = null, bs = Infinity;
  for (let x = P.x + 4; x + w <= P.x + P.w - 4; x += 4) {
    for (let y = P.y + 4; y + h <= P.y + P.h - 4; y += 4) {
      const s = Math.hypot(x + w / 2 - o.pref.x, y + h / 2 - o.pref.y);
      if (s >= bs) continue;
      const b = { x, y, w, h };
      if (o.boxes.some((q) => hits(b, q, 8))) continue;
      let d = Infinity;
      for (const p of o.own) { const v = boxDist(b, p); if (v < d) d = v; }
      if (d < (o.min ?? 12) || d > (o.max ?? 60)) continue;
      if (o.others.some((p) => boxDist(b, p) < (o.clear ?? 14))) continue;
      best = b; bs = s;
    }
  }
  if (best) best.x += (w - w0) / 2;
  return best ? { ...best, w: w0 } : { x: o.pref.x - w0 / 2, y: o.pref.y - h / 2, w: w0, h };
}

/** A filled point with a pale ring; o.ring adds an accent ring on a paper disc (it covers the tick under it). */
function dot(f, x, y, ink, o = {}) {
  const p = f.toPx(x, y), r = 7;
  let s = o.ring ? `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${r + 10}" style="fill:var(--sim-bg-surface)"/>` : '';
  s += `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${r + 6}" style="fill:${ink};opacity:0.2"/>`;
  if (o.ring) s += `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${r + 10}" style="fill:none;stroke:var(--sim-accent);stroke-width:3"/>`;
  return s + `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${r}" style="fill:${ink};stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
}

const txt = (x, y, body, size, col, anchor = 'start', halo = false) =>
  `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${anchor}" style="fill:${col};font-size:${size}px;font-weight:700;white-space:pre${halo ? ';' + HALO : ''}">${body}</text>`;

function chip(x, y, w, rows, o = {}) {
  const pad = 12, lh = rows.map((r) => r.size * 1.4), h = lh.reduce((s, v) => s + v, 0) + pad * 1.2;
  let s = `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.rim ?? 'var(--sim-label-muted)'};stroke-width:2"/>`;
  let cy = y + pad * 0.6;
  rows.forEach((r, i) => {
    cy += lh[i];
    s += txt(x + pad + 4, cy - r.size * 0.3, r.body, r.size, r.col ?? 'var(--sim-label)');
  });
  return { svg: s, h };
}

/** The x / y table: two rows, a header cell, five value cells (values from the formula). */
function tableChip(x, y, w, size, pts, d) {
  const rowH = size * 1.3, pad = 8, h = rowH * 2 + pad * 2, head = size * 1.6, pitch = (w - pad * 2 - head) / pts.length;
  let s = `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:var(--sim-label-muted);stroke-width:2"/>`;
  s += `<path d="M${f1(x + pad + head)} ${f1(y + 6)}V${f1(y + h - 6)}M${f1(x + 8)} ${f1(y + h / 2)}H${f1(x + w - 8)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:1.5;opacity:0.6"/>`;
  const base = (row) => y + pad + rowH * row + rowH * 0.5 + size * 0.34;
  s += txt(x + pad + head / 2, base(0), IT('x'), size, 'var(--sim-label-muted)', 'middle');
  s += txt(x + pad + head / 2, base(1), IT('y'), size, 'var(--sim-label-muted)', 'middle');
  pts.forEach(([px, py], i) => {
    const cx = x + pad + head + pitch * (i + 0.5);
    const cell = txt(cx, base(0), num(px), size, 'var(--sim-label)', 'middle') + txt(cx, base(1), num(py), size, INK(TONE.graph), 'middle');
    s += d == null ? cell : fade(d + 0.2 * i, cell);
  });
  return { svg: s, h };
}

/**
 * A thin lane beside an axis (domain: off px under the x-axis; range: off px left of the y-axis, negative = right):
 * filled dot at a finite end (included), an arrowhead at an infinite end (goes on).
 */
function lane(f, lo, hi, axis, off, ink, o = {}) {
  const X = axis === 'x', hl = 15, hw = 7.5;
  const a = Number.isFinite(lo) ? lo : (X ? f.x0 : f.y0), b = Number.isFinite(hi) ? hi : (X ? f.x1 : f.y1);
  const at = (v) => (X ? { x: f.px(v), y: f.oy + off } : { x: f.ox - off, y: f.py(v) });
  const p = at(a), q = at(b), L = Math.hypot(q.x - p.x, q.y - p.y), u = { x: (q.x - p.x) / L, y: (q.y - p.y) / L };
  const head = (tip, dd) => {
    const bx = tip.x - dd.x * hl, by = tip.y - dd.y * hl;
    return `<path d="M${f1(tip.x)} ${f1(tip.y)}L${f1(bx - dd.y * hw)} ${f1(by + dd.x * hw)}L${f1(bx + dd.y * hw)} ${f1(by - dd.x * hw)}Z" style="fill:${ink}"/>`;
  };
  const s0 = Number.isFinite(lo) ? p : { x: p.x + u.x * (hl - 2), y: p.y + u.y * (hl - 2) };
  const s1 = Number.isFinite(hi) ? q : { x: q.x - u.x * (hl - 2), y: q.y - u.y * (hl - 2) };
  let s = `<path d="M${f1(s0.x)} ${f1(s0.y)}L${f1(s1.x)} ${f1(s1.y)}" style="fill:none;stroke:${ink};stroke-width:5;stroke-linecap:butt"/>`;
  if (!Number.isFinite(lo)) s += head(p, { x: -u.x, y: -u.y });
  if (!Number.isFinite(hi)) s += head(q, u);
  [[lo, p], [hi, q]].forEach(([v, c]) => {
    if (Number.isFinite(v)) s += `<circle cx="${f1(c.x)}" cy="${f1(c.y)}" r="7" style="fill:${ink};stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
  });
  return o.draw == null ? s : `<g class="spl-in" style="--d:${o.draw.toFixed(2)}s">${s}</g>`;
}

/** y-axis numbers drawn right of the axis (the range lane runs left of it), every 1; none in hide. { svg, boxes }. */
function yNumbers(f, hide) {
  const size = f.size, boxes = [];
  let svg = '';
  for (let v = Math.ceil(f.y0); v <= f.y1 + 1e-9; v += 1) {
    if (Math.abs(v) < 1e-9 || hide.some((h) => Math.abs(h - v) < 1e-9) || f.py(v) < f.plot.y + size * 0.5 || f.py(v) > f.plot.y + f.plot.h - size * 0.5) continue;
    if (v < 0 && f.py(v) - f.oy < size + 12) continue;   // in the band of the x numbers
    const x = f.ox + 9, y = f.py(v) + size * 0.36;
    svg += txt(x, y, num(v), size, 'var(--sim-label-muted)', 'start', true).replace('font-weight:700;', '');
    boxes.push({ x, y: y - size * 0.82, w: textWidth(num(v), size), h: size * 0.94 });
  }
  return { svg, boxes };
}

/** The x / y table standing upright in the chip column: a header row, one row per x (values from the formula). */
function vTable(x, y, size, pts, d) {
  const cw = size * 2.3, rowH = size * 1.32, pad = 8, w = cw * 2 + pad * 2, h = rowH * (pts.length + 1) + pad * 2;
  let s = `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:var(--sim-label-muted);stroke-width:2"/>`;
  s += `<path d="M${f1(x + pad + cw)} ${f1(y + 8)}V${f1(y + h - 8)}M${f1(x + 8)} ${f1(y + pad + rowH)}H${f1(x + w - 8)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:1.5;opacity:0.6"/>`;
  const base = (row) => y + pad + rowH * row + rowH * 0.5 + size * 0.34;
  const c0 = x + pad + cw / 2, c1 = x + pad + cw * 1.5;
  s += txt(c0, base(0), IT('x'), size, 'var(--sim-label-muted)', 'middle') + txt(c1, base(0), IT('y'), size, 'var(--sim-label-muted)', 'middle');
  pts.forEach(([px, py], i) => {
    const cell = txt(c0, base(i + 1), num(px), size, 'var(--sim-label)', 'middle') + txt(c1, base(i + 1), num(py), size, INK(TONE.graph), 'middle');
    s += d == null ? cell : fade(d + 0.2 * i, cell);
  });
  return { svg: s, h, w };
}

export class NewDomainScene extends SvgScene {
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.phone.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.phone.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Coordinate plane on graph paper. Beat 1: a table of y = 2 - |x| for x = -2 to 2 gives 0, 1, 2, 1, 0; the points join into an upside-down V with its top at (0, 2); a range band on the y-axis runs from 2 downwards: range (-infinity, 2]. Beat 2: a new plane; the graph of y = square root of -x starts at O and goes to the left only; the point (-4, 2) is on it; a domain band on the x-axis runs from 0 to the left: domain (-infinity, 0]. Beat 3: a range band on the y-axis from 0 upwards: range [0, infinity).';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return st.portrait ? FRAME.phone.STAGE : FRAME.side.STAGE; }

  _frame(st, step) {
    const P = st.portrait, size = textOf(st).tick;
    if (step === 0) {
      return P ? uFrame({ x: 0, y: 4, w: st.W, h: 340 }, [-3.5, 3.5], [-3.5, 3], size, { cap: 1.1 })
        : uFrame({ x: 0, y: 0, w: 486, h: FRAME.side.STAGE }, [-4.5, 4.5], [-2.7, 3], size, { cap: 1.25 });
    }
    return P ? uFrame({ x: 0, y: 4, w: st.W, h: 340 }, [-9, 1], [-1.5, 4.5], size, { cap: 1.6, ex: 2 })
      : uFrame({ x: 0, y: 0, w: 500, h: FRAME.side.STAGE }, [-9, 1], [-1.5, 4.5], size, { cap: 1.4, ex: 2 });
  }

  /** Chip column (side) or the strip under the plane (phone). */
  _strip(st, f, step) {
    if (st.portrait) return { x: 14, y: f.bottom + 6, w: st.W - 28 };
    return step === 0 ? { x: 490, y: 14, w: 176 } : { x: st.W - 174, y: 70, w: 166 };
  }

  _rangeChip(st, S, y, word, iv, tone, size) {
    const col = INK(tone);
    if (st.portrait) return chip(S.x, y, S.w, [{ body: `${word} = ${ivl(iv)}`, size, col }], { rim: col });
    return chip(S.x, y, S.w, [{ body: `${word} =`, size: 28, col }, { body: ivl(iv), size: 30 }], { rim: col });
  }

  _tag(f, size, body, w, ink, own, others, boxes, pref, area, o = {}) {
    const h = size * 1.0;
    const b = findSpot(w, h, { own, others, boxes, pref, min: o.min ?? 12, max: o.max ?? 64, area });
    return { svg: txt(b.x + w / 2, b.y + size * 0.82, body, size, ink, 'middle', true), box: b };
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const at = (d) => (fr == null ? null : fr + d);
    const P = st.portrait, T = textOf(st), f = this._frame(st, step), S = this._strip(st, f, step);
    const tag = P ? T.tag : 28, size = P ? T.tag : 28;
    const area = { x: f.plot.x - 6, y: f.plot.y - 6, w: f.plot.w + 12, h: f.plot.h + 12 };
    return { svg: step === 0 ? this._flip(st, f, S, at, tag, size, area) : this._root(st, f, S, step, at, tag, size, area) };
  }

  _flip(st, f, S, at, tag, size, area) {
    const P = st.portrait, top = SV.top;
    const onX = TABLE.filter(([, y]) => y === 0).map(([x]) => x);
    // x numbers every 1 (only those under the two points on the x-axis hidden); y numbers every 1 drawn right of
    // the y-axis (the range lane runs left of it), only the one under the ringed top hidden; no O label.
    const po = { hideNumbers: (v, ax) => ax === 'y' || onX.some((w) => Math.abs(w - v) < 1e-9), originLabel: null };
    const yn = yNumbers(f, [top[1]]);
    let svg = plane(f, po) + yn.svg;
    const ax = [{ x: f.ox - 4, y: f.plot.y, w: 8, h: f.plot.h }, { x: f.plot.x, y: f.oy - 4, w: f.plot.w, h: 8 }];
    const boxes = tickBoxes(f, po).concat(yn.boxes, ax);
    const vPts = samplePx(f, fV);
    const dots = TABLE.map(([x, y]) => f.toPx(x, y));

    // The table: upright in the chip column (side), under the plane (phone); its points on the plane.
    const tb = P ? tableChip(S.x, S.y, S.w, size, TABLE, at(0)) : vTable(S.x + 14, S.y, 28, TABLE, at(0));
    let pts = '';
    TABLE.forEach(([x, y], i) => { pts += pop(at(0.4 + 0.2 * i), dot(f, x, y, INK(TONE.graph))); });
    svg += narr('table', fade(at(0), tb.svg) + pts);

    // The upside-down V, its tag (outside the V, by its left arm) and the ringed top with its own tag.
    const tp = `(${num(top[0])}, ${num(top[1])})`;
    const tTop = this._tag(f, tag, tp, textWidth(tp, tag), 'var(--sim-label)', [f.toPx(top[0], top[1])], vPts.concat(dots), boxes, f.toPx(1.5, 2.5), area, { min: 20, max: 50 });
    boxes.push(tTop.box);
    const eq = mathSvg(0, 0, 'y = 2 - |x|', { size: tag });
    const eb = findSpot(eq.w, eq.h, { own: vPts, others: dots, boxes, pref: f.toPx(-2.4, 1.6), min: 14, max: 64, area });
    const eqSvg = mathSvg(eb.x, eb.y - eq.top, 'y = 2 - |x|', { size: tag, tone: TONE.graph, halo: true }).svg;
    const dv = at(1.4);
    svg += MARK;
    svg += narr('graph-v', graph(f, fV, dv == null ? {} : { draw: dv, dur: 1.0 })
      + fade(at(2.3), eqSvg) + pop(at(2.5), dot(f, top[0], top[1], INK(TONE.graph), { ring: true }) + tTop.svg));

    // Range: a thin lane left of the y-axis, clear of the ring, from 2 down; its chip (drawn under the curve).
    const rc = this._rangeChip(st, S, S.y + tb.h + (P ? 10 : 16), 'range', SV.ran, TONE.projY, size);
    return svg.replace(MARK, narr('ran-v', lane(f, SV.ran[0], SV.ran[1], 'y', P ? 24 : 26, INK(TONE.projY), { draw: at(2.8) }) + fade(at(3.0), rc.svg)));
  }

  _root(st, f, S, step, at, tag, size, area) {
    const P = st.portrait;
    // No O label: the filled dot at O marks it, and the domain lane's end dot sits just under it.
    const po = { originLabel: null };
    let svg = plane(f, po);
    const boxes = tickBoxes(f, po).concat([{ x: f.ox - 4, y: f.plot.y, w: 8, h: f.plot.h }, { x: f.plot.x, y: f.oy - 4, w: f.plot.w, h: 8 }]);
    const rPts = samplePx(f, fR);
    const ptPx = f.toPx(PT[0], PT[1]);
    const b2 = step === 1;

    // The curve from O to the left, its tag, the filled dot at O.
    const eqBody = `${IT('y')} = ${SM(ROOT_SIGN)}(${MINUS}${IT('x')})`;
    const eqW = textWidth('y = v(-x)', tag) * 1.05;
    const tEq = this._tag(f, tag, eqBody, eqW, INK(TONE.graph), rPts, [ptPx], boxes, f.toPx(-6.6, 3.7), area, { min: 14, max: 60 });
    boxes.push(tEq.box);
    const dc = b2 ? at(0.2) : null;
    svg += narr('graph-root', graph(f, fR, { from: 0, to: f.x0, ends: 'end', ...(dc == null ? {} : { draw: dc, dur: 1.3 }) })
      + fade(b2 ? at(1.5) : null, tEq.svg) + pop(b2 ? at(0.2) : null, endDot(f, 0, 0)));

    // The point (-4, 2) with its tag (b2); a plain dot in b3.
    if (b2) {
      const tp = `(${num(PT[0])}, ${num(PT[1])})`;
      const tP = this._tag(f, tag, tp, textWidth(tp, tag), 'var(--sim-label)', [ptPx], rPts, boxes, f.toPx(PT[0] + 1.2, PT[1] - 0.9), area, { min: 16, max: 46 });
      svg += narr('pt-m4-2', pop(at(1.9), dot(f, PT[0], PT[1], INK(TONE.graph), { ring: true }) + tP.svg));
    } else {
      svg += narr('pt-m4-2', dot(f, PT[0], PT[1], INK(TONE.graph)), { dim: 0.6 });
    }

    // Domain band on the x-axis and its chip (both beats); range band and chip (b3).
    const dChip = this._rangeChip(st, S, S.y, 'domain', SR.dom, TONE.projX, size);
    svg += narr('dom-root', lane(f, SR.dom[0], SR.dom[1], 'x', 10, INK(TONE.projX), { draw: b2 ? at(2.6) : null }) + fade(b2 ? at(2.8) : null, dChip.svg));
    if (!b2) {
      const rChip = this._rangeChip(st, S, S.y + dChip.h + (P ? 8 : 16), 'range', SR.ran, TONE.projY, size);
      svg += narr('ran-root', lane(f, SR.ran[0], SR.ran[1], 'y', -14, INK(TONE.projY), { draw: at(0.2) }) + fade(at(0.4), rChip.svg));
    }
    // The dot at O on top of the bands (graph and bands both include 0).
    svg += endDot(f, 0, 0);
    return svg;
  }

  testState() {
    return {
      table: TABLE, top: SV.top, rangeV: ivlPlain(SV.ran),
      point: PT, domainRoot: ivlPlain(SR.dom), rangeRoot: ivlPlain(SR.ran), focus: FOCUS_IDS,
    };
  }
}
