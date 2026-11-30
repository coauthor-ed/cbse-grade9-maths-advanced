/**
 * RuleTableScene - blk-l03-s07 "Rules in words" (3 beats, one per STEP). SvgScene + kit SimMapSvg + shared/RelCast.
 * Each rule is a small arrow diagram (plain letters, no faces) with its rule name and a verdict tag. At 1280 the
 * rules stand side by side in columns (the 680 x 396 stage has no room for three diagrams in rows); on a phone
 * (380 x 616) they stack in rows, rule name above, verdict at the right end of the name line.
 *   b1 (STEP words) row-house: students S1, S2, S3 to houses H1, H2 (S1 -> H1, S2 -> H2, S3 -> H1), verdict
 *      "function"; row-sport: students to sports P1, P2, P3 (S1 -> P1, S1 -> P2, S2 -> P3, S3 no arrow), verdict
 *      "not a function". Arrows draw in row by row; each verdict appears after its row's arrows.
 *   b2 (STEP second-set) row-square alone: A = {0, -1, 2}, each real number -> its square, the second set first
 *      "positive real numbers" (B holds the squares that are positive: 1, 4): -1 -> 1, 2 -> 4 draw, 0 gets a soft
 *      warning ring and no arrow, verdict "not a function"; then the set name swaps to "non-negative real
 *      numbers", 0 joins B, 0 -> 0 draws, the verdict turns to "function". Cold landing: the swapped, final state.
 *   b3 (STEP two-questions) all three rules small, final states; the faults of the sport rule ringed (from
 *      faults()); two tags across the top: q1 "an image for each?", q2 "only one?".
 * Computed: pairs from the lists / the formula, B of the square rule from the squares that pass the set test,
 *   verdicts from isFunction(), rings from faults().
 * data-narr ids: row-house row-sport row-square (whole rule groups), v-house v-sport v-square (verdicts), zero (0 in
 *   A of the square rule), set-name, q1, q2; kit ids inside with prefixes h- s- q- (oval-a, a-<v>, b-<v>,
 *   ar-<a>-<b>, ars-<a>; b2 square diagram unprefixed).
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Narration focus ids: row-house row-sport zero set-name q1 q2
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { faults, isFunction, elId } from 'simulations/base/kit/SimMapSvg.js';
import { REL_CAST_CSS, FRAME, MOTION, arriving, mapFor, textOf, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const ARR = '\u2192';
const STUDENTS = ['S1', 'S2', 'S3'];
const HOUSES = ['H1', 'H2'];
const SPORTS = ['P1', 'P2', 'P3'];
const HOUSE_PAIRS = [['S1', 'H1'], ['S2', 'H2'], ['S3', 'H1']];
const SPORT_PAIRS = [['S1', 'P1'], ['S1', 'P2'], ['S2', 'P3']];
// Each real number -> its square; the second set decides which squares are there.
// A listed 0, -1, 2 so each arrow runs straight across to its row in B (0, 1, 4): no crossings.
const SQ_A = [0, -1, 2];
const sq = (x) => x * x;
const squareRule = (inB) => {
  const B = [...new Set(SQ_A.map(sq))].filter(inB).sort((p, q) => p - q);
  return { B, pairs: SQ_A.map((a) => [a, sq(a)]).filter((p) => B.includes(p[1])) };
};
const POS = squareRule((v) => v > 0);
const NONNEG = squareRule((v) => v >= 0);
const ZERO = faults(SQ_A, POS.pairs).noImage[0];
const SPORT_FAULTS = faults(STUDENTS, SPORT_PAIRS);

const verdictOf = (A, pairs) => (isFunction(A, pairs) ? 'function' : 'not a function');
const inkOf = (A, pairs) => (isFunction(A, pairs) ? 'var(--sim-success)' : 'var(--sim-warning)');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Add a second focus id to one kit part (data-narr takes a space-separated list).
const tagAlso = (svg, kitId, id) => svg.replace(`data-narr="${kitId}"`, `data-narr="${kitId} ${id}"`);
const anim = (cls, d, dur) => (d == null ? {} : { cls, d, dur });

export class RuleTableScene extends SvgScene {
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.stacked.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.stacked.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Rules as arrow diagrams. Student to house: S1 to H1, S2 to H2, S3 to H1; every student has one image, a function. Student to sport: S1 to P1 and P2, S2 to P3, S3 has no arrow; not a function. Each real number to its square, from {0, \u22121, 2}: in the positive real numbers 0 has no image, not a function; in the non-negative real numbers 0 goes to 0, a function. Two questions: an image for each? Only one?';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return st.portrait ? FRAME.stacked.STAGE : FRAME.side.STAGE; }

  /** One line of text; a = { cls, d, dur } for an entrance (spl-in) or a shown-then-gone (spl-flash). */
  _text(x, y, text, size, o = {}) {
    const a = o.a ?? {};
    const cls = a.cls ? ` class="${a.cls}"` : '';
    const vars = a.cls ? `--d:${a.d.toFixed(2)}s;${a.dur != null ? `--dur:${a.dur.toFixed(2)}s;` : ''}` : '';
    return `<text${cls} x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${o.anchor ?? 'middle'}" style="${vars}fill:${o.ink ?? 'var(--sim-label)'};font-size:${Math.round(size)}px;font-weight:700">${esc(text)}</text>`;
  }

  _wrap(id, svg, a) {
    return narr(id, svg, a && a.cls ? { cls: a.cls, delay: a.d } : {});
  }

  /**
   * One rule: name, diagram, verdict. g = { box (whole cell), caption, A, B, pairs, ns, id, vid, size, warn,
   * draw, verdictAt, names (portrait: name left + verdict right on one line; landscape: name on top, verdict
   * under) }.
   */
  _rule(st, g) {
    const P = st.portrait, T = textOf(st), b = g.box;
    const cap = g.capSize ?? T.label, vs = g.vSize ?? T.tag;
    const head = P ? cap * 1.45 : cap * 1.55, foot = P ? 0 : vs * 1.6;
    const box = { x: b.x, y: b.y + head, w: b.w, h: b.h - head - foot };
    const m = mapFor(st, g.A, g.B, g.pairs, {
      box, names: false, size: g.size, ns: g.ns, warn: g.warn ?? [],
      ...(g.draw != null ? { draw: g.draw, each: MOTION.arrow } : {}),
    });
    let svg = this._text(P ? b.x + 8 : b.x + b.w / 2, b.y + cap * 1.0, g.caption, cap, { anchor: P ? 'start' : 'middle' });
    svg += m.svg;
    const va = g.verdictAt != null ? { cls: 'spl-in', d: g.verdictAt } : null;
    const vx = P ? b.x + b.w - 8 : b.x + b.w / 2, vy = P ? b.y + cap * 1.0 : b.y + b.h - vs * 0.45;
    svg += this._wrap(g.vid, this._text(vx, vy, verdictOf(g.A, g.pairs), vs, { anchor: P ? 'end' : 'middle', ink: inkOf(g.A, g.pairs) }), va);
    return { L: m.L, svg: narr(g.id, svg) };
  }

  _house(st, box, o = {}) {
    return this._rule(st, { box, caption: `student ${ARR} house`, A: STUDENTS, B: HOUSES, pairs: HOUSE_PAIRS, ns: 'h-', id: 'row-house', vid: 'v-house', ...o });
  }

  _sport(st, box, o = {}) {
    const warn = o.faults ? [...SPORT_FAULTS.noImage, ...SPORT_FAULTS.manyImages].map((v) => elId('a', v)) : [];
    return this._rule(st, { box, caption: `student ${ARR} sport`, A: STUDENTS, B: SPORTS, pairs: SPORT_PAIRS, ns: 's-', id: 'row-sport', vid: 'v-sport', warn, ...o });
  }

  /** The square rule alone (b2): positive first, then non-negative; at rest the final state. */
  _squareFull(st, fr) {
    const P = st.portrait, T = textOf(st), W = st.W, H = this.stageHeight(st);
    const cap = T.label, size = P ? T.el * 1.15 : T.el, vs = T.tag * (P ? 1.2 : 1.05);
    const box = P ? { x: 0, y: cap * 1.7, w: W, h: H - cap * 1.7 - 150 } : { x: 0, y: cap * 1.6, w: W * 0.64, h: H - cap * 1.6 - vs * 1.7 };
    // Timeline on arrival: -1 -> 1 and 2 -> 4, the ring on 0, "not a function", then the swap.
    const each = 0.6;
    const swap = fr == null ? null : fr + each * 5;
    const m = mapFor(st, SQ_A, NONNEG.B, NONNEG.pairs, {
      box, names: false, size,
      ...(fr != null ? { draw: fr, each, fresh: ['ar-m1-1', 'ar-2-4', '-', '-', '-', 'ar-0-0'] } : {}),
    });
    let dsvg = tagAlso(m.svg, elId('a', ZERO), 'zero');
    const newB = NONNEG.B.filter((v) => !POS.B.includes(v));
    if (fr != null) for (const v of newB) dsvg = dsvg.replace(`data-narr="${elId('b', v)}" style="`, `data-narr="${elId('b', v)}" class="spl-in" style="--d:${swap.toFixed(2)}s;`);
    let svg = dsvg;
    const L = m.L;
    // The no-image ring on 0, only while the second set is the positive real numbers.
    if (fr != null) {
      const it = L.el(elId('a', ZERO)), r = Math.max(it.w / 2 + L.size * 0.38, L.size * 0.8) + 2;
      svg += `<circle class="spl-flash" cx="${it.x.toFixed(1)}" cy="${it.y.toFixed(1)}" r="${r.toFixed(1)}" style="--d:${(fr + each * 2.2).toFixed(2)}s;--dur:${(swap - fr - each * 2.2).toFixed(2)}s;fill:none;stroke:var(--sim-warning);stroke-width:3.5"/>`;
    }
    // Rule name.
    svg = this._text(P ? W / 2 : box.x + box.w / 2, cap * 1.05, `real number ${ARR} its square`, cap) + svg;
    // The second set's name, beside (landscape) or under (phone) the B oval: two lines, the first word swaps.
    const S = L.b, ns = P ? T.tag * 1.2 : T.tag;
    const nx = P ? W - 8 : S.cx + S.rx + 16, anchor = P ? 'end' : 'start';
    const ny = P ? S.cy + S.ry + ns * 1.35 : S.cy - ns * 0.15;
    let name = '';
    if (fr != null) name += this._text(nx, ny, 'positive', ns, { anchor, a: { cls: 'spl-flash', d: 0, dur: swap } });
    name += this._text(nx, ny, 'non-negative', ns, { anchor, ink: 'var(--sim-accent)', a: anim('spl-in', swap) });
    name += this._text(nx, ny + ns * 1.32, 'real numbers', ns, { anchor });
    svg += narr('set-name', name);
    // Verdict: "not a function" while 0 has no image, then "function" once 0 -> 0 has drawn.
    const vx = P ? W / 2 : W / 2, vy = H - vs * 0.45;
    let v = '';
    if (fr != null) v += this._text(vx, vy, verdictOf(SQ_A, POS.pairs), vs, { ink: inkOf(SQ_A, POS.pairs), a: { cls: 'spl-flash', d: fr + each * 2.6, dur: swap - fr - each * 2.6 } });
    v += this._text(vx, vy, verdictOf(SQ_A, NONNEG.pairs), vs, { ink: inkOf(SQ_A, NONNEG.pairs), a: anim('spl-in', swap == null ? null : swap + each) });
    svg += narr('v-square', v);
    return narr('row-square', svg);
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2), P = st.portrait, T = textOf(st);
    const W = st.W, H = this.stageHeight(st);
    const fr = arriving(this, step) ? 0.3 : null;
    let svg = '';
    if (step === 0) {
      const gap = P ? 20 : 28;
      const half = P ? (H - gap) / 2 : (W - gap) / 2;
      const b1 = P ? { x: 0, y: 0, w: W, h: half } : { x: 0, y: 0, w: half, h: H };
      const b2 = P ? { x: 0, y: half + gap, w: W, h: half } : { x: half + gap, y: 0, w: half, h: H };
      const size = P ? T.el : T.el * 0.92;
      const t1 = fr == null ? null : fr + MOTION.arrow * HOUSE_PAIRS.length;
      const s0 = fr == null ? null : t1 + 0.6;
      const t2 = fr == null ? null : s0 + MOTION.arrow * SPORT_PAIRS.length;
      svg += this._house(st, b1, { size, draw: fr, verdictAt: t1 }).svg;
      svg += this._sport(st, b2, { size, draw: s0, verdictAt: t2 }).svg;
    } else if (step === 1) {
      svg += this._squareFull(st, fr);
    } else {
      const qs = P ? T.tag : T.tag, top = qs * 1.7;
      const gap = P ? 12 : 8;
      const n = 3, cell = P ? (H - top - gap * (n - 1)) / n : (W - gap * (n - 1)) / n;
      const boxOf = (i) => (P ? { x: 0, y: top + i * (cell + gap), w: W, h: cell } : { x: i * (cell + gap), y: top, w: cell, h: H - top });
      const size = P ? T.el * 0.8 : T.el * 0.8;
      const small = P ? {} : { capSize: T.small, vSize: T.tick };
      svg += this._rule(st, { box: boxOf(0), caption: 'house', A: STUDENTS, B: HOUSES, pairs: HOUSE_PAIRS, ns: 'h-', id: 'row-house', vid: 'v-house', size, ...small }).svg;
      const warn = [...SPORT_FAULTS.noImage, ...SPORT_FAULTS.manyImages].map((v) => elId('a', v));
      svg += this._rule(st, { box: boxOf(1), caption: 'sport', A: STUDENTS, B: SPORTS, pairs: SPORT_PAIRS, ns: 's-', id: 'row-sport', vid: 'v-sport', warn, size, ...small }).svg;
      svg += this._rule(st, { box: boxOf(2), caption: `x ${ARR} x\u00b2`, A: SQ_A, B: NONNEG.B, pairs: NONNEG.pairs, ns: 'q-', id: 'row-square', vid: 'v-square', size, ...small }).svg;
      const ya = qs * 1.05;
      const a1 = fr == null ? null : { cls: 'spl-in', d: fr };
      const a2 = fr == null ? null : { cls: 'spl-in', d: fr + 0.9 };
      if (P) {
        svg += this._wrap('q1', this._text(8, ya, 'an image for each?', qs, { anchor: 'start', ink: 'var(--sim-accent)' }), a1);
        svg += this._wrap('q2', this._text(W - 8, ya, 'only one?', qs, { anchor: 'end', ink: 'var(--sim-accent)' }), a2);
      } else {
        svg += this._wrap('q1', this._text(W * 0.3, ya, 'an image for each?', qs, { ink: 'var(--sim-accent)' }), a1);
        svg += this._wrap('q2', this._text(W * 0.74, ya, 'only one?', qs, { ink: 'var(--sim-accent)' }), a2);
      }
    }
    return { svg };
  }
}
