/**
 * PlotPairsScene - blk-l04-s01 "Pairs become points" (3 beats). SvgScene + kit SimPlaneSvg + shared/RelCast.
 * One plane on graph paper, equal units (side x 0..5, phone x 0..6; y 0..6.5), quadrant I (all pairs positive).
 * f = {(1, 2), (2, 4), (3, 6)} is built in code from f(x) = 2x on {1, 2, 3}; every across / up path and every tag
 * comes from the pair's own numbers.
 *   b1 (STEP plane) the x-axis then the y-axis draw on (letters x, y at the arrow ends), O at the origin; an accent
 *      arrow goes 2 units across along the x-axis (tag "2 across", under the axis numbers), then 3 units up
 *      (tag "3 up"); the dot lands at (2, 3), tag "(2, 3)". Cold landing: all at rest.
 *   b2 (STEP plot) the across / up path and (2, 3) fade out; the points of f land one by one, each with its own
 *      across-then-up path flash (0.5 s) and its tag "(1, 2)", "(2, 4)", "(3, 6)". At rest: three tagged points.
 *   b3 (STEP graph) the three points bright, tags gone (the chip carries the numbers); the chip
 *      "f = {(1, 2), (2, 4), (3, 6)}" beside the plane (phone: under it), each pair lit like its point and in the
 *      same left-to-right order.
 * Side: the plane sits left-centre, the right strip holds the chip. Phone: plane full width, chip under it.
 * data-narr: axis-x axis-y origin across up pt-2-3 pt-1-2 pt-2-4 pt-3-6 pts roster (chips pair-0..2).
 * Narration focus ids: axis-x axis-y origin pt-2-3 across up pt-1-2 pt-2-4 pt-3-6 pts.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { pointSvg, fmtCoord, textWidth, planeFrame } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, textOf, arriving, planeFor, plane, rosterFor, narr, TEXT } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const fx = (x) => 2 * x;
const PAIRS = [1, 2, 3].map((x) => [x, fx(x)]);
const P0 = [2, 3];
const ptId = ([x, y]) => 'pt-' + String(x).replace('-', 'm') + '-' + String(y).replace('-', 'm');
const FOCUS_IDS = ['axis-x', 'axis-y', 'origin', 'pt-2-3', 'across', 'up', 'pt-1-2', 'pt-2-4', 'pt-3-6', 'pts'];
const ACC = 'var(--sim-accent)';
const INK = 'var(--sim-label)';
const n1 = (v) => (Math.round(v * 10) / 10).toString();

const CSS = `
svg .pp-out { animation: pp-out 0.5s ease forwards; animation-delay: var(--d, 0s); }
@keyframes pp-out { from { opacity: 1; } to { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { svg .pp-out { animation: none; opacity: 0; } }
`;

/** Text with a paper halo. */
function tagText(x, y, s, size, o = {}) {
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${o.anchor ?? 'middle'}" style="fill:${o.col ?? INK};font-size:${size}px;font-weight:700${o.italic ? ';font-style:italic' : ''};stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round">${s}</text>`;
}

/** A straight arrow p -> q (px) with a real head at q; o.draw (s) draws the shaft on, the head follows. */
function arrowSvg(p, q, o = {}) {
  const w = o.w ?? 5, al = o.al ?? 16, ah = o.ah ?? 9, col = o.col ?? ACC;
  const L = Math.hypot(q.x - p.x, q.y - p.y) || 1, dx = (q.x - p.x) / L, dy = (q.y - p.y) / L;
  const bx = q.x - dx * al, by = q.y - dy * al, nx = -dy, ny = dx;
  const dur = o.dur ?? 0.5;
  const sh = o.draw != null ? ` class="spl-draw" style="--d:${n1(o.draw)}s;--dur:${dur}s;` : ' style="';
  let svg = `<path pathLength="1" d="M${n1(p.x)} ${n1(p.y)}L${n1(bx + dx * 2)} ${n1(by + dy * 2)}"${sh}fill:none;stroke:${col};stroke-width:${w};stroke-linecap:round"/>`;
  const head = `<path d="M${n1(q.x)} ${n1(q.y)}L${n1(bx + nx * ah)} ${n1(by + ny * ah)}L${n1(bx - nx * ah)} ${n1(by - ny * ah)}Z" style="fill:${col};stroke:${col};stroke-width:2;stroke-linejoin:round"/>`;
  svg += o.draw != null ? `<g class="spl-in" style="--d:${n1(o.draw + dur * 0.85)}s">${head}</g>` : head;
  return svg;
}

