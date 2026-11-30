/**
 * PairWorkedScene - blk-l01-s03 "Equal pairs: worked" (3 beats). SvgScene + RelCast, same look as PairOrderScene:
 * no ovals, the big pair text is the figure. The working lives in the slide text; the scene shows the picture and
 * ONE ticking chip. Every number is computed in code from the two pairs (x + ADD, y - SUB) = (P, Q).
 *   b1 (STEP set)     "(x + 1, y - 2)" (pair-l) "=" "(4, 3)" (pair-r), large. Two matching arcs: first element to
 *       first element (match-first, tone 1, tag "first elements"), second to second (match-second, tone 2).
 *       Each line ends in a short bar spanning the whole element (all of "y - 2"), not a dot under one sign.
 *       Side panel: one row, first arc above, second arc below. Phone: the pairs stacked, the "=" between, the
 *       two matching lines down the left and right.
 *   b2 (STEP working) the picture stays; one chip (chip) ticks "x + 1 = 4" -> "x = 3" -> "y - 2 = 3" -> "y = 5"
 *       at 0.7 s a step, the matching line of the part being solved lit (accent); ends "x = 3, y = 5".
 *   b3 (STEP check)   the b1 equation small and dim at the top, the chip "x = 3, y = 5" dim under it; the values
 *       drop into the left pair: "(3 + 1, 5 - 2)" (values in accent) then "= (4, 3)" and a drawn tick (check).
 * Cold landing (deep link, resume, Previous): each beat's finished picture at rest (motion only on arrival).
 * data-narr: pair-l pair-r match-first match-second chip check.
 * Narration focus ids: pair-l pair-r match-first match-second chip check.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene, tone } from 'simulations/base/kit/SimSvg.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, textOf, arriving, stageFor, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MINUS = '\u2212';
// (x + ADD, y - SUB) = (P, Q)
const ADD = 1, SUB = 2, P = 4, Q = 3;
const XV = P - ADD, YV = Q + SUB;
const TICK_S = 0.7;

const n1 = (v) => (Math.round(v * 10) / 10).toString();
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';

/** Segments [{ t, it, acc }] -> tspans; plain text for the width. */
const plain = (segs) => segs.map((s) => s.t).join('');
function spans(segs) {
  return segs.map((s) => {
    const st = (s.it ? 'font-style:italic;' : '') + (s.acc ? 'fill:var(--sim-accent);' : '');
    return st ? `<tspan style="${st}">${s.t}</tspan>` : s.t;
  }).join('');
}
const V = (t) => ({ t, it: true });
const S = (t) => ({ t });
const A = (t) => ({ t, acc: true });

function txt(x, y, s, o = {}) {
  const st = `font-size:${o.size}px;font-weight:${o.weight ?? 800};fill:${o.fill ?? 'var(--sim-label)'}${o.halo ? ';' + HALO : ''}`;
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${o.anchor ?? 'middle'}" style="${st}">${s}</text>`;
}

/** Width of a pair "(p, q)" whose elements are segment lists. */
function pairW(size, p, q) {
  const wl = textWidth('(', size) * 1.15;
  return 2 * wl + textWidth(plain(p), size) + textWidth(', ', size) * 1.1 + textWidth(plain(q), size);
}

/** A pair centred on cx at baseline y; returns { svg, xp, xq, w } (xp / xq: centres of the two elements). */
function pairSvg(cx, y, size, p, q) {
  const wl = textWidth('(', size) * 1.15, wp = textWidth(plain(p), size), wq = textWidth(plain(q), size);
  const wc = textWidth(', ', size) * 1.1;
  const w = 2 * wl + wp + wc + wq, x0 = cx - w / 2;
  const xp = x0 + wl + wp / 2, xq = x0 + wl + wp + wc + wq / 2;
  const br = { size, weight: 600, fill: 'var(--sim-label-muted)' };
  const svg = txt(x0 + wl / 2, y, '(', br) + txt(xp, y, spans(p), { size }) + txt(xp + wp / 2 + size * 0.03, y, ',', { ...br, anchor: 'start' })
    + txt(xq, y, spans(q), { size }) + txt(x0 + w - wl / 2, y, ')', br);
  return { svg, xp, xq, w, wp, wq };
}

