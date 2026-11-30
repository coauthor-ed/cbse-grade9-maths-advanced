/**
 * ProjectionScene - blk-l04-s04 "Domain and range on a graph" (3 beats). SvgScene + kit SimPlaneSvg + shared/RelCast.
 * Plane x -3..4, y -1..5 on graph paper, equal units. Every foot, chip and band comes from the pairs / the segment
 * ends in code (domain = the first elements, range = the second elements, the segment's bands = its end values).
 *   b1 (STEP down) f = {(-1, 2), (0, 1), (2, 3)}: the three points with their tags (pts); dashed drops straight
 *      down to the x-axis draw one by one (0.5 s), feet dots on the x-axis (feet-x); chip "domain = {-1, 0, 2}" (dom).
 *   b2 (STEP across) the drops fade; dashed lines across to the y-axis, feet on the y-axis (feet-y); chip
 *      "range = {1, 2, 3}" (ran); the domain chip stays, dimmed.
 *   b3 (STEP segment) the points go; the segment from (-2, 1) to (3, 4) draws (seg) with filled end dots and
 *      tags; its x-band [-2, 3] (dom-band, tone 5) and y-band [1, 4] (ran-band, tone 3) pop in with a few faint
 *      drops (drops); chips "domain = [-2, 3]" and "range = [1, 4]" inside the dom-band / ran-band groups.
 * Side 680 x 420: plane left-centre, one chip column on the right. Phone 380 x 520: plane full width, chips under.
 * data-narr: pts pt-m1-2 pt-0-1 pt-2-3 feet-x dom feet-y ran seg drops dom-band ran-band.
 * Narration focus ids: pts feet-x dom feet-y ran seg dom-band ran-band.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { pointSvg, textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, textOf, arriving, planeFor, plane, graph, project, band, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MINUS = '\u2212';
const PAIRS = [[-1, 2], [0, 1], [2, 3]];
const uniq = (a) => [...new Set(a)].sort((p, q) => p - q);
const DOM = uniq(PAIRS.map((p) => p[0]));
const RAN = uniq(PAIRS.map((p) => p[1]));
// The segment from E0 to E1 (a graph): its projections are the intervals between the end values.
const E0 = [-2, 1], E1 = [3, 4];
const seg = (x) => E0[1] + (x - E0[0]) * (E1[1] - E0[1]) / (E1[0] - E0[0]);
const DOM_I = [Math.min(E0[0], E1[0]), Math.max(E0[0], E1[0])];
const RAN_I = [Math.min(E0[1], E1[1]), Math.max(E0[1], E1[1])];
const MIDX = (E0[0] + E1[0]) / 2;
const FOCUS_IDS = ['pts', 'feet-x', 'dom', 'feet-y', 'ran', 'seg', 'dom-band', 'ran-band'];

const num = (v) => (v < 0 ? MINUS : '') + fmtCoord(Math.abs(v));
const idOf = ([x, y]) => `pt-${String(x).replace('-', 'm')}-${String(y).replace('-', 'm')}`;
const f1 = (v) => v.toFixed(1);
const setTxt = (a) => `{${a.map(num).join(', ')}}`;
const intTxt = (a) => `[${num(a[0])}, ${num(a[1])}]`;
const at = (d, k) => (d == null ? null : d + k);
const fade = (d, inner) => (d == null ? inner : `<g class="spl-in" style="--d:${d.toFixed(2)}s">${inner}</g>`);
const pop = (d, inner) => (d == null ? inner : `<g class="spl-pop" style="--d:${d.toFixed(2)}s">${inner}</g>`);
const out = (d, inner) => (d == null ? '' : `<g class="pj-out" style="--d:${d.toFixed(2)}s">${inner}</g>`);

const CSS = `
svg .pj-out { animation: pj-out 0.5s ease forwards; animation-delay: var(--d, 0s); }
@keyframes pj-out { from { opacity: 1; } to { opacity: 0; } }
svg .pj-grow-x { animation: pj-grow-x 0.5s ease-out backwards; animation-delay: var(--d, 0s); }
svg .pj-grow-y { animation: pj-grow-y 0.5s ease-out backwards; animation-delay: var(--d, 0s); }
@keyframes pj-grow-x { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes pj-grow-y { from { clip-path: inset(100% 0 0 0); } to { clip-path: inset(0 0 0 0); } }
@media (prefers-reduced-motion: reduce) { svg .pj-out { animation: none; opacity: 0; } svg .pj-grow-x, svg .pj-grow-y { animation: none; } }
`;

/** A chip: rounded paper box with rows [{ body, size, col }] (plain text, escaped by the caller). */
function chip(x, y, rows, o = {}) {
  const pad = 12, w = o.w ?? Math.max(...rows.map((r) => textWidth(r.body, r.size))) + pad * 2;
  const lh = rows.map((r) => r.size * 1.4), h = lh.reduce((s, v) => s + v, 0) + pad * 1.2;
  let s = `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.rim ?? 'var(--sim-label-muted)'};stroke-width:2;opacity:0.96"/>`;
  let cy = y + pad * 0.6;
  rows.forEach((r, i) => {
    cy += lh[i];
    s += `<text x="${f1(x + pad)}" y="${f1(cy - r.size * 0.3)}" style="fill:${r.col ?? 'var(--sim-label)'};font-size:${r.size}px;font-weight:700;white-space:pre">${r.body}</text>`;
  });
  return { svg: s, w, h };
}