const at = (d, k) => (d == null ? null : d + k);
const inCls = (d) => (d == null ? {} : { cls: 'spl-in', delay: n1(d) });
const popCls = (d) => (d == null ? {} : { cls: 'spl-pop', delay: n1(d) });

export class PlotPairsScene extends SvgScene {
  static WIDTH = 620;
  static HEIGHT = 440;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'A coordinate plane on graph paper with the x-axis across, the y-axis up and the origin O. The pair (2, 3) is the point reached by going 2 units across and then 3 units up. Then the points of f = {(1, 2), (2, 4), (3, 6)} are plotted one by one; these three points are the graph of f.';

  css() { return REL_CAST_CSS + CSS; }

  stageHeight(st) { return st.portrait ? 496 : 416; }

  /** The same plane every beat (the picture never jumps); room under it for the "2 across" row. */
  _frame(st) {
    let f;
    if (st.portrait) f = planeFor(st, [0, 6], [0, 6.5], { ph: 396 });
    else {
      // Side: x -1..5 takes about 60% of the 620 frame (top pad trimmed: the y letter sits beside its arrow tip).
      f = planeFrame({ x: 0, y: 0, w: 400, h: 384 }, [-1, 5], [0, 6.2], { size: TEXT.side.tick, pad: { t: 26 }, alignX: 0 });
      f.text = TEXT.side;
      f.bottom = f.plot.y + f.plot.h + TEXT.side.tick + 14;
    }
    f.major = 1000;   // no heavier grid line every 5
    return f;
  }

  /** The plane without its own axes and x / y / O: those are drawn here so each carries its id and draws on. */
  _paper(f) {
    let svg = plane(f, { xLabel: '', yLabel: '', originLabel: '' });
    svg = svg.replace(/<path d="[^"]*" style="fill:none;stroke:var\(--sim-label\);stroke-width:[\d.]+;stroke-linecap:round"\/>/, '');
    svg = svg.replace(/<path d="[^"]*" style="fill:var\(--sim-label\);stroke:var\(--sim-label\);stroke-width:2;stroke-linejoin:round"\/>/, '');
    return svg;
  }

  _axes(f, fr) {
    const P = f.plot, A = f.arrow, s = f.size;
    const xEnd = { x: P.x + P.w + A, y: f.oy }, yEnd = { x: f.ox, y: P.y - A };
    const o = { x: f.ox, y: f.oy };
    const xL = { x: P.x - A, y: f.oy };
    const ax = arrowSvg(o, xEnd, { col: INK, w: 3.5, al: 14, ah: 8, draw: fr, dur: 0.6 })
      + (f.x0 < 0 ? arrowSvg(o, xL, { col: INK, w: 3.5, al: 14, ah: 8, draw: fr, dur: 0.3 }) : '')
      + narr(null, tagText(xEnd.x + 7, f.oy + s * 0.34, 'x', s, { anchor: 'start', italic: true }), inCls(at(fr, 0.55)));
    const ay = arrowSvg(o, yEnd, { col: INK, w: 3.5, al: 14, ah: 8, draw: at(fr, 0.4), dur: 0.6 })
      + narr(null, f.x0 < 0 ? tagText(f.ox + 14, yEnd.y + s * 0.62, 'y', s, { anchor: 'start', italic: true }) : tagText(f.ox, yEnd.y - 7, 'y', s, { italic: true }), inCls(at(fr, 0.95)));
    const og = `<circle cx="${n1(f.ox)}" cy="${n1(f.oy)}" r="5" style="fill:${INK}"/>` + tagText(f.ox - 5, f.oy + s + 3, 'O', s, { anchor: 'end' });
    return narr('axis-x', ax) + narr('axis-y', ay) + narr('origin', og, popCls(at(fr, 1.0)));
  }

  /** Across then up from O to (x, y): px parts { across, up } (the up arrow stops short of the dot). */
  _path(f, [x, y], o = {}) {
    const O = f.toPx(0, 0), F = f.toPx(x, 0), Q = f.toPx(x, y);
    const stop = { x: Q.x, y: Q.y + 12 };
    return {
      across: arrowSvg(O, F, { w: o.w ?? 6, draw: o.draw, dur: o.dur }),
      up: arrowSvg(F, stop, { w: o.w ?? 6, draw: at(o.draw, o.dur ?? 0.5), dur: o.dur }),
    };
  }

