/**
 * NotFunctionGraphScene - blk-l04-s07 "The relation x = |y|" (3 beats). SvgScene + kit SimPlaneSvg + shared/RelCast.
 * One plane on graph paper, x -1..6, y -6..6 with UNEQUAL units (wave-2 rule: equal units give a plane < 40% of the
 * stage): the x unit is 2x the y unit on the side frame (1.5x on phones); axis numbers are true values, y every 2.
 * The x number 2 is left out under the line (b2).
 * R is computed in code: R = {(x, y) : x = |y|, x whole, 0 <= x <= 5}, so for each x the y values are x and -x
 * (one point at x = 0): 11 points. Meetings and counts come from meetingsAt on R; the domain chip from the
 * first elements of R. No answer is typed.
 *   b1 (STEP points) only (2, 2) (pt-2-2) and (2, -2) (pt-2-m2) land, lit, with coordinate tags (above / below
 *      their dots). Side strip: the rule label "R : x = |y|".
 *   b2 (STEP shape) all 11 points land left to right (pts); a faint dashed sideways V guide; the vertical line
 *      x = 2 draws down (vl) with its two meetings ringed; status "meets twice" (count) in the strip (phone:
 *      under the plane).
 *   b3 (STEP verdict) the domain feet on the x-axis at 0..5 pop in (dom, tone 5 dots) with the chip
 *      "domain = {0, 1, 2, 3, 4, 5}" (inside dom); the vertical line is hidden. Nothing else new.
 *   Cold landing (deep link, resume, Previous): each beat at rest.
 * Side 680 x 420: plane left, one chip column on the right. Phone 380 x 520: plane full height, chips under it.
 * data-narr: rule pts pt-<x>-<y> (minus as m) vl count dom.
 * Narration focus ids: pt-2-2 pt-2-m2 pts vl dom
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { pointSvg, meetingsAt, meetWords, textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, FRAME, textOf, stageFor, arriving, planeFor, plane, vline, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MINUS = '\u2212';
// x = |y| with x whole, 0 <= x <= 5: y = x or y = -x (one point when they agree), left to right.
const XS = [0, 1, 2, 3, 4, 5];
const PTS = [];
XS.forEach((x) => { [x, -x].forEach((y) => { if (!PTS.some((p) => p[0] === x && p[1] === y)) PTS.push([x, y + 0]); }); });
const K_LINE = 2;
const NAMED = meetingsAt(PTS, K_LINE).map((m) => [m.x, m.y]);   // (2, 2) and (2, -2)
const DOM = [...new Set(PTS.map((p) => p[0]))].sort((a, b) => a - b);
const XR = [-1, 6], YR = [-6, 6];
// Unequal units: the y unit is 1/s of the x unit (a frame built on y / s, then y mapped back to true values).
const SY = { side: 2, phone: 1.5 };
function stretchY(f, s) {
  const py = (y) => f.py(y / s), vy = (Y) => f.vy(Y) * s;
  return { ...f, y0: YR[0], y1: YR[1], py, vy, toPx: (x, y) => ({ x: f.px(x), y: py(y) }), toData: (X, Y) => ({ x: f.vx(X), y: vy(Y) }), labelEvery: { x: 1, y: 2 }, major: 1000 };
}
const FOCUS_IDS = ['pt-2-2', 'pt-2-m2', 'pts', 'vl', 'dom'];
const ACC = 'var(--sim-accent)';
const INK5 = 'var(--sim-series-5-ink, var(--sim-series-5))';
const INK1 = 'var(--sim-series-1-ink, var(--sim-series-1))';

const n1 = (v) => (Math.round(v * 10) / 10).toString();
const num = (v) => (v < 0 ? MINUS : '') + fmtCoord(Math.abs(v));
const ptId = ([x, y]) => 'pt-' + String(x).replace('-', 'm') + '-' + String(y).replace('-', 'm');
const isNamed = (P) => NAMED.some((Q) => Q[0] === P[0] && Q[1] === P[1]);
const at = (d, k) => (d == null ? null : d + k);
const inCls = (d) => (d == null ? {} : { cls: 'spl-in', delay: n1(d) });
const popCls = (d) => (d == null ? {} : { cls: 'spl-pop', delay: n1(d) });

const CSS = `
svg .vl-down { animation: vl-down 0.9s ease-out both; animation-delay: var(--d, 0s); }
@keyframes vl-down { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0 0 0 0); } }
@media (prefers-reduced-motion: reduce) { svg .vl-down { animation: none; clip-path: none; } }
`;

/** Text with a paper halo. */
function tagText(x, y, s, size, o = {}) {
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${o.anchor ?? 'middle'}" style="fill:${o.col ?? 'var(--sim-label)'};font-size:${size}px;font-weight:700;stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round">${s}</text>`;
}

