/**
 * RelationCountScene - blk-l02-s06 "How many relations" (3 beats). SvgScene + kit SimMapSvg + shared/RelCast.
 * A = {1, 2} (oval left, tone 1), B = {5, 6, 7} (oval right, tone 2). A x B is computed in code as every pair
 * [a, b] (1's pairs first); the chips, arrows, the doubling count and both small diagrams come from that list.
 * Same look as L01 ProductCountScene (pair chips, doubling chip, dy-tspan power).
 *   b1 (STEP pairs) the 6 pairs as chips in a 2 x 3 block (pairs) beside the arrow diagram; the 6 arrows of
 *      A x B draw in (0.3 s each); then, one chip after another, a sample relation keeps (1, 6), (2, 5),
 *      (2, 7) (KEEP): kept = chip tint + bold arrow, the other arrows dim; then one status line (keep)
 *      "in: 3 pairs, out: 3 pairs" (counted). Cold landing: the sample relation at rest.
 *   b2 (STEP count) marks gone; the chips light one by one (0.45 s each) while the count chip (count) doubles
 *      2, 4, 8, 16, 32, 64 and ends "2^6 = 64 relations" (2 ** 6 computed); then two small diagrams: no arrows
 *      (empty, tag "empty relation") and all 6 arrows (full, tag "A x B"). Cold landing: the end.
 *   b3 (STEP rule) the rule chip "2^mk relations" with "n(A) = m, n(B) = k" under it (rule); chips and the
 *      count dimmed, the small diagrams gone.
 * Phone: chips on top (2 rows of 3), the status / count under them, then the diagram (b1) or the two small
 * diagrams side by side (b2) or the rule chip (b3).
 * data-narr: oval-a oval-b a-<v> b-<v> ar-<a>-<b> ars-<a> (b1 diagram); pairs (chip block, chips pc-<i>);
 *   keep (status line); count; empty (e- ids inside); full (f- ids inside); rule.
 * Narration focus ids: pairs keep count empty full
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, FRAME, textOf, arriving, mapFor, stageFor } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const A = [1, 2], B = [5, 6, 7];
const X = '\u00d7';
// A x B: every pair (a, b), a from A, b from B, in A order then B order.
const AB = A.flatMap((a) => B.map((b) => [a, b]));
const NAB = AB.length;
// b1 sample relation: the pairs it keeps (the rest are out).
const KEEP = new Set(['1,6', '2,5', '2,7']);
const kept = (p) => KEEP.has(`${p[0]},${p[1]}`);
const R = AB.filter(kept);
const arIdOf = (p) => `ar-${p[0]}-${p[1]}`;
// Each pair in or out: the count doubles once per pair: 2, 4, ..., 2 ** NAB.
const DOUBLES = AB.map((_, i) => 2 ** (i + 1));
const RELATIONS = 2 ** NAB;
const ARROW_S = 0.3, MARK_S = 0.25, LIGHT_S = 0.45;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const f1 = (n) => n.toFixed(1);
/** Base and a raised exponent (dy tspans; the trailing tspan drops back to the baseline). */
const sup = (b, e, size, rest = '') => `${b}<tspan dy="${f1(-size * 0.42)}" style="font-size:${f1(size * 0.62)}px">${e}</tspan><tspan dy="${f1(size * 0.42)}">${rest}</tspan>`;

const OWN_CSS = '\n'
  + '@keyframes rc-in { from { opacity: 0 } to { opacity: 1 } }\n'
  + '@keyframes rc-out { from { opacity: 1 } to { opacity: 0 } }\n'
  + '@keyframes rc-dim { from { opacity: 1 } to { opacity: 0.28 } }\n'
  + '.rc-in { animation: rc-in 0.25s ease-out var(--d, 0s) both; }\n'
  + '.rc-out { animation: rc-out 0.2s ease-in var(--e, 0s) forwards; }\n'
  + '.rc-dim { animation: rc-dim 0.3s ease-in var(--d, 0s) forwards; }\n';

export class RelationCountScene extends SvgScene {
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.phone.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.phone.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'A = {1, 2} and B = {5, 6, 7}. A \u00d7 B has 6 pairs, shown as chips and as arrows. A relation keeps some pairs: each pair is in or out. 2 choices for each of 6 pairs gives 2 to the power 6 = 64 relations, from the empty relation to A \u00d7 B itself. In general there are 2 to the power mk relations from A to B when n(A) = m and n(B) = k.';

  css() { return REL_CAST_CSS + OWN_CSS; }

  stageHeight(st) { return stageFor(st); }

