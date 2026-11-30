/**
 * VerticalLineScene - blk-l04-s03 "Two images, one above the other" (3 beats). SvgScene + kit SimPlaneSvg +
 * shared/RelCast. One plane on graph paper, equal units, x -1..5, y -3..3.
 * R is computed in code from y^2 = x for x in {0, 1, 4}: R = {(0, 0), (1, 1), (1, -1), (4, 2), (4, -2)}.
 * Every meeting and every count is computed with meetingsAt on R; no answer is typed.
 *   b1 (STEP two) the five points of R land one by one (pts); (1, 1) and (1, -1) lit and tagged with their
 *      coordinates, a short accent bracket beside them, tag "1 has two images" (side: right strip, with a
 *      dashed leader; phone: under the plane).
 *   b2 (STEP line) the vertical line x = 1 draws down (vl) with its meetings ringed; status "meets twice"
 *      (count) in the right strip (phone: under the plane).
 *   b3 (STEP test) the line sweeps across x = -1..5 in half steps (0.14 s each), each step's count shown in
 *      the status line (0, 1 at x = 0, 2 at x = 1 and x = 4, else 0); it rests on x = 4: "meets twice".
 *      Nothing else new. Cold landing (deep link, resume, Previous): each beat at rest.
 * Side: plane left-centre, one chip column on the right. Phone: plane full width, the status under it.
 * data-narr: pts pt-0-0 pt-1-1 pt-1-m1 pt-4-2 pt-4-m2 bracket vl count sweep.
 * Narration focus ids: pts pt-1-1 pt-1-m1 vl count
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { pointSvg, meetingsAt, meetWords } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, FRAME, textOf, stageFor, arriving, planeFor, plane, vline, sweep, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
// y^2 = x for x in {0, 1, 4}: each x gives y = +sqrt(x) and y = -sqrt(x) (one point when they agree).
const PTS = [];
[0, 1, 4].forEach((x) => { const r = Math.sqrt(x); [r, -r].forEach((y) => { if (!PTS.some((p) => p[0] === x && p[1] === y)) PTS.push([x, y + 0]); }); });
const XR = [-1, 6], YR = [-3, 3];   // x to 6: the plane takes >= 60% of the side frame
const K_LINE = 1, K_REST = 4;
const KS = []; for (let k = XR[0]; k <= XR[1] + 1e-9; k += 0.5) KS.push(k);
const TWO = meetingsAt(PTS, K_LINE).map((m) => [m.x, m.y]);   // the two images of 1: (1, 1) and (1, -1)
const ptId = ([x, y]) => 'pt-' + String(x).replace('-', 'm') + '-' + String(y).replace('-', 'm');
const FOCUS_IDS = ['pts', 'pt-1-1', 'pt-1-m1', 'vl', 'count'];
const ACC = 'var(--sim-accent)';
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const MINUS = String.fromCharCode(0x2212);

const CSS = `
svg .vl-down { animation: vl-down 0.9s ease-out both; animation-delay: var(--d, 0s); }
@keyframes vl-down { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0 0 0 0); } }
@media (prefers-reduced-motion: reduce) { svg .vl-down { animation: none; clip-path: none; } }
`;

/** Text with a paper halo. */
function tagText(x, y, s, size, o = {}) {
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${o.anchor ?? 'middle'}" style="fill:${o.col ?? 'var(--sim-label)'};font-size:${size}px;font-weight:700;${o.full ? 'opacity:1;' : ''}stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round">${s}</text>`;
}

const at = (d, k) => (d == null ? null : d + k);
const inCls = (d) => (d == null ? {} : { cls: 'spl-in', delay: n1(d) });
const popCls = (d) => (d == null ? {} : { cls: 'spl-pop', delay: n1(d) });

export class VerticalLineScene extends SvgScene {
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.phone.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.phone.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'A coordinate plane on graph paper with the points of R = {(0, 0), (1, 1), (1, -1), (4, 2), (4, -2)}. The point (1, 1) stands right above (1, -1): the element 1 has two images. The vertical line x = 1 meets the graph twice. Then a vertical line sweeps across the plane, counting its meetings; it rests on x = 4, where it also meets the graph twice.';

  css() { return REL_CAST_CSS + CSS; }

  stageHeight(st) { return stageFor(st); }

  /** The same plane every beat; side: a right strip for the status column; phone: room under the plane. */
  _frame(st) {
    const f = st.portrait
      ? planeFor(st, XR, YR, { ph: 390 })
      : planeFor(st, XR, YR, { right: 200, alignX: 0.2 });
    f.major = 1000;   // no heavier grid line every 5
    return f;
  }

