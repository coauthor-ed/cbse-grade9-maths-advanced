/**
 * ImageRuleScene - blk-l03-s05 "A function given by a formula" (3 beats). SvgScene + kit SimMapSvg + shared/RelCast.
 * f(x) = x^2 + 1 on A = {-1, 0, 1, 2} (oval left, tone 1), computed in code: the pairs come from the formula, the
 * right oval holds only the images (from rangeOf), labelled with the small word "images" (no set letter). An image
 * appears in the right oval when its first arrow arrives.
 *   b1 (STEP formula) the A oval; 2 lit; the arrow 2 -> 5 draws, 5 arrives; the working tag "2^2 + 1 = 5" beside
 *      the arrow. Cold landing: that arrow, 5 and the tag, at rest.
 *   b2 (STEP each) the other three arrows draw in turn (0.6 s each): -1 -> 2, 0 -> 1, 1 -> 2; each brings its
 *      working tag, which fades when the next one comes (at rest only the newest, "1^2 + 1 = 2"); the right oval
 *      fills to 1, 2, 5; the two arrows into 2 drawn thicker and 2 lit.
 *   b3 (STEP range) no working tags; the roster "range = {1, 2, 5}" (the images in set braces) under the
 *      diagram; 2 ringed and its 2 in the roster in the accent ink: two arrows end at 2, it is written once.
 * Phone: the one diagram fills the 380 x 520 portrait frame; tags placed by hand in the gap, beside their arrow.
 * data-narr: oval-a oval-b (with the "images" word) a-<v> b-<v> ar-<a>-<b> ars-<a> work-2 work-m1 work-0 work-1
 *   range (the roster).
 * Narration focus ids: oval-a a-2 work-2 ar-2-5 b-2 range.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { rangeOf, elId, arId, fmtEl } from 'simulations/base/kit/SimMapSvg.js';
import { mathSvg } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, textOf, arriving, mapFor, setFor, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const A = [-1, 0, 1, 2];
const fx = (x) => x * x + 1;
const SQ = '\u00b2', MINUS = '\u2212';
// One pair per element of A, from the formula.
const PAIRS = A.map((a) => [a, fx(a)]);
// The images, each once, in increasing order (the right oval, top to bottom).
const IMAGES = rangeOf(PAIRS).slice().sort((p, q) => p - q);
// b1 shows the last element; b2 the other three in A order.
const FIRST = PAIRS.find((p) => p[0] === 2);
const REST = PAIRS.filter((p) => p !== FIRST);
// The image reached by more than one arrow (computed).
const SHARED = IMAGES.filter((b) => PAIRS.filter((p) => p[1] === b).length > 1);
const EACH = 0.6;

const vid = (v) => String(v).replace(/^-/, 'm');
const workText = (a) => `${a < 0 ? '(' + MINUS + (-a) + ')' : a}${SQ} + 1 = ${fx(a)}`;
const workId = (a) => `work-${vid(a)}`;

const SCENE_CSS = `
svg .irs-pass { opacity: 0; animation: irs-pass var(--dur, 0.6s) ease both; animation-delay: var(--d, 0s); }
@keyframes irs-pass { 0% { opacity: 0; } 14% { opacity: 1; } 80% { opacity: 1; } 100% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { svg .irs-pass { display: none; } }
`;

// Cue ids built by the kit (SimMapSvg) and the work chips: listed so focus-lint can read them.
const FOCUS_IDS = ['oval-a', 'a-2', 'work-2', 'b-2'];

/** The kit arrow geometry (SimMapSvg arrowGeom, width 3.5): start right of the A element, end left of the B
 * element, a gentle bow, fanned where an element receives several. Used only to place the working tags. */
