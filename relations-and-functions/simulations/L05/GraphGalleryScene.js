/**
 * GraphGalleryScene - blk-l05-s10 "Eight graphs in three groups" (3 beats). SvgScene + shared/RelCast plane parts.
 * Eight small planes (tiles), each with its graph in tone 1 drawn from its formula, its range band in tone 3
 * on its y-axis (the projection), a title "f(x) = ..." and a range chip under it. The range text and the band
 * are both computed from the formula (rangeKind samples it), never typed. Each tile has its own units (it
 * fills its tile); graph paper, axes, O, a few axis numbers.
 *   b1 (STEP all) g-identity and g-cube large (side: two across; phone: stacked). Range: all real numbers.
 *   b2 (STEP zero-up) g-square, g-modulus, g-root (side: three across; phone: three stacked). Range [0, inf):
 *      band from a filled dot at 0, arrow up.
 *   b3 (STEP other) g-constant (y = 2), g-reciprocal, g-integer. Constant: one dot at (0, 2); reciprocal: the
 *      band in a lane just left of the y-axis with an open dot at 0 (0 not included); [x]: dots at the integers.
 * The tiles of other beats are not drawn. Side 680 x 420; phone 380 x 640 (stacked frame): tiles stacked,
 * plane left, title and chip in a column on the right.
 * data-narr: g-identity, g-cube, g-square, g-modulus, g-root, g-constant, g-reciprocal, g-integer.
 * Narration focus ids: g-identity g-cube g-square g-modulus g-root g-constant g-reciprocal g-integer.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { textWidth, fmtCoord, planeFrame, endDotSvg } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, TEXT, stageFor, arriving, plane, graph, steps, band, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MINUS = '\u2212', INF = '\u221e', ROOT = '\u221a', SQ = '\u00b2', CB = '\u00b3';
const SM = (s) => `<tspan style="font-family:'Sim Math', var(--sim-font), sans-serif">${s}</tspan>`;
const IX = '<tspan style="font-style:italic">x</tspan>';
const C = 2;   // the constant function f(x) = 2
const num = (v) => (v < 0 ? MINUS : '') + fmtCoord(Math.abs(v));
const f1 = (v) => v.toFixed(1);
const RAN_COL = 'var(--sim-series-3-ink, var(--sim-series-3))', INK1 = 'var(--sim-series-1-ink, var(--sim-series-1))';

/** The eight graphs: formula, plane range, axis numbers every le, title (markup, plain), curve options. */
const G = {
  identity: { fn: (x) => x, xr: [-3, 3], yr: [-3, 3], le: { x: 2, y: 2 }, title: [`f(${IX}) = ${IX}`, 'f(x) = x'] },
  cube: { fn: (x) => x * x * x, xr: [-3, 3], yr: [-9, 9], le: { x: 2, y: 4 }, title: [`f(${IX}) = ${IX}${CB}`, `f(x) = x${CB}`] },
  square: { fn: (x) => x * x, xr: [-3, 3], yr: [-1, 5], le: { x: 2, y: 2 }, title: [`f(${IX}) = ${IX}${SQ}`, `f(x) = x${SQ}`] },
  modulus: { fn: (x) => Math.abs(x), xr: [-3, 3], yr: [-1, 4], le: { x: 2, y: 2 }, title: [`f(${IX}) = |${IX}|`, 'f(x) = |x|'] },
  root: { fn: (x) => Math.sqrt(x), xr: [-1, 9], yr: [-1, 4], le: { x: 4, y: 2 }, title: [`f(${IX}) = ${SM(ROOT)}${IX}`, `f(x) = ${ROOT}x`], from: 0, ends: 'end' },
  constant: { fn: () => C, xr: [-3, 3], yr: [-1, 4], le: { x: 2, y: 2 }, title: [`f(${IX}) = ${C}`, `f(x) = ${C}`], hide: { y: [C] } },
  reciprocal: { fn: (x) => 1 / x, xr: [-4, 4], yr: [-4, 4], le: { x: 2, y: 2 }, title: [`f(${IX}) = 1/${IX}`, 'f(x) = 1/x'], breaks: [0], lane: true, hide: { x: [-2], y: [-4, -3, -2, -1, 1, 2, 3, 4] }, noO: true },
  integer: { fn: (x) => Math.floor(x), xr: [-3, 3], yr: [-3, 3], le: { x: 2, y: 2 }, title: [`f(${IX}) = [${IX}]`, 'f(x) = [x]'], steps: true, hide: { y: [-3, -2, -1, 1, 2, 3] }, noO: true },
};
const BEATS = [['identity', 'cube'], ['square', 'modulus', 'root'], ['constant', 'reciprocal', 'integer']];
// The tile ids (built as g-<key> in _tile), listed for focus-lint.
const FOCUS_IDS = ['g-identity', 'g-cube', 'g-square', 'g-modulus', 'g-root', 'g-constant', 'g-reciprocal', 'g-integer'];