  _point(f, P, T, o = {}) {
    let svg = pointSvg(f, P[0], P[1], { tone: 1, r: 7, lit: true, dim: o.dim });
    if (o.tag) {
      // Tag 10+ px clear of the dot: right of it, or left (o.side 'w') when the right is taken.
      const p = f.toPx(P[0], P[1]), w = o.side === 'w';
      svg += tagText(p.x + (w ? -20 : 20), p.y + T.tag * 0.36, `(${fmtCoord(P[0])}, ${fmtCoord(P[1])})`, T.tag, { anchor: w ? 'end' : 'start' });
    }
    return svg;
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.25 : null;
    const T = textOf(st), f = this._frame(st);
    let svg = this._paper(f) + this._axes(f, step === 0 ? fr : null);

    if (step === 0) {
      const [x, y] = P0, d = at(fr, 1.2);
      const pa = this._path(f, P0, { draw: d });
      const F = f.toPx(x, 0), M = f.toPx(x, y / 2);
      // "2 across" under the axis numbers, centred under the arrow; "3 up" right of the up arrow.
      const acrossTag = tagText((f.ox + F.x) / 2, f.oy + f.size + 12 + T.tag * 1.15, `${fmtCoord(x)} across`, T.tag, { col: ACC });
      const upTag = tagText(M.x + 14, M.y + T.tag * 0.36, `${fmtCoord(y)} up`, T.tag, { anchor: 'start', col: ACC });
      svg += narr('across', pa.across + narr(null, acrossTag, inCls(at(d, 0.4))));
      svg += narr('up', pa.up + narr(null, upTag, inCls(at(d, 0.9))));
      svg += narr(ptId(P0), this._point(f, P0, T, { tag: true }), popCls(at(d, 1.05)));
    } else if (step === 1) {
      if (fr != null) {
        // The path to (2, 3) and its dot fade out first.
        const pa = this._path(f, P0);
        svg += narr(null, pa.across + pa.up + this._point(f, P0, T), { cls: 'pp-out', delay: '0.1' });
      }
      PAIRS.forEach((P, i) => {
        const d = at(fr, 0.7 + i * 1.1);
        if (d != null) {
          const pa = this._path(f, P, { draw: d, dur: 0.25, w: 5 });
          svg += narr(null, pa.across + pa.up, { cls: 'pp-out', delay: n1(d + 0.85) });
        }
        // (2, 4) left of its dot: off the up-arrow to (3, 6).
        const g = this._point(f, P, T, { tag: true, side: P[0] === 2 ? 'w' : 'e' });
        svg += narr(ptId(P), g, popCls(at(d, 0.5)));
      });
    } else {
      svg += narr('pts', PAIRS.map((P) => narr(ptId(P), this._point(f, P, T))).join(''));
      const size = T.tag;
      let x, w, y;
      if (st.portrait) {
        x = 12; w = st.W - 24;
        const probe = rosterFor(st, PAIRS, { x, y: 0, w, name: 'f' });
        x = (st.W - probe.w) / 2;
        y = Math.min(f.bottom + 6, 496 - probe.h - 4);
        svg += rosterFor(st, PAIRS, { x, y, w, name: 'f', lit: [0, 1, 2], draw: fr, each: 0.3, size }).svg;
      } else {
        // Side: the chip column (about 35%) holds two tidy rows "f = {(1, 2), (2, 4)," / "(3, 6)}".
        const sz = 26, pr = (P) => `(${fmtCoord(P[0])}, ${fmtCoord(P[1])})`;
        const lit = (P) => `<tspan style="fill:var(--sim-accent)">${pr(P)}</tspan>`;
        const row1 = `f = {${lit(PAIRS[0])}, ${lit(PAIRS[1])},`, row2 = `${lit(PAIRS[2])}}`;
        const w1 = textWidth(`f = {${pr(PAIRS[0])}, ${pr(PAIRS[1])},`, sz);
        x = Math.min(f.plot.x + f.plot.w + f.arrow + 34, st.W - 6 - w1);
        y = f.plot.y + f.plot.h * 0.42;
        const x2 = x + textWidth('f = {', sz);
        svg += narr('roster', narr(null, tagText(x, y, row1, sz, { anchor: 'start' }), inCls(fr))
          + narr(null, tagText(x2, y + sz * 1.5, row2, sz, { anchor: 'start' }), inCls(at(fr, 0.3))));
      }
    }
    return { svg };
  }

  testState() {
    return { pairs: PAIRS, point: P0, ids: PAIRS.map(ptId), focus: FOCUS_IDS };
  }
}
