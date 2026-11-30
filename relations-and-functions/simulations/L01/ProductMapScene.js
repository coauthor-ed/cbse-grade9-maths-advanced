/**
 * ProductMapScene - blk-l01-s04 "The cartesian product" (3 beats). SvgScene + kit SimMapSvg + shared/RelCast.
 * A = {2, 4, 6} (oval left, tone 1), B = {1, 3} (oval right, tone 2). A x B is computed in code as every pair
 * [a, b] (a from A, b from B, 2's pairs first); the arrows and the roster both come from that list.
 *   b1 (STEP pairs) the 6 arrows draw in one by one (0.38 s each); the arrow 2 -> 1 gets the tag "(2, 1)" as it
 *      draws; the roster row "A x B = {(2, 1), ...}" (list-ab) fills chip by chip with the arrows (each comma
 *      comes with the next chip, the brace follows the last chip shown; 2 rows, 3 + 3 on the phone). Cold landing: all at rest.
 *   b2 (STEP name) arrows at rest, the roster hidden, the diagram taller (stage height); one chip
 *      "A x B = {(a, b) : a in A, b in B}" (def, 30 design px) at the foot of the stage.
 *   b3 (STEP order) the roster bright, every first element underlined (all from A); in the row under it the chip
 *      "(1, 2)" (pair-12, first element from B) with a soft accent ring and the tag "first element from B";
 *      the diagram dimmed. That no pair of A x B starts with 1 is computed from the list (testState).
 * Phone: the diagram on top of the 380 x 496 stage, the roster wrapping under it, the def / pair row last.
 * data-narr: oval-a oval-b a-<v> b-<v> ar-<a>-<b> ars-<a>; tag-21 (the "(2, 1)" tag); list-ab (roster; chips
 *   pair-0..pair-5); def; pair-12 (chip + its tag).
 * Narration focus ids: oval-a oval-b ar-2-1 list-ab def pair-12
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { arId } from 'simulations/base/kit/SimMapSvg.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, FRAME, textOf, arriving, mapFor, rosterFor, stageFor } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const A = [2, 4, 6], B = [1, 3];
const X = '\u00d7', IN = '\u2208';
// The element-of sign is not in the body font: draw it in the vendored 'Sim Math' face (vendor/fonts/app-fonts.css).
const IN_T = `<tspan style="font-family:'Sim Math', var(--sim-font), sans-serif">${IN}</tspan>`;
// A x B: every pair (a, b), a from A, b from B, in A order then B order.
const AB = A.flatMap((a) => B.map((b) => [a, b]));
const AR0 = arId(AB[0][0], AB[0][1]);
// Ids the narration cues that the kit builds (focus-lint reads these literals).
const FOCUS_IDS = ['oval-a', 'oval-b', 'ar-2-1'];
// A pair of B x A: first element from B, second from A.
const BA0 = [B[0], A[0]];
const BA0_IN_AB = AB.some((p) => p[0] === BA0[0] && p[1] === BA0[1]);
// b1 pace: one arrow + one roster chip every EACH s, so the 6 pairs are all in by about 2.7 s.
const EACH = 0.38;
const STARTS_WITH_B0 = AB.filter((p) => p[0] === B[0]).length;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export class ProductMapScene extends SvgScene {
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.phone.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.phone.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Arrow diagram of A \u00d7 B. Set A = {2, 4, 6} on the left, set B = {1, 3} on the right. Every element of A has an arrow to every element of B: 6 arrows, 6 ordered pairs. A \u00d7 B = {(2, 1), (2, 3), (4, 1), (4, 3), (6, 1), (6, 3)}. Every first element is from A, so (1, 2) is not in A \u00d7 B.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return stageFor(st); }

  /** Fixed boxes, the same every beat (the picture never jumps). */
  _box(st) {
    return st.portrait
      ? { map: { x: 6, y: 6, w: 368, h: 258 }, rx: 10, ry: 274, rw: 360, cx: 190 }
      : { map: { x: 100, y: 6, w: 480, h: 240 }, rx: 22, ry: 252, rw: 636, cx: 340 };
  }

  /** A rounded chip with one line of text, centred at cx with its top at y. */
  _chip(cx, y, text, size, o = {}) {
    const w = textWidth(text, size) + size * 0.9, h = size * 1.55, x = cx - w / 2;
    let g = `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(size * 0.32).toFixed(1)}" style="fill:color-mix(in oklab, var(--sim-accent) 10%, var(--sim-bg-surface));stroke:var(--sim-accent);stroke-width:2.5"/>`;
    if (o.ring) g += `<rect x="${(x - 7).toFixed(1)}" y="${(y - 7).toFixed(1)}" width="${(w + 14).toFixed(1)}" height="${(h + 14).toFixed(1)}" rx="${(size * 0.5).toFixed(1)}" style="fill:none;stroke:var(--sim-accent);stroke-width:3;opacity:0.55"/>`;
    g += `<text x="${cx.toFixed(1)}" y="${(y + h / 2 + size * 0.35).toFixed(1)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${size}px;font-weight:700;white-space:pre">${o.body ?? esc(text)}</text>`;
    return { svg: g, w, h, x };
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const T = textOf(st), bx = this._box(st), size = st.portrait ? T.el * 1.2 : 32;
    const tag = st.portrait ? T.tag : T.small;
    // b2 (def): the roster is hidden, so the diagram takes the stage height above the def chip.
    const defS = st.portrait ? 21 : 30, defH = defS * 1.55, defY = stageFor(st) - defH - (st.portrait ? 12 : 8);
    const box = step === 1 ? { ...bx.map, h: defY - bx.map.y - (st.portrait ? 14 : 10) } : bx.map;
    const mo = { box, size, ovalNarr: true };
    if (step === 0) {
      mo.draw = fr; mo.each = EACH;
      mo.tags = [{ at: AR0, text: `(${AB[0][0]}, ${AB[0][1]})`, size: tag, place: 'above', narr: 'tag-21', draw: fr == null ? null : fr + EACH * 0.8 }];
    }
    const m = mapFor(st, A, B, AB, mo);
    let svg = step === 2 ? `<g style="opacity:0.3">${m.svg}</g>` : m.svg;

    // Roster size: the phone drops 1 px so the 6 pairs fit 3 + 3 (2 rows, the brace on the last row).
    const rs = st.portrait ? tag - 1 : tag;
    const rDraw = step === 0 && fr != null ? fr + EACH * 0.6 : undefined;
    const r = step === 1 ? { svg: '', h: 0 } : rosterFor(st, AB, {
      x: bx.rx, y: bx.ry, w: bx.rw, size: rs, name: `A ${X} B`, narr: 'list-ab',
      litFirst: step === 2 ? true : undefined,
      draw: rDraw, each: EACH,
    });
    if (rDraw != null) {
      // While the roster fills, the kit's separators would show at once (floating commas, the brace alone):
      // drop them and draw each comma with the next chip, and a brace that follows the last chip shown.
      const sepY = (b) => (b.y + b.h / 2 + rs * 0.35).toFixed(1), sx = (b) => (b.x + b.w + rs * 0.06).toFixed(1);
      const sep = (b, ch, cls, d, extra = '') => `<text class="${cls}" x="${sx(b)}" y="${sepY(b)}" style="--d:${d.toFixed(2)}s;${extra}fill:var(--sim-label);font-size:${rs}px;font-weight:700">${ch}</text>`;
      let seps = '';
      r.boxes.forEach((b, i) => {
        const t = rDraw + EACH * i, last = i === r.boxes.length - 1;
        seps += last ? sep(b, '}', 'spl-in', t) : sep(b, ',', 'spl-in', t + EACH) + sep(b, '}', 'spl-flash', t, `--dur:${EACH.toFixed(2)}s;`);
      });
      r.svg = r.svg.replace(/<text [^>]*font-weight:700">[,}]<\/text>/g, '').replace(/<\/g>$/, `${seps}</g>`);
    }
    svg += r.svg;
    const rowY = bx.ry + r.h + (st.portrait ? 16 : 10);

    const an = fr != null ? ` class="spl-pop" style="--d:${(fr + 0.2).toFixed(2)}s"` : '';
    if (step === 1) {
      const body = `A ${X} B = {(<tspan font-style="italic">a</tspan>, <tspan font-style="italic">b</tspan>) : <tspan font-style="italic">a</tspan> ${IN_T} A, <tspan font-style="italic">b</tspan> ${IN_T} B}`;
      const text = `A ${X} B = {(a, b) : a ${IN} A, b ${IN} B}`;
      let ds = defS;
      while (textWidth(text, ds) + ds * 0.9 > bx.rw && ds > (st.portrait ? 20 : 26)) ds -= 1;
      const c = this._chip(bx.cx, defY, text, ds, { body });
      svg += `<g data-narr="def"><g${an}>${c.svg}</g></g>`;
    } else if (step === 2) {
      const t = `(${BA0[0]}, ${BA0[1]})`, label = 'first element from B';
      const body = `(<tspan style="fill:var(--sim-accent);text-decoration:underline;text-decoration-thickness:3px">${BA0[0]}</tspan>, ${BA0[1]})`;
      const cw = textWidth(t, tag) + tag * 0.9, lw = textWidth(label, tag), gap = tag * 0.9;
      const left = bx.cx - (cw + gap + lw) / 2;
      const c = this._chip(left + cw / 2, rowY, t, tag, { ring: true, body });
      const ty = rowY + c.h / 2 + tag * 0.35;
      const lab = `<text x="${(left + cw + gap).toFixed(1)}" y="${ty.toFixed(1)}" style="fill:var(--sim-label);font-size:${tag}px;font-weight:700">${label}</text>`;
      svg += `<g data-narr="pair-12"><g${an}>${c.svg}${lab}</g></g>`;
    }
    return { svg };
  }

  testState() {
    return { pairs: AB, count: AB.length, ba0: BA0, ba0InAB: BA0_IN_AB, startsWithB0: STARTS_WITH_B0, focus: FOCUS_IDS };
  }
}
