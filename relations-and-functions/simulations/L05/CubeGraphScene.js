/**
 * CubeGraphScene - blk-l05-s03 "Cubes of negative numbers" (3 beats). SvgScene + shared/RelCast plane parts.
 * f(x) = x^3 computed in code: the points, the working chip, the curve and both bands come from the formula.
 * Plane x -3..3, y -9.5..9.5 with UNEQUAL units (scene-local uFrame, as GraphGalleryScene tileFrame): side x unit about
 *   54 px, y unit about 18 px (plot about 322 x 348); x numbers every 1, y every 4, true values; no heavy grid
 *   (major 1000); a number a shown dot would cover is left out; x numbers +-3 hide under the b3 band arrows.
 *   b1 (STEP points) the five points (-2, -8), (-1, -1), (0, 0), (1, 1), (2, 8) land left to right (0.4 s each)
 *      (pts); no O label (the dot at (0, 0) marks it); (-2, -8) lit with an accent ring, nested inside pts (pt-m2-m8) with its chip
 *      "(-2, -8)" / "(-2) x (-2) x (-2) = -8" (side: right strip; phone: under the plane).
 *   b2 (STEP curve) the curve y = x^3 draws on through the points, arrowheads at both ends (curve), its name
 *      "f(x) = x^3" lights with it; the points stay.
 *   b3 (STEP range) points go; domain band on the whole x-axis (tone 5, arrows both ways) and range band on the
 *      whole y-axis (tone 3, arrows both ways); faint drops from the curve across to the y-axis, two below O and
 *      two above; chips "domain: all real numbers" / "range: all real numbers" (inside dom-band / ran-band).
 * Side 680 x 420: plane left (about 57% of the width), one chip column on the right; the b1 chip sits at the height
 *   of (-2, -8), 2 lines.
 * Phone 380 x 640 (stacked preset): plane full width (x unit about 52, y unit about 24), chips under it; the name
 *   "f(x) = x^3" in the empty upper-left quadrant.
 * data-narr: pts, pt-m2-m8 (inside pts), curve, drops, dom-band, ran-band.
 * Narration focus ids: pts pt-m2-m8 curve dom-band ran-band
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { textWidth, fmtCoord, planeFrame } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, FRAME, textOf, stageFor, arriving, plane, graph, project, band, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const CUBE = '\u00b3', MINUS = '\u2212', TIMES = '\u00d7';
const fx = (x) => x * x * x;
const XS = [-2, -1, 0, 1, 2];
const PTS = XS.map((x) => [x, fx(x)]);
const XR = [-3, 3], YR = [-9.5, 9.5];
// The lit point: the smallest x, a negative number cubed.
const XL = Math.min(...XS), PL = [XL, fx(XL)];
const TOP = 8.7;
const XTOP = Math.cbrt(TOP);
const DROPS = [-1.9, -1.35, 1.35, 1.9];
const FOCUS_IDS = ['pts', 'pt-m2-m8', 'curve', 'dom-band', 'ran-band'];

const num = (v) => (v < 0 ? MINUS : '') + fmtCoord(Math.abs(v));
const idOf = (x, y) => `pt-${String(x).replace('-', 'm')}-${String(y).replace('-', 'm')}`;
const f1 = (v) => v.toFixed(1);
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';
const INK1 = 'var(--sim-series-1-ink, var(--sim-series-1))';
const INK3 = 'var(--sim-series-3-ink, var(--sim-series-3))';
const INK5 = 'var(--sim-series-5-ink, var(--sim-series-5))';

/** A plane point: filled dot with a pale ring (lit: an accent ring too). */
function dot(f, x, y, o = {}) {
  const p = f.toPx(x, y), r = o.r ?? 7;
  let s = `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r + 4)}" style="fill:var(--sim-series-1);opacity:0.2"/>`;
  if (o.lit) s += `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r + 7)}" style="fill:none;stroke:var(--sim-accent);stroke-width:3"/>`;
  s += `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r)}" style="fill:var(--sim-series-1);stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
  return s;
}
/** Text with a paper halo. body is markup (already escaped). */
function txt(x, y, body, o = {}) {
  return `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${o.anchor ?? 'middle'}" style="fill:${o.col ?? 'var(--sim-label)'};font-size:${o.size}px;font-weight:${o.weight ?? 700};white-space:pre;${HALO}">${body}</text>`;
}
const pop = (d, inner) => (d == null ? inner : `<g class="spl-pop" style="--d:${d.toFixed(2)}s">${inner}</g>`);
const fade = (d, inner) => (d == null ? inner : `<g class="spl-in" style="--d:${d.toFixed(2)}s">${inner}</g>`);