/** A chip: rounded paper box with rows [{ body, size, col }] (plain text). */
function chip(x, y, rows, o = {}) {
  const pad = 12, w = o.w ?? Math.max(...rows.map((r) => textWidth(r.body, r.size))) + pad * 2;
  const lh = rows.map((r) => r.size * 1.4), h = lh.reduce((s, v) => s + v, 0) + pad * 1.2;
  const x0 = o.anchor === 'middle' ? x - w / 2 : x;
  let s = `<rect x="${n1(x0)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.rim ?? 'var(--sim-label-muted)'};stroke-width:2;opacity:0.96"/>`;
  let cy = y + pad * 0.6;
  rows.forEach((r, i) => {
    cy += lh[i];
    const tx = o.anchor === 'middle' ? x : x0 + pad;
    s += `<text x="${n1(tx)}" y="${n1(cy - r.size * 0.3)}" text-anchor="${o.anchor === 'middle' ? 'middle' : 'start'}" style="fill:${r.col ?? 'var(--sim-label)'};font-size:${r.size}px;font-weight:700;white-space:pre">${r.body}</text>`;
  });
  return { svg: s, w, h };
}

export class NotFunctionGraphScene extends SvgScene {
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.phone.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.phone.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'A coordinate plane on graph paper for the relation R = {(x, y) : x = |y|} with x a whole number from 0 to 5. First the points (2, 2) and (2, -2) are shown: x = 2 has two images. Then all 11 points of R appear; they make a V lying on its side, opening to the right, and the vertical line x = 2 meets the graph twice. Last, the feet on the x-axis at 0, 1, 2, 3, 4 and 5 show the domain {0, 1, 2, 3, 4, 5}.';

  css() { return REL_CAST_CSS + CSS; }

  stageHeight(st) { return stageFor(st); }

  /** The same plane every beat; side: a right strip for the chip column; phone: room under the plane. */
  _frame(st) {
    const s = st.portrait ? SY.phone : SY.side, yr = [YR[0] / s, YR[1] / s];
    return stretchY(st.portrait
      ? planeFor(st, XR, yr, { ph: 420, labelEvery: 1 })
      : planeFor(st, XR, yr, { right: 242, alignX: 0.5, labelEvery: 1 }), s);
  }

  /** "x = k" 8 px right of the line near its bottom end (never centred on the line). */
  _xTag(f, k, size) {
    const b = f.toPx(k, f.y0);
    return tagText(b.x + 8, b.y - size * 0.45, `x = ${num(k)}`, size, { col: ACC, anchor: 'start' });
  }

  /** Strip slots: side = the right column; phone = one row under the plane. */
  _slots(st, f, T) {
    if (st.portrait) {
      const y = Math.min(f.plot.y + f.plot.h + f.arrow + 10, stageFor(st) - 56);
      return { x: st.W / 2, rule: y + T.tag + 8, status: y + T.tag + 8, chipY: y, w: st.W - 28 };
    }
    const x0 = f.plot.x + f.plot.w + f.arrow + 30, w = st.W - x0 - 10;
    return { x: x0, rule: f.plot.y + 20, status: f.py(1.4), chipY: f.py(-1.4), w };
  }

  _rule(st, S, T, o = {}) {
    if (st.portrait) return narr('rule', tagText(S.x, S.rule, 'R : x = |y|', T.tag, { col: INK1 }), o);
    return narr('rule', tagText(S.x, S.rule, 'R : x = |y|', T.tag, { col: INK1, anchor: 'start' }), o);
  }