/**
 * The range of y = fn(x), read from the formula: samples x over [-40, 40] (every 0.01 and every integer),
 * keeps the finite values. kind: 'const' (one value), 'ints' (only integers), 'half' (least value attained,
 * nothing below), 'except' (both signs, never 0: one value left out), 'all'.
 */
function rangeKind(fn) {
  const vals = [];
  for (let i = 0; i <= 8000; i++) { const y = fn(-40 + i * 0.01); if (Number.isFinite(y)) vals.push(y); }
  for (let k = -40; k <= 40; k++) { const y = fn(k); if (Number.isFinite(y)) vals.push(y); }
  const lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi - lo < 1e-12) return { kind: 'const', c: lo };
  if (vals.every((v) => Number.isInteger(v))) return { kind: 'ints' };
  const neg = vals.some((v) => v < 0), pos = vals.some((v) => v > 0), zero = vals.some((v) => v === 0);
  if (!neg && vals.includes(lo)) return { kind: 'half', lo };
  if (neg && pos && !zero) return { kind: 'except', gap: 0 };
  return { kind: 'all' };
}
const RANGES = Object.fromEntries(Object.keys(G).map((k) => [k, rangeKind(G[k].fn)]));

/** Chip words for a range: label ("range =" / "range:") and value (markup, plain, may it wrap). */
function rangeWords(r, short) {
  if (short && r.kind === 'except') return { label: 'range:', body: `all reals except ${num(r.gap)}`, plain: `all reals except ${num(r.gap)}`, wrap: true };
  if (r.kind === 'const') return { label: 'range =', body: `{${num(r.c)}}`, plain: `{${num(r.c)}}` };
  if (r.kind === 'half') return { label: 'range =', body: `[${num(r.lo)}, ${SM(INF)})`, plain: `[${num(r.lo)}, ${INF})` };
  if (r.kind === 'ints') return { label: 'range:', body: 'all integers', plain: 'all integers', wrap: true };
  if (r.kind === 'except') return { label: 'range:', body: `all real numbers except ${num(r.gap)}`, plain: `all real numbers except ${num(r.gap)}`, wrap: true };
  return { label: 'range:', body: 'all real numbers', plain: 'all real numbers', wrap: true };
}

/**
 * Rows [{ body, plain }] of a chip inside width w, fewest rows first: one row; else the label, then the value;
 * else the whole text wrapped word by word (the label keeps its colour). A tie keeps label-then-value.
 */
function chipRows(r, size, w, short) {
  const R = rangeWords(r, short), one = `${R.label} ${R.plain}`, lab = `<tspan style="fill:${RAN_COL}">${R.label}</tspan>`;
  if (textWidth(one, size) <= w) return [{ body: `${lab} ${R.body}`, plain: one }];
  const wrap = (text) => {
    const rows = [];
    let cur = '';
    for (const word of text.split(' ')) {
      const t = cur ? `${cur} ${word}` : word;
      if (cur && textWidth(t, size) > w) { rows.push(cur); cur = word; } else cur = t;
    }
    if (cur) rows.push(cur);
    return rows;
  };
  const B = [{ body: lab, plain: R.label }].concat(R.wrap ? wrap(R.plain).map((t) => ({ body: t, plain: t })) : [{ body: R.body, plain: R.plain }]);
  if (!R.wrap) return B;
  const Cw = wrap(one).map((t, i) => ({ body: i === 0 ? lab + t.slice(R.label.length) : t, plain: t }));
  return Cw.length < B.length && Cw[0].plain.startsWith(R.label) ? Cw : B;
}

/** The chip width (text only) that keeps a range in at most two rows: short ranges one row; "all ..." the
 *  label then the value; a longer value split where the two rows come out most even. */
function needW(r, size) {
  const R = rangeWords(r), one = `${R.label} ${R.plain}`;
  if (!R.wrap) return textWidth(one, size);
  if (r.kind !== 'except') return Math.max(textWidth(R.label, size), textWidth(R.plain, size));
  const w = one.split(' ');
  let best = textWidth(one, size);
  for (let i = 1; i < w.length; i++) best = Math.min(best, Math.max(textWidth(w.slice(0, i).join(' '), size), textWidth(w.slice(i).join(' '), size)));
  return best;
}

