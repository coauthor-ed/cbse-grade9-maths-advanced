/**
 * RelationMapScene - blk-l02-s01 "A relation / R is a subset of A x B / Two ways to write R" (3 beats).
 * SvgScene + kit SimMapSvg + shared/RelCast. A = {1, 2, 3} (oval left, tone 1), B = {3, 4, 6, 9} (oval right,
 * tone 2). A x B is computed (all 12 pairs, A order then B order); R keeps the pairs with b = 3a (tested in code).
 *   b1 (STEP all) arriving: the 12 arrows of A x B draw in faint (0.15 s each); then the 3 kept arrows draw bold
 *      over them (0.5 s each). Cold landing: faint + bold arrows at rest.
 *   b2 (STEP name) the faint arrows gone; the 3 arrows of R at normal width; ar-2-6 lit (thicker, its two elements
 *      lit) with the tag "2 R 6" just above the middle of that arrow, in the gap between it and the arrow above.
 *   b3 (STEP forms) the diagram at rest; under it two chips: the roster "R = {(1, 3), (2, 6), (3, 9)}" (rosterFor)
 *      then the set-builder chip "R = {(a, b) : b = 3a, a in A, b in B}" (the element-of sign in a 'Sim Math' tspan).
 * b1 / b2: the diagram alone, centred, ovals about 310 tall (elements 32; phone 30); b3 moves it up for the chips.
 * Phone (380 x 520): the ovals fill the top of the frame; the chips sit in the strip under the diagram; the tag
 *   sits beside its arrow (hand-placed, never in the top strip).
 * data-narr: oval-a oval-b; faint (the 12 faint arrows, b1); kept (the 3 bold arrows, b1); arrows (b2, b3: the
 *   arrows of R); ars-<a>, ar-<a>-<b>, a-<v>, b-<v> (kit); the "2 R 6" tag carries ar-2-6; roster (+ pair-<i>);
 *   builder.
 * Narration focus ids: oval-a oval-b faint kept ar-2-6 roster builder.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { arId, elId } from 'simulations/base/kit/SimMapSvg.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, textOf, arriving, mapFor, rosterFor } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const A = [1, 2, 3], B = [3, 4, 6, 9];
const rule = (a, b) => b === 3 * a;
// A x B: every pair (a, b), a from A, b from B, in A order then B order.
const AB = A.flatMap((a) => B.map((b) => [a, b]));
// R: the pairs of A x B that meet the rule.
const R = AB.filter(([a, b]) => rule(a, b));
// The pair the name beat writes as "a R b": the middle pair of R.
const P0 = R[Math.floor(R.length / 2)], AR0 = arId(P0[0], P0[1]);
const FAINT_EACH = 0.15, BOLD_EACH = 0.5;
// The kit-built ids the slide cues (made from elId / arId / arsId; listed so tools can read them).
const FOCUS_IDS = ['oval-a', 'oval-b', 'faint', 'kept', 'ar-2-6', 'roster', 'builder'];
const IN = '\u2208';
// The element-of sign is not in the body font: draw it in the vendored 'Sim Math' face.
const IN_T = `<tspan style="font-family:'Sim Math', var(--sim-font), sans-serif">${IN}</tspan>`;
const it = (s) => `<tspan font-style="italic">${s}</tspan>`;
const halo = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';

/** The arrow layer of a kit map svg (kit order: ovals, arrows, elements): [start, end] indices, or null. */
function arrowLayer(svg) {
  const i = svg.indexOf('<g data-narr="ars-');
  if (i < 0) return null;
  const j = svg.slice(i).search(/<g data-narr="[ab]-/);
  return j < 0 ? null : [i, i + j];
}

export class RelationMapScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Arrow diagram. Set A = {1, 2, 3} on the left, set B = {3, 4, 6, 9} on the right. A \u00d7 B has 12 pairs, drawn as 12 faint arrows. The pairs with b = 3a are kept as bold arrows: 1 to 3, 2 to 6, 3 to 9. These 3 pairs form the relation R; 2 R 6. Roster form: R = {(1, 3), (2, 6), (3, 9)}. Set-builder form: R = {(a, b) : b = 3a, a \u2208 A, b \u2208 B}.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return st.portrait ? 496 : 396; }

  /** The diagram box (and the strip under it). b1 / b2: the diagram alone, centred in the stage, ovals about
   *  310 design px tall; b3: the same diagram moved up to leave the strip for the two chips. */
  _layout(st, step) {
    if (step < 2) {
      return st.portrait
        ? { box: { x: 0, y: 28, w: 380, h: 440 }, outerA: 18, outerB: 18, size: 30 }
        : { box: { x: 0, y: 15, w: 680, h: 366 }, outerA: 90, outerB: 90, size: 32 };
    }
    return st.portrait
      ? { box: { x: 0, y: 0, w: 380, h: 358 }, outerA: 18, outerB: 18, strip: 360, cw: 352 }
      : { box: { x: 0, y: 0, w: 680, h: 294 }, outerA: 90, outerB: 90, strip: 288, cw: 640, size: 32 };
  }

  /** The 12 faint arrows of A x B, drawn here (not by the kit) so every arrow starts AT its A element (a tight
   *  fan, inside the digit's height) and ends just outside its B element; same markup as the kit arrows. */
  _faint(L, fr) {
    const fan = L.size * 0.13, w = 2.2, head = Math.max(11, w * 3.4), ac = 'var(--sim-accent)';
    const n = (side, v) => (side === 'a' ? AB.filter((p) => p[0] === v) : AB.filter((p) => p[1] === v));
    const f = (x) => x.toFixed(1);
    let out = '';
    AB.forEach(([a, b], i) => {
      const sa = L.el(elId('a', a)), tb = L.el(elId('b', b));
      const oa = n('a', a), ob = n('b', b);
      const ka = oa.findIndex((p) => p[1] === b), kb = ob.findIndex((p) => p[0] === a);
      const s = { x: sa.x + sa.w / 2 + L.size * 0.3, y: sa.y + (ka - (oa.length - 1) / 2) * fan };
      const e = { x: tb.x - tb.w / 2 - L.size * 0.32, y: tb.y + (kb - (ob.length - 1) / 2) * fan };
      const len = Math.hypot(e.x - s.x, e.y - s.y) || 1, nx = (e.y - s.y) / len, ny = -(e.x - s.x) / len;
      const bow = 0.07 * len * (ny <= 0 ? 1 : -1);
      const c = { x: (s.x + e.x) / 2 + nx * bow, y: (s.y + e.y) / 2 + ny * bow };
      const tl = Math.hypot(e.x - c.x, e.y - c.y) || 1, ux = (e.x - c.x) / tl, uy = (e.y - c.y) / tl;
      const pe = { x: e.x - ux * head * 0.75, y: e.y - uy * head * 0.75 };
      const bx = e.x - ux * head, by = e.y - uy * head;
      const hd = `<path d="M${f(e.x)} ${f(e.y)}L${f(bx - uy * head * 0.52)} ${f(by + ux * head * 0.52)}L${f(bx + uy * head * 0.52)} ${f(by - ux * head * 0.52)}Z" style="fill:${ac}"/>`;
      const cls = fr != null ? ' class="spl-draw"' : '';
      const vars = fr != null ? `--d:${f(fr + FAINT_EACH * i)}s;--dur:${f(FAINT_EACH * 0.85)}s;` : '';
      out += `<g data-f="${arId(a, b)}"><path pathLength="1"${cls} d="M${f(s.x)} ${f(s.y)}Q${f(c.x)} ${f(c.y)} ${f(pe.x)} ${f(pe.y)}" style="${vars}fill:none;stroke:${ac};stroke-width:${w};stroke-linecap:round"/>`
        + (fr != null ? `<g class="spl-in" style="--d:${f(fr + FAINT_EACH * (i + 0.8))}s">${hd}</g>` : hd) + '</g>';
    });
    return out;
  }

  /** A rounded chip with one line of text, centred at cx with its top at y. */
  _chip(cx, y, text, size, body) {
    const w = textWidth(text, size) + size * 0.9, h = size * 1.55, x = cx - w / 2;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(size * 0.32).toFixed(1)}" style="fill:color-mix(in oklab, var(--sim-accent) 10%, var(--sim-bg-surface));stroke:var(--sim-accent);stroke-width:2.5"/>`
      + `<text x="${cx.toFixed(1)}" y="${(y + h / 2 + size * 0.35).toFixed(1)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${size}px;font-weight:700;white-space:pre">${body}</text>`;
  }

  /** "2 R 6": just above the middle of its arrow (offset along the arrow's upward normal), never on the line. */
  _tag(st, svg, delay) {
    const re = new RegExp('<g data-narr="' + AR0 + '"[^>]*><path[^>]* d="M([-0-9.]+) ([-0-9.]+)Q([-0-9.]+) ([-0-9.]+) ([-0-9.]+) ([-0-9.]+)"');
    const g = re.exec(svg);
    if (!g) return '';
    const [sx, sy, cx, cy, ex, ey] = g.slice(1).map(Number);
    const mx = 0.25 * sx + 0.5 * cx + 0.25 * ex, my = 0.25 * sy + 0.5 * cy + 0.25 * ey;
    const tx = ex - sx, ty = ey - sy, len = Math.hypot(tx, ty) || 1;
    let nx = ty / len, ny = -tx / len;
    if (ny > 0) { nx = -nx; ny = -ny; }
    const size = textOf(st).tag, off = size * 0.62;
    const x = mx + nx * off, y = my + ny * off - size * 0.05;
    const t = `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" style="fill:var(--sim-accent);font-size:${size}px;font-weight:700;${halo}">${P0[0]} ${it('R')} ${P0[1]}</text>`;
    const an = delay != null ? ` class="spl-in" style="--d:${delay.toFixed(2)}s"` : '';
    return `<g data-narr="${AR0}"${an}>${t}</g>`;
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.3 : null;
    const later = (s) => (fr == null ? null : fr + s);
    const ph = !!st.portrait, lay = this._layout(st, step);
    const base = { box: lay.box, outerA: lay.outerA, outerB: lay.outerB, ...(lay.size ? { size: lay.size } : {}) };
    let o = {};
    if (step === 0) o = { lit: R.map(([a, b]) => arId(a, b)), draw: later(AB.length * FAINT_EACH + 0.3), each: BOLD_EACH };
    else if (step === 1) o = { lit: [AR0, elId('a', P0[0]), elId('b', P0[1])] };
    const m = mapFor(st, A, B, R, { ...base, ...o });
    let svg = m.svg;
    const k = arrowLayer(svg);
    if (step === 0 && k) {
      // The 12 faint arrows of A x B (same layout), their own ids stripped so they never shadow the kept ones.
      const faint = this._faint(m.L, fr);
      svg = svg.slice(0, k[0]) + `<g data-narr="faint" style="opacity:0.34">${faint}</g>`
        + `<g data-narr="kept">${svg.slice(k[0], k[1])}</g>` + svg.slice(k[1]);
    } else if (k) {
      svg = svg.slice(0, k[0]) + `<g data-narr="arrows">${svg.slice(k[0], k[1])}</g>` + svg.slice(k[1]);
    }
    if (step === 1) svg += this._tag(st, m.svg, later(0.3));
    if (step === 2) {
      const W = ph ? 380 : 680, size = textOf(st).tag;
      const r0 = rosterFor(st, R, { x: 0, y: 0, w: lay.cw, name: 'R' });
      const rx = W / 2 - r0.w / 2;
      const r = rosterFor(st, R, { x: rx, y: lay.strip + 8, w: lay.cw, name: 'R', narr: 'roster', draw: fr, each: 0.3 });
      svg += r.svg;
      const text = `R = {(a, b) : b = 3a, a ${IN} A, b ${IN} B}`;
      const body = `R = {(${it('a')}, ${it('b')}) : ${it('b')} = 3${it('a')}, ${it('a')} ${IN_T} A, ${it('b')} ${IN_T} B}`;
      let ds = size;
      while (textWidth(text, ds) + ds * 0.9 > lay.cw && ds > 18) ds -= 1;
      const y = lay.strip + 8 + r.h + (ph ? 18 : 12);
      const an = fr != null ? ` class="spl-pop" style="--d:${(fr + 0.3 * R.length + 0.6).toFixed(2)}s"` : '';
      svg += `<g data-narr="builder"><g${an}>${this._chip(W / 2, y, text, ds, body)}</g></g>`;
    }
    return { svg };
  }

  testState() {
    return { ab: AB, count: AB.length, pairs: R, named: P0, focus: FOCUS_IDS };
  }
}
