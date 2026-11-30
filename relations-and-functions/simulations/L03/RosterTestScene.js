/**
 * RosterTestScene - blk-l03-s04 "The test on the pairs" (3 beats). SvgScene + kit SimMapSvg + shared/RelCast.
 * A = {1, 2, 3}, B = {p, q, r}. Two relations given in roster form; every mark is computed from the pair lists:
 * the first elements are read off the pairs, repeats and counts are counted, the arrows come from the pairs.
 *   b1 (STEP repeat) R = {(1, p), (2, q), (2, r), (3, p)} as four pair chips, first elements underlined; under it
 *      the row "first elements 1 2 2 3"; the two 2s ringed (warn) and the two chips with first element 2 lit;
 *      the arrow diagram below with the two arrows from 2 lit.
 *   b2 (STEP once-each) S = {(1, p), (2, q), (3, p)}; the row "first elements 1 2 3", each with one tick;
 *      the diagram below: 1 and 3 both go to p, p lit.
 *   b3 (STEP pair-test) no diagram; both rows: R with its repeated chips ringed and its two 2s ringed,
 *      tag "Test 2: no first element twice" under it; S with 1, 2, 3 ticked once each, tag "Test 1: each element
 *      of A once".
 * Landscape: roster on top, diagram filling the stage below (the approved cast layout). Phone 380 x 640: the same,
 *   stacked; R wraps to two lines.
 * data-narr: roster-r (R roster) firsts-r (R first-element row) twos-r (rings on the 2s + the arrows from 2)
 *   roster-s (S roster) firsts-s (S first-element row with ticks) p-s (element p of B in the S diagram)
 *   test1 test2 (the two tags); kit ids oval-a oval-b a-<v> b-<v> ar-<a>-<b> pair-<i> also present.
 * Narration focus ids: roster-r firsts-r twos-r roster-s firsts-s p-s test1 test2.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { faults, isFunction, elId, arId } from 'simulations/base/kit/SimMapSvg.js';
import { REL_CAST_CSS, MOTION, textOf, arriving, mapFor, rosterFor } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const A = [1, 2, 3], B = ['p', 'q', 'r'];
const R = [[1, 'p'], [2, 'q'], [2, 'r'], [3, 'p']];
const S = [[1, 'p'], [2, 'q'], [3, 'p']];
const TICK = '\u2713';

/** First elements of a pair list, how often each appears, and the indices of pairs whose first element repeats. */
function firstsOf(pairs) {
  const firsts = pairs.map((p) => p[0]);
  const count = new Map();
  for (const a of firsts) count.set(a, (count.get(a) ?? 0) + 1);
  const repeat = firsts.map((a, i) => (count.get(a) > 1 ? i : -1)).filter((i) => i >= 0);
  return { firsts, count, repeat };
}
const FR = firstsOf(R), FS = firstsOf(S);
const R_FAULT = faults(A, R), S_FAULT = faults(A, S);
// The element of A used twice in R, and the element of B that S hits more than once.
const TWICE = R_FAULT.manyImages[0];
const SHARED = B.find((b) => S.filter((p) => p[1] === b).length > 1);
// A's elements each counted once among S's first elements.
const ONCE = A.filter((a) => FS.count.get(a) === 1);

const f1 = (v) => v.toFixed(1);
const textW = (s, size) => s.length * size * 0.56;