  /** Where the status line (count) goes: right strip centre (side) or under the plane (phone). */
  /** "x = k" 8 px right of the line near its bottom end (never centred on the line). */
  _xTag(f, k, size) {
    const b = f.toPx(k, f.y0);
    return tagText(b.x + 8, b.y - size * 0.45, `x = ${String(k).replace('-', MINUS)}`, size, { col: ACC, anchor: 'start' });
  }

  _status(st, f, T) {
    if (st.portrait) return { x: st.W / 2, y: Math.min(f.bottom + T.small * 1.4, stageFor(st) - 10) };
    const x0 = f.plot.x + f.plot.w + f.arrow + 36;
    return { x: (x0 + st.W - 6) / 2, y: f.py(1.5) };
  }

  _points(f, T, lit, fr) {
    return narr('pts', PTS.map((P, i) => {
      const isTwo = TWO.some((Q) => Q[0] === P[0] && Q[1] === P[1]);
      let g = pointSvg(f, P[0], P[1], { tone: 1, r: 7, lit: true });
      if (lit && isTwo) {
        // The coordinates just right of the bracket, on the point's own row.
        const q = f.toPx(P[0], P[1]);
        g += tagText(q.x + 40, q.y + T.tag * (P[1] < 0 ? 1.0 : 0.2), `(${P[0]}, ${String(P[1]).replace('-', MINUS)})`, T.tag, { anchor: 'start' });
      }
      return narr(ptId(P), g, popCls(at(fr, i * 0.3)));
    }).join(''));
  }

  /** b1: the bracket beside (1, 1) .. (1, -1) and its tag. */
  _bracket(st, f, T, d) {
    const top = f.toPx(K_LINE, Math.max(...TWO.map((p) => p[1]))), bot = f.toPx(K_LINE, Math.min(...TWO.map((p) => p[1])));
    const bx = top.x + 26, tick = 10;
    let g = `<path d="M${n1(bx - tick)} ${n1(top.y)}H${n1(bx)}V${n1(bot.y)}H${n1(bx - tick)}" style="fill:none;stroke:${ACC};stroke-width:4;stroke-linecap:round;stroke-linejoin:round"/>`;
    const txt = `${K_LINE} has two images`;
    // The status line, no leader: right strip (two short rows) on the side, one row under the plane on phones.
    const s = this._status(st, f, T);
    const tag = st.portrait
      ? tagText(s.x, s.y, txt, T.tag, { col: 'var(--sim-label)', full: true })   // phone: normal text tone, full opacity
      : tagText(s.x, s.y - T.tag * 0.7, `${K_LINE} has`, T.tag, { col: ACC })
        + tagText(s.x, s.y + T.tag * 0.8, 'two images', T.tag, { col: ACC });
    return narr('bracket', narr(null, g, inCls(d)) + narr(null, tag, inCls(at(d, 0.3))));
  }

  _count(st, f, T, k, o = {}) {
    const s = this._status(st, f, T);
    const n = meetingsAt(PTS, k).length;
    return narr('count', tagText(s.x, s.y, meetWords(n), T.small + 4, { col: ACC }), o);
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.25 : null;
    const T = textOf(st), f = this._frame(st);
    let svg = plane(f);

    if (step === 0) {
      svg += this._points(f, T, true, fr);
      svg += this._bracket(st, f, T, at(fr, PTS.length * 0.3 + 0.3));
    } else if (step === 1) {
      const line = vline(f, K_LINE, { items: PTS, count: false, label: false, size: T.small }) + this._xTag(f, K_LINE, T.small);
      svg += fr == null ? narr('vl', line) : narr('vl', line, { cls: 'vl-down', delay: n1(fr) });
      svg += this._points(f, T, false, null);
      svg += this._count(st, f, T, K_LINE, inCls(at(fr, 0.9)));
    } else {
      const s = this._status(st, f, T);
      svg += narr('sweep', sweep(f, KS, { items: PTS, draw: fr, rest: K_REST, label: false, size: T.small + 4, countAt: s, narr: 'vl', narrCount: 'count' })
        + narr(null, this._xTag(f, K_REST, T.small), inCls(at(fr, 0.14 * (KS.length - 1)))));
      svg += this._points(f, T, false, null);
    }
    return { svg };
  }

  testState() {
    return { pairs: PTS, two: TWO, counts: KS.map((k) => [k, meetingsAt(PTS, k).length]), focus: FOCUS_IDS };
  }
}
