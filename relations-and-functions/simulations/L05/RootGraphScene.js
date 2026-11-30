/**
 * RootGraphScene - blk-l05-s06 "The square root function" (3 beats). SvgScene + shared/RelCast plane parts.
 * f(x) = sqrt(x) computed in code: the points, the curve, the start of the domain (the smallest whole x the
 * formula accepts) and the lowest image all come from Math.sqrt. Plane x -1..10, y -1..4 (equal units;
 * phone x -1..9).
 *   b1 (STEP only) domain band from 0 to the right (filled dot at 0, arrow), the negative x-axis plainly dim;
 *      chip "x >= 0".
 *   b2 (STEP curve) points (0, 0), (1, 1), (4, 2), (9, 3) land (pts) with tags (O is (0, 0)), the curve draws
 *      on from O (curve), arrow at the right end.
 *   b3 (STEP parts) both bands [0, inf) (dom-band tone 5, ran-band tone 3) with filled dots at 0 and arrows;
 *      chips "domain = [0, inf)", "range = [0, inf)" in one row under the plane (each inside its band group).
 * Side 680 x 420: the plane is wide (11 x 5 units), so it spans the frame and the chips sit in one row under it.
 * Phone 380 x 520: plane full width with unequal units (y unit 2x the x unit, so the plane is over half the
 * frame height), x numbers every 2, chips under. No heavy grid lines (f.major 1000).
 * data-narr: dom-band, neg, only, pts, pt-0-0, pt-1-1, pt-4-2, pt-9-3, curve, ran-band.
 * Narration focus ids: dom-band pts curve ran-band.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, textOf, stageFor, arriving, planeFor, plane, graph, band, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MINUS = '\u2212', INF = '\u221e', GE = '\u2265', ROOT = '\u221a';
const fx = (x) => Math.sqrt(x);
const XS = [0, 1, 4, 9];
const PTS = XS.map((x) => [x, fx(x)]);
// Domain start: the smallest whole x in view where the formula gives a real number.
const LO = (() => { for (let x = -1; x <= 10; x++) if (Number.isFinite(fx(x))) return x; return null; })();
// Range start: the lowest image (the curve only rises from its first point).
const LOW = fx(LO);
const FOCUS_IDS = ['dom-band', 'pts', 'curve', 'ran-band'];

const SM = (s) => `<tspan style="font-family:'Sim Math', var(--sim-font), sans-serif">${s}</tspan>`;
const num = (v) => (v < 0 ? MINUS : '') + fmtCoord(Math.abs(v));
const idOf = (x, y) => `pt-${num(x).replace(MINUS, 'm')}-${num(y).replace(MINUS, 'm')}`;
const f1 = (v) => v.toFixed(1);
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';
const DOM_COL = 'var(--sim-series-5-ink, var(--sim-series-5))', RAN_COL = 'var(--sim-series-3-ink, var(--sim-series-3))';

/** A plane point: filled dot with a pale ring. */
function dot(f, x, y, o = {}) {
  const p = f.toPx(x, y), r = o.r ?? 8;
  let s = `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r + 6)}" style="fill:var(--sim-series-1);opacity:0.2"/>`;
  s += `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r)}" style="fill:var(--sim-series-1);stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
  return s;
}
/** Text with a paper halo. body is markup (already escaped). */
function txt(x, y, body, o = {}) {
  return `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${o.anchor ?? 'middle'}" style="fill:${o.col ?? 'var(--sim-label)'};font-size:${o.size}px;font-weight:${o.weight ?? 700};white-space:pre;${HALO}">${body}</text>`;
}
const pop = (d, inner) => (d == null ? inner : `<g class="spl-pop" style="--d:${d.toFixed(2)}s">${inner}</g>`);
const fade = (d, inner) => (d == null ? inner : `<g class="spl-in" style="--d:${d.toFixed(2)}s">${inner}</g>`);

/** A one-line chip: rounded paper box; body markup, plain for the width. */
function chip(x, y, body, plain, size, o = {}) {
  const padX = 14, w = o.w ?? textWidth(plain, size) + padX * 2, h = size * 1.55;
  const x0 = o.anchor === 'middle' ? x - w / 2 : x;
  let s = `<rect x="${f1(x0)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.rim ?? 'var(--sim-label-muted)'};stroke-width:2;opacity:0.96"/>`;
  s += `<text x="${f1(x0 + w / 2)}" y="${f1(y + h / 2 + size * 0.36)}" text-anchor="middle" style="fill:${o.col ?? 'var(--sim-label)'};font-size:${size}px;font-weight:700;white-space:pre">${body}</text>`;
  return { svg: s, w, h };
}

/**
 * Phone: unequal units. The y unit becomes k times the x unit (the plot grows down from its top); axis numbers
 * stay true values. Keeps the curve's shape honest (it still rises ever more slowly), only taller.
 */
function stretchY(f, k) {
  const uy = f.unit * k, plot = { ...f.plot, h: (f.y1 - f.y0) * uy };
  const py = (y) => plot.y + (f.y1 - y) * uy, vy = (Y) => f.y1 - (Y - plot.y) / uy;
  Object.assign(f, {
    plot, py, vy, uy,
    toPx: (x, y) => ({ x: f.px(x), y: py(y) }), toData: (X, Y) => ({ x: f.vx(X), y: vy(Y) }),
    oy: py(Math.min(Math.max(0, f.y0), f.y1)),
  });
  f.rect = { ...f.rect, h: plot.y + plot.h - f.rect.y + 40 };
  f.bottom = plot.y + plot.h + f.text.tick + 14;
  return f;
}

