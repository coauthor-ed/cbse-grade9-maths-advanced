/**
 * SquareGraphScene - blk-l05-s01 "The square function" (3 beats). SvgScene + shared/RelCast plane parts.
 * f(x) = x^2 computed in code: the table, the points, the curve, the range (lowest image of the points, the curve
 * rising without end) all come from the formula. Plane side x -4..4 (>= 60% of the width), phone x -3..3;
 * y -1..5 (equal units, graph paper, no heavy grid lines: f.major 1000).
 *   b1 (STEP table) a 2-row table chip x: -2, -1, 0, 1, 2 / y: 4, 1, 0, 1, 4 (side: right strip; phone: under the
 *      plane); the five points land column by column (0.5 s each), each column of the table flashing as its point
 *      lands. Cold landing: table and all five points at rest.
 *   b2 (STEP curve) the curve y = x^2 draws on through the points (arrowheads up at both ends, drawn to y = 4.5);
 *      (2, 4) and (-2, 4) lit with tags and a short horizontal dashed tie between them, tag "same height";
 *      the name "f(x) = x^2" in the strip (lights with the curve).
 *   b3 (STEP range) domain band on the whole x-axis (tone 5, arrows both ways); range band from 0 up (tone 3,
 *      filled dot at 0, arrow up); a few faint drops from the curve across to the y-axis (the projection);
 *      chips "domain = all real numbers" and "range = [0, inf)" (inside the dom-band / ran-band groups).
 * Side 680 x 420: plane left-centre, one chip column on the right. Phone 380 x 520: plane full width, chips under.
 * data-narr: table, pts, curve, pt-2-4, pt-m2-4, tie, dom-band, ran-band, drops.
 * Narration focus ids: table pts curve pt-2-4 pt-m2-4 dom-band ran-band.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { mathSvg, textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, MOTION, textOf, arriving, planeFor, plane, graph, project, band, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const SQ = '\u00b2', MINUS = '\u2212', INF = '\u221e';
const fx = (x) => x * x;
const XS = [-2, -1, 0, 1, 2];
const PTS = XS.map((x) => [x, fx(x)]);
// The two points of the same height the slide names: the largest x and its opposite.
const XR = Math.max(...XS), PR = [XR, fx(XR)], PL = [-XR, fx(-XR)];
// Range: the lowest image (the curve's turning point is one of the table points) up without end.
const LOW = Math.min(...PTS.map((p) => p[1]));
const TOP = 4.5;
const XTOP = Math.sqrt(TOP);
const DROPS = [-2, -1, 1.5];
const FOCUS_IDS = ['table', 'pts', 'curve', 'pt-2-4', 'pt-m2-4', 'dom-band', 'ran-band'];

const SM = (s) => `<tspan style="font-family:'Sim Math', var(--sim-font), sans-serif">${s}</tspan>`;
const num = (v) => (v < 0 ? MINUS : '') + fmtCoord(Math.abs(v));
const idOf = (x, y) => `pt-${String(x).replace('-', 'm')}-${String(y).replace('-', 'm')}`;
const f1 = (v) => v.toFixed(1);
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';

/** A plane point: filled dot with a pale ring (lit: an accent ring too). */
function dot(f, x, y, o = {}) {
  const p = f.toPx(x, y), r = o.r ?? 8;
  let s = `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r + 6)}" style="fill:var(--sim-series-1);opacity:0.2"/>`;
  if (o.lit) s += `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r + 8)}" style="fill:none;stroke:var(--sim-accent);stroke-width:3"/>`;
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
  let s = `<rect x="${f1(x0)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.rim ?? 'var(--sim-label-muted)'};stroke-width:2;opacity:0.96"/>`;
  let cy = y + pad * 0.6;
  rows.forEach((r, i) => {
    cy += lh[i];
    s += `<text x="${f1(x0 + pad)}" y="${f1(cy - r.size * 0.3)}" style="fill:${r.col ?? 'var(--sim-label)'};font-size:${r.size}px;font-weight:700;white-space:pre">${r.body}</text>`;
  });
  return { svg: s, w, h };
}

