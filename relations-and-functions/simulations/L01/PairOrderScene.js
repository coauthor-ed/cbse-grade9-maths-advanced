/**
 * PairOrderScene - blk-l01-s01 "An ordered pair / Order matters / Equal pairs" (3 beats). SvgScene + RelCast.
 * No ovals: the big pair text is the figure. Every pair, set and match is built in code from FIRST / SECOND.
 *   b1 (STEP pair)  "(2, 5)" very large, centred (pair-25); under the 2 a short leader tick and the tag
 *       "first element" (first), under the 5 "second element" (second). Tags fade in after the pair.
 *   b2 (STEP swap)  "(2, 5)" (pair-25) and a copy that travels to its own place while its 2 and 5 hop past each
 *       other (0.8 s) to form "(5, 2)" (pair-52); a big drawn not-equal sign between them; then the set row
 *       "{2, 5} = {5, 2}" (set) with a big "=". Side panel: one row "(2, 5) != (5, 2)", the set row under it.
 *       Phone: the pairs stacked, the not-equal sign between, the set row at the bottom.
 *   b3 (STEP equal) "(a, b) = (c, d)" large; an arc over the text links a and c with the tag "a = c" (match-first),
 *       an arc under it links b and d with the tag "b = d" (match-second). The b1 / b2 rows are gone.
 * Cold landing (deep link, resume, Previous): each beat's finished picture at rest (motion only on arrival).
 * data-narr: pair-25 first second pair-52 neq set pair-eq match-first match-second.
 * Narration focus ids: pair-25 first second pair-52 set match-first match-second.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene, tone } from 'simulations/base/kit/SimSvg.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, textOf, arriving, stageFor, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const FIRST = 2, SECOND = 5;
const SWAP_S = 0.8;

const n1 = (v) => (Math.round(v * 10) / 10).toString();
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';

/** One text piece centred on x. o: size, weight, fill, italic. */
function txt(x, y, s, o = {}) {
  const st = `font-size:${o.size}px;font-weight:${o.weight ?? 800};fill:${o.fill ?? 'var(--sim-label)'}${o.italic ? ';font-style:italic' : ''}${o.halo ? ';' + HALO : ''}`;
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${o.anchor ?? 'middle'}" style="${st}">${s}</text>`;
}

/**
 * A pair "(p, q)" centred on cx at baseline y, every piece placed on its own (so the first and second element
 * positions are known). o.wrap = '()' or '{}'; o.italic for letters; o.hop = { d, dur, hy } makes p and q start in
 * each other's place and hop past each other. Returns { svg, xp, xq, w }.
 */
function pairSvg(cx, y, size, p, q, o = {}) {
  const [l, r] = o.wrap === '{}' ? ['{', '}'] : ['(', ')'];
  const wl = textWidth(l, size) * 1.15, wr = wl, wp = textWidth(String(p), size), wq = textWidth(String(q), size);
  const wc = textWidth(', ', size) * 1.1;
  const w = wl + wp + wc + wq + wr;
  const x0 = cx - w / 2;
  const xp = x0 + wl + wp / 2, xq = x0 + wl + wp + wc + wq / 2;
  const br = { size, weight: 600, fill: 'var(--sim-label-muted)' };
  const el = { size, weight: 800, italic: o.italic };
  let pS = txt(xp, y, String(p), el), qS = txt(xq, y, String(q), el);
  if (o.hop) {
    const d = xq - xp, hy = o.hop.hy ?? size * 0.5;
    const an = (sx, sy) => `class="po-hop" style="--sx:${n1(sx)}px;--hy:${n1(sy)}px;--d:${o.hop.d}s;--dur:${o.hop.dur}s"`;
    pS = `<g ${an(d, -hy)}>${pS}</g>`;
    qS = `<g ${an(-d, hy)}>${qS}</g>`;
  }
  const svg = txt(x0 + wl / 2, y, l, br) + pS + txt(xp + wp * 0.5 + size * 0.03, y, ',', { ...br, anchor: 'start' }) + qS + txt(x0 + w - wr / 2, y, r, br);
  return { svg, xp, xq, w };
}

/** A drawn not-equal sign (the body font and 'Sim Math' have no negated forms): two bars and a slash. */
function neqSvg(cx, cy, s) {
  const h = s * 0.5, g = s * 0.17, sw = Math.max(4, s * 0.09);
  const bar = (yy) => `<line x1="${n1(cx - h)}" y1="${n1(yy)}" x2="${n1(cx + h)}" y2="${n1(yy)}"/>`;
  return `<g style="stroke:var(--sim-accent);stroke-width:${n1(sw)};stroke-linecap:round;fill:none">${bar(cy - g)}${bar(cy + g)}<line x1="${n1(cx + h * 0.45)}" y1="${n1(cy - s * 0.48)}" x2="${n1(cx - h * 0.45)}" y2="${n1(cy + s * 0.48)}"/></g>`;
}

