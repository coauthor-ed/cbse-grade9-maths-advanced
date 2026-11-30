/**
 * ArrowMapScene-domain - blk-l02-s03 "Domain / Range and codomain / Image and pre-image" (3 beats).
 * SvgScene + kit SimMapSvg + shared/RelCast. A = {1, 2, 3, 4} (oval left, tone 1), B = {3, 6, 8} (oval right,
 * tone 2), R = {(1, 3), (2, 6)}: the arrows come from the pair list; domain from domainOf, range from rangeOf,
 * the elements with no arrow (3, 4 in A; 8 in B) computed from them.
 *   b1 (STEP domain) the diagram with its 2 arrows; a bracket in A around 1 and 2 labelled "domain"; 3 and 4 plain
 *      with soft accent rings (never red, never a cross).
 *   b2 (STEP range) a bracket in B around 3 and 6 labelled "range"; the B rim dashed, labelled "codomain"; 8 ringed.
 *   b3 (STEP image) the arrow 2 -> 6 lit, the rest dimmed; tag "image" beside 6, "pre-image" beside 2 (phone: above them).
 * Phone (380 x 520): the ovals fill the frame; "domain" / "range" written just under their bracket's lower
 *   end (no leader); the word tags sit above
 *   their element.
 * Cold landing: each beat's finished picture at rest (draw delays only when arriving).
 * data-narr: oval-a oval-b arrows (all arrows) domain (bracket + label) a-3 a-4 range (bracket + label) b-8 ar-2-6
 *   a-2 b-6 (the word tags carry their element's id); the codomain rim carries oval-b.
 * Narration focus ids: domain a-3 a-4 range oval-b b-8 ar-2-6.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { rangeOf, domainOf, elId, arId } from 'simulations/base/kit/SimMapSvg.js';
import { REL_CAST_CSS, textOf, arriving, mapFor } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const A = [1, 2, 3, 4], B = [3, 6, 8];
const PAIRS = [[1, 3], [2, 6]];
const DOMAIN = domainOf(PAIRS, A);
const RANGE = rangeOf(PAIRS, B);
const NO_ARROW = A.filter((a) => !DOMAIN.includes(a));
const FREE = B.filter((b) => !RANGE.includes(b));
// The pair the image beat names.
const P0 = PAIRS[1], AR0 = arId(P0[0], P0[1]);

// Cue ids built by the kit (SimMapSvg) and the word tags: listed so focus-lint can read them.
const FOCUS_IDS = ['a-3', 'a-4', 'b-8', 'ar-2-6'];

/** Wrap every arrow group (data-narr ars-<a>) in one data-narr="arrows" group (kit order: ovals, arrows, elements). */
function wrapArrows(svg) {
  const i = svg.indexOf('<g data-narr="ars-');
  if (i < 0) return svg;
  const rest = svg.slice(i);
  const j = rest.search(/<g data-narr="[ab]-/);
  if (j < 0) return svg;
  return svg.slice(0, i) + '<g data-narr="arrows">' + rest.slice(0, j) + '</g>' + rest.slice(j);
}

export class ArrowMapSceneDomain extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Arrow diagram. Set A = {1, 2, 3, 4} on the left, set B = {3, 6, 8} on the right. R = {(1, 3), (2, 6)}: arrows from 1 to 3 and from 2 to 6. The domain is {1, 2}; 3 and 4 send no arrow. The range is {3, 6}; the codomain is all of B; 8 is in the codomain but not in the range. 6 is the image of 2, and 2 is the pre-image of 6.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return st.portrait ? 496 : 396; }

  /** Fixed room outside each oval, the same every beat (the picture never jumps): left for the domain bracket and
   * "pre-image", right for the range bracket and "codomain". */
  _layout(st) { return st.portrait ? { outerA: 22, outerB: 64 } : { outerA: 140, outerB: 140 }; }

  /** Phone: a bracket's word ("domain", "range") written just under the bracket's lower end, no leader, in the
   * bracket's data-narr group (the 380 frame has no room beside the ovals; "domain" sits in the gap under 2). */
  _under(st, L, side, members, text, narrId, delay) {
    const S = side === 'a' ? L.a : L.b, out = side === 'a' ? -1 : 1, size = textOf(st).tag;
    const its = S.items.filter((it) => members.includes(it.v));
    const bx = S.cx + out * (S.rx + L.size * 0.45), y1 = Math.max(...its.map((i) => i.y)) + L.size * 0.6;
    const y = y1 + size * 1.06, lead = '';
    const tx = bx - size * 0.25;
    const t = `<text x="${tx.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="start" style="fill:var(--sim-accent);font-size:${size}px;font-weight:700;stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round">${text}</text>`;
    const an = delay != null ? ` class="spl-in" style="--d:${delay.toFixed(2)}s"` : '';
    return `<g data-narr="${narrId}"${an}>${lead}${t}</g>`;
  }

  /** A small word tag beside an element, outside its oval (phone: above the element, centred on it). */
  _word(st, L, id, text, narrId, delay) {
    const it = L.el(id);
    if (!it) return '';
    const S = id.startsWith('a-') ? L.a : L.b, left = S === L.a, size = textOf(st).tag;
    let x, y, anchor;
    if (st.portrait) { x = it.x; y = it.y - L.size * 0.98; anchor = 'middle'; }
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
    const later = (s) => (fr == null ? null : fr + s);
    const ph = !!st.portrait;
    let o, words = null, under = null;
    if (step === 0) {
      o = {
        ring: NO_ARROW.map((a) => elId('a', a)),
        braces: [{ side: 'a', members: DOMAIN, label: ph ? null : 'domain', narr: 'domain', draw: fr }],
      };
      if (ph) under = ['a', DOMAIN, 'domain', 'domain', fr];
    } else if (step === 1) {
      if (ph) under = ['b', RANGE, 'range', 'range', fr];
      o = {
        ring: FREE.map((b) => elId('b', b)),
        braces: [
          { side: 'b', members: RANGE, label: ph ? null : 'range', narr: 'range', draw: fr },
          { side: 'b', whole: true, label: 'codomain', narr: 'oval-b', draw: later(0.5) },
        ],
      };
    } else {
      const lit = [AR0, elId('a', P0[0]), elId('b', P0[1])];
      o = { lit, focus: lit };
      words = [
        [elId('b', P0[1]), 'image', later(0.3)],
        [elId('a', P0[0]), 'pre-image', later(0.7)],
      ];
    }
    const m = mapFor(st, A, B, PAIRS, { ...this._layout(st), ...o });
    let svg = wrapArrows(m.svg);
    for (const [id, text, d] of words ?? []) svg += this._word(st, m.L, id, text, id, d);
    if (under) svg += this._under(st, m.L, ...under);
    return { svg };
  }

  testState() {
    return { focus: FOCUS_IDS, pairs: PAIRS, domain: DOMAIN, range: RANGE, noArrow: NO_ARROW, free: FREE };
  }
}