/** A drawn equals sign (label colour), the PairOrderScene way. */
function eqSvg(cx, cy, s, col = 'var(--sim-label)') {
  const h = s * 0.42, g = s * 0.14, sw = Math.max(4, s * 0.08);
  const bar = (yy) => `<line x1="${n1(cx - h)}" y1="${n1(yy)}" x2="${n1(cx + h)}" y2="${n1(yy)}"/>`;
  return `<g style="stroke:${col};stroke-width:${n1(sw)};stroke-linecap:round;fill:none">${bar(cy - g)}${bar(cy + g)}</g>`;
}

/** A drawn tick in the accent. */
function tickSvg(cx, cy, s) {
  return `<path d="M${n1(cx - s * 0.45)} ${n1(cy)} L${n1(cx - s * 0.12)} ${n1(cy + s * 0.32)} L${n1(cx + s * 0.5)} ${n1(cy - s * 0.4)}" style="fill:none;stroke:var(--sim-accent);stroke-width:${n1(Math.max(5, s * 0.13))};stroke-linecap:round;stroke-linejoin:round"/>`;
}

/** The chip: a rounded box with one line of text centred on (cx, cy). */
function chipSvg(cx, cy, size, segs) {
  const w = textWidth(plain(segs), size) + size * 1.2, h = size * 1.7;
  return `<rect x="${n1(cx - w / 2)}" y="${n1(cy - h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="${n1(size * 0.4)}" style="fill:color-mix(in oklab, var(--sim-accent) 10%, var(--sim-bg-surface));stroke:var(--sim-accent);stroke-width:2.5"/>`
    + txt(cx, cy + size * 0.35, spans(segs), { size });
}

/** A matching line's end: a short bar under (or over) the WHOLE element, centred on it, so the line names
 * the element (e.g. all of "y - 2"), not one sign inside it. */
const bar = (cx, cy, w, col) => `<line x1="${n1(cx - w * 0.46)}" y1="${n1(cy)}" x2="${n1(cx + w * 0.46)}" y2="${n1(cy)}" style="stroke:${col};stroke-width:5;stroke-linecap:round"/>`;

const fadeIn = (svg, d) => (d == null ? svg : `<g class="spl-in" style="--d:${n1(d)}s">${svg}</g>`);
const popIn = (svg, d) => (d == null ? svg : `<g class="spl-pop" style="--d:${n1(d)}s">${svg}</g>`);
/** Shown only from d for dur seconds (a ticking chip step, a lit line). */
const flash = (svg, d, dur) => `<g class="pw-flash" style="--d:${n1(d)}s;--dur:${n1(dur)}s">${svg}</g>`;

const CSS = REL_CAST_CSS + `
svg .pw-flash { opacity: 0; animation: pw-flash var(--dur, 0.7s) linear both; animation-delay: var(--d, 0s); }
@keyframes pw-flash { 0% { opacity: 0; } 8% { opacity: 1; } 92% { opacity: 1; } 100% { opacity: 0; } }
svg .pw-drop { animation: pw-drop 0.7s ease-out both; animation-delay: var(--d, 0s); }
@keyframes pw-drop { from { transform: translate(0px, var(--my, -60px)); opacity: 0; } to { transform: none; opacity: 1; } }
@media (prefers-reduced-motion: reduce) { svg .pw-flash { display: none; } svg .pw-drop { animation: none; } }
`;

// The two sides of the equation, as segment lists.
const L1 = [V('x'), S(` + ${ADD}`)], L2 = [V('y'), S(` ${MINUS} ${SUB}`)];
const R1 = [S(String(P))], R2 = [S(String(Q))];
// The four chip steps (computed), then the end text.
const CHIP_STEPS = [
  [V('x'), S(` + ${ADD} = ${P}`)],
  [V('x'), S(` = ${XV}`)],
  [V('y'), S(` ${MINUS} ${SUB} = ${Q}`)],
  [V('y'), S(` = ${YV}`)],
];
const CHIP_END = [V('x'), S(` = ${XV}, `), V('y'), S(` = ${YV}`)];