/** A drawn equals sign in the accent, the size of the neq sign. */
function eqSvg(cx, cy, s) {
  const h = s * 0.5, g = s * 0.17, sw = Math.max(4, s * 0.09);
  const bar = (yy) => `<line x1="${n1(cx - h)}" y1="${n1(yy)}" x2="${n1(cx + h)}" y2="${n1(yy)}"/>`;
  return `<g style="stroke:var(--sim-accent);stroke-width:${n1(sw)};stroke-linecap:round;fill:none">${bar(cy - g)}${bar(cy + g)}</g>`;
}

const fadeIn = (svg, d) => (d == null ? svg : `<g class="spl-in" style="--d:${n1(d)}s">${svg}</g>`);
const popIn = (svg, d) => (d == null ? svg : `<g class="spl-pop" style="--d:${n1(d)}s">${svg}</g>`);

const CSS = REL_CAST_CSS + `
svg .po-hop { animation: po-hop var(--dur, 0.8s) ease-in-out both; animation-delay: var(--d, 0s); }
@keyframes po-hop { 0% { transform: translate(var(--sx, 0px), 0px); } 50% { transform: translate(calc(var(--sx, 0px) / 2), var(--hy, 0px)); } 100% { transform: none; } }
svg .po-move { animation: po-move var(--dur, 0.8s) ease-in-out both; animation-delay: var(--d, 0s); }
@keyframes po-move { from { transform: translate(var(--mx, 0px), var(--my, 0px)); } to { transform: none; } }
@media (prefers-reduced-motion: reduce) { svg .po-hop, svg .po-move { animation: none; } }
`;

