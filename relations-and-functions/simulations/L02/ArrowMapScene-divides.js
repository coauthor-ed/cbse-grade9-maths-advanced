/**
 * ArrowMapScene-divides - blk-l02-s04 "A relation from a rule: worked / The pairs / Domain and range" (3 beats).
 * SvgScene + kit SimMapSvg + shared/RelCast. A = {4, 6, 9} (oval left, tone 1), B = {2, 3, 5} (oval right, tone 2),
 * R = {(a, b) : b divides a}: the 9 pairs of A x B are tested in code (a % b === 0); the 4 kept pairs are the arrows;
 * domain from domainOf, range from rangeOf, the B element with no arrow (5) computed from them.
 *   b1 (STEP test) arriving: the test pass. Each of the 9 candidate pairs flashes a dashed arrow (0.5 s slot, in A
 *      order then B order), its two elements softly lit; one status line "2 divides 4: yes" / "3 divides 4: no".
 *      A kept pair turns into a solid arrow; a failed one fades. Cold landing: the 4 arrows at rest, no status.
 *   b2 (STEP pairs) the 4 arrows at rest; the roster chip row "R = {(4, 2), (6, 2), (6, 3), (9, 3)}" under the diagram.
 *   b3 (STEP parts) a bracket "domain" round all of A; a bracket "range" round 2 and 3; 5 a soft ring; 6's two arrows
 *      (ar-6-2, ar-6-3) lit; one strip chip under the diagram "6 has two images: 2 and 3" (computed). No roster.
 * Phone (380 x 520): the ovals fill the frame; "domain" / "range" written under their oval with a dashed leader from
 *   the bracket. Status line, roster and the b3 chip sit in the strip under the diagram.
 * data-narr: oval-a oval-b; test (b1: the arrows + the test pass + status); arrows (b2, b3: all arrows);
 *   ars-<a>, ar-<a>-<b>, a-<v>, b-<v> (kit); roster (+ pair-<i>); domain, range (bracket + word); b-5; the
 *   b3 strip chip carries ars-6 too.
 * Narration focus ids: oval-a oval-b test roster domain range b-5 ars-6.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { rangeOf, domainOf, elId, arId, arsId } from 'simulations/base/kit/SimMapSvg.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, textOf, arriving, mapFor, rosterFor } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const A = [4, 6, 9], B = [2, 3, 5];
const divides = (b, a) => a % b === 0;
// The test pass: every pair of A x B, in A order then B order, with its verdict computed.
const TESTS = [];
for (const a of A) for (const b of B) TESTS.push({ a, b, keep: divides(b, a) });
const PAIRS = TESTS.filter((t) => t.keep).map((t) => [t.a, t.b]);
const DOMAIN = domainOf(PAIRS, A);
const RANGE = rangeOf(PAIRS, B);
const FREE = B.filter((b) => !RANGE.includes(b));
// The element the parts beat names for "two images": the first element of A with more than one arrow.
const TWO = A.find((a) => PAIRS.filter((p) => p[0] === a).length > 1);
const SLOT = 0.5;
// The kit-built ids the slide cues (made from elId / arId / arsId; listed so tools can read them).
const FOCUS_IDS = ['oval-a', 'oval-b', 'test', 'roster', 'domain', 'range', 'b-5', 'ars-6'];

const CSS = REL_CAST_CSS + `
svg .dv-try { opacity: 0; animation: dv-try var(--dur, 0.5s) linear both; animation-delay: var(--d, 0s); }
@keyframes dv-try { 0% { opacity: 0; } 12% { opacity: 1; } 70% { opacity: 1; } 100% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { svg .dv-try { display: none; } }
`;

/** Wrap every arrow group (data-narr ars-<a>) in one group with the given id (kit order: ovals, arrows, elements). */
function wrapArrows(svg, id, extra) {
  const i = svg.indexOf('<g data-narr="ars-');
  if (i < 0) return svg;
  const rest = svg.slice(i);
  const j = rest.search(/<g data-narr="[ab]-/);
  if (j < 0) return svg;
  return svg.slice(0, i) + `<g data-narr="${id}">` + rest.slice(0, j) + (extra ?? '') + '</g>' + rest.slice(j);
}

/** The inner markup (path + head) of each arrow group in a kit map svg, by arrow id. */
function arrowInners(svg) {
  const out = new Map(), re = /<g data-narr="(ar-[^"]+)" style="opacity:[^"]*">(.*?)<\/g>/g;
  let m;
  while ((m = re.exec(svg))) out.set(m[1], m[2]);
  return out;
}