const INK5 = 'var(--sim-series-5-ink, var(--sim-series-5))';
const INK3 = 'var(--sim-series-3-ink, var(--sim-series-3))';

export class ProjectionScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'A coordinate plane on graph paper. The points of f = {(-1, 2), (0, 1), (2, 3)} are plotted. Dashed lines drop from each point to the x-axis; the feet are at -1, 0 and 2, so the domain is {-1, 0, 2}. Dashed lines go across to the y-axis; the feet are at 2, 1 and 3, so the range is {1, 2, 3}. Then the segment from (-2, 1) to (3, 4): its projection on the x-axis is the band from -2 to 3, the domain [-2, 3]; on the y-axis the band from 1 to 4, the range [1, 4].';

  css() { return REL_CAST_CSS + CSS; }

  stageHeight(st) { return st.portrait ? 496 : 396; }

  _frame(st) {
    const f = st.portrait
      ? planeFor(st, [-3, 4], [-1, 5], { top: 22 })
      : planeFor(st, [-3, 5], [-1, 5], { right: 200, alignX: 1 });   // x to 5: the plane takes >= 60% of the side frame
    f.major = 1000;   // no heavier grid line every 5
    return f;
  }

  /** Chip slots: side = right column (domain above, range below); phone = two rows under the plane. */
  _chips(st, f) {
    const P = st.portrait, T = textOf(st);
    if (P) {
      const x = 14, w = st.W - 28, size = T.tag;
      const row = (name, val, col) => [{ body: `${name} = ${val}`, size, col }];
      const y0 = f.bottom + 2;
      return {
        dom: (val) => chip(x, y0, row('domain', val, INK5), { w }),
        ran: (val) => chip(x, y0 + size * 1.4 + 22, row('range', val, INK3), { w }),
      };
    }
    const x = f.rect.x + f.rect.w + 4, w = st.W - x - 12;
    const rows = (name, val, col) => [{ body: `${name} =`, size: 28, col }, { body: val, size: 32 }];
    const mid = f.plot.y + f.plot.h / 2;
    return {
      dom: (val) => chip(x, mid - 118, rows('domain', val, INK5), { w }),
      ran: (val) => chip(x, mid + 14, rows('range', val, INK3), { w }),
    };
  }

  /** The points of f with their coordinate tags, clear of the drops (axis 'x' / 'y') and of each other. */
  _points(f, T, axis, o = {}) {
    const boxes = [];
    const lines = PAIRS.map(([x, y]) => (axis === 'y' ? { P: [x, y], Q: [0, y] } : { P: [x, y], Q: [x, 0] }));
    lines.push({ P: [0, f.y0], Q: [0, f.y1] }, { P: [f.x0, 0], Q: [f.x1, 0] });
    return PAIRS.map((P, i) => {
      const ob = {};
      const g = pointSvg(f, P[0], P[1], { tone: 1, r: 8, lit: true, tag: o.tags === false ? null : true, size: T.tag, avoid: [...lines, ...boxes], out: ob });
      if (ob.box) boxes.push(ob.box);
      return narr(idOf(P), pop(o.d == null ? null : o.d + 0.15 * i, g));
    }).join('');
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const T = textOf(st), f = this._frame(st), C = this._chips(st, f);
    // (0, 1) sits on the y-axis: its number 1 is hidden while the point shows (b1, b2).
    let svg = plane(f, step < 2 ? { hideNumbers: { y: PAIRS.filter((P) => P[0] === 0).map((P) => P[1]) } } : {});
    // A point on an axis: its drop lies on the axis, so its foot dot is drawn bigger to still read.
    const footR = (P) => (P[0] === 0 ? 13 : 6);
    if (step === 0) {
      let feet = '';
      PAIRS.forEach((P, i) => { feet += project(f, P, 'x', { draw: at(fr, 0.6 + 0.6 * i), r: footR(P) }); });
      svg += narr('feet-x', feet);
      svg += narr('pts', this._points(f, T, 'x', { d: at(fr, 0) }));
      svg += narr('dom', fade(at(fr, 2.5), C.dom(setTxt(DOM)).svg));
    } else if (step === 1) {
      let gone = '';
      PAIRS.forEach((P) => { gone += project(f, P, 'x', { r: footR(P) }); });
      svg += out(at(fr, 0), gone);
      let feet = '';
      PAIRS.forEach((P, i) => { feet += project(f, P, 'y', { draw: at(fr, 0.6 + 0.6 * i), r: footR(P) }); });
      svg += narr('feet-y', feet);
      svg += narr('pts', this._points(f, T, 'y'));
      svg += narr('dom', C.dom(setTxt(DOM)).svg, { dim: true });
      svg += narr('ran', fade(at(fr, 2.5), C.ran(setTxt(RAN)).svg));
    } else {
      svg += out(at(fr, 0), this._points(f, T, 'x', { tags: false }));
      // A few faint drops from the segment to both axes (the ends and the middle).
      let drops = '';
      // (The lower end's drop to the x-axis is left out: its band end dot sits right under it, and its tag goes there.)
      [E0[0], MIDX, E1[0]].forEach((x, i) => {
        if (x !== E0[0]) drops += project(f, [x, seg(x)], 'x', { draw: at(fr, 1.6 + 0.2 * i), foot: false });
        drops += project(f, [x, seg(x)], 'y', { draw: at(fr, 2.6 + 0.2 * i), foot: false });
      });
      svg += narr('drops', `<g style="opacity:0.55">${drops}</g>`);
      // Bands grow from their low end over 0.5 s on arrival (clip tween); at rest otherwise.
      const grow = (d, k, inner) => (d == null ? inner : `<g class="pj-grow-${k}" style="--d:${d.toFixed(2)}s">${inner}</g>`);
      svg += narr('dom-band', grow(at(fr, 2.0), 'x', band(f, DOM_I, 'x')) + fade(at(fr, 2.3), C.dom(intTxt(DOM_I)).svg));
      svg += narr('ran-band', grow(at(fr, 3.0), 'y', band(f, RAN_I, 'y')) + fade(at(fr, 3.3), C.ran(intTxt(RAN_I)).svg));
      // The segment last so it sits on top: drawn on, filled end dots (both ends included) with tags.
      const lines = [{ P: E0, Q: E1 }, { P: [0, f.y0], Q: [0, f.y1] }, { P: [f.x0, 0], Q: [f.x1, 0] }, { P: E0, Q: [0, E0[1]] }, { P: E1, Q: [E1[0], 0] }, { P: E0, Q: [E0[0], 0] }];
      // The lower end's tag goes by hand: above-left of its dot (10+ px clear), off the x-band and the segment.
      const q0 = f.toPx(E0[0], E0[1]), ty = q0.y - 8 - 10 - T.tag * 0.14;
      const d0 = pointSvg(f, E0[0], E0[1], { tone: 1, r: 8, size: T.tag })
        + `<text x="${f1(q0.x + 4)}" y="${f1(ty)}" text-anchor="end" style="fill:var(--sim-series-1-ink, var(--sim-series-1));font-size:${T.tag}px;font-weight:700;stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round">${esc(`(${num(E0[0])}, ${num(E0[1])})`)}</text>`;
      const d1 = pointSvg(f, E1[0], E1[1], { tone: 1, r: 8, tag: true, size: T.tag, avoid: lines });
      svg += narr('seg', graph(f, seg, { from: E0[0], to: E1[0], ends: null, draw: at(fr, 0.5), dur: 1.0 })
        + pop(at(fr, 0.4), d0) + pop(at(fr, 1.5), d1));
    }
    return { svg };
  }

  testState() {
    return { pairs: PAIRS, domain: DOM, range: RAN, segment: [E0, E1], domI: DOM_I, ranI: RAN_I, focus: FOCUS_IDS };
  }
}