export class PairOrderScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'The ordered pair (2, 5): 2 is the first element and 5 is the second element. Swapping gives (5, 2), a different pair: (2, 5) is not equal to (5, 2). As sets, {2, 5} = {5, 2}. Two pairs (a, b) and (c, d) are equal only when a = c and b = d.';

  css() { return CSS; }

  stageHeight(st) { return stageFor(st); }

  /** b1: the big pair and its two element tags. */
  _pair(st, fr) {
    const P = st.portrait, W = st.W, T = textOf(st);
    const size = P ? 108 : 150, y = P ? 210 : 205;
    const pr = pairSvg(W / 2, y, size, FIRST, SECOND);
    let svg = narr('pair-25', popIn(pr.svg, fr));
    const tagS = P ? 24 : T.tag;
    const y0 = y + size * 0.16, y1 = y0 + (P ? 44 : 50), ty = y1 + tagS * 1.1;
    const t1 = 'first element', t2 = 'second element';
    const w1 = textWidth(t1, tagS), w2 = textWidth(t2, tagS);
    // Centred under each element (kept inside the frame); when the two would touch, the second sits one row lower.
    const fit = (x, w) => Math.min(Math.max(x, w / 2 + 10), W - w / 2 - 10);
    const c1 = fit(pr.xp, w1), c2 = fit(pr.xq, w2);
    const drop = (c1 + w1 / 2) + 8 < (c2 - w2 / 2) ? 0 : tagS * 1.5;
    const tag = (x, cx, t, narrId, d, dy) => {
      const lead = `<line x1="${n1(x)}" y1="${n1(y0)}" x2="${n1(x)}" y2="${n1(y1 + dy)}" style="stroke:var(--sim-accent);stroke-width:3;stroke-linecap:round"/>`;
      return narr(narrId, fadeIn(lead + txt(cx, ty + dy, t, { size: tagS, weight: 700, halo: true }), d));
    };
    svg += tag(pr.xp, c1, t1, 'first', fr == null ? null : fr + 0.6, 0);
    svg += tag(pr.xq, c2, t2, 'second', fr == null ? null : fr + 1.2, drop);
    return svg;
  }

  /** b2: (2, 5) != (5, 2), then {2, 5} = {5, 2}. */
  _swap(st, fr) {
    const P = st.portrait, W = st.W;
    let a, b, nq, setY, pS, setS;
    if (P) {
      pS = 76; setS = 38;
      a = { x: W / 2, y: 112 }; b = { x: W / 2, y: 296 }; nq = { x: W / 2, y: 204 - pS * 0.32 }; setY = 430;
    } else {
      pS = 84; setS = 66;
      a = { x: W / 2 - 180, y: 150 }; b = { x: W / 2 + 180, y: 150 }; nq = { x: W / 2, y: 150 - pS * 0.32 }; setY = 318;
    }
    const pa = pairSvg(a.x, a.y, pS, FIRST, SECOND);
    let svg = narr('pair-25', pa.svg);
    // The copy starts on top of (2, 5) and moves to its place while its two elements hop past each other.
    const hop = fr == null ? null : { d: fr, dur: SWAP_S, hy: pS * 0.45 };
    const pb = pairSvg(b.x, b.y, pS, SECOND, FIRST, { hop });
    const mv = fr == null ? pb.svg : `<g class="po-move" style="--mx:${n1(a.x - b.x)}px;--my:${n1(a.y - b.y)}px;--d:${n1(fr)}s;--dur:${SWAP_S}s">${pb.svg}</g>`;
    svg += narr('pair-52', mv);
    svg += narr('neq', popIn(neqSvg(nq.x, nq.y, pS * 0.8), fr == null ? null : fr + SWAP_S + 0.2));
    // The set row: the same two elements, braces, a big drawn "=".
    const gap = setS * (P ? 0.8 : 0.95);
    const s1 = pairSvg(0, 0, setS, FIRST, SECOND, { wrap: '{}' });
    const xL = W / 2 - gap - s1.w / 2, xR = W / 2 + gap + s1.w / 2;
    const row = pairSvg(xL, setY, setS, FIRST, SECOND, { wrap: '{}' }).svg + eqSvg(W / 2, setY - setS * 0.32, setS * 0.8)
      + pairSvg(xR, setY, setS, SECOND, FIRST, { wrap: '{}' }).svg;
    svg += narr('set', fadeIn(row, fr == null ? null : fr + SWAP_S + 0.9));
    return svg;
  }

  /** b3: (a, b) = (c, d) with the two matching arcs. */
  _equal(st, fr) {
    const P = st.portrait, W = st.W, T = textOf(st);
    const size = P ? 44 : 92, y = P ? 262 : 228, tagS = P ? 26 : T.tag;
    const gap = size * 0.62;
    const w1 = pairSvg(0, 0, size, 'a', 'b', { italic: true }).w;
    const xL = W / 2 - gap - w1 / 2, xR = W / 2 + gap + w1 / 2;
    const L = pairSvg(xL, y, size, 'a', 'b', { italic: true }), R = pairSvg(xR, y, size, 'c', 'd', { italic: true });
    let svg = narr('pair-eq', popIn(L.svg + txt(W / 2, y, '=', { size, weight: 700 }) + R.svg, fr));
    const arc = (x1, x2, up, col, narrId, label, d) => {
      const yE = up ? y - size * 0.86 : y + size * 0.22, lift = (P ? 120 : 100) * (up ? -1 : 1);
      const yC = yE + lift * 1.3, xm = (x1 + x2) / 2, apex = yE + lift * 0.65;
      const path = `<path d="M${n1(x1)} ${n1(yE)} Q${n1(xm)} ${n1(yC)} ${n1(x2)} ${n1(yE)}" pathLength="1"${d == null ? '' : ' class="spl-draw"'} style="fill:none;stroke:${col};stroke-width:5;stroke-linecap:round${d == null ? '' : `;--d:${n1(d)}s;--dur:0.6s`}"/>`;
      const dots = `<circle cx="${n1(x1)}" cy="${n1(yE)}" r="6" style="fill:${col}"/><circle cx="${n1(x2)}" cy="${n1(yE)}" r="6" style="fill:${col}"/>`;
      const ty = up ? apex - tagS * 0.45 : apex + tagS * 1.15;
      const lab = txt(xm, ty, label, { size: tagS + 4, weight: 800, italic: true, halo: true });
      return narr(narrId, fadeIn(dots, d) + path + fadeIn(lab, d == null ? null : d + 0.5));
    };
    svg += arc(L.xp, R.xp, true, tone(1), 'match-first', 'a = c', fr == null ? null : fr + 0.5);
    svg += arc(L.xq, R.xq, false, tone(2), 'match-second', 'b = d', fr == null ? null : fr + 1.4);
    return svg;
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const svg = step === 0 ? this._pair(st, fr) : step === 1 ? this._swap(st, fr) : this._equal(st, fr);
    return { svg };
  }

  testState() {
    const same = (p, q) => p[0] === q[0] && p[1] === q[1];
    const setEq = (s, t) => s.length === t.length && s.every((v) => t.includes(v));
    return {
      pair: [FIRST, SECOND], swapped: [SECOND, FIRST],
      pairsEqual: same([FIRST, SECOND], [SECOND, FIRST]), setsEqual: setEq([FIRST, SECOND], [SECOND, FIRST]),
    };
  }
}
