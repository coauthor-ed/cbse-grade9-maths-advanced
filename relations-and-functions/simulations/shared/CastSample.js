/**
 * CastSample - the relations-and-functions cast sample sheet (every RelCast and kit part once; 5 beats).
 *   b1 arrow diagram f(x) = 2x from A = {1, 2, 3, 4} to B = {2, 4, 6, 8, 10}: arrows draw in, tag f(3) = 6,
 *      range bracket, codomain rim, 10 ringed.
 *   b2 two diagrams: square roots (1 forks: two images) and "the number before" (1 has no image); faults computed.
 *   b3 roster R = {(1, p), (2, q), (2, r), (3, p)}, first elements underlined, the repeated 2s lit; the identity
 *      relation on A = {2, 3, 4} (both ovals tone 1), its domain computed.
 *   b4 the plane: y = x^2 with domain and range bands, projections and a sweeping vertical line; y = 1/x with
 *      its break; [x] steps with filled and open end dots.
 *   b5 y = x^2 faint and its copy moved 1 up; working lines with a check row.
 * Not linked to a slide. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { faults, rangeOf, domainOf, imagesOf, elId, arId, fmtEl } from 'simulations/base/kit/SimMapSvg.js';
import { mathSvg, meetingsAt } from 'simulations/base/kit/SimPlaneSvg.js';
import {
  REL_CAST_CSS, MOTION, textOf, arriving, mapFor, rosterFor, setFor, planeFor, plane, graph, steps, project, band,
  sweep, shift, work, narr,
} from './RelCast.js';

const MAP = [0, 1, 2, 3, 4].map((i) => [{ idx: i, dwellMs: null }]);
const sq = (x) => x * x;
const A1 = [1, 2, 3, 4], B1 = [2, 4, 6, 8, 10];
const P1 = A1.flatMap((a) => B1.filter((b) => b === 2 * a).map((b) => [a, b]));
const A2 = [1, 4], B2 = [-2, -1, 1, 2];
const P2 = A2.flatMap((a) => B2.filter((b) => b * b === a).map((b) => [a, b]));
const A3 = [1, 2, 3, 4];
const P3 = A3.flatMap((a) => A3.filter((b) => b === a - 1).map((b) => [a, b]));
const R4 = [[1, 'p'], [2, 'q'], [2, 'r'], [3, 'p']];
const REP = R4.map((p, i) => (R4.filter((q) => q[0] === p[0]).length > 1 ? i : -1)).filter((i) => i >= 0);
const A5 = [2, 3, 4], P5 = A5.map((a) => [a, a]);
const g = (x) => sq(x) + 1;
const SQ = '\u00b2';
const KS = Array.from({ length: 19 }, (_, i) => -2.5 + i * 0.25);

const words = (a, n) => `${fmtEl(a)} has ${n === 0 ? 'no image' : n === 1 ? 'one image' : n + ' images'}`;

export class CastSample extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 640;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 5: MAP };
  static ARIA_LABEL = 'Cast sample. Arrow diagrams from set A to set B: f(x) = 2x with its range and codomain; a relation where 1 has two images and one where 1 has no image; a roster of ordered pairs with a repeated first element; the identity relation on A. Graphs: y = x squared with its domain and range, y = 1/x, the greatest integer function, and y = x squared moved 1 up, with working lines.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return (st.portrait ? [496, 616, 616, 1090, 820] : [396, 396, 396, 800, 560])[this.stepIndex] ?? 396; }

  _status(st, x, y, text, id, anchor = 'middle') {
    const s = textOf(st).tag;
    return narr(id, `<text x="${x}" y="${y}" text-anchor="${anchor}" style="fill:var(--sim-label);font-size:${s}px;font-weight:700">${esc(text)}</text>`);
  }

  paint(st) {
    const step = this.stepIndex, W = st.W, H = this.stageHeight(st), P = st.portrait, T = textOf(st);
    const fr = arriving(this, step) ? 0.2 : null;
    let svg = '';
    if (step === 0) {
      const rg = rangeOf(P1, B1), left = B1.filter((b) => !rg.includes(b));
      const after = fr == null ? null : fr + MOTION.arrow * P1.length;
      svg += mapFor(st, A1, B1, P1, {
        draw: fr, each: MOTION.arrow,
        lit: [arId(3, 6), elId('a', 3), elId('b', 6)], ring: left.map((b) => elId('b', b)),
        tags: [{ at: arId(3, 6), text: 'f(3) = 6', narr: 'tag-f3', draw: after }],
        braces: [{ side: 'b', members: rg, label: 'range', narr: 'range', draw: after }, { side: 'b', whole: true, label: 'codomain', narr: 'codomain', draw: after }],
      }).svg;
    } else if (step === 1) {
      const gap = 40, sh = T.tag * 1.8;
      const b1 = P ? { x: 0, y: 0, w: W, h: H / 2 - sh - gap / 2 } : { x: 0, y: 0, w: W / 2 - gap / 2, h: H - sh };
      const b2 = P ? { x: 0, y: H / 2 + gap / 2, w: W, h: H / 2 - sh - gap / 2 } : { x: W / 2 + gap / 2, y: 0, w: W / 2 - gap / 2, h: H - sh };
      const f2 = faults(A2, P2), f3 = faults(A3, P3);
      const fork = f2.manyImages[0], rest = f2.manyImages.slice(1);
      svg += mapFor(st, A2, B2, P2, {
        box: b1, ns: 'r-', size: P ? T.el : T.el * 0.9,
        lit: [elId('a', fork), ...imagesOf(fork, P2).map((b) => arId(fork, b))],
        dim: rest.flatMap((a) => imagesOf(a, P2).map((b) => arId(a, b))),
      }).svg;
      svg += this._status(st, b1.x + b1.w / 2, b1.y + b1.h + sh * 0.7, words(fork, imagesOf(fork, P2).length), 'st-fork');
      svg += mapFor(st, A3, A3, P3, { box: b2, ns: 's-', onA: true, size: P ? T.el : T.el * 0.9, warn: f3.noImage.map((a) => elId('a', a)) }).svg;
      const none = f3.noImage[0];
      svg += this._status(st, b2.x + b2.w / 2, b2.y + b2.h + sh * 0.7, words(none, 0), 'st-none');
    } else if (step === 2) {
      const r = rosterFor(st, R4, { x: 12, y: 6, litFirst: true, lit: REP, draw: fr });
      svg += r.svg;
      const top = r.h + 26, dw = P ? W : W * 0.6;
      const m = mapFor(st, A5, A5, P5, { onA: true, box: { x: 0, y: top, w: dw, h: H - top - (P ? T.tag * 2 : 0) } });
      svg += m.svg;
      const dom = domainOf(P5, A5);
      const sx = P ? W / 2 : dw + 16, sy = P ? H - T.tag * 0.6 : top + (H - top) / 2;
      svg += setFor(st, 'domain', dom, { x: sx, y: sy, anchor: P ? 'middle' : 'start', narr: 'domain' }).svg;
    } else if (step === 3) {
      const f1 = P ? planeFor(st, [-4, 4], [-1, 7], { ph: 380, labelEvery: 2 }) : planeFor(st, [-4, 4], [-1, 7], { right: W / 2, h: 420, labelEvery: 2 });
      const t2 = P ? f1.bottom + 8 + T.small * 1.4 : 0;
      const f2 = P ? planeFor(st, [-4, 4], [-4, 4], { top: t2, ph: 320, labelEvery: 2 }) : planeFor(st, [-4, 4], [-4, 4], { left: W / 2 + 10, h: 420, labelEvery: 2 });
      const t3 = P ? f2.bottom + 8 : Math.max(440, f1.bottom + T.small * 1.6);
      const f3 = P ? planeFor(st, [-3, 4], [-3, 3], { top: t3, ph: 300 }) : planeFor(st, [-3, 4], [-3, 3], { top: t3, h: 800 });
      svg += plane(f1) + band(f1, [-Infinity, Infinity], 'x', { label: 'domain', place: 'n', at: 0.2, narr: 'dom' });
      svg += band(f1, [0, Infinity], 'y', { label: 'range', place: 'e', at: 0.9, narr: 'ran' });
      svg += graph(f1, sq, { draw: fr, narr: 'sq' });
      svg += project(f1, [2, 4], 'x', { draw: fr == null ? null : fr + 0.7, narr: 'px' }) + project(f1, [2, 4], 'y', { draw: fr == null ? null : fr + 1.2, narr: 'py' });
      const meets = meetingsAt(sq, 1.5).length;
      svg += sweep(f1, KS.filter((k) => k <= 1.5), { items: sq, draw: fr == null ? null : fr + 1.8, narr: 'vline', narrCount: 'count', countAt: { x: P ? W / 2 : (f1.plot.x + f1.plot.w / 2), y: f1.bottom + T.small * 0.9 } });
      const l1 = f1.toPx(-0.5, 5.0);
      svg += narr('sq-name', mathSvg(l1.x, l1.y, 'y = x' + SQ, { size: f1.text.label, tone: 1, halo: true, anchor: 'end' }).svg);
      svg += plane(f2) + graph(f2, (x) => 1 / x, { breaks: [0], draw: fr, narr: 'recip' });
      const l2 = f2.toPx(0.6, 3.2);
      svg += narr('recip-name', mathSvg(l2.x, l2.y, 'y = {1/x}', { size: f2.text.label, tone: 1, halo: true }).svg);
      svg += plane(f3) + steps(f3, { draw: fr, narr: 'floor' });
      const l3 = f3.toPx(-2.8, 2.3);
      svg += narr('floor-name', mathSvg(l3.x, l3.y, 'y = [x]', { size: f3.text.label, tone: 1, halo: true }).svg);
      this._meets = meets;
    } else {
      const f = P ? planeFor(st, [-3, 3], [-1, 10], { ph: 400, labelEvery: 2 }) : planeFor(st, [-3, 3], [-1, 10], { right: 340, h: 540, labelEvery: 2 });
      svg += plane(f);
      svg += shift(f, sq, 0, 1, { arrows: [-2, 0, 2], draw: fr, narr: { from: 'orig', to: 'moved', arrows: 'moves' } });
      const wx = P ? 16 : W - 330, wy = P ? f.bottom + 6 : 16, ww = P ? W - 32 : 316;
      const LINES = [
        { math: 'f(x) = x' + SQ, why: 'the first graph', narr: 'w1' },
        { math: 'g(x) = f(x) + 1', why: 'every point 1 up', narr: 'w2' },
        { math: `g(2) = 2${SQ} + 1`, why: 'put x = 2', narr: 'w3' },
        { math: `g(2) = ${g(2)}`, why: 'add', narr: 'w4' },
      ];
      const CHECK = { math: `(2, ${g(2)})`, why: `1 above (2, ${sq(2)})`, narr: 'check' };
      svg += work(st, wx, wy, ww, LINES, { stack: true, check: CHECK, fresh: fr == null ? null : 0, delay: fr == null ? 0 : fr + MOTION.shift + 0.3, narr: 'work' }).svg;
    }
    return { svg };
  }

  testState() {
    return { range: rangeOf(P1, B1), forks: faults(A2, P2).manyImages, none: faults(A3, P3).noImage, repeats: REP, meets: meetingsAt(sq, 1.5).length };
  }
}
