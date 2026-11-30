/**
 * FunctionMapScene - blk-l03-s01 "One arrow from each element" (3 beats). SvgScene + kit SimMapSvg + shared/RelCast.
 * A = {1, 2, 3, 4} (oval left, tone 1), B = {2, 4, 6, 8, 10} (oval right, tone 2), f(x) = 2x computed in code:
 * the arrows come from the pair list built from the formula, the range from rangeOf, the free element of B from it.
 *   b1 (STEP arrows) the two ovals; the four arrows draw in one by one (0.5 s each): 1 -> 2, 2 -> 4, 3 -> 6, 4 -> 8.
 *      Cold landing: all four drawn, at rest.
 *   b2 (STEP names) the arrow 3 -> 6 lit, every other arrow and element dimmed; tag "f(3) = 6" beside that arrow
 *      (clearest side; phone: above it); small tags "image" beside 6 and "pre-image" beside 3 (phone: under 3).
 *   b3 (STEP range) 10 plain with a soft accent ring (never red, never a cross); a bracket gathering {2, 4, 6, 8}
 *      outside B labelled "range"; the B oval rim dashed, labelled "codomain".
 * Phone: the one diagram fills the 380 x 520 portrait frame.
 * data-narr: oval-a oval-b arrows (all arrows) ar-3-6 tag-f3 a-3 b-6 (the "pre-image" / "image" tags carry a-3 / b-6
 *   too, so they light with their element) b-10 range (bracket + label); the codomain rim carries oval-b.
 * Narration focus ids: oval-a oval-b arrows ar-3-6 tag-f3 b-6 a-3 b-10 range.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { rangeOf, elId, arId } from 'simulations/base/kit/SimMapSvg.js';
import { REL_CAST_CSS, MOTION, textOf, arriving, mapFor } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const A = [1, 2, 3, 4], B = [2, 4, 6, 8, 10];
const fx = (x) => 2 * x;
// Pairs from the formula: one arrow from a to f(a), kept only when f(a) is in B.
const PAIRS = A.map((a) => [a, fx(a)]).filter((p) => B.includes(p[1]));
const RANGE = rangeOf(PAIRS, B);
const FREE = B.filter((b) => !RANGE.includes(b));
// The element the names beat picks.
const A0 = 3, B0 = fx(A0);
const AR0 = arId(A0, B0);

// Cue ids built by the kit (SimMapSvg) and the word tags: listed so focus-lint can read them.
const FOCUS_IDS = ['oval-a', 'ar-3-6', 'tag-f3', 'b-6', 'a-3', 'b-10'];

/** Wrap every arrow group (data-narr ars-<a>) in one data-narr="arrows" group. The kit draws ovals, then arrows,
 * then elements, so the arrows are one contiguous run. */
function wrapArrows(svg) {
  const i = svg.indexOf('<g data-narr="ars-');
  if (i < 0) return svg;
  const rest = svg.slice(i);
  const j = rest.search(/<g data-narr="[ab]-/);
  if (j < 0) return svg;
  return svg.slice(0, i) + '<g data-narr="arrows">' + rest.slice(0, j) + '</g>' + rest.slice(j);
}

export class FunctionMapScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Arrow diagram. Set A = {1, 2, 3, 4} on the left, set B = {2, 4, 6, 8, 10} on the right. Each element of A has one arrow to its double: 1 to 2, 2 to 4, 3 to 6, 4 to 8. f(3) = 6: 6 is the image of 3 and 3 is the pre-image of 6. No arrow ends at 10. The range is {2, 4, 6, 8}; the codomain is B.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return st.portrait ? 496 : 396; }

  /** Fixed room outside each oval, the same every beat (the picture never jumps): left for "pre-image"
   * (landscape), right for the range bracket and its label. */
  _layout(st) { return st.portrait ? { outerA: 8, outerB: 84 } : { outerA: 150, outerB: 115 }; }

  /** A small word tag ("image", "pre-image") beside an element, outside its oval (phone: an A element's tag sits
   * under it, the left margin being too narrow). */
  _word(st, L, id, text, narrId, delay) {
    const it = L.el(id);
    if (!it) return '';
    const S = id.startsWith('a-') ? L.a : L.b, left = S === L.a, size = textOf(st).tag;
    let x, y, anchor;
    if (st.portrait && left) { x = it.x; y = it.y + L.size * 0.36 + size * 1.3; anchor = 'middle'; }
    else {
      const d = (it.y - S.cy) / S.ry, edge = S.rx * Math.sqrt(Math.max(0, 1 - d * d));
      x = left ? S.cx - edge - L.size * 0.35 : S.cx + edge + L.size * 0.35; y = it.y + size * 0.36; anchor = left ? 'end' : 'start';
    }
    const t = `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" style="fill:var(--sim-label);font-size:${size}px;font-weight:700;stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round">${text}</text>`;
    const an = delay != null ? ` class="spl-in" style="--d:${delay.toFixed(2)}s"` : '';
    return `<g data-narr="${narrId}"${an}>${t}</g>`;
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const T = textOf(st);
    let o, words = null;
    if (step === 0) {
      o = { draw: fr, each: MOTION.arrow };
    } else if (step === 1) {
      const lit = [AR0, elId('a', A0), elId('b', B0)];
      o = { lit, focus: lit, tags: [{ at: AR0, text: `f(${A0}) = ${B0}`, size: T.tag, place: st.portrait ? 'above' : undefined, narr: `tag-f${A0}`, draw: fr }] };
      words = [
        [elId('b', B0), 'image', fr == null ? null : fr + 0.4],
        [elId('a', A0), 'pre-image', fr == null ? null : fr + 0.8],
      ];
    } else {
      o = {
        ring: FREE.map((b) => elId('b', b)),
        braces: [
          { side: 'b', members: RANGE, label: 'range', narr: 'range', draw: fr },
          { side: 'b', whole: true, label: 'codomain', narr: 'oval-b', draw: fr == null ? null : fr + 0.5 },
        ],
      };
    }
    const m = mapFor(st, A, B, PAIRS, { ...this._layout(st), ...o });
    let svg = wrapArrows(m.svg);
    // The word tags carry their element's id, so they light with it.
    for (const [id, text, d] of words ?? []) svg += this._word(st, m.L, id, text, id, d);
    return { svg };
  }

  testState() {
    return { focus: FOCUS_IDS, pairs: PAIRS, range: RANGE, free: FREE, image: B0, preimage: A0 };
  }
}