  /** Fixed boxes, the same every beat (the chips never jump). */
  _lay(st) {
    const P = st.portrait, T = textOf(st);
    const size = P ? 24 : 28, per = 3, gap = P ? 14 : 16;
    const cw = Math.max(...AB.map((p) => textWidth(`(${p[0]}, ${p[1]})`, size))) + size * 0.8, ch = size * 1.5;
    const rowH = ch + size * 1.45, cx = P ? 190 : 176, y0 = P ? 12 : 92;
    const rw = per * cw + (per - 1) * gap, x0 = cx - rw / 2, yb = y0 + 2 * rowH;
    const ks = P ? T.small : 27, big = P ? 26 : 34;
    return { P, T, size, per, gap, cw, ch, rowH, cx, y0, x0, yb, ks, big, H: stageFor(st) };
  }

  /** Rounded chip outline (w x h, top-left x, y). */
  _rect(x, y, w, h, size, o = {}) {
    const fill = o.plain ? 'var(--sim-bg-surface)' : 'color-mix(in oklab, var(--sim-accent) 10%, var(--sim-bg-surface))';
    const stroke = o.plain ? 'var(--sim-label-muted)' : 'var(--sim-accent)';
    return `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(size * 0.32)}" style="fill:${fill};stroke:${stroke};stroke-width:${o.plain ? 2 : 2.5}"/>`;
  }

  /** A chip whose text changes in time (as in L01): texts [{ text, body?, at }]; t0 == null: the last at rest. */
  _ticker(cx, y, size, texts, t0) {
    const w = Math.max(...texts.map((v) => textWidth(v.text, size))) + size * 1.1, h = size * 1.55, x = cx - w / 2;
    const ty = y + h / 2 + size * 0.35;
    const line = (v) => `<text x="${f1(cx)}" y="${f1(ty)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${size}px;font-weight:700;white-space:pre">${v.body ?? esc(v.text)}</text>`;
    let g = this._rect(x, y, w, h, size);
    if (t0 == null) return { svg: g + line(texts[texts.length - 1]), w, h };
    texts.forEach((v, i) => {
      const inner = `<g class="rc-in" style="--d:${(t0 + v.at).toFixed(2)}s">${line(v)}</g>`;
      const next = texts[i + 1];
      g += next ? `<g class="rc-out" style="--e:${(t0 + next.at).toFixed(2)}s">${inner}</g>` : inner;
    });
    return { svg: `<g class="rc-in" style="--d:${(t0 + texts[0].at).toFixed(2)}s">${g}</g>`, w, h };
  }

  /** The 2 x 3 chip block. lit(i) -> null (plain) | true (lit at rest) | seconds (lights then). */
  _chips(G, lit) {
    let chips = '';
    AB.forEach((p, i) => {
      const x = G.x0 + (i % G.per) * (G.cw + G.gap), y = G.y0 + Math.floor(i / G.per) * G.rowH;
      const l = lit(i);
      let g = this._rect(x, y, G.cw, G.ch, G.size, { plain: true });
      if (l === true) g = this._rect(x, y, G.cw, G.ch, G.size);
      else if (l != null) g += `<g class="rc-in" style="--d:${l.toFixed(2)}s">${this._rect(x, y, G.cw, G.ch, G.size)}</g>`;
      g += `<text x="${f1(x + G.cw / 2)}" y="${f1(y + G.ch / 2 + G.size * 0.35)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${G.size}px;font-weight:700">(${p[0]}, ${p[1]})</text>`;
      chips += `<g data-narr="pc-${i}">${g}</g>`;
    });
    return `<g data-narr="pairs">${chips}</g>`;
  }

  /** b1 status: one line under the block, "in: 3 pairs, out: 3 pairs" (counted from KEEP). */
  _marks(G, t0) {
    const n = R.length, text = `in: ${n} pairs, out: ${NAB - n} pairs`;
    const t = `<text x="${f1(G.cx)}" y="${f1(G.yb + G.ks * 0.9)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${G.ks}px;font-weight:600">${esc(text)}</text>`;
    const an = t0 == null ? '' : ` class="rc-in" style="--d:${(t0 + MARK_S * NAB).toFixed(2)}s"`;
    return `<g data-narr="keep"><g${an}>${t}</g></g>`;
  }

  /** The doubling chip: 2, 4, ..., 64, then "2^6 = 64 relations". */
  _count(G, t0) {
    const texts = DOUBLES.map((n, i) => ({ text: `${n}`, at: LIGHT_S * i }));
    texts.push({ text: `2${NAB} = ${RELATIONS} relations`, body: sup(2, NAB, G.big, ` = ${RELATIONS} relations`), at: LIGHT_S * NAB + 0.2 });
    return `<g data-narr="count">${this._ticker(G.cx, G.yb + (G.P ? 4 : 10), G.big, texts, t0).svg}</g>`;
  }

