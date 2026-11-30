/**
 * PreimageWorkedScene - blk-l03-s06 "Finding a pre-image" (3 beats). SvgScene + kit SimMapSvg + shared/RelCast.
 * f(x) = 3x - 4. Set A (oval left, tone 1) holds the unknown x; set B (oval right, tone 2) holds the image 11.
 * The pre-image is solved in code (x = (11 + 4) / 3), the working lines are built from the formula's numbers,
 * and the check value f(x) is computed; nothing typed. ONE chip under the diagram carries the key result.
 *   b1 (STEP backwards) the two ovals; "x = ?" in A, 11 in B; a dashed arrow from ? to 11; an accent marker walks
 *      back along it from 11 to ? (0.8 s); status line "follow the arrow backwards". Cold landing: marker at ?.
 *   b2 (STEP working) the chip, one line, big, ticks 3x - 4 = 11 -> 3x = 15 -> x = 5 (0.7 s a step); at the end
 *      the ? in A becomes 5. Cold landing: chip "x = 5" and "x = 5" in A, at rest. The arrow stays dashed.
 *   b3 (STEP check) the A element is 5; the arrow 5 -> 11 solid and lit (draws in 0.5 s); check chip
 *      "f(5) = 3 x 5 - 4 = 11" (real times and minus glyphs) with a tick.
 * Phone: the one diagram fills the top of the 380 x 520 portrait frame, the chip under it.
 * data-narr: oval-a oval-b; x-q (the A element "x = ?" / "x = 5", the dashed arrow, the marker and the status
 *   line, so they light together); b-11; work (the b2 chip); a-5, ar-5-11 (kit, b3); check (the b3 chip + tick).
 * Narration focus ids: b-11 x-q work check ar-5-11.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { elId, arId } from 'simulations/base/kit/SimMapSvg.js';
import { mathSvg, textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, MOTION, arriving, mapFor } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const TIMES = String.fromCharCode(0xd7);
// f(x) = K x + C; the image asked about is Y.
const K = 3, C = -4, Y = 11;
const fx = (x) => K * x + C;
const X0 = (Y - C) / K;                       // the pre-image, solved in code
const A = [X0], B = [Y];
const PAIRS = A.map((a) => [a, fx(a)]).filter((p) => B.includes(p[1]));
const AR0 = arId(X0, Y);
const cTxt = (c) => (c < 0 ? ` - ${-c}` : ` + ${c}`);
// The three working results, from the numbers above.
const LINES = [`${K}x${cTxt(C)} = ${Y}`, `${K}x = ${Y - C}`, `x = ${X0}`];
const CHECK = `f(${X0}) = ${K} ${TIMES} ${X0}${cTxt(C)} = ${fx(X0)}`;
const STEP_S = 0.7;

const SCENE_CSS = `
svg .pw-walk { animation: pw-walk 0.8s ease-in-out both; animation-delay: var(--d, 0s); }
@keyframes pw-walk {
  0% { transform: translate(var(--x0), var(--y0)); opacity: 0; }
  8% { opacity: 1; }
  25% { transform: translate(var(--x1), var(--y1)); }
  50% { transform: translate(var(--x2), var(--y2)); }
  75% { transform: translate(var(--x3), var(--y3)); }
  100% { transform: translate(var(--x4), var(--y4)); opacity: 1; }
}
@media (prefers-reduced-motion: reduce) { svg .pw-walk { animation: none; } }
`;

const f1 = (v) => (+v).toFixed(1);
const anim = (cls, d, extra = '') => (d == null ? '' : ` class="${cls}" style="--d:${f1(d)}s;${extra}"`);

// Cue ids built by the kit (SimMapSvg): listed so focus-lint can read them.
const FOCUS_IDS = ['b-11', 'ar-5-11'];

export class PreimageWorkedScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = `Arrow diagram for f(x) = 3x - 4. Set A on the left holds the unknown x; set B on the right holds 11. Follow the arrow backwards from 11: 3x - 4 = 11, so 3x = 15, so x = 5. Check: f(5) = 3 times 5 - 4 = 11, and the arrow from 5 ends at 11.`;

  css() { return REL_CAST_CSS + SCENE_CSS; }

  stageHeight(st) { return st.portrait ? 496 : 396; }

  /** Sizes and boxes: the diagram on top (the biggest thing), the chip row under it. */
  _geo(st) {
    return st.portrait
      ? { box: { x: 0, y: 8, w: st.W, h: 300 }, size: 34, outer: 0, chipY: 392, chipS: 34, checkS: 26, line: 22 }
      : { box: { x: 40, y: 4, w: st.W - 80, h: 262 }, size: 46, outer: 20, chipY: 330, chipS: 42, checkS: 36, line: 28 };
  }

  /** The dashed arrow from the unknown to 11 (same curve the kit draws), plus its five walk points 11 -> ?. */
  _back(L, g, wq) {
    const sa = L.a.items[0], tb = L.b.items[0];
    const s = { x: sa.x + wq / 2 + g.size * 0.32, y: sa.y }, e = { x: tb.x - tb.w / 2 - g.size * 0.3, y: tb.y };
    const len = Math.hypot(e.x - s.x, e.y - s.y) || 1, ny = -(e.x - s.x) / len, nx = (e.y - s.y) / len;
    const bow = 0.07 * len * (ny <= 0 ? 1 : -1);
    const c = { x: (s.x + e.x) / 2 + nx * bow, y: (s.y + e.y) / 2 + ny * bow };
    const head = 3.5 * 3.4, tl = Math.hypot(e.x - c.x, e.y - c.y) || 1, ux = (e.x - c.x) / tl, uy = (e.y - c.y) / tl;
    const pe = { x: e.x - ux * head * 0.75, y: e.y - uy * head * 0.75 };
    const q = (t) => ({ x: (1 - t) * (1 - t) * s.x + 2 * t * (1 - t) * c.x + t * t * pe.x, y: (1 - t) * (1 - t) * s.y + 2 * t * (1 - t) * c.y + t * t * pe.y });
    const bx = e.x - ux * head, by = e.y - uy * head;
    const path = `<path d="M${f1(s.x)} ${f1(s.y)}Q${f1(c.x)} ${f1(c.y)} ${f1(pe.x)} ${f1(pe.y)}" style="fill:none;stroke:var(--sim-accent);stroke-width:3.5;stroke-linecap:round;stroke-dasharray:11 9"/>`
      + `<path d="M${f1(e.x)} ${f1(e.y)}L${f1(bx - uy * head * 0.52)} ${f1(by + ux * head * 0.52)}L${f1(bx + uy * head * 0.52)} ${f1(by - ux * head * 0.52)}Z" style="fill:var(--sim-accent)"/>`;
    const walk = [1, 0.75, 0.5, 0.25, 0.06].map(q);
    return { path, walk };
  }

  /** The unknown (or its value) as the A element, bold, italic x. */
  _unknown(L, g, src, d, cls) {
    const it = L.a.items[0];
    const m = mathSvg(it.x, it.y + g.size * 0.36, src, { size: g.size, anchor: 'middle', halo: false });
    return `<g${anim(cls, d)}><g style="font-weight:700">${m.svg}</g></g>`;
  }

  /** A chip (one line, big) centred at x under the diagram; o.tick adds a check mark after the text. */
  _chip(st, g, src, size0, o = {}) {
    // Shrink to the live width (st.W follows the host) when the line would not fit with its padding.
    const w0 = mathSvg(0, 0, src, { size: size0, anchor: 'start', halo: false }).w + (o.tick ? size0 * 1.2 : 0) + size0 * 1.1;
    const size = Math.round(size0 * Math.min(1, (st.W - 12) / w0));
    const m = mathSvg(0, 0, src, { size, anchor: 'start', halo: false });
    const tickW = o.tick ? size * 1.2 : 0, padX = size * 0.55, h = size * 1.6;
    const w = m.w + tickW + padX * 2, x0 = st.W / 2 - w / 2, y0 = g.chipY - h / 2;
    let s = `<rect x="${f1(x0)}" y="${f1(y0)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(h * 0.3)}" style="fill:color-mix(in oklab, var(--sim-accent) 10%, var(--sim-bg-surface));stroke:var(--sim-accent);stroke-width:2.5"/>`;
    s += mathSvg(x0 + padX, g.chipY + size * 0.34, src, { size, anchor: 'start', halo: false }).svg;
    if (o.tick) {
      const tx = x0 + padX + m.w + size * 0.35, ty = g.chipY, k = size * 0.42;
      s += `<path d="M${f1(tx)} ${f1(ty)}L${f1(tx + k * 0.75)} ${f1(ty + k * 0.75)}L${f1(tx + k * 2)} ${f1(ty - k * 0.9)}" style="fill:none;stroke:var(--sim-success);stroke-width:${f1(size * 0.14)};stroke-linecap:round;stroke-linejoin:round"/>`;
    }
    return `<g style="font-weight:700">${s}</g>`;
  }

  /** mapFor, with both ovals widened by the same amount so "x = ?" sits clear of the A rim (the kit sizes the
   * oval from the element 5). The extra width is reserved as outer room, so the centres, the elements and the
   * arrows stay where the kit puts them; only the two oval rx values grow, the same in every beat. */
  _map(st, g, o) {
    const wq = Math.max(textWidth('x = ?', g.size), textWidth(`x = ${X0}`, g.size));
    const probe = mapFor(st, A, B, PAIRS, { ...o, hidden: [elId('a', X0), AR0] }).L;
    const d = Math.max(0, wq / 2 + g.size * 0.6 - probe.a.rx);
    const m = mapFor(st, A, B, PAIRS, { ...o, outerA: o.outerA + d, outerB: o.outerB + d });
    let svg = m.svg;
    for (const k of ['a', 'b']) {
      const S = m.L[k], at = svg.indexOf(`data-narr="oval-${k}"`);
      const tag = `rx="${f1(S.rx)}"`, j = svg.indexOf(tag, at);
      if (at >= 0 && j >= 0) svg = svg.slice(0, j) + `rx="${f1(S.rx + d)}"` + svg.slice(j + tag.length);
    }
    return { L: m.L, svg };
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const g = this._geo(st);
    const base = { box: g.box, size: g.size, outerA: g.outer, outerB: g.outer };
    let svg = '';
    if (step < 2) {
      // The A element and the arrow are drawn by the scene: the unknown is not yet a value.
      const m = this._map(st, g, { ...base, hidden: [elId('a', X0), AR0] });
      const L = m.L;
      const wq = Math.max(textWidth('x = ?', g.size), textWidth(`x = ${X0}`, g.size));
      const bk = this._back(L, g, wq);
      let xq = `<g${anim('spl-in', fr)}>${bk.path}</g>`;
      if (step === 0) {
        xq += this._unknown(L, g, 'x = ?', null);
        const w = bk.walk, r = g.size * 0.2, last = w[w.length - 1];
        const vars = w.map((p, i) => `--x${i}:${f1(p.x)}px;--y${i}:${f1(p.y)}px;`).join('');
        const cls = fr != null ? ` class="pw-walk" style="--d:${f1(fr + 0.5)}s;${vars}transform:translate(${f1(last.x)}px, ${f1(last.y)}px)"` : ` style="transform:translate(${f1(last.x)}px, ${f1(last.y)}px)"`;
        xq += `<g${cls}><circle cx="0" cy="0" r="${f1(r)}" style="fill:var(--sim-accent);stroke:var(--sim-bg-surface);stroke-width:3"/></g>`;
        const words = 'follow the arrow backwards', ls = Math.min(g.line, Math.floor(g.line * (st.W - 16) / textWidth(words, g.line)));
        const lt = `<text x="${f1(st.W / 2)}" y="${f1(g.chipY + ls * 0.36)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${ls}px;font-weight:700">${words}</text>`;
        svg = m.svg + `<g data-narr="x-q">${xq}</g>` + `<g data-narr="x-q"${anim('spl-in', fr == null ? null : fr + 1.3)}>${lt}</g>`;
      } else {
        const tEnd = fr == null ? null : fr + STEP_S * 2 + 0.35;
        if (fr == null) xq += this._unknown(L, g, `x = ${X0}`, null);
        else {
          xq += `<g class="spl-flash" style="--d:0s;--dur:${f1(tEnd)}s">${this._unknown(L, g, 'x = ?', null)}</g>`;
          xq += this._unknown(L, g, `x = ${X0}`, tEnd, 'spl-pop');
        }
        let chip = '';
        if (fr == null) chip = this._chip(st, g, LINES[2], g.chipS);
        else {
          LINES.forEach((src, i) => {
            const d = fr + STEP_S * i;
            chip += i < LINES.length - 1
              ? `<g class="spl-flash" style="--d:${f1(d)}s;--dur:${f1(STEP_S)}s">${this._chip(st, g, src, g.chipS)}</g>`
              : `<g class="spl-in" style="--d:${f1(d)}s">${this._chip(st, g, src, g.chipS)}</g>`;
          });
        }
        svg = m.svg + `<g data-narr="x-q">${xq}</g>` + `<g data-narr="work">${chip}</g>`;
      }
    } else {
      const m = this._map(st, g, { ...base, lit: [AR0, elId('a', X0), elId('b', Y)], draw: fr, each: MOTION.arrow });
      const chip = this._chip(st, g, CHECK, g.checkS, { tick: true });
      svg = m.svg + `<g data-narr="check"${anim('spl-pop', fr == null ? null : fr + 0.7)}>${chip}</g>`;
    }
    return { svg };
  }

  testState() {
    return { focus: FOCUS_IDS, pairs: PAIRS, preimage: X0, image: Y, check: fx(X0), lines: LINES, checkLine: CHECK };
  }
}
