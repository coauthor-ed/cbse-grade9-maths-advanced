/**
 * ProductLawScene - blk-l01-s06 "Products and intersections" (3 beats). SvgScene + shared/RelCast (course picture).
 * A = {1, 2} (oval left, tone 1). On the right one column 3, 4, 5 inside two overlapping ovals: B = {3, 4} (tone 2,
 * upper) and C = {4, 5} (tone 3, lower); 4 sits in the overlap (the lens). B n C, A x (B n C), A x B, A x C and their
 * common pairs are all computed in code; every arrow comes from a computed pair list.
 *   b1 (STEP inter) the lens lit in the accent with the tag "B n C = {4}" (bc) beside it; the arrows of
 *      A x (B n C) (1 -> 4, 2 -> 4) draw in the accent with the chip "{(1, 4), (2, 4)}" under the diagram (a-bc).
 *   b2 (STEP lists) the 4 arrows of A x B draw in tone 2 (ab), then the 4 arrows of A x C in tone 3 (ac). A pair
 *      in both lists keeps one arrow: tone-3 dashes draw over its tone-2 arrow (the two pairs into 4). Then those
 *      two get a heavier two-tone stroke and an accent head, 4 a soft ring, and the tag "in both" beside the lens.
 *   b3 (STEP law) the diagram gone; one big law chip "A x (B n C) = (A x B) n (A x C)" (law; two lines on phones);
 *      under it a small picture: oval P inside oval Q, the tag "P c Q gives / P x C c Q x C" beside it (subset).
 * Cold landing (deep link, resume, Previous): the beat's finished picture at rest. Maths signs (n, c) drawn in a
 * 'Sim Math' tspan (the body font lacks them).
 *      2026-11-20 fix: no translucent band; one arrow per pair (a shared pair = tone-2 arrow with tone-3 dashes,
 *      then heavier); arrow ends fanned on a circle outside 4's ring; phone diagram shifted left so "in both"
 *      fits on one line right of the lens.
 * data-narr: oval-a oval-b oval-c a-1 a-2 b-3 b-4 b-5; bc; a-bc; ab; ac; common; law; subset.
 * Narration focus ids: bc a-bc ab ac common subset
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, FRAME, MOTION, arriving, stageFor } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const A = [1, 2], B = [3, 4], C = [4, 5];
const COL = [3, 4, 5];
// b2 draws 8 arrows: a shorter step than MOTION.arrow keeps the beat under 3 s.
const EACH = 0.3;
const X = String.fromCharCode(0x00d7), CAP = String.fromCharCode(0x2229), SUB = String.fromCharCode(0x2282);
const MATH = (s) => `<tspan style="font-family:'Sim Math', var(--sim-font), sans-serif">${s}</tspan>`;
const CAP_T = MATH(CAP), SUB_T = MATH(SUB);

// Computed sets and products.
const has = (S, v) => S.some((s) => s === v);
const BNC = B.filter((b) => has(C, b));
const prod = (P, Q) => P.flatMap((p) => Q.map((q) => [p, q]));
const AxBNC = prod(A, BNC), AxB = prod(A, B), AxC = prod(A, C);
const samePair = (p, q) => p[0] === q[0] && p[1] === q[1];
const COMMON = AxB.filter((p) => AxC.some((q) => samePair(p, q)));
const LAW_HOLDS = COMMON.length === AxBNC.length && COMMON.every((p) => AxBNC.some((q) => samePair(p, q)));
const roster = (ps) => `{${ps.map((p) => `(${p[0]}, ${p[1]})`).join(', ')}}`;

const f1 = (v) => (+v).toFixed(1);
const ser = (n) => `var(--sim-series-${n})`;
const inkOf = (n) => `var(--sim-series-${n}-ink, var(--sim-series-${n}))`;
const rimOf = (n) => `color-mix(in oklab, var(--sim-series-${n}) 70%, black)`;
const fillOf = (n) => `color-mix(in oklab, var(--sim-series-${n}) 20%, var(--sim-bg-surface))`;
const halo = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';

export class ProductLawScene extends SvgScene {
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.phone.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.phone.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Arrow diagram. Set A = {1, 2} on the left. On the right, set B = {3, 4} and set C = {4, 5} overlap; 4 is in both, so B \u2229 C = {4} and A \u00d7 (B \u2229 C) = {(1, 4), (2, 4)}. The arrows of A \u00d7 B and of A \u00d7 C share exactly the pairs (1, 4) and (2, 4). Law: A \u00d7 (B \u2229 C) = (A \u00d7 B) \u2229 (A \u00d7 C). If P \u2282 Q, then P \u00d7 C \u2282 Q \u00d7 C.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return stageFor(st); }

  /** The fixed diagram geometry (the same in b1 and b2). */
  _geo(st) {
    const P = st.portrait;
    const size = P ? 32 : 36, p = P ? 108 : 94, cy = P ? 204 : 172;
    const ax = P ? 58 : 104, bx = P ? 222 : 450;
    const g = { P, size, p, cy, ax, bx, arx: P ? 44 : 56, ary: p * 0.98, brx: P ? 48 : 60, bry: p * 1.05 };
    g.byc = cy - p / 2; g.cyc = cy + p / 2;
    g.tipHalf = g.brx * Math.sqrt(1 - Math.pow(p / 2 / g.bry, 2));
    g.items = new Map();
    A.forEach((v, i) => g.items.set(`a-${v}`, { v, x: ax, y: cy + (i - (A.length - 1) / 2) * p, w: textWidth(String(v), size) }));
    COL.forEach((v, i) => g.items.set(`b-${v}`, { v, x: bx, y: cy + (i - 1) * p, w: textWidth(String(v), size) }));
    return g;
  }

  /** Arrow geometry for a list [{ a, b, k (0 / 1: twin order) }], fanned so nothing crosses. */
  _arrows(g, list, o = {}) {
    const fan = g.size * 0.3, head = 12, ringed = o.ringed ?? [];
    const ys = (id) => g.items.get(id).y;
    const outs = new Map(), ins = new Map();
    for (const r of list) {
      if (!outs.has(r.a)) outs.set(r.a, []);
      if (!ins.has(r.b)) ins.set(r.b, []);
      outs.get(r.a).push(r); ins.get(r.b).push(r);
    }
    for (const arr of outs.values()) arr.sort((p, q) => ys(`b-${p.b}`) - ys(`b-${q.b}`) || p.k - q.k);
    for (const arr of ins.values()) arr.sort((p, q) => ys(`a-${p.a}`) - ys(`a-${q.a}`) || p.k - q.k);
    return list.map((r) => {
      const sa = g.items.get(`a-${r.a}`), tb = g.items.get(`b-${r.b}`);
      const oa = outs.get(r.a), ib = ins.get(r.b);
      const ka = oa.indexOf(r), kb = ib.indexOf(r);
      const s = { x: sa.x + sa.w / 2 + g.size * 0.32, y: sa.y + (ka - (oa.length - 1) / 2) * fan };
      // The end sits on a circle round the target (outside its ring when ringed), the ends of several
      // arrows into one element fanned round that circle so their heads do not pile up.
      const R = ringed.includes(`b-${r.b}`) ? g.size * 0.82 + 7 : g.size * 0.6;
      const base = Math.atan2(s.y - tb.y, s.x - tb.x), spread = ringed.includes(`b-${r.b}`) ? 0.5 : 0.34;
      const ang = base + (kb - (ib.length - 1) / 2) * spread;
      const e = { x: tb.x + Math.cos(ang) * R, y: tb.y + Math.sin(ang) * R };
      const len = Math.hypot(e.x - s.x, e.y - s.y) || 1, nx = (e.y - s.y) / len, ny = -(e.x - s.x) / len;
      const bow = 0.07 * len * (ny <= 0 ? 1 : -1);
      const c = { x: (s.x + e.x) / 2 + nx * bow, y: (s.y + e.y) / 2 + ny * bow };
      const tl = Math.hypot(e.x - c.x, e.y - c.y) || 1, ux = (e.x - c.x) / tl, uy = (e.y - c.y) / tl;
      const pe = { x: e.x - ux * head * 0.75, y: e.y - uy * head * 0.75 };
      return { ...r, s, c, e, pe, ux, uy, head, d: `M${f1(s.x)} ${f1(s.y)}Q${f1(c.x)} ${f1(c.y)} ${f1(pe.x)} ${f1(pe.y)}` };
    });
  }

  /** One arrow (path + head) in colour col; delay d (seconds) draws it in, null = at rest. */
  _arrowSvg(ar, col, d, w = 3.5, each = MOTION.arrow) {
    const s = ar.head, bx = ar.e.x - ar.ux * s, by = ar.e.y - ar.uy * s;
    const hd = `<path d="M${f1(ar.e.x)} ${f1(ar.e.y)}L${f1(bx - ar.uy * s * 0.52)} ${f1(by + ar.ux * s * 0.52)}L${f1(bx + ar.uy * s * 0.52)} ${f1(by - ar.ux * s * 0.52)}Z" style="fill:${col}"/>`;
    const anim = d != null;
    const vars = anim ? `--d:${f1(d)}s;--dur:${f1(each * 0.85)}s;` : '';
    let g = `<path pathLength="1"${anim ? ' class="spl-draw"' : ''} d="${ar.d}" style="${vars}fill:none;stroke:${col};stroke-width:${w};stroke-linecap:round"/>`;
    g += anim ? `<g class="spl-in" style="--d:${f1(d + each * 0.8)}s">${hd}</g>` : hd;
    return g;
  }

  /** Ovals A, B, C (B and C overlapping round 4), the lens, names, elements. */
  _diagram(g, o = {}) {
    const ell = (cx, cy, rx, ry, st) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" style="${st}"/>`;
    const nm = (x, y, t, n, anchor = 'middle') => `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${anchor}" style="fill:${inkOf(n)};font-size:${f1(g.size * 0.95)}px;font-weight:800">${t}</text>`;
    let svg = `<g data-narr="oval-a">${ell(g.ax, g.cy, g.arx, g.ary, `fill:${fillOf(1)};stroke:${rimOf(1)};stroke-width:3`)}${nm(g.ax, g.cy - g.ary - g.size * 0.42, 'A', 1)}</g>`;
    // Names of B and C to the right of their outer halves.
    const half = (dy) => g.brx * Math.sqrt(Math.max(0, 1 - Math.pow(dy / g.bry, 2)));
    const ny = g.p * 0.78;
    const nB = nm(g.bx + half(-ny + g.p / 2 - g.p / 2) + 10, g.byc - ny + g.size * 0.34, 'B', 2, 'start');
    const nC = nm(g.bx + half(ny) + 10, g.cyc + ny + g.size * 0.34, 'C', 3, 'start');
    svg += `<g data-narr="oval-b">${ell(g.bx, g.byc, g.brx, g.bry, `fill:${fillOf(2)};stroke:none`)}${nB}</g>`;
    svg += `<g data-narr="oval-c">${ell(g.bx, g.cyc, g.brx, g.bry, `fill:${fillOf(3)};stroke:none`)}${nC}</g>`;
    // The lens (B n C): bottom arc of B, top arc of C.
    const L = `M${f1(g.bx - g.tipHalf)} ${f1(g.cy)}A${f1(g.brx)} ${f1(g.bry)} 0 0 0 ${f1(g.bx + g.tipHalf)} ${f1(g.cy)}A${f1(g.brx)} ${f1(g.bry)} 0 0 0 ${f1(g.bx - g.tipHalf)} ${f1(g.cy)}Z`;
    const lensFill = o.lensLit ? 'color-mix(in oklab, var(--sim-accent) 30%, var(--sim-bg-surface))' : 'color-mix(in oklab, var(--sim-series-2) 20%, color-mix(in oklab, var(--sim-series-3) 24%, var(--sim-bg-surface)))';
    const lens = `<path d="${L}" style="fill:${lensFill}"/>`;
    const rims = ell(g.bx, g.byc, g.brx, g.bry, `fill:none;stroke:${rimOf(2)};stroke-width:3`) + ell(g.bx, g.cyc, g.brx, g.bry, `fill:none;stroke:${rimOf(3)};stroke-width:3`);
    svg += o.lensLit ? `<g data-narr="bc-lens">${lens}</g>${rims}` : lens + rims;
    return { svg, lensPath: L };
  }

  _elements(g, o = {}) {
    let svg = '';
    for (const [id, it] of g.items) {
      let e = '';
      if ((o.ring ?? []).includes(id)) e += `<circle cx="${f1(it.x)}" cy="${f1(it.y)}" r="${f1(g.size * 0.82)}" style="fill:none;stroke:var(--sim-accent);stroke-width:3.5"/>`;
      e += `<text x="${f1(it.x)}" y="${f1(it.y + g.size * 0.36)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${g.size}px;font-weight:700">${it.v}</text>`;
      svg += `<g data-narr="${id}">${e}</g>`;
    }
    return svg;
  }

  /** A tag beside the right tip of the lens: lines of [plain, body]. */
  _tipTag(g, lines, size, dx = 12) {
    const x = g.bx + g.tipHalf + dx, lh = size * 1.32, y0 = g.cy - ((lines.length - 1) * lh) / 2 + size * 0.35;
    return lines.map(([, body], i) => `<text x="${f1(x)}" y="${f1(y0 + i * lh)}" style="fill:var(--sim-label);font-size:${size}px;font-weight:700;white-space:pre;${halo}">${body}</text>`).join('');
  }

  /** A rounded chip of one or more lines [[plain, body]], centred at cx with its top at y. */
  _chip(cx, y, lines, size, o = {}) {
    const lh = size * 1.3;
    const w = Math.max(...lines.map(([t]) => textWidth(t, size))) + size * 0.9, h = lines.length * lh + size * 0.35, x = cx - w / 2;
    let g = `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(size * 0.32)}" style="fill:color-mix(in oklab, var(--sim-accent) 10%, var(--sim-bg-surface));stroke:var(--sim-accent);stroke-width:${o.stroke ?? 2.5}"/>`;
    lines.forEach(([, body], i) => {
      g += `<text x="${f1(cx)}" y="${f1(y + size * 0.18 + lh * (i + 0.5) + size * 0.35)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${size}px;font-weight:700;white-space:pre">${body}</text>`;
    });
    return { svg: g, w, h };
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const P = !!st.portrait, W = st.W || (P ? 380 : 680), cxS = W / 2;
    const tag = P ? 22 : 28;
    const pop = (d) => (d != null ? ` class="spl-pop" style="--d:${f1(d)}s"` : '');
    const fade = (d) => (d != null ? ` class="spl-in" style="--d:${f1(d)}s"` : '');
    let svg = '';

    if (step < 2) {
      const g = this._geo(st);
      const D = this._diagram(g, { lensLit: step === 0 });
      svg += D.svg;
      if (step === 0) {
        // b1: B n C lit, then the arrows of A x (B n C) and their roster chip.
        const tagLines = P
          ? [[`B ${CAP} C`, `B ${CAP_T} C`], [`= {${BNC.join(', ')}}`, `= {${BNC.join(', ')}}`]]
          : [[`B ${CAP} C = {${BNC.join(', ')}}`, `B ${CAP_T} C = {${BNC.join(', ')}}`]];
        svg += `<g data-narr="bc"><g${fade(fr)}>${this._tipTag(g, tagLines, tag)}</g></g>`;
        const ars = this._arrows(g, AxBNC.map(([a, b]) => ({ a, b, k: 0 })));
        let ag = ars.map((ar, i) => `<g data-narr="ar-${ar.a}-${ar.b}">${this._arrowSvg(ar, 'var(--sim-accent)', fr == null ? null : fr + 0.6 + i * MOTION.arrow)}</g>`).join('');
        const t = roster(AxBNC);
        const chipY = g.cy + g.p / 2 + g.bry + (P ? 18 : 14);
        const c = this._chip(cxS, chipY, [[t, t]], tag);
        ag += `<g${pop(fr == null ? null : fr + 0.6 + AxBNC.length * MOTION.arrow)}>${c.svg}</g>`;
        svg += `<g data-narr="a-bc">${ag}</g>`;
        svg += this._elements(g);
      } else {
        // b2: A x B in tone 2, then A x C in tone 3; a pair in both gets one two-tone arrow.
        // One arrow per pair: A x B in tone 2, A x C in tone 3; a pair in both lists keeps its tone-2 arrow and
        // gets tone-3 dashes drawn over it (a two-tone dash), then a heavier stroke and 4 a ring (common).
        const isCommon = (p) => COMMON.some((q) => samePair(p, q));
        const four = COMMON.map((p) => p[1]).filter((v, i, a) => a.indexOf(v) === i).map((v) => `b-${v}`);
        const uniq = [...AxB, ...AxC.filter((p) => !isCommon(p))].map(([a, b]) => ({ a, b, k: 0 }));
        const ars = this._arrows(g, uniq, { ringed: four });
        const arOf = (p) => ars.find((r) => r.a === p[0] && r.b === p[1]);
        const t0 = fr == null ? null : fr + 0.2;
        const tCommon = t0 == null ? null : t0 + (AxB.length + AxC.length) * EACH + 0.3;
        let ab = AxB.map((p, i) => this._arrowSvg(arOf(p), ser(2), t0 == null ? null : t0 + i * EACH, 3.5, EACH)).join('');
        let ac = '';
        AxC.forEach((p, i) => {
          const d = t0 == null ? null : t0 + (AxB.length + i) * EACH, ar = arOf(p);
          if (!isCommon(p)) { ac += this._arrowSvg(ar, ser(3), d, 3.5, EACH); return; }
          // The tone-3 dashes over the tone-2 arrow of the same pair.
          const dash = `<path d="${ar.d}" style="fill:none;stroke:${ser(3)};stroke-width:3.5;stroke-dasharray:9 9"/>`;
          ac += d == null ? dash : `<g class="spl-in" style="--d:${f1(d)}s">${dash}</g>`;
        });
        const both = COMMON.map((p) => {
          const ar = arOf(p);
          return `<path d="${ar.d}" style="fill:none;stroke:${ser(2)};stroke-width:6.5;stroke-linecap:round"/><path d="${ar.d}" style="fill:none;stroke:${ser(3)};stroke-width:6.5;stroke-dasharray:9 9"/>${this._arrowSvg(ar, 'var(--sim-accent)', null, 0)}`;
        }).join('');
        const ring = four.map((id) => { const it = g.items.get(id); return `<circle cx="${f1(it.x)}" cy="${f1(it.y)}" r="${f1(g.size * 0.82)}" style="fill:none;stroke:var(--sim-accent);stroke-width:3.5"/>`; }).join('');
        svg += `<g data-narr="ab">${ab}</g>`;
        svg += `<g data-narr="ac">${ac}</g>`;
        svg += `<g data-narr="common"><g${fade(tCommon)}>${both}${ring}${this._tipTag(g, [['in both', 'in both']], tag, P ? 14 : 22)}</g></g>`;
        svg += this._elements(g);
      }
      return { svg };
    }

    // b3: the law chip, then the subset picture.
    const lawL = `A ${X} (B ${CAP} C)`, lawLb = `A ${X} (B ${CAP_T} C)`;
    const lawR = `(A ${X} B) ${CAP} (A ${X} C)`, lawRb = `(A ${X} B) ${CAP_T} (A ${X} C)`;
    const csz = P ? 28 : 33;
    const lines = P ? [[lawL, lawLb], [`= ${lawR}`, `= ${lawRb}`]] : [[`${lawL} = ${lawR}`, `${lawLb} = ${lawRb}`]];
    const c = this._chip(cxS, P ? 18 : 26, lines, csz, { stroke: 3 });
    svg += `<g data-narr="law"><g${pop(fr)}>${c.svg}</g></g>`;
    const top = (P ? 18 : 26) + c.h;
    const sz = P ? 30 : 34;
    const q = P ? { cx: cxS, cy: top + 140, rx: 132, ry: 92 } : { cx: 210, cy: top + 150, rx: 158, ry: 104 };
    const pp = { cx: q.cx - q.rx * 0.18, cy: q.cy + q.ry * 0.16, rx: q.rx * 0.46, ry: q.ry * 0.46 };
    let sub = `<ellipse cx="${f1(q.cx)}" cy="${f1(q.cy)}" rx="${f1(q.rx)}" ry="${f1(q.ry)}" style="fill:${fillOf(2)};stroke:${rimOf(2)};stroke-width:3"/>`;
    sub += `<text x="${f1(q.cx + q.rx * 0.5)}" y="${f1(q.cy - q.ry * 0.42)}" text-anchor="middle" style="fill:${inkOf(2)};font-size:${sz}px;font-weight:800">Q</text>`;
    sub += `<ellipse cx="${f1(pp.cx)}" cy="${f1(pp.cy)}" rx="${f1(pp.rx)}" ry="${f1(pp.ry)}" style="fill:${fillOf(1)};stroke:${rimOf(1)};stroke-width:3"/>`;
    sub += `<text x="${f1(pp.cx)}" y="${f1(pp.cy + sz * 0.35)}" text-anchor="middle" style="fill:${inkOf(1)};font-size:${sz}px;font-weight:800">P</text>`;
    const tl = [[`P ${SUB_T} Q gives`], [`P ${X} C ${SUB_T} Q ${X} C`]];
    const lh = tag * 1.3;
    if (P) {
      const y0 = q.cy + q.ry + tag * 1.35;
      tl.forEach(([b], i) => { sub += `<text x="${f1(cxS)}" y="${f1(y0 + i * lh)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${tag}px;font-weight:700;white-space:pre">${b}</text>`; });
    } else {
      const x0 = q.cx + q.rx + 26, y0 = q.cy - lh / 2 + tag * 0.35;
      tl.forEach(([b], i) => { sub += `<text x="${f1(x0)}" y="${f1(y0 + i * lh)}" style="fill:var(--sim-label);font-size:${tag}px;font-weight:700;white-space:pre">${b}</text>`; });
    }
    svg += `<g data-narr="subset"><g${fade(fr == null ? null : fr + 0.5)}>${sub}</g></g>`;
    return { svg };
  }

  testState() {
    return { bnc: BNC, axBnc: AxBNC, axB: AxB, axC: AxC, common: COMMON, lawHolds: LAW_HOLDS };
  }
}