  /** A small diagram with its tag above it: no arrows (empty) or every pair (full). */
  _small(st, G, which, box, t0) {
    const full = which === 'full', ts = G.P ? 22 : 28;
    const m = mapFor(st, A, B, full ? AB : [], { box, size: G.P ? 24 : 28, names: false, ns: full ? 'f-' : 'e-', width: 2.5 });
    const label = full ? `A ${X} B` : 'empty relation';
    const tag = `<text x="${f1(box.x + box.w / 2)}" y="${f1(box.y - ts * 0.35)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${ts}px;font-weight:700">${esc(label)}</text>`;
    const an = t0 == null ? '' : ` class="rc-in" style="--d:${t0.toFixed(2)}s"`;
    return `<g data-narr="${which}"><g${an}>${tag}${m.svg}</g></g>`;
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const G = this._lay(st);
    let svg = '';

    if (step === 0) {
      const box = G.P ? { x: 6, y: G.yb + G.ks * 1.4 + 10, w: 368, h: 0 } : { x: 352, y: 14, w: 320, h: 368 };
      if (G.P) box.h = G.H - box.y - 6;
      const outIds = AB.filter((p) => !kept(p)).map(arIdOf), inIds = R.map(arIdOf);
      const t1 = fr == null ? null : fr + ARROW_S * NAB + 0.2;
      svg += this._chips(G, (i) => (kept(AB[i]) ? (t1 == null ? true : t1 + MARK_S * i) : null));
      svg += this._marks(G, t1);
      const mo = { box, size: G.P ? 30 : 36, ovalNarr: true };
      if (fr == null) {
        svg += mapFor(st, A, B, AB, { ...mo, dim: outIds, lit: inIds }).svg;
      } else {
        // Arriving: every arrow of A x B draws in, then each out pair's arrow dims as its ring lands.
        const css = AB.map((p, i) => (kept(p) ? '' : `.rc-arr [data-narr="${arIdOf(p)}"]{animation:rc-dim 0.3s ease-in ${(t1 + MARK_S * i).toFixed(2)}s forwards}`)).join('');
        svg += `<style>${css}</style><g class="rc-arr">${mapFor(st, A, B, AB, { ...mo, draw: fr, each: ARROW_S, lit: inIds }).svg}</g>`;
      }
    } else if (step === 1) {
      svg += this._chips(G, (i) => (fr == null ? true : fr + LIGHT_S * i));
      svg += this._count(G, fr);
      const t2 = fr == null ? null : fr + LIGHT_S * NAB + 0.5;
      if (G.P) {
        const y = G.yb + G.big * 1.55 + 50, h = G.H - y - 4;
        svg += this._small(st, G, 'empty', { x: 4, y, w: 184, h }, t2);
        svg += this._small(st, G, 'full', { x: 192, y, w: 184, h }, t2);
      } else {
        svg += this._small(st, G, 'empty', { x: 352, y: 40, w: 320, h: 150 }, t2);
        svg += this._small(st, G, 'full', { x: 352, y: 238, w: 320, h: 150 }, t2);
      }
    } else {
      svg += `<g style="opacity:0.3">${this._chips(G, () => true)}${this._count(G, null)}</g>`;
      svg += this._rule(G, fr);
    }
    return { svg };
  }

  /** b3: "2^mk relations" big, "n(A) = m, n(B) = k" small under it. */
  _rule(G, fr) {
    const size = G.P ? 34 : 36, sub = G.P ? G.T.small : 27;
    const cx = G.P ? 190 : 506, y = G.P ? G.yb + 110 : 152;
    const w = textWidth('2 relations', size) + textWidth('mk', size * 0.62) + size * 1.3, h = size * 1.6;
    let g = this._rect(cx - w / 2, y, w, h, size);
    const it = (s) => `<tspan style="font-style:italic">${s}</tspan>`;
    g += `<text x="${f1(cx)}" y="${f1(y + h / 2 + size * 0.36)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${size}px;font-weight:700;white-space:pre">${sup(2, it('mk'), size, ' relations')}</text>`;
    g += `<text x="${f1(cx)}" y="${f1(y + h + sub * 1.5)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${sub}px;font-weight:600">n(A) = ${it('m')}, n(B) = ${it('k')}</text>`;
    const an = fr == null ? '' : ` class="rc-in" style="--d:${fr.toFixed(2)}s"`;
    return `<g data-narr="rule"><g${an}>${g}</g></g>`;
  }

  testState() {
    return { pairs: AB, count: NAB, kept: R, doubles: DOUBLES, relations: RELATIONS };
  }
}