function geomOf(L, pairs) {
  const inn = new Map(), inK = new Map();
  for (const [, b] of pairs) inn.set(String(b), (inn.get(String(b)) || 0) + 1);
  const fan = Math.min(L.size * 0.34, L.pitch * 0.2), head = Math.max(11, 3.5 * 3.4);
  const res = [];
  for (const [a, b] of pairs) {
    const sa = L.el(elId('a', a)), tb = L.el(elId('b', b));
    if (!sa || !tb) continue;
    const kb = inK.get(String(b)) || 0, mb = inn.get(String(b));
    inK.set(String(b), kb + 1);
    const s = { x: sa.x + sa.w / 2 + L.size * 0.32, y: sa.y };
    const e = { x: tb.x - tb.w / 2 - L.size * 0.3, y: tb.y + (kb - (mb - 1) / 2) * fan };
    const len = Math.hypot(e.x - s.x, e.y - s.y) || 1, nx = (e.y - s.y) / len, ny = -(e.x - s.x) / len;
    const bow = 0.07 * len * (ny <= 0 ? 1 : -1);
    const c = { x: (s.x + e.x) / 2 + nx * bow, y: (s.y + e.y) / 2 + ny * bow };
    const tl = Math.hypot(e.x - c.x, e.y - c.y) || 1;
    const pe = { x: e.x - ((e.x - c.x) / tl) * head * 0.75, y: e.y - ((e.y - c.y) / tl) * head * 0.75 };
    res.push({ a, b, s, c, pe });
  }
  return res;
}
const qAt = (g, t) => ({ x: (1 - t) * (1 - t) * g.s.x + 2 * t * (1 - t) * g.c.x + t * t * g.pe.x, y: (1 - t) * (1 - t) * g.s.y + 2 * t * (1 - t) * g.c.y + t * t * g.pe.y });