const halo = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';

export class ArrowMapSceneDivides extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Arrow diagram. Set A = {4, 6, 9} on the left, set B = {2, 3, 5} on the right. R = {(a, b) : b divides a}. Each of the 9 pairs is tested; 4 are kept: arrows from 4 to 2, 6 to 2, 6 to 3 and 9 to 3. R = {(4, 2), (6, 2), (6, 3), (9, 3)}. The domain is {4, 6, 9}; the range is {2, 3}; 5 divides none of them. 6 has two images, 2 and 3.';

  css() { return CSS; }

  stageHeight(st) { return st.portrait ? 496 : 396; }

  /** The diagram box and the strip under it, the same every beat (the picture never jumps). */
  _layout(st) {
    // b3 keeps the same box: its strip holds the one "two images" chip.
    return st.portrait
      ? { box: { x: 0, y: 0, w: 380, h: 410 }, outerA: 30, outerB: 30, pitch: 100, strip: 410 }
      : { box: { x: 0, y: 0, w: 680, h: 336 }, outerA: 130, outerB: 130, strip: 336 };
  }

  /** Phone: a bracket's word written under its oval, joined to the bracket by a dashed leader (approved shape). */
  _under(st, L, side, members, text, narrId, delay) {
    const S = side === 'a' ? L.a : L.b, out = side === 'a' ? -1 : 1, size = textOf(st).tag;
    const its = S.items.filter((it) => members.includes(it.v));
    const bx = S.cx + out * (S.rx + L.size * 0.45), y1 = Math.max(...its.map((i) => i.y)) + L.size * 0.6;
    const y = S.cy + S.ry + size * 1.45;
    const lead = `<path d="M${bx.toFixed(1)} ${y1.toFixed(1)}V${(y - size * 0.35).toFixed(1)}" style="fill:none;stroke:var(--sim-accent);stroke-width:2.5;stroke-dasharray:4 6;stroke-linecap:round"/>`;
    const tx = bx - out * size * 0.2;
    const t = `<text x="${tx.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${out < 0 ? 'start' : 'end'}" style="fill:var(--sim-accent);font-size:${size}px;font-weight:700;${halo}">${text}</text>`;
    const an = delay != null ? ` class="spl-in" style="--d:${delay.toFixed(2)}s"` : '';
    return `<g data-narr="${narrId}"${an}>${lead}${t}</g>`;
  }

  /** b3 strip: one chip "6 has two images: 2 and 3" under the diagram, computed from the relation; same chip
   * style as the roster chips (lit). Text >= 26 design px (phone 20). Carries ars-<TWO> with 6's arrows. */
  _twoChip(st, lay, L, delay) {
    const imgs = PAIRS.filter((p) => p[0] === TWO).map((p) => p[1]);
    const words = ['no', 'one', 'two', 'three', 'four'];
    const text = `${TWO} has ${words[imgs.length] ?? imgs.length} images: ${imgs.slice(0, -1).join(', ')} and ${imgs[imgs.length - 1]}`;
    const size = Math.max(st.portrait ? 20 : 26, textOf(st).tag);
    const padX = size * 0.5, chipH = size * 1.45, w = textWidth(text, size) + padX * 2;
    const W = st.portrait ? 380 : 680, x = W / 2 - w / 2;
    // Phone: below the "domain" / "range" words written under the ovals (see _under), inside the stage.
    const under = st.portrait ? Math.max(L.a.cy + L.a.ry, L.b.cy + L.b.ry) + textOf(st).tag * 1.45 + 12 : -Infinity;
    const y = Math.min(Math.max(lay.strip + (st.portrait ? 14 : 8), under), this.stageHeight(st) - chipH - 2);
    const g = `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${chipH.toFixed(1)}" rx="${(size * 0.32).toFixed(1)}" style="fill:color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface));stroke:var(--sim-accent);stroke-width:3.5"/>`
      + `<text x="${(W / 2).toFixed(1)}" y="${(y + chipH / 2 + size * 0.35).toFixed(1)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${size}px;font-weight:700;white-space:pre">${text}</text>`;
    const an = delay != null ? ` class="spl-pop" style="--d:${delay.toFixed(2)}s"` : '';
    return `<g data-narr="${arsId(TWO)}"><g${an}>${g}</g></g>`;
  }

  /** b1 arriving: the 9 dashed tries, the lit pair, the status line; kept arrows switch to solid in their slot. */
  _testPass(st, lay, L, mapSvgStr, fr) {
    const all = mapFor(st, A, B, TESTS.map((t) => [t.a, t.b]), { box: lay.box, outerA: lay.outerA, outerB: lay.outerB, pitch: lay.pitch });
    const inner = arrowInners(all.svg);
    const size = textOf(st).label, cx = st.portrait ? 190 : 340, cy = lay.strip + (st.portrait ? 62 : 40);
    let tries = '', status = '', discs = '';
    let svg = mapSvgStr;
    TESTS.forEach((t, i) => {
      const d = fr + i * SLOT, id = arId(t.a, t.b);
      const raw = (inner.get(id) ?? '').replace('stroke-linecap:round"', 'stroke-linecap:round;stroke-dasharray:0.045 0.04"');
      tries += `<g class="dv-try" style="--d:${d.toFixed(2)}s;--dur:${SLOT.toFixed(2)}s">${raw}</g>`;
      for (const eid of [elId('a', t.a), elId('b', t.b)]) {
        const it = L.el(eid);
        if (it) discs += `<circle class="spl-flash" cx="${it.x.toFixed(1)}" cy="${it.y.toFixed(1)}" r="${(L.size * 0.8).toFixed(1)}" style="--d:${d.toFixed(2)}s;--dur:${SLOT.toFixed(2)}s;fill:var(--sim-accent);fill-opacity:0.22"/>`;
      }
      const verdict = t.keep ? 'yes' : 'no';
      status += `<text class="spl-flash" x="${cx}" y="${cy}" text-anchor="middle" style="--d:${d.toFixed(2)}s;--dur:${SLOT.toFixed(2)}s;fill:var(--sim-label);font-size:${size}px;font-weight:700">${t.b} divides ${t.a}: <tspan style="fill:var(${t.keep ? '--sim-accent' : '--sim-label-muted'})">${verdict}</tspan></text>`;
      if (t.keep) {
        svg = svg.replace(`<g data-narr="${id}" style="opacity:1">`, `<g data-narr="${id}" class="spl-in" style="--d:${(d + SLOT * 0.5).toFixed(2)}s;opacity:1">`);
      }
    });
    svg = wrapArrows(svg, 'test', tries);
    return discs + svg + `<g data-narr="test-status">${status}</g>`;
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.3 : null;
    const later = (s) => (fr == null ? null : fr + s);
    const ph = !!st.portrait, lay = this._layout(st);
    const base = { box: lay.box, outerA: lay.outerA, outerB: lay.outerB, pitch: lay.pitch };
    let o = {};
    if (step === 2) {
      const ars = PAIRS.filter((p) => p[0] === TWO).map((p) => arId(p[0], p[1]));
      o = {
        lit: [...ars, elId('a', TWO)],
        ring: FREE.map((b) => elId('b', b)),
        braces: [
          { side: 'a', members: DOMAIN, label: ph ? null : 'domain', narr: 'domain', draw: fr },
          { side: 'b', members: RANGE, label: ph ? null : 'range', narr: 'range', tone: 'accent', draw: later(0.6) },
        ],
      };
    }
    const m = mapFor(st, A, B, PAIRS, { ...base, ...o });
    let svg;
    if (step === 0) svg = fr != null ? this._testPass(st, lay, m.L, m.svg, fr) : wrapArrows(m.svg, 'test');
    else svg = wrapArrows(m.svg, 'arrows');
    if (step === 1) {
      const w = ph ? 360 : 640;
      const r0 = rosterFor(st, PAIRS, { x: 0, y: 0, w, name: 'R' });
      const x = (st.portrait ? 380 : 680) / 2 - r0.w / 2;
      const r = rosterFor(st, PAIRS, { x, y: lay.strip + (ph ? 14 : 8), w, name: 'R', draw: fr, each: 0.3 });
      svg += r.svg;
    }
    if (step === 2 && ph) {
      svg += this._under(st, m.L, 'a', DOMAIN, 'domain', 'domain', fr);
      svg += this._under(st, m.L, 'b', RANGE, 'range', 'range', later(0.6));
    }
    if (step === 2) svg += this._twoChip(st, lay, m.L, later(1.6));
    return { svg };
  }

  testState() {
    return { tests: TESTS, pairs: PAIRS, domain: DOMAIN, range: RANGE, free: FREE, two: TWO, focus: FOCUS_IDS };
  }
}