export class SquareGraphScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph of f(x) = x squared on graph paper. The table x = -2, -1, 0, 1, 2 gives y = 4, 1, 0, 1, 4; the five points are plotted. They join into a U-shaped curve that rises on both sides; (2, 4) and (-2, 4) are at the same height. The domain band covers the whole x-axis; the range band runs from 0 upwards: the range is [0, infinity).';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return st.portrait ? 496 : 396; }

  _frame(st) {
    const f = st.portrait
      ? planeFor(st, [-3, 3], [-1, 5], { labelEvery: 2 })
      : planeFor(st, [-4, 4], [-1, 5], { right: 206, labelEvery: 2, alignX: 1 });
    f.major = 1000;
    return f;
  }

  /** The strip: side = right column; phone = under the plane. */
  _strip(st, f) {
    return st.portrait ? { x: 14, y: f.bottom + 2, w: st.W - 28 } : { x: st.W - 196, y: 24, w: 190 };
  }

  /** The table chip: header column x / y, five value columns; o.flash = delay of column 0 (arrival only). */
  _table(st, S, fl) {
    const T = textOf(st), size = st.portrait ? T.tag : 26, hw = st.portrait ? 44 : 32;
    // Side: from just right of the (2, 4) dot's ring to the frame edge, at the top (the plane's top-right
    // corner is empty in this beat), so each value column is wide enough for its minus sign.
    const f = this._frame(st), xs = f.px(XR) + 24;
    const x0 = st.portrait ? S.x : xs, tw = st.portrait ? S.w : st.W - 6 - xs;
    const cw = (tw - hw - 8) / XS.length, rh = size * 1.55, y0 = st.portrait ? S.y : 6;
    const h = rh * 2 + 8;
    let s = `<rect x="${f1(x0)}" y="${f1(y0)}" width="${f1(tw)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:var(--sim-label-muted);stroke-width:2"/>`;
    s += `<path d="M${f1(x0 + 8)} ${f1(y0 + 4 + rh)}H${f1(x0 + tw - 8)}M${f1(x0 + hw)} ${f1(y0 + 8)}V${f1(y0 + h - 8)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:1.5;opacity:0.6"/>`;
    const base = (row) => y0 + 4 + rh * row + rh * 0.5 + size * 0.36;
    s += txt(x0 + hw / 2, base(0), '<tspan style="font-style:italic">x</tspan>', { size, col: 'var(--sim-label-muted)' });
    s += txt(x0 + hw / 2, base(1), '<tspan style="font-style:italic">y</tspan>', { size, col: 'var(--sim-label-muted)' });
    PTS.forEach(([x, y], i) => {
      const cx = x0 + hw + 4 + cw * (i + 0.5);
      if (fl != null) s += `<rect class="spl-flash" style="--d:${(fl + MOTION.project * i).toFixed(2)}s;--dur:${MOTION.project}s;fill:var(--sim-accent);opacity:0" x="${f1(cx - cw / 2 + 2)}" y="${f1(y0 + 6)}" width="${f1(cw - 4)}" height="${f1(h - 12)}" rx="8"/>`;
      if (i > 0) s += `<path d="M${f1(cx - cw / 2)} ${f1(y0 + 10)}V${f1(y0 + h - 10)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:1;opacity:0.35"/>`;
      s += txt(cx, base(0), num(x), { size });
      s += txt(cx, base(1), num(y), { size, col: 'var(--sim-series-1-ink, var(--sim-series-1))' });
    });
    return { svg: s, h };
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const at = (d) => (fr == null ? null : fr + d);
    const P = st.portrait, T = textOf(st), f = this._frame(st), S = this._strip(st, f);
    const tag = P ? T.tag : 28;
    // b2: the tie runs along y = 4 and its words sit over the y-axis there: that number steps aside.
    let svg = plane(f, step === 1 ? { hideNumbers: { y: [PR[1]] } } : {});
    if (step === 0) {
      const tb = this._table(st, S, at(0.4));
      svg += narr('table', fade(at(0), tb.svg));
      let pts = '';
      PTS.forEach(([x, y], i) => { pts += pop(at(0.4 + MOTION.project * i), dot(f, x, y)); });
      svg += narr('pts', pts);
    } else if (step === 1) {
      // Name: side beside the right arm near (2.3, 4.5); phone under the plane (no room right of the arm).
      const nx = P ? st.W / 2 : f.px(Math.sqrt(4.75)) + 16, ny = P ? f.bottom + tag * 1.2 : f.py(4.5) + tag * 0.36;
      svg += narr('curve', graph(f, fx, { from: -XTOP, to: XTOP, draw: at(0), dur: 1.4 })
        + fade(at(0.2), mathSvg(nx, ny, 'f(x) = x' + SQ, { size: tag, tone: 1, halo: true, anchor: P ? 'middle' : 'start' }).svg));
      const others = PTS.filter((p) => p[0] !== PR[0] && p[0] !== PL[0]);
      svg += narr('pts', others.map(([x, y]) => dot(f, x, y)).join(''));
      // The tie at the shared height, then the two lit points with their tags.
      const a = f.toPx(PL[0], PL[1]), b = f.toPx(PR[0], PR[1]), ring = 16;
      let tie = `<path d="M${f1(a.x + ring)} ${f1(a.y)}H${f1(b.x - ring)}" style="fill:none;stroke:var(--sim-accent);stroke-width:3;stroke-dasharray:8 7;stroke-linecap:round"/>`;
      // "same height" above the tie, centred near x = 1 but ending clear of the (2, 4) ring.
      const ts = P ? tag : 26, sw = textWidth('same height', ts);
      const scx = Math.min(f.px(1), b.x - ring - 10 - sw / 2);
      tie += txt(scx, a.y - 18, 'same height', { size: ts, col: 'var(--sim-accent)' });
      svg += narr('tie', fade(at(1.9), tie));
      // Coordinate tags just under their dots, on the outer side of each arm (inside the plane: x runs to +-4 on
      // the side frame); phone: inside the U under the tie (no room outside the arms at x -3..3).
      const ps = P ? tag : 26, cap = ps * 0.74;
      const tagPt = (Pt, side) => {
        const p = f.toPx(Pt[0], Pt[1]), s = esc(`(${num(Pt[0])}, ${num(Pt[1])})`);
        if (P) {
          const ty = p.y + 14 + cap, armX = Math.sqrt(f.vy(ty + 2));
          return side > 0 ? txt(f.px(armX) - 10, ty, s, { size: ps, anchor: 'end' }) : txt(f.px(-armX) + 10, ty, s, { size: ps, anchor: 'start' });
        }
        return txt(p.x + side * 18, p.y + 12 + cap, s, { size: ps, anchor: side > 0 ? 'start' : 'end' });
      };
      svg += narr(idOf(PR[0], PR[1]), pop(at(1.5), dot(f, PR[0], PR[1], { lit: true }) + tagPt(PR, 1)));
      svg += narr(idOf(PL[0], PL[1]), pop(at(1.7), dot(f, PL[0], PL[1], { lit: true }) + tagPt(PL, -1)));
    } else {
      svg += narr('curve', graph(f, fx, { from: -XTOP, to: XTOP }));
      let drops = '';
      DROPS.forEach((x, i) => { drops += project(f, [x, fx(x)], 'y', { draw: at(0.2 + 0.3 * i), dim: true }); });
      svg += narr('drops', `<g style="opacity:0.7">${drops}</g>`);
      // Chips: computed text. Side: stacked in the strip; phone: two lines under the plane.
      const lo = num(LOW);
      const domRow = { body: 'domain = all real numbers', plain: 'domain = all real numbers' };
      const ranBody = `range = [${lo}, ${SM(INF)})`, ranPlain = `range = [${lo}, ${INF})`;
      let dc, rc;
      if (P) {
        dc = chip(S.x, S.y, [{ ...domRow, size: tag, col: 'var(--sim-series-5-ink, var(--sim-series-5))' }], { w: S.w });
        rc = chip(S.x, S.y + dc.h + 8, [{ body: ranBody, plain: ranPlain, size: tag, col: 'var(--sim-series-3-ink, var(--sim-series-3))' }], { w: S.w });
      } else {
        dc = chip(S.x, S.y + 20, [
          { body: 'domain =', plain: 'domain =', size: 28, col: 'var(--sim-series-5-ink, var(--sim-series-5))' },
          { body: 'all real', plain: 'all real', size: 27 },
          { body: 'numbers', plain: 'numbers', size: 27 },
        ], { w: S.w });
        rc = chip(S.x, S.y + 20 + dc.h + 18, [
          { body: 'range =', plain: 'range =', size: 28, col: 'var(--sim-series-3-ink, var(--sim-series-3))' },
          { body: `[${lo}, ${SM(INF)})`, plain: `[${lo}, ${INF})`, size: 30 },
        ], { w: S.w });
      }
      svg += narr('dom-band', band(f, [-Infinity, Infinity], 'x', { draw: at(0) }) + fade(at(0.1), dc.svg));
      svg += narr('ran-band', band(f, [LOW, Infinity], 'y', { draw: at(1.2) }) + fade(at(1.3), rc.svg));
    }
    return { svg };
  }

  testState() {
    return { points: PTS, low: LOW, same: [PL, PR], focus: FOCUS_IDS };
  }
}