export class RootGraphScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph of f(x) = square root of x on graph paper. Only x of 0 or more has a real square root: the domain band starts at 0 with a filled dot and goes on to the right; the negative x-axis is dim. The points (0, 0), (1, 1), (4, 2), (9, 3) lie on the curve, which starts at O and rises more and more slowly. Both the domain and the range are [0, infinity).';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return stageFor(st); }

  _frame(st) {
    const f = st.portrait
      ? stretchY(planeFor(st, [-1, 9], [-1, 4], { top: 6 }), 2)
      : planeFor(st, [-1, 10], [-1, 4], { h: 326, alignX: 0.5 });
    f.major = 1000;
    if (st.portrait) f.labelEvery = { x: 2, y: 1 };
    return f;
  }

  /** Chip row: side = one row under the plane; phone = stacked under the plane. */
  _row(st, f) {
    return st.portrait ? { x: 14, y: f.bottom + 6, w: st.W - 28 } : { x: 14, y: Math.max(f.bottom + 4, 330), w: st.W - 28 };
  }

  /** Dim the negative x-axis: a paper veil over its stretch of the axis line. */
  _veil(f) {
    const a = f.toPx(f.x0, 0), b = f.toPx(0, 0);
    return `<path d="M${f1(a.x)} ${f1(a.y)}H${f1(b.x - 8)}" style="fill:none;stroke:var(--sim-bg-surface);stroke-width:9;opacity:0.72"/>`;
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const at = (d) => (fr == null ? null : fr + d);
    const P = st.portrait, T = textOf(st), f = this._frame(st), R = this._row(st, f);
    const tag = P ? T.tag : 28, cs = P ? T.tag + 2 : 30;
    const lo = num(LO), low = num(LOW);
    let svg = plane(f);
    if (step === 0) {
      svg += narr('neg', this._veil(f));
      const c = chip(P ? st.W / 2 : R.x + 10, R.y, `<tspan style="font-style:italic">x</tspan> ${SM(GE)} ${lo}`, `x ${GE} ${lo}`, cs + 4,
        { anchor: P ? 'middle' : null, col: DOM_COL, rim: 'var(--sim-series-5)' });
      svg += narr('dom-band', band(f, [LO, Infinity], 'x', { draw: at(0) }) + fade(at(0.5), c.svg));
    } else if (step === 1) {
      svg += narr('dom-band', band(f, [LO, Infinity], 'x'), { dim: true });
      svg += narr('curve', graph(f, fx, { from: LO, to: f.x1 - 0.3, ends: 'end', draw: at(1.8), dur: 1.4 }));
      let pts = '';
      PTS.forEach(([x, y], i) => {
        const p = f.toPx(x, y);
        // (0, 0) is O: no tag (the O label names it). Others: below-right (the curve rises above-right of
        // each point), the last one above-left so it stays inside the plane.
        let t = '';
        if (x !== LO) {
          const last = i === PTS.length - 1, s = esc(`(${num(x)}, ${num(y)})`);
          t = last ? txt(p.x - 14, p.y - 16, s, { size: tag, anchor: 'end' }) : txt(p.x + 12, p.y + tag * 0.8 + (P ? 2 : 8), s, { size: tag, anchor: 'start' });
        }
        pts += `<g data-narr="${idOf(x, y)}">${pop(at(0.2 + 0.4 * i), dot(f, x, y) + t)}</g>`;
      });
      svg += narr('pts', pts);
      const nm = `f(x) = ${SM(ROOT)}x`;
      // Side: in the open paper above the curve; phone: under the plane (the plane is too short to hold it).
      const n0 = P ? { x: st.W / 2, y: R.y + tag * 1.3 } : f.toPx(6, 3.5);
      svg += narr('name', fade(at(2.4), txt(n0.x, n0.y, nm, { size: tag + 4, anchor: P ? 'middle' : 'end', col: 'var(--sim-series-1-ink, var(--sim-series-1))' })));
    } else {
      svg += narr('curve', graph(f, fx, { from: LO, to: f.x1 - 0.3, ends: 'end' }), { dim: true });
      const dBody = `domain = [${lo}, ${SM(INF)})`, dPlain = `domain = [${lo}, ${INF})`;
      const rBody = `range = [${low}, ${SM(INF)})`, rPlain = `range = [${low}, ${INF})`;
      let dc, rc;
      if (P) {
        dc = chip(R.x, R.y, dBody, dPlain, cs, { w: R.w, col: DOM_COL, rim: 'var(--sim-series-5)' });
        rc = chip(R.x, R.y + dc.h + 8, rBody, rPlain, cs, { w: R.w, col: RAN_COL, rim: 'var(--sim-series-3)' });
      } else {
        const w = (R.w - 20) / 2;
        dc = chip(R.x, R.y, dBody, dPlain, cs, { w, col: DOM_COL, rim: 'var(--sim-series-5)' });
        rc = chip(R.x + w + 20, R.y, rBody, rPlain, cs, { w, col: RAN_COL, rim: 'var(--sim-series-3)' });
      }
      svg += narr('dom-band', band(f, [LO, Infinity], 'x', { draw: at(0) }) + fade(at(0.1), dc.svg));
      svg += narr('ran-band', band(f, [LOW, Infinity], 'y', { draw: at(1.0) }) + fade(at(1.1), rc.svg));
    }
    return { svg };
  }

  testState() {
    return { points: PTS, domainFrom: LO, rangeFrom: LOW, focus: FOCUS_IDS };
  }
}
