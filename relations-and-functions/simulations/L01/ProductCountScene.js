/**
 * ProductCountScene - blk-l01-s05 "How many pairs" (3 beats). SvgScene + kit SimMapSvg + shared/RelCast.
 * A = {2, 4, 6} (oval left, tone 1), B = {1, 3} (oval right, tone 2), as in s04. A x B is computed in code as
 * every pair [a, b] (2's pairs first); arrows, counts and the subset count all come from that list.
 *   b1 (STEP count) the 6 arrows draw in grouped by element of A (2's two, then 4's, then 6's, 0.5 s each);
 *      the count chip (count) ticks "2 arrows", "4 arrows", "6 arrows" as each group ends, then
 *      "3 x 2 = 6" (n(A) x n(B) = n(A x B), all computed). Cold landing: arrows at rest, "3 x 2 = 6".
 *   b2 (STEP empty) B's elements fade out, the arrows retract, the B oval stays empty with "B = (empty set)"
 *      in it (oval-b); the count chip goes "6 pairs" -> "0 pairs: A x (empty) = (empty)". Cold landing: end.
 *   b3 (STEP subsets) the 6 arrows back, thin and dimmed; a row of 6 plain pair pills (pairs) under the diagram;
 *      each pill lights (accent tint) one after another (0.5 s each) while the chip (subsets) doubles 2, 4, 8,
 *      16, 32, 64; ends "2^6 = 64 subsets" (computed 2 ** 6). No dots, no key (fix 2026-11-20).
 * Phone: the diagram on top of the 380 x 496 stage; pills in 2 rows of 3 under it, then the chip.
 * b2 "B = (empty)" sits under the B oval (inside it is too narrow).
 * data-narr: oval-a oval-b a-<v> b-<v> ar-<a>-<b> ars-<a>; count; pairs (chip row, chips pc-<i>); subsets
 * Narration focus ids: oval-a count oval-b subsets
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, FRAME, MOTION, textOf, arriving, mapFor, stageFor } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const A = [2, 4, 6], B = [1, 3];
const X = '\u00d7', EMPTY = '\u2205';
// The empty-set sign is not in the body font: draw it in the vendored 'Sim Math' face.
const EMPTY_T = '<tspan style="font-family:\'Sim Math\', var(--sim-font), sans-serif">' + EMPTY + '</tspan>';
// A x B: every pair (a, b), a from A, b from B, in A order then B order.
const AB = A.flatMap((a) => B.map((b) => [a, b]));
// Ids the narration cues that the kit builds (focus-lint reads these literals).
const FOCUS_IDS = ['oval-a', 'oval-b'];
const NA = A.length, NB = B.length, NAB = AB.length;
// Running arrow counts as each element of A finishes its group: 2, 4, 6.
const RUN = A.map((_, i) => (i + 1) * NB);
// Subsets: each pair in or out, so the count doubles once per pair: 2, 4, ..., 2 ** NAB.
const DOUBLES = AB.map((_, i) => 2 ** (i + 1));
const SUBSETS = 2 ** NAB;
// A x (empty set): no b, so no pairs.
const AB_EMPTY = A.flatMap((a) => [].map((b) => [a, b]));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const f1 = (n) => n.toFixed(1);

const OWN_CSS = '\n'
  + '@keyframes pc-in { from { opacity: 0 } to { opacity: 1 } }\n'
  + '@keyframes pc-out { from { opacity: 1 } to { opacity: 0 } }\n'
  + '@keyframes pc-retract { from { stroke-dashoffset: 0 } to { stroke-dashoffset: 1 } }\n'
  + '.pc-in { animation: pc-in 0.2s ease-out var(--d, 0s) both; }\n'
  + '.pc-out { animation: pc-out 0.2s ease-in var(--e, 0s) forwards; }\n'
  + '.pc-fade { animation: pc-out 0.5s ease-in var(--e, 0s) forwards; }\n'
  + '.pc-retract [data-narr^="ar-"] path[pathLength="1"] { stroke-dasharray: 1 2; animation: pc-retract 0.55s ease-in var(--r, 0s) forwards; }\n'
  + '.pc-retract [data-narr^="ar-"] { animation: pc-out 0.55s ease-in var(--r, 0s) forwards; }\n';

export class ProductCountScene extends SvgScene {
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.phone.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.phone.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Arrow diagram of A \u00d7 B with A = {2, 4, 6} and B = {1, 3}. Each of the 3 elements of A sends 2 arrows: 3 \u00d7 2 = 6 pairs. If B is the empty set there are no arrows and A \u00d7 \u2205 = \u2205. Each of the 6 pairs is in a subset or not, so A \u00d7 B has 2 to the power 6 = 64 subsets.';

  css() { return REL_CAST_CSS + OWN_CSS; }

  stageHeight(st) { return stageFor(st); }

  /** Fixed boxes, the same every beat (the picture never jumps). Same map box as s04. */
  _box(st) {
    return st.portrait
      ? { map: { x: 6, y: 6, w: 368, h: 258 }, cy: 284, cx: 190, w: 380 }
      : { map: { x: 100, y: 6, w: 480, h: 240 }, cy: 260, cx: 340, w: 680 };
  }

  /** Rounded chip outline (w x h, top-left x, y). */
  _rect(x, y, w, h, size, o = {}) {
    const fill = o.plain ? 'var(--sim-bg-surface)' : 'color-mix(in oklab, var(--sim-accent) 10%, var(--sim-bg-surface))';
    const stroke = o.plain ? 'var(--sim-label-muted)' : 'var(--sim-accent)';
    return `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(size * 0.32)}" style="fill:${fill};stroke:${stroke};stroke-width:${o.plain ? 2 : 2.5}"/>`;
  }

  /**
   * A chip whose text changes in time: texts [{ text, body?, at (s) }]. Each value fades in at its time and out
   * at the next; with t == null only the last value is drawn (at rest). Width fits the widest value.
   */
  _ticker(cx, y, size, texts, t0) {
    const w = Math.max(...texts.map((v) => textWidth(v.text, size))) + size * 1.1, h = size * 1.55, x = cx - w / 2;
    const ty = y + h / 2 + size * 0.35;
    const line = (v) => `<text x="${f1(cx)}" y="${f1(ty)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${size}px;font-weight:700;white-space:pre">${v.body ?? esc(v.text)}</text>`;
    let g = this._rect(x, y, w, h, size);
    if (t0 == null) {
      g += line(texts[texts.length - 1]);
      return { svg: g, w, h };
    }
    texts.forEach((v, i) => {
      const inner = `<g class="pc-in" style="--d:${(t0 + v.at).toFixed(2)}s">${line(v)}</g>`;
      const next = texts[i + 1];
      g += next ? `<g class="pc-out" style="--e:${(t0 + next.at).toFixed(2)}s">${inner}</g>` : inner;
    });
    const wrap = `<g class="pc-in" style="--d:${(t0 + texts[0].at).toFixed(2)}s">${g}</g>`;
    return { svg: wrap, w, h };
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const T = textOf(st), bx = this._box(st), size = st.portrait ? T.el * 1.2 : 32;
    const big = st.portrait ? 26 : 34;
    const mo = { box: bx.map, size, ovalNarr: true };
    let svg = '';

    if (step === 0) {
      mo.draw = fr; mo.each = MOTION.arrow;
      svg += mapFor(st, A, B, AB, mo).svg;
      // A group ends when its last arrow (and head) is drawn.
      const texts = RUN.map((n, i) => ({ text: `${n} arrows`, at: MOTION.arrow * NB * (i + 1) }));
      texts.push({ text: `${NA} ${X} ${NB} = ${NAB}`, at: MOTION.arrow * NAB + 0.6 });
      const c = this._ticker(bx.cx, bx.cy, big, texts, fr);
      svg += `<g data-narr="count">${c.svg}</g>`;
    } else if (step === 1) {
      const rest = mapFor(st, A, B, AB_EMPTY, { ...mo, hidden: B.map((b) => `b-${b}`) });
      const L = rest.L;
      if (fr != null) {
        // Arriving: the full picture; B's elements fade out, then the arrows retract (end = the rest picture).
        const full = mapFor(st, A, B, AB, mo).svg;
        const r = fr + 0.6;
        let css = `.pc-retract{--r:${r.toFixed(2)}s}`;
        css += B.map((b) => `.pc-retract [data-narr="b-${b}"]{animation:pc-out 0.5s ease-in ${fr.toFixed(2)}s forwards}`).join('');
        svg += `<style>${css}</style><g class="pc-retract">${full}</g>`;
      } else {
        svg += rest.svg;
      }
      // "B = (empty)" under the empty B oval (the oval is too narrow for it), kept inside the frame.
      const ob = L.b, ew = textWidth('B = O', big), ex = Math.min(ob.cx, st.W - 10 - ew / 2), ey = ob.cy + ob.ry + big * 1.25;
      const eb = `<text x="${f1(ex)}" y="${f1(ey)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${big}px;font-weight:700">B = ${EMPTY_T}</text>`;
      const at = fr == null ? '' : ` class="pc-in" style="--d:${(fr + 1.3).toFixed(2)}s"`;
      svg += `<g data-narr="oval-b"><g${at}>${eb}</g></g>`;
      const texts = [
        { text: `${NAB} pairs`, at: 0 },
        { text: `${AB_EMPTY.length} pairs: A ${X} ${EMPTY} = ${EMPTY}`, body: `${AB_EMPTY.length} pairs: A ${X} ${EMPTY_T} = ${EMPTY_T}`, at: 1.3 },
      ];
      const c = this._ticker(bx.cx, bx.cy, big, texts, fr);
      svg += `<g data-narr="count">${c.svg}</g>`;
    } else {
      svg += `<g style="opacity:0.35">${mapFor(st, A, B, AB, { ...mo, width: 2 }).svg}</g>`;
      svg += this._subsets(st, bx, T, fr);
    }
    return { svg };
  }

  /** b3: the 6 pair chips, lit (tinted) one by one as the chip (subsets) doubles. */
  _subsets(st, bx, T, fr) {
    const size = st.portrait ? T.tag : 28, per = st.portrait ? 3 : NAB;
    const cw = Math.max(...AB.map((p) => textWidth(`(${p[0]}, ${p[1]})`, size))) + size * 0.8, ch = size * 1.5;
    const gap = st.portrait ? 14 : 12, rowH = ch + (st.portrait ? 12 : 0);
    const rw = per * cw + (per - 1) * gap, x0 = bx.cx - rw / 2, y0 = bx.cy + (st.portrait ? 0 : 4);
    let chips = '';
    AB.forEach((p, i) => {
      const col = i % per, row = Math.floor(i / per);
      const x = x0 + col * (cw + gap), y = y0 + row * rowH, mx = x + cw / 2;
      // Plain pill, then its tint (lit) as the count doubles for it: in or out, 2 choices per pair.
      let g = this._rect(x, y, cw, ch, size, { plain: true });
      const lit = this._rect(x, y, cw, ch, size);
      g += fr == null ? lit : `<g class="pc-in" style="--d:${(fr + MOTION.arrow * i).toFixed(2)}s">${lit}</g>`;
      g += `<text x="${f1(mx)}" y="${f1(y + ch / 2 + size * 0.35)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${size}px;font-weight:700">(${p[0]}, ${p[1]})</text>`;
      chips += `<g data-narr="pc-${i}">${g}</g>`;
    });
    let svg = `<g data-narr="pairs">${chips}</g>`;
    const rows = Math.ceil(NAB / per), yb = y0 + rows * rowH - (st.portrait ? 12 : 0) + (st.portrait ? 22 : 24);
    const B2 = big2(st);
    const sup = (b, e) => `${b}<tspan dy="${f1(-B2 * 0.42)}" style="font-size:${f1(B2 * 0.62)}px">${e}</tspan><tspan dy="${f1(B2 * 0.42)}"> </tspan>`;
    const texts = DOUBLES.map((n, i) => ({ text: `${n}`, at: MOTION.arrow * i }));
    const endText = `2${NAB} = ${SUBSETS} subsets`;
    texts.push({ text: endText, body: `${sup(2, NAB)}= ${SUBSETS} subsets`, at: MOTION.arrow * NAB + 0.3 });
    const c = this._ticker(bx.cx, yb, B2, texts, fr);
    svg += `<g data-narr="subsets">${c.svg}</g>`;
    return svg;
  }

  testState() {
    return { pairs: AB, count: NAB, nA: NA, nB: NB, run: RUN, emptyCount: AB_EMPTY.length, doubles: DOUBLES, subsets: SUBSETS, focus: FOCUS_IDS };
  }
}

/** Size of the doubling chip text. */
function big2(st) { return st.portrait ? 28 : 36; }