export class PairWorkedScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = `The pairs (x + ${ADD}, y ${MINUS} ${SUB}) and (${P}, ${Q}) are equal, so the first elements are equal and the second elements are equal: x + ${ADD} = ${P} gives x = ${XV}, and y ${MINUS} ${SUB} = ${Q} gives y = ${YV}. Check: (${XV} + ${ADD}, ${YV} ${MINUS} ${SUB}) = (${P}, ${Q}).`;

  css() { return CSS; }

  stageHeight(st) { return stageFor(st); }

  /**
   * The equation with its two matching lines. lit: null, or { d, dur } windows for the first / second line
   * ({ first: {d, dur}, second: {d, dur} }) during which that line glows in the accent.
   */
  _equation(st, fr, lit) {
    const Pt = st.portrait, W = st.W, T = textOf(st);
    let svg = '';
    const lineOf = (path, col, narrId, tag, d, win) => {
      const anim = d == null ? '' : ` class="spl-draw"`;
      const dash = d == null ? '' : `;--d:${n1(d)}s;--dur:0.6s`;
      let g = `<path d="${path}" pathLength="1"${anim} style="fill:none;stroke:${col};stroke-width:5;stroke-linecap:round${dash}"/>`;
      if (win) g = flash(`<path d="${path}" style="fill:none;stroke:var(--sim-accent);stroke-width:11;stroke-linecap:round;opacity:0.85"/>`, win.d, win.dur) + g;
      return narr(narrId, g + fadeIn(tag, d == null ? null : d + 0.5));
    };
    if (!Pt) {
      // One row, sized to fit the frame.
      const unit = pairW(100, L1, L2) + pairW(100, R1, R2) + 100 * 1.3;
      const size = Math.min(70, ((W - 60) / unit) * 100), y = 196;
      const wl = pairW(size, L1, L2), wr = pairW(size, R1, R2), gap = size * 0.65;
      const x0 = W / 2 - (wl + wr + 2 * gap) / 2;
      const L = pairSvg(x0 + wl / 2, y, size, L1, L2), R = pairSvg(x0 + wl + 2 * gap + wr / 2, y, size, R1, R2);
      svg += narr('pair-l', popIn(L.svg, fr));
      svg += popIn(eqSvg(x0 + wl + gap, y - size * 0.32, size * 0.7), fr);
      svg += narr('pair-r', popIn(R.svg, fr));
      const tagS = T.tag;
      const arc = (x1, x2, up, col, narrId, label, d, win, w1, w2) => {
        const yE = up ? y - size * 0.9 : y + size * 0.36, lift = 90 * (up ? -1 : 1);
        const yC = yE + lift * 1.3, xm = (x1 + x2) / 2, apex = yE + lift * 0.65;
        const path = `M${n1(x1)} ${n1(yE)} Q${n1(xm)} ${n1(yC)} ${n1(x2)} ${n1(yE)}`;
        const ty = up ? apex - tagS * 0.5 : apex + tagS * 1.2;
        const ends = bar(x1, yE, w1, col) + bar(x2, yE, w2, col);
        return lineOf(path, col, narrId, ends + txt(xm, ty, label, { size: tagS, weight: 700, halo: true }), d, win);
      };
      svg += arc(L.xp, R.xp, true, tone(1), 'match-first', 'first elements', fr == null ? null : fr + 0.5, lit && lit.first, L.wp, R.wp);
      svg += arc(L.xq, R.xq, false, tone(2), 'match-second', 'second elements', fr == null ? null : fr + 1.3, lit && lit.second, L.wq, R.wq);
      return { svg, chipY: 352 };
    }
    // Phone: stacked.
    const size = Math.min(48, ((W - 40) / pairW(100, L1, L2)) * 100);
    const yT = 112, yB = 304, yEq = (yT + yB) / 2 - size * 0.3;
    const L = pairSvg(W / 2, yT, size, L1, L2), R = pairSvg(W / 2, yB, size, R1, R2);
    svg += narr('pair-l', popIn(L.svg, fr));
    svg += popIn(eqSvg(W / 2, yEq, size * 0.7), fr);
    svg += narr('pair-r', popIn(R.svg, fr));
    const tagS = 26;
    const line = (xa, xb, side, col, narrId, label, d, win, wa, wb) => {
      const ya = yT + size * 0.3, yb = yB - size * 0.85, xm = (xa + xb) / 2 + side * 48, ym = (ya + yb) / 2;
      const path = `M${n1(xa)} ${n1(ya)} Q${n1(xm)} ${n1(ym)} ${n1(xb)} ${n1(yb)}`;
      const ends = bar(xa, ya, wa, col) + bar(xb, yb, wb, col);
      const tx = (xa + xb) / 2 + side * 34;
      return lineOf(path, col, narrId, ends + txt(tx, ym + tagS * 0.35, label, { size: tagS, weight: 700, anchor: side < 0 ? 'end' : 'start', halo: true }), d, win);
    };
    svg += line(L.xp, R.xp, -1, tone(1), 'match-first', 'first', fr == null ? null : fr + 0.5, lit && lit.first, L.wp, R.wp);
    svg += line(L.xq, R.xq, 1, tone(2), 'match-second', 'second', fr == null ? null : fr + 1.3, lit && lit.second, L.wq, R.wq);
    return { svg, chipY: 436 };
  }

  /** b2: the ticking chip; each step 0.7 s, then the end text stays. */
  _working(st, fr) {
    const size = st.portrait ? 32 : 38;
    const lit = fr == null ? null : { first: { d: fr, dur: 2 * TICK_S }, second: { d: fr + 2 * TICK_S, dur: 2 * TICK_S } };
    const eq = this._equation(st, null, lit);
    const cx = st.W / 2, cy = eq.chipY;
    let chip;
    if (fr == null) chip = chipSvg(cx, cy, size, CHIP_END);
    else {
      chip = CHIP_STEPS.map((s, i) => flash(chipSvg(cx, cy, size, s), fr + i * TICK_S, TICK_S)).join('')
        + fadeIn(chipSvg(cx, cy, size, CHIP_END), fr + CHIP_STEPS.length * TICK_S);
    }
    return eq.svg + narr('chip', chip);
  }

  /** b3: the values put back into the left pair, then "= (4, 3)" and a tick. */
  _check(st, fr) {
    const Pt = st.portrait, W = st.W, T = textOf(st);
    const sm = Pt ? T.tag : 30;
    // The b1 equation, small and dim, and the chip under it.
    const eqLine = [S('('), ...L1, S(', '), ...L2, S(') = ('), ...R1, S(', '), ...R2, S(')')];
    let svg = narr('pair-l', txt(W / 2, Pt ? 46 : 52, spans(eqLine), { size: sm, weight: 700, fill: 'var(--sim-label-muted)' }), { dim: true });
    svg += narr('chip', chipSvg(W / 2, Pt ? 104 : 112, sm, CHIP_END), { dim: true });
    // The values, computed: the left pair with x and y replaced.
    const C1 = [A(String(XV)), S(` + ${ADD}`)], C2 = [A(String(YV)), S(` ${MINUS} ${SUB}`)];
    const ok = XV + ADD === P && YV - SUB === Q;
    const dropAt = fr == null ? null : fr;
    const rest = fr == null ? null : fr + 0.9;
    let row;
    if (!Pt) {
      const tickW = 70;
      const unit = pairW(100, C1, C2) + pairW(100, R1, R2) + 100 * 1.3;
      const size = Math.min(70, ((W - 60 - tickW) / unit) * 100), y = 268;
      const wl = pairW(size, C1, C2), wr = pairW(size, R1, R2), gap = size * 0.65;
      const x0 = W / 2 - (wl + wr + 2 * gap + tickW) / 2;
      const Lp = pairSvg(x0 + wl / 2, y, size, C1, C2).svg;
      const drop = dropAt == null ? Lp : `<g class="pw-drop" style="--d:${n1(dropAt)}s;--my:-110px">${Lp}</g>`;
      const tail = eqSvg(x0 + wl + gap, y - size * 0.32, size * 0.7) + pairSvg(x0 + wl + 2 * gap + wr / 2, y, size, R1, R2).svg
        + (ok ? fadeIn(tickSvg(x0 + wl + 2 * gap + wr + tickW / 2 + 10, y - size * 0.35, 56), rest == null ? null : rest + 0.5) : '');
      row = drop + fadeIn(tail, rest);
    } else {
      const size = Math.min(48, ((W - 40) / pairW(100, C1, C2)) * 100);
      const y1 = 236, y2 = 336;
      const Lp = pairSvg(W / 2, y1, size, C1, C2).svg;
      const drop = dropAt == null ? Lp : `<g class="pw-drop" style="--d:${n1(dropAt)}s;--my:-90px">${Lp}</g>`;
      const wr = pairW(size, R1, R2), eqW = size * 0.9;
      const x0 = W / 2 - (eqW + wr) / 2;
      const tail = eqSvg(x0 + eqW / 2 - 6, y2 - size * 0.32, size * 0.7) + pairSvg(x0 + eqW + wr / 2, y2, size, R1, R2).svg
        + (ok ? fadeIn(tickSvg(W / 2, y2 + 78, 52), rest == null ? null : rest + 0.5) : '');
      row = drop + fadeIn(tail, rest);
    }
    return svg + narr('check', row);
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const svg = step === 0 ? this._equation(st, fr, null).svg : step === 1 ? this._working(st, fr) : this._check(st, fr);
    return { svg };
  }

  testState() {
    return { x: XV, y: YV, firstOk: XV + ADD === P, secondOk: YV - SUB === Q };
  }
}
