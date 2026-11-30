/**
 * ArrowMapScene-special - blk-l03-s08 (3 beats, one per STEP): identity, universal and empty relations on A = {2, 3, 4}.
 * Every diagram is a relation on A: both ovals tone 1, A on both sides. All pairs are computed from a rule on A x A.
 * b1 (identity): diagram d-id, pairs y = x: three straight arrows 2 -> 2, 3 -> 3, 4 -> 4 draw in. Status line under
 *   it, computed from the image counts: "y = x: one image each".
 * b2 (universal): diagram d-univ, pairs x + y <= 8 (all 9 of A x A, counted): the nine arrows draw in, fanned at each
 *   element, thin; element 3 and its three arrows lit and thick (univ-3). Status: "x + y <= 8: three images each".
 * b3 (empty): diagram d-empty, pairs y = x + 5 (none in A): no arrows; each element of A (faults().noImage) gets a
 *   soft accent ring. Status: "y = x + 5: no image". Then (about 4.5 s in) the big diagram fades and the three
 *   diagrams sit small in a row at 1280 (a 3-row column on a phone), each with its name and a verdict computed by
 *   isFunction(): "function" / "not a function". A cold landing on b3 shows the row at rest.
 * data-narr ids: d-id, d-univ, univ-3, d-empty (cues); st-id, st-univ, st-empty (status lines); v-id, v-univ,
 *   v-empty (row verdicts); kit ids inside: oval-a, a-<v>, b-<v>, ar-<a>-<b>, ars-<a> (row prefixed i-, u-, e-).
 * Completion: none (watch; the prose carries the argument, the scene shows it).
 * Phone: 380 x 640; b1 / b2 / b3 first part use the whole 380 x 616 stage for one diagram; the b3 row stacks 3 rows.
 * Narration focus ids: d-id d-univ univ-3 d-empty
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { faults, isFunction, imagesOf, elId, arId, arsId } from 'simulations/base/kit/SimMapSvg.js';
import { REL_CAST_CSS, FRAME, MOTION, arriving, mapFor, textOf, narr } from '../shared/RelCast.js';

const A = [2, 3, 4];
const AxA = A.flatMap((x) => A.map((y) => [x, y]));
const REL = [
  { key: 'id', name: 'identity', rule: 'y = x', ns: 'i-', pairs: AxA.filter(([x, y]) => y === x) },
  { key: 'univ', name: 'universal', rule: 'x + y \u2264 8', ns: 'u-', pairs: AxA.filter(([x, y]) => x + y <= 8) },
  { key: 'empty', name: 'empty', rule: 'y = x + 5', ns: 'e-', pairs: AxA.filter(([x, y]) => y === x + 5) },
];
const LIT = 3; // the element whose arrows are lit in b2
const SWITCH = 4.5; // seconds into b3 (on arrival) when the big empty diagram gives way to the row

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const tagAlso = (svg, kitId, id) => svg.replace(`data-narr="${kitId}"`, `data-narr="${kitId} ${id}"`);
/** Set the stroke width of every arrow inside one ars-<a> group (the kit lit width is only 1.45 x the base). */
function thicken(svg, groupId, w) {
  const i = svg.indexOf(`<g data-narr="${groupId}`);
  if (i < 0) return svg;
  let depth = 0, k = i;
  // Walk to the end of this group: count nested g open / close tags.
  const re = /<g\b|<\/g>/g; re.lastIndex = i;
  for (let m = re.exec(svg); m; m = re.exec(svg)) {
    depth += m[0] === '</g>' ? -1 : 1;
    if (depth === 0) { k = m.index + 4; break; }
  }
  return svg.slice(0, i) + svg.slice(i, k).replace(/stroke-width:[0-9.]+/g, `stroke-width:${w}`) + svg.slice(k);
}
const WORD = ['no image', 'one image', 'two images', 'three images'];
/** Status words computed from the image counts: "one image each" when every element has the same count. */
function countWords(pairs) {
  const n = A.map((a) => imagesOf(a, pairs).length);
  const same = n.every((k) => k === n[0]);
  return same ? (n[0] === 0 ? 'no image' : `${WORD[n[0]] ?? n[0] + ' images'} each`) : 'mixed';
}

const OUT_CSS = `
svg .ams-out { animation: ams-out 0.45s ease forwards; animation-delay: var(--d, 0s); }
@keyframes ams-out { to { opacity: 0; visibility: hidden; } }
@media (prefers-reduced-motion: reduce) { svg .ams-out { display: none; } }
`;

export class ArrowMapSceneSpecial extends SvgScene {
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.stacked.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.stacked.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Three arrow diagrams of relations on A = {2, 3, 4}. Identity, y = x: 2 to 2, 3 to 3, 4 to 4, one image each, a function. Universal, x + y \u2264 8: all nine pairs of A \u00d7 A, each element has three images, not a function. Empty, y = x + 5: no arrows, no element has an image, not a function.';

  css() { return REL_CAST_CSS + OUT_CSS; }

  stageHeight(st) { return st.portrait ? FRAME.stacked.STAGE : FRAME.side.STAGE; }

  /** One status line, centred: "<rule>: <count words>". */
  _status(st, x, y, rel, delay) {
    const s = Math.round(textOf(st).label * (st.portrait ? 1.2 : 1));
    const o = delay != null ? { cls: 'spl-in', delay } : {};
    const text = `${rel.rule}: ${countWords(rel.pairs)}`;
    return narr(`st-${rel.key}`, `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${s}px;font-weight:700">${esc(text)}</text>`, o);
  }