/** A chip: rounded paper box with rows [{ body (markup), plain (for width), col, size }]. */
function chip(x, y, rows, o = {}) {
  const pad = 12, w = o.w ?? Math.max(...rows.map((r) => textWidth(r.plain, r.size))) + pad * 2;
  const lh = rows.map((r) => r.size * 1.4), h = lh.reduce((s, v) => s + v, 0) + pad * 1.2;
  const x0 = o.anchor === 'middle' ? x - w / 2 : x;
  let s = `<rect x="${f1(x0)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.rim ?? 'var(--sim-label-muted)'};stroke-width:${o.rimW ?? 2};opacity:0.96"/>`;
  let cy = y + pad * 0.6;
  rows.forEach((r, i) => {
    cy += lh[i];
    const tx = o.anchor === 'middle' ? x : x0 + pad;
    s += `<text x="${f1(tx)}" y="${f1(cy - r.size * 0.3)}" text-anchor="${o.anchor === 'middle' ? 'middle' : 'start'}" style="fill:${r.col ?? 'var(--sim-label)'};font-size:${r.size}px;font-weight:700;white-space:pre">${r.body}</text>`;
  });
  return { svg: s, w, h };
}

/**
 * Unequal-unit frame (scene-local; the kit planeFor is equal-unit): x and y units set separately, axis numbers
 * stay true values. The y letter is drawn by the scene beside the arrow tip (pad.t saves its row).
 */
function uFrame(rect, xr, yr, size, le) {
  const arrow = 16;
  const pad = { l: arrow + 8, r: arrow + 12 + textWidth('x', size), t: arrow + 8, b: arrow + 8 };
  const f = planeFrame(rect, xr, yr, { size, pad, labelEvery: 1 });
  const [x0, x1] = xr, [y0, y1] = yr;
  const plot = { x: rect.x + pad.l, y: rect.y + pad.t, w: rect.w - pad.l - pad.r, h: rect.h - pad.t - pad.b };
  const ux = plot.w / (x1 - x0), uy = plot.h / (y1 - y0);
  const px = (x) => plot.x + (x - x0) * ux, py = (y) => plot.y + (y1 - y) * uy;
  const vx = (X) => x0 + (X - plot.x) / ux, vy = (Y) => y1 - (Y - plot.y) / uy;
  Object.assign(f, {
    plot, ux, uy, unit: Math.min(ux, uy), px, py, vx, vy,
    toPx: (x, y) => ({ x: px(x), y: py(y) }), toData: (X, Y) => ({ x: vx(X), y: vy(Y) }),
    ox: px(Math.min(Math.max(0, x0), x1)), oy: py(Math.min(Math.max(0, y0), y1)),
    labelEvery: le, major: 1000, bottom: plot.y + plot.h + arrow + 6,
  });
  return f;
}

/** Leave out a tick number that a shown dot would cover (box b of number v; dots of radius r + ring). */
function hideUnder(f, pts, r) {
  return (v, ax, b) => pts.some(([x, y]) => {
    const p = f.toPx(x, y), R = r + 6;
    return p.x + R > b.x && p.x - R < b.x + b.w && p.y + R > b.y && p.y - R < b.y + b.h;
  });
}