/** A plane with its own units on each axis, filling rect (the tile's graph fills the tile). */
function tileFrame(rect, g, T, tight) {
  const size = T.tick, arrow = 16;
  // tight (phone): no row for the y letter above the arrow (the tile draws it beside the tip) and a slim bottom.
  const pad = tight ? { l: arrow + 6, r: arrow + 10 + textWidth('x', size), t: arrow + 4, b: arrow + 4 }
    : { l: arrow + 10, r: arrow + 12 + textWidth('x', size), t: arrow + 10 + size * 0.75, b: arrow + 10 };
  const f = planeFrame(rect, g.xr, g.yr, { size, pad, labelEvery: 1 });
  const [x0, x1] = g.xr, [y0, y1] = g.yr;
  const plot = { x: rect.x + pad.l, y: rect.y + pad.t, w: rect.w - pad.l - pad.r, h: rect.h - pad.t - pad.b };
  const ux = plot.w / (x1 - x0), uy = plot.h / (y1 - y0);
  const px = (x) => plot.x + (x - x0) * ux, py = (y) => plot.y + (y1 - y) * uy;
  const vx = (X) => x0 + (X - plot.x) / ux, vy = (Y) => y1 - (Y - plot.y) / uy;
  Object.assign(f, {
    plot, ux, uy, unit: Math.min(ux, uy), px, py, vx, vy,
    toPx: (x, y) => ({ x: px(x), y: py(y) }), toData: (X, Y) => ({ x: vx(X), y: vy(Y) }),
    ox: px(Math.min(Math.max(0, x0), x1)), oy: py(Math.min(Math.max(0, y0), y1)),
    labelEvery: tight ? { x: 2, y: 2 } : g.le, text: T, major: 1000,
  });
  return f;
}

const fade = (d, inner) => (d == null ? inner : `<g class="spl-in" style="--d:${d.toFixed(2)}s">${inner}</g>`);