  /** Points of R; list = which points; tags on the named pair (above the upper one, below the lower one). */
  _points(f, T, list, o = {}) {
    return narr('pts', list.map((P, i) => {
      const lit = isNamed(P) && o.litNamed;
      let g = pointSvg(f, P[0], P[1], { tone: 1, r: 7, lit: true });
      if (lit && o.tags) {
        const q = f.toPx(P[0], P[1]), up = P[1] > 0;
        g += tagText(q.x + 16, up ? q.y - 24 : q.y + 24 + T.tag * 0.72, `(${num(P[0])}, ${num(P[1])})`, T.tag, { col: INK1 });
      }
      return narr(ptId(P), g, popCls(at(o.d, i * (o.each ?? 0.3))));
    }).join(''));
  }

  /** A faint dashed sideways V through the points: y = x and y = -x for x >= 0. */
  _guide(f, d) {
    const e = Math.min(f.x1 - 0.3, f.y1 - 0.3);
    const o = f.toPx(0, 0), a = f.toPx(e, e), b = f.toPx(e, -e);
    const g = `<path d="M${n1(a.x)} ${n1(a.y)}L${n1(o.x)} ${n1(o.y)}L${n1(b.x)} ${n1(b.y)}" style="fill:none;stroke:${INK1};stroke-width:3;stroke-dasharray:8 8;stroke-linecap:round;stroke-linejoin:round;opacity:0.3"/>`;
    return narr(null, g, inCls(d));
  }

  _count(st, S, T, o = {}) {
    const n = meetingsAt(PTS, K_LINE).length;
    return narr('count', tagText(S.x, S.status, meetWords(n), T.small + 4, { col: ACC, anchor: st.portrait ? 'middle' : 'start' }), o);
  }

  /** b3: domain feet on the x-axis (tone 5) + the chip, both inside dom. */
  _domain(st, f, S, T, d) {
    const c = 'var(--sim-series-5)';
    let feet = '';
    DOM.forEach((x, i) => {
      const q = f.toPx(x, 0);
      feet += narr(null, `<circle cx="${n1(q.x)}" cy="${n1(q.y)}" r="7" style="fill:${c};stroke:${INK5};stroke-width:2.5"/>`, popCls(at(d, 0.25 * i)));
    });
    const set = '{' + DOM.map(num).join(', ') + '}';
    const ch = st.portrait
      ? chip(S.x, S.chipY, [{ body: 'domain = ' + set, size: T.tag, col: INK5 }], { anchor: 'middle' })
      : chip(Math.min(S.x - 10, st.W - 6 - (textWidth(set, 26) + 24)), S.chipY, [{ body: 'domain =', size: 28, col: INK5 }, { body: set, size: 26 }]);
    return narr('dom', feet + narr(null, ch.svg, inCls(at(d, DOM.length * 0.25 + 0.2))));
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.25 : null;
    const T = textOf(st), f = this._frame(st), S = this._slots(st, f, T);
    // The vertical line runs through the x number 2 (b2): that number is left out; b3 hides the line.
    // (1, -1) sits on the x number 1 at these units: 1 is hidden while that point shows (b2, b3).
    let svg = plane(f, step === 0 ? {} : { hideNumbers: { x: step === 1 ? [K_LINE, 1] : [1] } });

    if (step === 0) {
      svg += this._points(f, T, NAMED, { litNamed: true, tags: true, d: fr });
      svg += this._rule(st, S, T, inCls(at(fr, 0.9)));
    } else if (step === 1) {
      svg += this._guide(f, at(fr, PTS.length * 0.15 + 0.1));
      svg += this._points(f, T, PTS, { d: fr, each: 0.15 });
      const d = at(fr, PTS.length * 0.15 + 0.6);
      const line = vline(f, K_LINE, { items: PTS, count: false, label: false, size: T.small }) + this._xTag(f, K_LINE, T.small);
      svg += d == null ? narr('vl', line) : narr('vl', line, { cls: 'vl-down', delay: n1(d) });
      if (!st.portrait) svg += this._rule(st, S, T);
      svg += this._count(st, S, T, inCls(at(d, 0.9)));
    } else {
      svg += this._guide(f, null);
      svg += this._points(f, T, PTS, {});
      svg += this._domain(st, f, S, T, fr);
      if (!st.portrait) svg += this._rule(st, S, T);
    }
    return { svg };
  }

  testState() {
    return { pairs: PTS, count: PTS.length, named: NAMED, meetsAt2: meetingsAt(PTS, K_LINE).length, domain: DOM, focus: FOCUS_IDS };
  }
}