export class ImageRuleScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Arrow diagram of f(x) = x squared + 1 on A = {\u22121, 0, 1, 2}. The right oval holds the images. 2 goes to 5 because 2 squared + 1 = 5. Then \u22121 goes to 2, 0 goes to 1 and 1 goes to 2. Two arrows end at 2. The range is {1, 2, 5}, each image written once.';

  css() { return REL_CAST_CSS + SCENE_CSS; }

  stageHeight(st) { return st.portrait ? 496 : 396; }

  /** The diagram box: the same every beat (the picture never jumps); room under it for the roster. */
  _box(st) { return st.portrait ? { x: 0, y: 0, w: st.W, h: 432 } : { x: 0, y: 0, w: st.W, h: 350 }; }

  /** A working tag beside arrow g: the spot along the arrow (either side) that touches no arrow and no oval. */
  _tag(st, L, geom, g, text, id, anim) {
    const size = st.portrait ? 24 : 32;
    const m0 = mathSvg(0, 0, text, { size });
    const inOval = (x, y) => [L.a, L.b].some((S) => ((x - S.cx) / (S.rx + 6)) ** 2 + ((y - S.cy) / (S.ry + 6)) ** 2 < 1);
    const nl = Math.hypot(g.pe.y - g.s.y, g.pe.x - g.s.x) || 1;
    let nx = (g.pe.y - g.s.y) / nl, ny = -(g.pe.x - g.s.x) / nl;
    if (ny > 0) { nx = -nx; ny = -ny; }
    const off = Math.abs(nx) * m0.w / 2 + Math.abs(ny) * m0.h / 2 + 7;
    let best = null;
    for (const t of [0.5, 0.42, 0.58, 0.34, 0.66]) {
      for (const sg of [1, -1]) {
        const p = qAt(g, t), cx = p.x + nx * off * sg, cy = p.y + ny * off * sg;
        const bx = { x: cx - m0.w / 2, y: cy - m0.h / 2, w: m0.w, h: m0.h };
        let hit = Math.abs(t - 0.5) * 2;
        for (const h of geom) for (let k = 0; k <= 24; k++) {
          const q = qAt(h, k / 24);
          if (q.x > bx.x - 5 && q.x < bx.x + bx.w + 5 && q.y > bx.y - 5 && q.y < bx.y + bx.h + 5) hit += 3;
        }
        for (const [u, v] of [[0, 0], [0.5, 0], [1, 0], [0, 0.5], [1, 0.5], [0, 1], [0.5, 1], [1, 1]]) if (inOval(bx.x + bx.w * u, bx.y + bx.h * v)) hit += 6;
        if (bx.x < 4 || bx.x + bx.w > st.W - 4 || bx.y < 4 || bx.y + bx.h > L.box.y + L.box.h) hit += 20;
        if (!best || hit < best.hit) best = { hit, cx, cy };
      }
    }
    const m = mathSvg(best.cx, best.cy - (m0.top + m0.bottom) / 2, text, { size, anchor: 'middle', halo: true });
    let cls = '';
    if (anim) cls = anim.pass ? ` class="irs-pass" style="--d:${anim.d.toFixed(2)}s;--dur:${anim.dur.toFixed(2)}s"` : ` class="spl-in" style="--d:${anim.d.toFixed(2)}s"`;
    return `<g data-narr="${id}"${cls}>${m.svg}</g>`;
  }

  /** Wrap element group id so it fades in at d seconds (an image arriving with its first arrow). */
  _arrive(svg, id, d) {
    const re = new RegExp(`<g data-narr="${id}"[^>]*>(?:(?!<g[ >]).)*?</g>`);
    return svg.replace(re, (m) => `<g class="spl-in" style="--d:${d.toFixed(2)}s">${m}</g>`);
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const T = textOf(st);
    const box = this._box(st);
    const pairs = step === 0 ? [FIRST] : PAIRS;
    const shown = new Set(pairs.map((p) => p[1]));
    const hidden = IMAGES.filter((b) => !shown.has(b)).map((b) => elId('b', b));
    const into = PAIRS.filter((p) => SHARED.includes(p[1])).map((p) => arId(p[0], p[1]));
    const o = { box, names: ['A', ''], outerA: st.portrait ? 4 : 40, outerB: st.portrait ? 4 : 40, pitch: st.portrait ? 96 : undefined, hidden };
    if (step === 0) {
      Object.assign(o, { lit: [elId('a', FIRST[0])], draw: fr, each: EACH, fresh: [arId(FIRST[0], FIRST[1])] });
    } else if (step === 1) {
      Object.assign(o, { lit: [...into, ...SHARED.map((b) => elId('b', b))], draw: fr, each: EACH, fresh: REST.map((p) => arId(p[0], p[1])) });
    } else {
      Object.assign(o, { lit: into, ring: SHARED.map((b) => elId('b', b)) });
    }
    const m = mapFor(st, A, IMAGES, pairs, o);
    const L = m.L;
    let svg = m.svg;
    // b1 / b2 arriving: each image fades in when its first arrow's head lands.
    if (fr != null && step === 0) svg = this._arrive(svg, elId('b', FIRST[1]), fr + EACH * 0.8);
    if (fr != null && step === 1) {
      const seen = new Set();
      REST.forEach((p, i) => { if (!seen.has(p[1])) { seen.add(p[1]); if (p[1] !== FIRST[1]) svg = this._arrive(svg, elId('b', p[1]), fr + EACH * (i + 0.8)); } });
    }
    // The word "images" where a set name would sit.
    const S = L.b, ly = S.cy - S.ry - L.size * 0.4;
    svg += narr('oval-b', `<text x="${S.cx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" style="fill:var(--sim-label-muted);font-size:${T.small}px;font-weight:700">images</text>`);
    // Working tags.
    const geom = geomOf(L, pairs);
    const gOf = (a) => geom.find((g) => g.a === a);
    if (step === 0) {
      svg += this._tag(st, L, geom, gOf(FIRST[0]), workText(FIRST[0]), workId(FIRST[0]), fr != null ? { d: fr + EACH } : null);
    } else if (step === 1) {
      if (fr != null) {
        svg += this._tag(st, L, geom, gOf(FIRST[0]), workText(FIRST[0]), workId(FIRST[0]), { pass: true, d: 0, dur: fr + EACH * 0.9 });
        REST.forEach((p, i) => {
          const last = i === REST.length - 1, d = fr + EACH * (i + 0.8);
          svg += this._tag(st, L, geom, gOf(p[0]), workText(p[0]), workId(p[0]), last ? { d } : { pass: true, d, dur: EACH * 1.1 });
        });
      } else {
        const p = REST[REST.length - 1];
        svg += this._tag(st, L, geom, gOf(p[0]), workText(p[0]), workId(p[0]), null);
      }
    } else {
      // The roster under the diagram: each image once; the shared image in the accent ink.
      const r = setFor(st, 'range', IMAGES, { x: st.W / 2, y: box.y + box.h + (st.portrait ? 44 : 34), anchor: 'middle', lit: SHARED.map((b) => IMAGES.indexOf(b)), draw: fr == null ? null : fr + 0.3 });
      svg += narr('range', r.svg);
    }
    return { svg };
  }

  testState() {
    return { focus: FOCUS_IDS, pairs: PAIRS, images: IMAGES, range: IMAGES.map(fmtEl), shared: SHARED };
  }
}