export class GraphGalleryScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 640;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Eight function graphs in three groups, each a small plane with its range band on the y-axis. Range all real numbers: the identity f(x) = x and the cube function f(x) = x cubed. Range from 0 upwards: the square function, the modulus function and the square root function. Other ranges: the constant function f(x) = 2 has range {2}; the reciprocal 1/x has range all real numbers except 0, shown by an open dot; the greatest integer [x] has range all integers, shown by dots at the integers.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return stageFor(st, 'stacked'); }

  /** Tile boxes for the beat: { k, plane rect, title anchor, chip box, rows }. */
  _layout(st, keys) {
    const P = st.portrait, H = this.stageHeight(st), n = keys.length;
    const ts = P ? 22 : 28, cs = P ? 20 : 26, gap = P ? 14 : 10, out = [], rh = cs * 1.32;
    const chipH = (rows) => rows.length * rh + 14;
    if (!P) {
      // Widths by need (the chip's words in at most two rows), the rest shared out evenly.
      const need = keys.map((k) => Math.max(needW(RANGES[k], cs), textWidth(G[k].title[1], ts)) + 20);
      const free = st.W - gap * (n - 1) - need.reduce((a, b) => a + b, 0);
      const ws = free >= 0 ? need.map((v) => v + free / n) : need.map((v) => v * (st.W - gap * (n - 1)) / (st.W - gap * (n - 1) - free));
      const rowsOf = keys.map((k, i) => chipRows(RANGES[k], cs, ws[i] - 19));
      const ch = Math.max(...rowsOf.map(chipH));
      let x = 0;
      keys.forEach((k, i) => {
        const w = ws[i];
        out.push({ k, ts, cs, rows: rowsOf[i], title: { x: x + w / 2, y: ts + 2, anchor: 'middle' },
          chip: { x: x + 1, y: H - ch - 2, w: w - 2, h: ch }, rect: { x, y: ts + 16, w, h: H - ch - ts - 24 } });
        x += w + gap;
      });
    } else if (n <= 2) {
      // Two tiles: each full width, title over the plane, chip under it.
      const h = (H - gap * (n - 1)) / n;
      keys.forEach((k, i) => {
        const y = i * (h + gap), rows = chipRows(RANGES[k], cs, st.W - 40), ch = chipH(rows);
        out.push({ k, ts, cs, rows, title: { x: 8, y: y + ts, anchor: 'start' },
          chip: { x: 10, y: y + h - ch, w: st.W - 20, h: ch }, rect: { x: 0, y: y + ts + 4, w: st.W, h: h - ts - ch - 8 } });
      });
    } else {
      // Three tiles stacked, each full width: the title (left) and a one-row chip (right) over the plane.
      const g3 = 8, h = (H - g3 * (n - 1)) / n;
      keys.forEach((k, i) => {
        const y = i * (h + g3), tw = textWidth(G[k].title[1], ts);
        const rows = chipRows(RANGES[k], cs, st.W - tw - 34, true), ch = rows.length * rh + 8, ch1 = rh + 8;
        const cw = Math.max(...rows.map((r) => textWidth(r.plain, cs))) + 22;
        // A two-row chip (1/x) takes its height from the plane (hanging over it hid the curve's top).
        out.push({ k, ts, cs, rows, title: { x: 6, y: y + ch1 / 2 + ts * 0.36, anchor: 'start' },
          chip: { x: st.W - cw - 4, y, w: cw, h: ch, pad: 4 }, rect: { x: 0, y: y + ch + 2, w: st.W, h: h - ch - 2 } });
      });
    }
    return out;
  }

  /** The range band on the tile's y-axis (tone 3), from the computed range. */
  _range(f, r) {
    if (r.kind === 'all') return band(f, [-Infinity, Infinity], 'y');
    if (r.kind === 'half') return band(f, [r.lo, Infinity], 'y');
    const dot = (y) => { const p = f.toPx(0, y); return `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="8" style="fill:var(--sim-series-3);stroke:var(--sim-bg-surface);stroke-width:2.5"/>`; };
    if (r.kind === 'const') return dot(r.c);
    if (r.kind === 'ints') {
      // In an offset lane just left of the y-axis (as 1/x), so the dots do not pile on the steps' end dots at x = 0.
      let s = '';
      for (let k = Math.ceil(f.y0); k <= Math.floor(f.y1); k++) s += dot(k);
      return `<g transform="translate(-17 0)">${s}</g>`;
    }
    // except: the band in its own lane just left of the y-axis, broken by an open dot at the left-out value.
    const lane = 17, rr = 8, g = (rr + 3) / f.uy;
    const s = band(f, [-Infinity, r.gap - g], 'y', { dots: false }) + band(f, [r.gap + g, Infinity], 'y', { dots: false })
      + endDotSvg(f, 0, r.gap, { tone: 3, r: rr, open: true });
    return `<g transform="translate(${-lane} 0)">${s}</g>`;
  }

  _tile(L, T, d) {
    const tight = T === TEXT.phone, g = G[L.k], r = RANGES[L.k], f = tileFrame(L.rect, g, T, tight);
    // Axis numbers or O that would sit under a dot or the range lane step aside (the chip and the dots name them).
    // Phone: only the numbers +-2 (small tiles), still minus the ones a tile hides.
    const gh = (v, ax) => ((g.hide && g.hide[ax]) || []).some((w) => Math.abs(w - v) < 1e-9);
    const hn = tight ? (v, ax) => Math.abs(Math.abs(v) - 2) > 1e-9 || gh(v, ax) : g.hide;
    const po = { ...(hn ? { hideNumbers: hn } : {}), ...(g.noO ? { originLabel: '' } : {}), ...(tight ? { yLabel: '' } : {}) };
    let pl = plane(f, po);
    // The y letter right of the arrow tip.
    if (tight) pl += `<text x="${f1(f.ox + 12)}" y="${f1(f.plot.y - f.arrow + f.size * 0.8)}" style="fill:var(--sim-label);font-size:${f.size}px;font-weight:700;font-style:italic">y</text>`;
    let s = fade(d, pl);
    const cd = d == null ? null : d + 0.3;
    s += g.steps
      ? steps(f, { draw: cd, each: 0.15, r: 6, width: 4 })
      : graph(f, g.fn, { from: g.from ?? f.x0 + 0.05, to: f.x1 - 0.05, breaks: g.breaks, ends: g.ends ?? 'both', draw: cd, dur: 1.0 });
    const t = `<text x="${f1(L.title.x)}" y="${f1(L.title.y)}" text-anchor="${L.title.anchor}" style="fill:${INK1};font-size:${L.ts}px;font-weight:700;white-space:pre">${g.title[0]}</text>`;
    const C0 = L.chip;
    let c = `<rect x="${f1(C0.x)}" y="${f1(C0.y)}" width="${f1(C0.w)}" height="${f1(C0.h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:var(--sim-label-muted);stroke-width:2;opacity:0.96"/>`;
    L.rows.forEach((row, i) => {
      const y = C0.y + (C0.pad ?? 7) + L.cs * 1.32 * (i + 1) - L.cs * 0.32;
      c += `<text x="${f1(C0.x + 10)}" y="${f1(y)}" style="fill:var(--sim-label);font-size:${L.cs}px;font-weight:700;white-space:pre">${row.body}</text>`;
    });
    s += fade(d, t);
    s += fade(d == null ? null : d + 1.3, this._range(f, r) + c);
    return narr(`g-${L.k}`, s);
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const T = st.portrait ? TEXT.phone : TEXT.side;
    let svg = '';
    this._layout(st, BEATS[step]).forEach((L, i) => { svg += this._tile(L, T, fr == null ? null : fr + 0.45 * i); });
    return { svg };
  }

  testState() {
    return { beats: BEATS, ranges: RANGES, focus: FOCUS_IDS };
  }
}
