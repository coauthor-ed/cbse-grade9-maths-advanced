/**
 * RelationOnSetScene - blk-l02-s05 "A relation on a set / Odd differences / Pairs both ways" (3 beats).
 * SvgScene + kit SimMapSvg + shared/RelCast. A = {1, 2, 3, 4} on both sides (onA: both ovals tone 1, both named A),
 * R = {(a, b) : a - b is odd}: the 16 pairs of A x A are tested in code ((a - b) odd); the 8 kept pairs are the arrows.
 * Order: both ovals 1, 2, 3, 4 (the same set in the same order; lead override). The arrows bow (0.13) so they do not
 * run on top of each other; ar-1-2 and ar-2-1 cross in the gap like an X.
 *   b1 (STEP on) the two ovals, both labelled A (oval-a, oval-b), the elements, no arrows.
 *   b2 (STEP pairs) arriving: 1's arrows then 2's draw lit (0.4 s each), then 3's and 4's draw normal; the chip
 *      "8 pairs" (count, the length of the computed pair list) pops in under the diagram. Cold landing: at rest.
 *   b3 (STEP back) ar-1-2 and ar-2-1 lit, the other 6 arrows dimmed; the tag "both in R" (both) in the clear lane
 *      just above the X of the two lit arrows (between their upper arms; no other arrow there), no leader.
 * Phone (380 x 520): the diagram fills the frame; the count chip sits in the strip under it.
 * data-narr: oval-a oval-b; a-<v>, b-<v>, ar-<a>-<b>, ars-<a> (kit); count; both.
 * Narration focus ids: oval-a oval-b ars-1 ars-2 count ar-1-2 ar-2-1.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { arId, arsId, elId } from 'simulations/base/kit/SimMapSvg.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, textOf, arriving, mapFor } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const SET = [1, 2, 3, 4];
const odd = (n) => Math.abs(n) % 2 === 1;
// Both ovals in the set's own order.
const LEFT = [...SET];
const RIGHT = [...SET];
const PAIRS = [];
for (const a of LEFT) for (const b of RIGHT) if (odd(a - b)) PAIRS.push([a, b]);
const LIT_FIRST = [1, 2];
// Arrows in draw order: 1's, 2's (lit), then 3's, 4's.
const ORDER = [...LIT_FIRST, ...SET.filter((v) => !LIT_FIRST.includes(v))]
  .flatMap((a) => PAIRS.filter((p) => p[0] === a).map((p) => arId(p[0], p[1])));
const LIT_B2 = PAIRS.filter((p) => LIT_FIRST.includes(p[0])).map((p) => arId(p[0], p[1]));
// The pair and its turn-back: (1, 2) and (2, 1), both checked against the list.
const BACK = [[1, 2], [2, 1]].filter(([a, b]) => PAIRS.some((p) => p[0] === a && p[1] === b));
const BACK_IDS = BACK.map(([a, b]) => arId(a, b));
const EACH = 0.4;
// The kit-built ids the slide cues (the kit makes them from elId / arId / arsId; listed so tools can read them).
const FOCUS_IDS = ['oval-a', 'oval-b', 'ars-1', 'ars-2', 'count', 'ar-1-2', 'ar-2-1', 'both'];

const halo = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';

export class RelationOnSetScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Arrow diagram of a relation on A = {1, 2, 3, 4}: A on the left and A again on the right. R = {(a, b) : a - b is odd} has 8 pairs: 1 goes to 2 and 4, 2 goes to 1 and 3, 3 goes to 2 and 4, 4 goes to 1 and 3. (1, 2) and (2, 1) are both in R.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return st.portrait ? 496 : 396; }

  /** The diagram box and the strip under it, the same every beat (the picture never jumps). */
  _layout(st) {
    return st.portrait
      ? { box: { x: 8, y: 6, w: 364, h: 396 }, strip: 404 }
      : { box: { x: 40, y: 0, w: 600, h: 330 }, strip: 330 };
  }

  /** "both in R": centred over the gap, just above the X the two lit arrows make (in the lane between their upper
   * arms; the dimmed arrows all pass below them there), no leader. The bottom edge is found from the real curves. */
  _bothTag(st, m, delay) {
    const L = m.L, size = textOf(st).tag;
    const cs = BACK_IDS.map((id) => {
      const re = new RegExp('<g data-narr="' + id + '"[^>]*><path[^>]* d="M([-0-9.]+) ([-0-9.]+)Q([-0-9.]+) ([-0-9.]+) ([-0-9.]+) ([-0-9.]+)"');
      const g = re.exec(m.svg);
      if (!g) return null;
      const [sx, sy, cx, cy, ex, ey] = g.slice(1).map(Number);
      const pts = [];
      for (let i = 0; i <= 80; i++) { const t = i / 80; pts.push({ x: (1 - t) * (1 - t) * sx + 2 * t * (1 - t) * cx + t * t * ex, y: (1 - t) * (1 - t) * sy + 2 * t * (1 - t) * cy + t * t * ey }); }
      return pts;
    }).filter(Boolean);
    if (cs.length < 2) return '';
    const yAt = (pts, x) => { let b = pts[0]; for (const q of pts) if (Math.abs(q.x - x) < Math.abs(b.x - x)) b = q; return b.y; };
    const gx = ((L.a.cx + L.a.rx) + (L.b.cx - L.b.rx)) / 2;
    const w = textWidth('both in R', size);
    let bottom = Infinity;
    for (let x = gx - w / 2 - 6; x <= gx + w / 2 + 6; x += 3) for (const pts of cs) bottom = Math.min(bottom, yAt(pts, x));
    const ty = bottom - 10;
    const t = `<text x="${gx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${size}px;font-weight:700;${halo}">both in ${'<tspan font-style="italic">R</tspan>'}</text>`;
    const an = delay != null ? ` class="spl-in" style="--d:${delay.toFixed(2)}s"` : '';
    return `<g data-narr="both"${an}>${t}</g>`;
  }

  /** "8 pairs": a chip centred in the strip under the diagram; the number is the length of the pair list. */
  _count(st, lay, delay) {
    const size = textOf(st).label, W = st.portrait ? 380 : 680;
    const text = `${PAIRS.length} pairs`;
    const w = text.length * size * 0.56 + size * 1.4, h = size * 1.7;
    const x = W / 2 - w / 2, y = lay.strip + (st.portrait ? 18 : 14);
    const an = delay != null ? ` class="spl-in" style="--d:${delay.toFixed(2)}s"` : '';
    return `<g data-narr="count"${an}><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h / 2).toFixed(1)}" style="fill:color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface));stroke:var(--sim-accent);stroke-width:2.5"/>`
      + `<text x="${(W / 2).toFixed(1)}" y="${(y + h / 2 + size * 0.35).toFixed(1)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${size}px;font-weight:700">${text}</text></g>`;
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.3 : null;
    const lay = this._layout(st);
    const base = { box: lay.box, onA: true, bow: 0.13, width: 3 };
    let svg = '';
    if (step === 0) {
      svg = mapFor(st, LEFT, RIGHT, [], base).svg;
    } else if (step === 1) {
      const m = mapFor(st, LEFT, RIGHT, PAIRS, { ...base, lit: LIT_B2, draw: fr, each: EACH, fresh: ORDER });
      svg = m.svg + this._count(st, lay, fr == null ? null : fr + ORDER.length * EACH);
    } else {
      const m = mapFor(st, LEFT, RIGHT, PAIRS, {
        ...base,
        lit: [...BACK_IDS, elId('a', 1), elId('a', 2)],
        dim: PAIRS.map((p) => arId(p[0], p[1])).filter((id) => !BACK_IDS.includes(id)),
      });
      svg = m.svg + this._bothTag(st, m, fr == null ? null : fr + 0.3);
    }
    return { svg };
  }

  testState() {
    return { left: LEFT, right: RIGHT, pairs: PAIRS, count: PAIRS.length, back: BACK, lit: LIT_B2, ars: LIT_FIRST.map(arsId), focus: FOCUS_IDS };
  }
}