export class CubeGraphScene extends SvgScene {
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.stacked.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.stacked.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph of f(x) = x cubed on graph paper. The points (-2, -8), (-1, -1), (0, 0), (1, 1) and (2, 8) are plotted; (-2) times (-2) times (-2) = -8. They join into a curve that rises from left to right, below the x-axis on the left and above it on the right, without end. The domain band covers the whole x-axis and the range band the whole y-axis: domain and range are all real numbers.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return stageFor(st, 'stacked'); }

  _frame(st, shown) {
    const T = textOf(st), le = { x: 1, y: 4 };
    const f0 = st.portrait ? uFrame({ x: 0, y: 0, w: st.W, h: 500 }, XR, YR, T.tick, le) : uFrame({ x: 0, y: 0, w: 390, h: stageFor(st) }, XR, YR, T.tick, le);
    f0.text = T;
    f0.dotR = st.portrait ? 7 : 6;
    const under = hideUnder(f0, shown, f0.dotR);
    // b3: the x-band's arrowheads end at x = +-3, so those two numbers step aside.
    f0.hide = (v, ax, b) => (ax === 'x' && shown.length === 0 && Math.abs(v) === 3) || under(v, ax, b);
    return f0;
  }

  /** The strip: side = right column; phone = under the plane. */
  _strip(st, f) {
    return st.portrait ? { x: 14, y: f.bottom, w: st.W - 28 } : { x: 400, y: 20, w: st.W - 410 };
  }

  /** The name "f(x) = x^3": side at the top of the strip; phone beside the curve's upper end. */
  _name(st, f, S, col) {
    const T = textOf(st), size = st.portrait ? T.tag : 30;
    const body = `<tspan style="font-style:italic">f</tspan>(<tspan style="font-style:italic">x</tspan>) = <tspan style="font-style:italic">x</tspan>${CUBE}`;
    if (st.portrait) {
      // In the empty upper-left quadrant (x < 0, y > 0: the cube curve never goes there).
      return txt(f.px(-2.85), f.py(6.5), body, { size, col, anchor: 'start' });
    }
    return txt(S.x + 12, S.y + size, body, { size, col, anchor: 'start' });
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const at = (d) => (fr == null ? null : fr + d);
    const P = st.portrait, T = textOf(st);
    const f = this._frame(st, step < 2 ? PTS : []), S = this._strip(st, f);
    const tag = P ? T.tag : 28;
    let svg = plane(f, { hideNumbers: f.hide, originLabel: null, yLabel: '' });
    // The y letter beside the arrow tip (no row above the plane).
    svg += `<text x="${f1(f.ox + 14)}" y="${f1(f.plot.y - f.arrow + f.size * 0.45)}" style="fill:var(--sim-label);font-size:${f.size}px;font-weight:700;font-style:italic">y</text>`;
    const others = PTS.filter((p) => p[0] !== PL[0]);
    if (step === 0) {
      svg += this._name(st, f, S, 'var(--sim-label)');
      let pts = '';
      others.forEach(([x, y]) => { pts += pop(at(0.4 * (XS.indexOf(x) + 1)), dot(f, x, y, { r: f.dotR })); });
      // The lit point and its working chip: computed from the formula.
      const s3 = `(${num(XL)})`, ws = [s3, s3, s3].join(` ${TIMES} `), val = num(fx(XL));
      const coord = `(${num(PL[0])}, ${num(PL[1])})`;
      let ch;
      if (P) {
        ch = chip(st.W / 2, S.y + 4, [
          { body: esc(coord), plain: coord, size: tag, col: 'var(--sim-accent)' },
          { body: esc(`${ws} = ${val}`), plain: `${ws} = ${val}`, size: tag },
        ], { anchor: 'middle', rim: 'var(--sim-accent)', rimW: 3 });
      } else {
        // Two lines, in the strip at the height of (-2, -8); no spaces round the times sign so it fits.
        const ws2 = [s3, s3, s3].join(TIMES);
        const rows = [
          { body: esc(coord), plain: coord, size: 28, col: 'var(--sim-accent)' },
          { body: esc(`${ws2} = ${val}`), plain: `${ws2} = ${val}`, size: 26 },
        ];
        // The estimate runs short for the bold minus / times glyphs: widen it and right-align the chip in the strip.
        const c0 = chip(0, 0, rows), w = c0.w * 1.04, h0 = c0.h;
        const y = Math.min(f.py(PL[1]) - h0 / 2, stageFor(st) - h0 - 14);
        ch = chip(st.W - 12 - w, y, rows, { rim: 'var(--sim-accent)', rimW: 3, w });
      }
      const lit = pop(at(0.4), dot(f, PL[0], PL[1], { r: f.dotR, lit: true })) + fade(at(2.6), ch.svg);
      pts += narr(idOf(PL[0], PL[1]), lit);
      svg += narr('pts', pts);
    } else if (step === 1) {
      svg += narr('curve', graph(f, fx, { from: -XTOP, to: XTOP, draw: at(0), dur: 1.6 })
        + fade(at(0.3), this._name(st, f, S, INK1)));
      let pts = '';
      PTS.forEach(([x, y]) => { pts += dot(f, x, y, { r: f.dotR }); });
      svg += narr('pts', pts);
    } else {
      svg += narr('curve', graph(f, fx, { from: -XTOP, to: XTOP }) + this._name(st, f, S, INK1));
      let drops = '';
      DROPS.forEach((x, i) => { drops += project(f, [x, fx(x)], 'y', { draw: at(1.6 + 0.3 * i), dim: true }); });
      svg += narr('drops', `<g style="opacity:0.75">${drops}</g>`);
      let dc, rc;
      if (P) {
        dc = chip(S.x, S.y + 2, [{ body: 'domain: all real numbers', plain: 'domain: all real numbers', size: tag, col: INK5 }], { w: S.w });
        rc = chip(S.x, S.y + 2 + dc.h + 8, [{ body: 'range: all real numbers', plain: 'range: all real numbers', size: tag, col: INK3 }], { w: S.w });
      } else {
        const y0 = S.y + 60;
        dc = chip(S.x, y0, [
          { body: 'domain:', plain: 'domain:', size: 28, col: INK5 },
          { body: 'all real numbers', plain: 'all real numbers', size: 28 },
        ], { w: S.w });
        rc = chip(S.x, y0 + dc.h + 24, [
          { body: 'range:', plain: 'range:', size: 28, col: INK3 },
          { body: 'all real numbers', plain: 'all real numbers', size: 28 },
        ], { w: S.w });
      }
      svg += narr('dom-band', band(f, [-Infinity, Infinity], 'x', { draw: at(0) }) + fade(at(0.1), dc.svg));
      svg += narr('ran-band', band(f, [-Infinity, Infinity], 'y', { draw: at(0.9) }) + fade(at(1.0), rc.svg));
    }
    return { svg };
  }

  testState() {
    return { points: PTS, lit: PL, range: 'all real numbers', focus: FOCUS_IDS };
  }
}
