/**
 * ArrowMapScene-fails - blk-l03-s03 (3 beats, one per STEP): the two ways a relation fails to be a function.
 * b1 (two-images): diagram d1, A = {1, 4} to B = {-2, -1, 1, 2}, each element of A joined to its square roots
 *   (pairs computed: b * b === a). The arrows draw in; the fork (1 and its two arrows, found by faults()) is lit,
 *   4's two arrows dimmed. Status line under it: "1 has two images" (count computed).
 * b2 (no-image): diagram d2 replaces d1: a relation on A = {1, 2, 3, 4} (both ovals tone 1), x -> x - 1 (pairs
 *   computed, kept when x - 1 is in A): 2 -> 1, 3 -> 2, 4 -> 3 draw in; then 1 (faults().noImage) gets a soft
 *   warning ring, no arrow. Status line: "1 has no image".
 * b3 (two-rules): both diagrams smaller, side by side at 1280 (d2 left, d1 right, so (i) reads first), stacked on a
 *   phone (380 x 640). Each fault ringed in the warning token; two tags just above each A oval, by its ring:
 *   "(i) an image for each" by d2's ring (cond1), "(ii) never two" by d1's fork (cond2). Tags pop in.
 * data-narr ids: d1 (whole first diagram), fork (1 in d1 and its arrows), d2 (whole second diagram), none-1 (1 in d2),
 *   cond1, cond2; st-fork, st-none (status lines); kit ids inside: oval-a, a-<v>, b-<v>, ar-<a>-<b>, ars-<a>
 *   (b3: prefixed p- for d1, q- for d2).
 * Completion: none (watch; the prose carries the argument, the scene shows it).
 * Phone: one diagram per beat in b1 / b2 gets the whole 380 x 616 stage; b3 stacks both.
 * Narration focus ids: d1 fork d2 none-1 cond1 cond2
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { faults, imagesOf, elId, arId, arsId, fmtEl } from 'simulations/base/kit/SimMapSvg.js';
import { REL_CAST_CSS, FRAME, MOTION, arriving, mapFor, textOf, narr } from '../shared/RelCast.js';

// d1: square roots.
const A1 = [1, 4];
const B1 = [-2, -1, 1, 2];
const P1 = A1.flatMap((a) => B1.filter((b) => b * b === a).map((b) => [a, b]));
// d2: the number just before, a relation on A.
const A2 = [1, 2, 3, 4];
const P2 = A2.filter((a) => A2.includes(a - 1)).map((a) => [a, a - 1]);
const F1 = faults(A1, P1);
const F2 = faults(A2, P2);
const FORK = F1.manyImages[0];
const NONE = F2.noImage[0];

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Add a second focus id to one kit part (data-narr takes a space-separated list).
const tagAlso = (svg, kitId, id) => svg.replace(`data-narr="${kitId}"`, `data-narr="${kitId} ${id}"`);
const imageWords = (v, n) => `${fmtEl(v)} has ${n === 0 ? 'no image' : n === 1 ? 'one image' : n === 2 ? 'two images' : n + ' images'}`;

export class ArrowMapSceneFails extends SvgScene {
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.stacked.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.stacked.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Two arrow diagrams. First: A = {1, 4} and B = {\u22122, \u22121, 1, 2}, each element of A joined to its square roots: 1 to \u22121 and 1, 4 to \u22122 and 2, so 1 has two images. Second: a relation on A = {1, 2, 3, 4}, each element joined to the number just before it: 2 to 1, 3 to 2, 4 to 3; 1 has no arrow, no image. Then both side by side: (i) every element of A has an image, (ii) no element has more than one image.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return st.portrait ? FRAME.stacked.STAGE : FRAME.side.STAGE; }

  /** One status line, centred. */
  _status(st, x, y, text, id, delay) {
    const s = Math.round(textOf(st).label * (st.portrait ? 1.2 : 1));
    const o = delay != null ? { cls: 'spl-in', delay } : {};
    return narr(id, `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${s}px;font-weight:700">${esc(text)}</text>`, o);
  }

  /** A condition tag just above the A oval, starting at its left edge (upright text: book (i), (ii)). */
  _tag(st, L, text, id, delay, atY) {
    const s = textOf(st).tag, S = L.a;
    const y = atY ?? this._tagY(st, L);
    const o = delay != null ? { cls: 'spl-in', delay } : {};
    return narr(id, `<text x="${(S.cx - S.rx).toFixed(1)}" y="${y.toFixed(1)}" text-anchor="start" style="fill:var(--sim-warning);font-size:${s}px;font-weight:700">${esc(text)}</text>`, o);
  }

  _tagY(st, L) { return L.a.cy - L.a.ry - L.size * 0.42 - L.size * 0.95 - textOf(st).tag * 0.35; }

  _d1(st, o) {
    const forkArs = imagesOf(FORK, P1).map((b) => arId(FORK, b));
    const restArs = P1.filter((p) => p[0] !== FORK).map((p) => arId(p[0], p[1]));
    const m = mapFor(st, A1, B1, P1, {
      ...o, lit: [elId('a', FORK), ...forkArs], dim: o.dimRest ? restArs : [],
      warn: o.ringFork ? [elId('a', FORK)] : [],
    });
    const ns = o.ns ?? '';
    let svg = tagAlso(m.svg, ns + arsId(FORK), 'fork');
    svg = tagAlso(svg, ns + elId('a', FORK), 'fork');
    return { L: m.L, svg: narr('d1', svg) };
  }

  _d2(st, o) {
    const m = mapFor(st, A2, A2, P2, { ...o, onA: true, warn: o.ringNone ? [elId('a', NONE)] : [] });
    const svg = tagAlso(m.svg, (o.ns ?? '') + elId('a', NONE), 'none-1');
    return { L: m.L, svg: narr('d2', svg) };
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2), P = st.portrait, T = textOf(st);
    const W = st.W, H = this.stageHeight(st);
    const fr = arriving(this, step) ? 0.3 : null;
    const sh = T.label * 1.9;
    let svg = '';
    if (step === 0) {
      const box = { x: 0, y: 0, w: W, h: H - sh };
      const after = fr == null ? null : fr + MOTION.arrow * P1.length;
      const d = this._d1(st, { box, draw: fr, each: MOTION.arrow, dimRest: true, size: P ? T.el * 1.3 : undefined });
      svg += d.svg;
      svg += this._status(st, W / 2, H - sh * 0.35, imageWords(FORK, imagesOf(FORK, P1).length), 'st-fork', after);
    } else if (step === 1) {
      const box = { x: 0, y: 0, w: W, h: H - sh };
      const after = fr == null ? null : fr + MOTION.arrow * P2.length;
      const d = this._d2(st, { box, draw: fr, each: MOTION.arrow, ringNone: true, size: P ? T.el * 1.15 : undefined });
      svg += d.svg;
      svg += this._status(st, W / 2, H - sh * 0.35, imageWords(NONE, imagesOf(NONE, P2).length), 'st-none', after);
    } else {
      const gap = P ? 18 : 36, top = T.tag * 1.5;
      const half = P ? (H - gap) / 2 : (W - gap) / 2;
      const b2 = P ? { x: 0, y: top, w: W, h: half - top } : { x: 0, y: top, w: half, h: H - top };
      const b1 = P ? { x: 0, y: half + gap + top, w: W, h: half - top } : { x: half + gap, y: top, w: half, h: H - top };
      const size = P ? T.el * 0.92 : T.el * 0.9;
      const d2 = this._d2(st, { box: b2, ns: 'q-', size, ringNone: true });
      const d1 = this._d1(st, { box: b1, ns: 'p-', size, ringFork: true });
      svg += d2.svg + d1.svg;
      // Side by side: both tags on one baseline (the higher of the two).
      const ty = P ? undefined : Math.min(this._tagY(st, d1.L), this._tagY(st, d2.L));
      svg += this._tag(st, d2.L, '(i) an image for each', 'cond1', fr == null ? null : fr, ty);
      svg += this._tag(st, d1.L, '(ii) never two', 'cond2', fr == null ? null : fr + 0.6, ty);
    }
    return { svg };
  }

}