export class RosterTestScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 640;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'A = {1, 2, 3}, B = {p, q, r}. R = {(1, p), (2, q), (2, r), (3, p)}: its first elements are 1, 2, 2, 3, so 2 has two images, q and r, and R is not a function. S = {(1, p), (2, q), (3, p)}: its first elements are 1, 2, 3, each element of A once, so S is a function although p is used twice. The test on the pairs: each element of A once as a first element, and no first element twice.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return st.portrait ? 616 : 396; }

  /** Frame numbers per orientation; fixed across beats so the roster and the row never jump. */
  _geo(st) {
    const P = !!st.portrait, W = P ? 380 : 680, H = this.stageHeight(st);
    return P
      ? { P, W, H, x: 10, rw: 360, rowGap: 36, mapTop: 146, outerA: 18, outerB: 18 }
      : { P, W, H, x: 12, rw: 656, rowGap: 46, mapTop: 116, outerA: 96, outerB: 96 };
  }

  /** A roster with its own data-narr id; ns renames the kit chip ids (pair-<i>) for a second roster. */
  _roster(st, pairs, o) {
    const r = rosterFor(st, pairs, o.ro);
    let svg = r.svg.replace('data-narr="roster"', 'data-narr="' + o.narr + '"');
    if (o.ns) svg = svg.replace(/data-narr="pair-/g, 'data-narr="' + o.ns + 'pair-');
    return { ...r, svg };
  }

  /** The row "first elements  1  2  2  3": numbers in accent; rings (warn) on the repeat, ticks on single uses. */
  _firstsRow(st, x, y, info, o) {
    const T = textOf(st), ls = T.small, ns = T.el * 0.9;
    const gapN = st.portrait ? 50 : 62;
    let s = `<text x="${f1(x)}" y="${f1(y)}" style="fill:var(--sim-label-muted);font-size:${ls}px;font-weight:700">first elements</text>`;
    const x0 = x + textW('first elements', ls) + (st.portrait ? 22 : 30);
    info.firsts.forEach((a, i) => {
      const cx = x0 + i * gapN, cy = y - ns * 0.36;
      const d = o.draw == null ? null : o.draw + i * 0.3;
      const an = d == null ? '' : ` class="spl-in" style="--d:${d.toFixed(2)}s"`;
      let g = `<text x="${f1(cx)}" y="${f1(y)}" text-anchor="middle" style="fill:var(--sim-accent);font-size:${f1(ns)}px;font-weight:800">${a}</text>`;
      if (o.ticks && info.count.get(a) === 1) {
        g += `<text x="${f1(cx + ns * 0.42)}" y="${f1(y - ns * 0.45)}" style="fill:var(--sim-success);font-size:${f1(ls)}px;font-weight:800">${TICK}</text>`;
      }
      s += `<g${an}>${g}</g>`;
      if (o.rings && info.repeat.includes(i)) {
        const rd = o.ringDraw == null ? null : o.ringDraw + 0.2 * info.repeat.indexOf(i);
        const ran = rd == null ? '' : ` class="spl-pop" style="--d:${rd.toFixed(2)}s"`;
        s += `<g data-narr="${o.ringNarr}"${ran}><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(ns * 0.66)}" style="fill:none;stroke:var(--sim-warning);stroke-width:3.5"/></g>`;
      }
    });
    return `<g data-narr="${o.narr}">${s}</g>`;
  }

  /** A test tag: an outlined pill, its number in accent, words in the label colour. */
  _tag(st, x, y, num, text, narrId, delay) {
    const T = textOf(st), size = st.portrait ? T.small : T.tag, h = size * 1.6;
    const w = (num.length + 1 + text.length) * size * 0.54 + size * 1.2;
    const an = delay == null ? '' : ` class="spl-in" style="--d:${delay.toFixed(2)}s"`;
    return `<g data-narr="${narrId}"${an}><rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(h / 2)}" style="fill:color-mix(in oklab, var(--sim-accent) 10%, var(--sim-bg-surface));stroke:var(--sim-accent);stroke-width:2.5"/>`
      + `<text x="${f1(x + size * 0.6)}" y="${f1(y + h * 0.5 + size * 0.36)}" style="fill:var(--sim-label);font-size:${size}px;font-weight:700"><tspan style="fill:var(--sim-accent);font-weight:800">${num}</tspan> ${text}</text></g>`;
  }

  _map(st, g, pairs, o) {
    const box = { x: 0, y: g.mapTop, w: g.W, h: g.H - g.mapTop - 14 };
    return mapFor(st, A, B, pairs, { box, outerA: g.outerA, outerB: g.outerB, ...o });
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const at = (t) => (fr == null ? null : fr + t);
    const g = this._geo(st);
    const rowY = (rh) => 6 + rh + g.rowGap;
    let svg = '';
    if (step === 0) {
      const lit = FR.repeat;
      const r = this._roster(st, R, { narr: 'roster-r', ro: { x: g.x, y: 6, w: g.rw, name: 'R', litFirst: true, lit, draw: fr } });
      svg += r.svg;
      // The row sits at a fixed height (R is the longer roster), so b2 keeps the same place.
      svg += this._firstsRow(st, g.x, g.P ? 116 : rowY(r.h), FR, { narr: 'firsts-r', rings: true, ringNarr: 'twos-r', draw: at(1.0), ringDraw: at(2.4) });
      const twoArs = R.filter((p) => p[0] === TWICE).map((p) => arId(p[0], p[1]));
      const m = this._map(st, g, R, { lit: [elId('a', TWICE), ...twoArs], draw: at(0.6), each: MOTION.arrow });
      svg += m.svg.replace('data-narr="ars-' + TWICE + '"', 'data-narr="twos-r"');
    } else if (step === 1) {
      const r = this._roster(st, S, { narr: 'roster-s', ro: { x: g.x, y: 6, w: g.rw, name: 'S', litFirst: true, draw: fr } });
      svg += r.svg;
      svg += this._firstsRow(st, g.x, g.P ? 116 : rowY(r.h), FS, { narr: 'firsts-s', ticks: true, draw: at(1.0) });
      const toShared = S.filter((p) => p[1] === SHARED).map((p) => arId(p[0], p[1]));
      const m = this._map(st, g, S, { lit: [elId('b', SHARED), ...toShared], draw: at(0.6), each: MOTION.arrow });
      svg += m.svg.replace('data-narr="' + elId('b', SHARED) + '"', 'data-narr="p-s"');
    } else {
      // Two blocks, R on top, S below, each: roster, first-element row, tag.
      const T = textOf(st);
      const top1 = g.P ? 56 : 6, top2 = g.P ? 352 : 204;
      const r = this._roster(st, R, { narr: 'roster-r', ro: { x: g.x, y: top1, w: g.rw, name: 'R', litFirst: true, ring: FR.repeat } });
      svg += r.svg;
      const y1 = top1 + r.h + g.rowGap;
      svg += this._firstsRow(st, g.x, y1, FR, { narr: 'firsts-r', rings: true, ringNarr: 'twos-r' });
      svg += this._tag(st, g.x, y1 + T.el * 0.75, 'Test 2:', 'no first element twice', 'test2', at(1.2));
      const s = this._roster(st, S, { narr: 'roster-s', ns: 's-', ro: { x: g.x, y: top2, w: g.rw, name: 'S', litFirst: true } });
      svg += s.svg;
      const y2 = top2 + s.h + g.rowGap;
      svg += this._firstsRow(st, g.x, y2, FS, { narr: 'firsts-s', ticks: true });
      svg += this._tag(st, g.x, y2 + T.el * 0.75, 'Test 1:', 'each element of A once', 'test1', at(0.4));
    }
    return { svg };
  }

  testState() {
    return {
      rFirsts: FR.firsts, sFirsts: FS.firsts, twice: TWICE, shared: SHARED, once: ONCE,
      rIsFunction: isFunction(A, R), sIsFunction: isFunction(A, S), rFault: R_FAULT, sFault: S_FAULT,
    };
  }
}