  /** One diagram of relation rel in box; o: ns, size, draw, lit (b2 lighting), ring (b3 rings), width. */
  _diagram(st, rel, o) {
    const ns = o.ns ?? '';
    const litIds = o.lit ? [elId('a', LIT), ...imagesOf(LIT, rel.pairs).map((b) => arId(LIT, b))] : [];
    const m = mapFor(st, A, A, rel.pairs, {
      box: o.box, size: o.size, onA: true, ns, bow: o.bow, width: o.width,
      lit: litIds, ring: o.ring ? faults(A, rel.pairs).noImage.map((a) => elId('a', a)) : [],
      draw: o.draw, each: o.each,
    });
    let svg = m.svg;
    if (o.lit) { svg = thicken(svg, ns + arsId(LIT), o.litWidth ?? 5); svg = tagAlso(svg, ns + arsId(LIT), 'univ-3'); svg = tagAlso(svg, ns + elId('a', LIT), 'univ-3'); }
    return { L: m.L, svg };
  }

  /** The b3 summary: three small diagrams in a row (landscape) or a 3-row column (phone). */
  _row(st, fr) {
    const P = st.portrait, T = textOf(st), W = st.W, H = this.stageHeight(st);
    let svg = '';
    REL.forEach((rel, i) => {
      const fn = isFunction(A, rel.pairs);
      const verdict = fn ? 'function' : 'not a function';
      const ink = fn ? 'var(--sim-accent)' : 'var(--sim-warning)';
      const d = fr == null ? null : fr + i * 0.35;
      let box, nameXY, vXY, size, ts;
      if (P) {
        const rowH = H / 3, head = T.tag * 1.5;
        ts = T.tag; size = Math.round(T.el * 0.87);
        box = { x: 0, y: i * rowH + head, w: W, h: rowH - head };
        nameXY = [W / 2, i * rowH + T.tag * 1.05];
      } else {
        const gap = 18, colW = (W - gap * 2) / 3, head = T.tag * 1.25, foot = T.tag * 1.45;
        ts = Math.round(T.tag * 0.95); size = 30;
        box = { x: i * (colW + gap), y: head, w: colW, h: H - head - foot };
        nameXY = [box.x + colW / 2, T.tag * 0.95];
        vXY = [box.x + colW / 2, H - T.tag * 0.4];
      }
      const dg = this._diagram(st, rel, { box, size, ns: rel.ns, width: rel.pairs.length > 3 ? 2.2 : 3, bow: rel.key === 'id' ? 0 : undefined });
      const nameTxt = `<text x="${nameXY[0].toFixed(1)}" y="${nameXY[1].toFixed(1)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${ts}px;font-weight:700">${esc(rel.name)}${P ? '<tspan style="fill:var(--sim-label-muted);font-weight:400">: </tspan>' : ''}${P ? `<tspan data-narr="v-${rel.key}" style="fill:${ink}">${esc(verdict)}</tspan>` : ''}</text>`;
      let part = dg.svg + nameTxt;
      if (!P) part += narr(`v-${rel.key}`, `<text x="${vXY[0].toFixed(1)}" y="${vXY[1].toFixed(1)}" text-anchor="middle" style="fill:${ink};font-size:${ts}px;font-weight:700">${esc(verdict)}</text>`);
      svg += narr(`d-${rel.key}`, part, d != null ? { cls: 'spl-in', delay: d } : {});
    });
    return svg;
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2), P = st.portrait, T = textOf(st);
    const W = st.W, H = this.stageHeight(st);
    const fr = arriving(this, step) ? 0.3 : null;
    const sh = T.label * (P ? 2.4 : 1.9);
    const rel = REL[step];
    const box = { x: 0, y: 0, w: W, h: H - sh };
    const size = P ? Math.round(T.el * 1.3) : undefined;
    const statusY = H - sh * 0.35;
    let svg = '';
    if (step === 0) {
      const after = fr == null ? null : fr + MOTION.arrow * rel.pairs.length;
      svg += narr('d-id', this._diagram(st, rel, { box, size, bow: 0, draw: fr, each: MOTION.arrow * 1.4 }).svg);
      svg += this._status(st, W / 2, statusY, rel, after);
    } else if (step === 1) {
      // Element 3's arrows draw first, then the other six.
      const lit = rel.pairs.filter((p) => p[0] === LIT), rest = rel.pairs.filter((p) => p[0] !== LIT);
      const ordered = { ...rel, pairs: [...lit, ...rest] };
      const after = fr == null ? null : fr + 0.4 * rel.pairs.length;
      svg += narr('d-univ', this._diagram(st, ordered, { box, size, lit: true, width: 2, draw: fr, each: 0.4 }).svg);
      svg += this._status(st, W / 2, statusY, rel, after);
    } else if (fr == null) {
      svg += this._row(st, null);
    } else {
      const big = narr(null, this._diagram(st, rel, { box, size, ring: true }).svg)
        + this._status(st, W / 2, statusY, rel, fr + 0.6);
      svg += narr('d-empty', big, { cls: 'ams-out', delay: SWITCH });
      svg += this._row(st, SWITCH + 0.35);
    }
    return { svg };
  }
}
