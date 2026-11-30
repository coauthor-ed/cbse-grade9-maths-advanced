/**
 * GreatestIntegerWorkedScene - blk-l05-s08 "[x] for negative numbers: worked" (3 beats). SvgScene, a BIG number line.
 * Every [x] is computed with Math.floor, the modulus with Math.abs; the line's integers come from its range.
 *   b1 (STEP line) the number line -3 .. 0 across the whole frame (phone -2.6 .. -0.4); -1.2 marked (x); -1 ringed soft warn (m1,
 *      tag "more than -1.2"); -2 ringed accent (m2, tag "greatest integer <= -1.2") with an arrow from -1.2 left
 *      to -2.
 *   b2 (STEP working) ONE line -3 .. 4 and ONE chip (chip) that ticks through the three values (EACH s each):
 *      [3.7] = 3, [-2.4] = -3, |[-1.5]| = |-2| = 2; each lands with a short left arrow on the line from the value
 *      to its ringed [x] (lands). At rest only the last value. The working lines live in the slide text.
 *   b3 (STEP check) the line -3 .. 1 again: -2.4 marked; a bracket on the line from -3 to -2 with -3 filled
 *      (included) and -2 open; tag "[-2.4] = -3" and the inequality "-3 <= -2.4 < -2" (check).
 * Side 680 x 420 and phone 380 x 520: the line spans the frame; tags above / below it, clamped inside.
 * Rings sit on a paper disc (hides the long tick) with a short tick inside; radius <= 0.35 unit.
 * data-narr: x, m1, m2, chip, lands, check.
 * Narration focus ids: x m1 m2 chip check
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, arriving, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MINUS = '\u2212', LE = '\u2264';
const fl = (x) => Math.floor(x);
const X1 = -1.2;                         // b1: the value the slide names
const BELOW = fl(X1), ABOVE = BELOW + 1;  // -2 (the answer) and -1 (more than -1.2)
const WORK = [3.7, -2.4, -1.5];          // b2: the three values (the third under a modulus)
const X3 = -2.4;                         // b3: the check
const EACH = 1.1;                        // s per value as the chip ticks
const FOCUS_IDS = ['x', 'm1', 'm2', 'chip', 'check'];

const SM = (s) => `<tspan style="font-family:'Sim Math', var(--sim-font), sans-serif">${s}</tspan>`;
const num = (v) => (v < 0 ? MINUS : '') + fmtCoord(Math.abs(v));
const f1 = (v) => v.toFixed(1);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';
const ACC = 'var(--sim-accent)', WARN = 'var(--sim-warning)';

function txt(x, y, body, o = {}) {
  return `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${o.anchor ?? 'middle'}" style="fill:${o.col ?? 'var(--sim-label)'};font-size:${o.size}px;font-weight:${o.weight ?? 700};white-space:pre;${HALO}">${body}</text>`;
}
const pop = (d, inner) => (d == null ? inner : `<g class="spl-pop" style="--d:${d.toFixed(2)}s">${inner}</g>`);
const fade = (d, inner) => (d == null ? inner : `<g class="spl-in" style="--d:${d.toFixed(2)}s">${inner}</g>`);

function lineFor(v0, v1, l, r, y) {
  const unit = (r - l) / (v1 - v0);
  return { v0, v1, l, r, y, unit, X: (v) => l + (v - v0) * unit };
}
/** The line, arrowheads both ends, integer ticks with numbers below; o = { size, sw (stroke), tk (tick half) }. */
function lineSvg(N, o) {
  const { l, r, y } = N, c = 'var(--sim-label)', sw = o.sw ?? 5, tk = o.tk ?? 16, ah = sw * 4 + 2;
  let s = `<path d="M${f1(l + 6)} ${f1(y)}H${f1(r - 6)}" style="fill:none;stroke:${c};stroke-width:${sw};stroke-linecap:round"/>`;
  s += `<path d="M${f1(r)} ${f1(y)}l-${f1(ah)} -${f1(ah * 0.55)}v${f1(ah * 1.1)}z M${f1(l)} ${f1(y)}l${f1(ah)} -${f1(ah * 0.55)}v${f1(ah * 1.1)}z" style="fill:${c}"/>`;
  for (let k = Math.ceil(N.v0); k <= Math.floor(N.v1); k++) {
    const x = N.X(k);
    s += `<path d="M${f1(x)} ${f1(y - tk)}V${f1(y + tk)}" style="fill:none;stroke:${c};stroke-width:${f1(sw * 0.8)}"/>`;
    s += txt(x, y + tk + 6 + o.size * 0.8, num(k), { size: o.size, col: 'var(--sim-label-muted)' });
  }
  return s;
}
function arcArrow(xa, ya, xb, yb, h, col = ACC) {
  const mx = (xa + xb) / 2, cy = Math.min(ya, yb) - 2 * h;
  const dx = xb - mx, dy = yb - cy, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d, L = 16, W = 9;
  const bx = xb - ux * L, by = yb - uy * L;
  let s = `<path d="M${f1(xa)} ${f1(ya)}Q${f1(mx)} ${f1(cy)} ${f1(bx)} ${f1(by)}" style="fill:none;stroke:${col};stroke-width:4;stroke-linecap:round"/>`;
  s += `<path d="M${f1(xb)} ${f1(yb)}L${f1(bx - uy * W)} ${f1(by + ux * W)}L${f1(bx + uy * W)} ${f1(by - ux * W)}z" style="fill:${col}"/>`;
  return s;
}
/** A ring round a tick: a paper disc under it hides the long tick, a short tick inside in the ring colour. */
const ring = (x, y, r, col) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" style="fill:var(--sim-bg-surface);stroke:${col};stroke-width:4"/>`
  + `<path d="M${f1(x)} ${f1(y - r * 0.5)}V${f1(y + r * 0.5)}" style="fill:none;stroke:${col};stroke-width:3.5"/>`;
function vdot(x, y, r = 10, halo = 6) {
  return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r + halo)}" style="fill:var(--sim-series-1);opacity:0.2"/>`
    + `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" style="fill:var(--sim-series-1);stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
}
/** End dot on the line in tone 3: filled = included, open = not included. */
function endDot(x, y, open) {
  return open
    ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="14" style="fill:var(--sim-bg-surface);stroke:var(--sim-series-3);stroke-width:4.5"/>`
    : `<circle cx="${f1(x)}" cy="${f1(y)}" r="14" style="fill:var(--sim-series-3);stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
}

export class GreatestIntegerWorkedScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'A large number line from -3 to 1. -1.2 is marked between -2 and -1; -1 is more than -1.2, so the greatest integer less than or equal to -1.2 is -2, and an arrow goes left from -1.2 to -2. Then three values: [3.7] = 3, [-2.4] = -3 and |[-1.5]| = |-2| = 2, each with a short arrow left to its integer. Last, -2.4 lies in the stretch from -3 (included) to -2 (not included), so [-2.4] = -3.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return st.portrait ? 496 : 396; }

  _line(st, v0, v1, y) {
    return st.portrait ? lineFor(v0, v1, 14, st.W - 14, y ?? 320) : lineFor(v0, v1, 20, st.W - 20, y ?? 210);
  }

  /** b1: -1.2 between -2 and -1. */
  _line1(st, at) {
    const P = st.portrait, W = st.W, N = P ? this._line(st, -2.6, -0.4) : this._line(st, -3.15, 0.15);
    const size = P ? 28 : 32, nsz = P ? 34 : 38, tag = P ? 26 : 30, y = N.y, r = P ? 8 : 10, rr = P ? 13 : 15;
    let svg = lineSvg(N, { size: nsz, sw: P ? 5 : 6, tk: P ? 15 : 18 });
    const xv = N.X(X1), xa = N.X(ABOVE), xb = N.X(BELOW);
    // x: the stretch from -2 to -1 it lies in (faint), its dot and its number.
    const span = `<path d="M${f1(xb)} ${f1(y)}H${f1(xa)}" style="fill:none;stroke:var(--sim-series-1);stroke-width:18;opacity:0.22"/>`;
    svg += narr('x', pop(at(0), span + vdot(xv, y, r, 3) + txt(xv, y - (P ? 80 : 78), num(X1), { size })));
    // -1: soft warn ring; tag above-right (side) / higher up with a leader (phone).
    const t1 = 'more than ' + num(X1);
    let m1 = ring(xa, y, rr, WARN);
    if (P) {
      const w = textWidth(t1, tag), cx = clamp(xa + 50, w / 2 + 8, W - w / 2 - 8), ty = y - 170;
      m1 += `<path d="M${f1(cx + 28)} ${f1(ty + 12)}L${f1(xa + 14)} ${f1(y - 26)}" style="fill:none;stroke:${WARN};stroke-width:3;stroke-dasharray:6 5;stroke-linecap:round"/>`;
      m1 += txt(cx, ty, t1, { size: tag, col: WARN });
    } else {
      m1 += txt(Math.min(xa + 26, W - textWidth(t1, tag) - 10), y - 44, t1, { size: tag, anchor: 'start', col: WARN });
    }
    svg += narr('m1', pop(at(0.6), m1));
    // -2: accent ring, the arrow from -1.2 left to it, two-line tag below its number.
    let m2 = ring(xb, y, rr, ACC) + arcArrow(xv - 8, y - r - 12, xb + 8, y - rr - 6, P ? 36 : 44);
    const l1 = 'greatest integer', l2 = SM(LE) + ' ' + num(X1), w2 = textWidth(l1, tag);
    const cx = clamp(xb, w2 / 2 + 8, W - w2 / 2 - 8), ty = y + (P ? 15 : 18) + 6 + nsz * 0.8 + tag * 1.6;
    m2 += txt(cx, ty, l1, { size: tag, col: ACC }) + txt(cx, ty + tag * 1.4, l2, { size: tag, col: ACC });
    svg += narr('m2', pop(at(1.2), m2));
    return svg;
  }

  /** The row texts of the chip, computed. */
  _rows() {
    return WORK.map((v, i) => {
      const k = fl(v);
      return i < WORK.length - 1 ? `[${num(v)}] = ${num(k)}` : `|[${num(v)}]| = |${num(k)}| = ${num(Math.abs(k))}`;
    });
  }

  /** One value landing on its [x]: dot, short left arrow, ring; label above (o.ly: label height). */
  _land(N, v, o) {
    const k = fl(v), xv = N.X(v), xk = N.X(k), y = N.y, rr = o.rr ?? o.r + 8;
    let g = vdot(xv, y, o.r, o.halo ?? 6) + ring(xk, y, rr, ACC) + arcArrow(xv - 6, y - o.r - 10, xk + 4, y - rr - 5, o.h);
    g += txt(xv, y - o.ly, num(v), { size: o.size });
    return g;
  }

  /** b2: ONE line, ONE chip that ticks through the three values; each lands with a short left arrow on the line.
   *  Arriving: values 1 and 2 show for EACH s (spl-flash) and go; at rest only the last value and its row. */
  _working(st, at) {
    const P = st.portrait, W = st.W, size = P ? 28 : 38, rows = this._rows();
    const pad = 16, rh = size * 1.5, cw = Math.max(...rows.map((r) => textWidth(r, size))) + pad * 2;
    const ch = rh + pad * 0.6, cx0 = (W - cw) / 2, cy0 = P ? 40 : 30;
    const N = P ? this._line(st, -3.4, 4.4, 300) : this._line(st, -3.45, 4.45, 262);
    const lo = P ? { r: 6, halo: 2, rr: 12, h: 18, ly: 50, size: 28 } : { r: 11, halo: 4, rr: 21, h: 24, ly: 70, size: 34 };
    let svg = lineSvg(N, { size: P ? 26 : 34, sw: P ? 5 : 6, tk: P ? 11 : 17 });
    let chip = `<rect x="${f1(cx0)}" y="${f1(cy0)}" width="${f1(cw)}" height="${f1(ch)}" rx="12" style="fill:var(--sim-bg-surface);stroke:var(--sim-label-muted);stroke-width:2"/>`;
    let lands = '';
    const last = rows.length - 1;
    rows.forEach((r, i) => {
      const d = at(EACH * i);
      if (i < last && d == null) return;   // at rest: the last value only
      const row = `<text x="${f1(W / 2)}" y="${f1(cy0 + pad * 0.3 + rh / 2 + size * 0.36)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${size}px;font-weight:700;white-space:pre">${esc(r)}</text>`;
      const land = this._land(N, WORK[i], lo);
      if (i < last) {
        const fl0 = (inner) => `<g class="spl-flash" style="--d:${d.toFixed(2)}s;--dur:${EACH}s">${inner}</g>`;
        chip += fl0(row);
        lands += fl0(land);
      } else {
        chip += fade(d, row);
        lands += pop(d, land);
      }
    });
    svg += narr('chip', chip);
    svg += narr('lands', lands);
    return svg;
  }

  /** b3: -3 <= -2.4 < -2 on the line. */
  _check(st, at) {
    const P = st.portrait, W = st.W, N = P ? this._line(st, -3.45, -0.55) : this._line(st, -3.45, 1.45);
    const size = P ? 28 : 32, nsz = P ? 34 : 38, tag = P ? 30 : 34, y = N.y, k = fl(X3), tk = P ? 16 : 18;
    let svg = lineSvg(N, { size: nsz, sw: P ? 5 : 6, tk });
    const xa = N.X(k), xb = N.X(k + 1), xv = N.X(X3), mid = (xa + xb) / 2;
    let g = `<path d="M${f1(xa)} ${f1(y)}H${f1(xb)}" style="fill:none;stroke:var(--sim-series-3);stroke-width:18;opacity:0.55"/>`;
    g += endDot(xa, y, false) + endDot(xb, y, true);
    g += vdot(xv, y, 9) + txt(xv, y - 34, num(X3), { size });
    const t = `[${num(X3)}] = ${num(k)}`, tw = textWidth(t, tag);
    g += txt(clamp(mid, tw / 2 + 8, W - tw / 2 - 8), y - 96, esc(t), { size: tag, col: ACC });
    const ineq = `${num(k)} ${SM(LE)} ${num(X3)} ${SM('&lt;')} ${num(k + 1)}`, iw = textWidth(`${num(k)} < ${num(X3)} < ${num(k + 1)}`, size);
    g += txt(clamp(mid, iw / 2 + 8, W - iw / 2 - 8), y + tk + 6 + nsz * 0.8 + size * 1.7, ineq, { size, col: 'var(--sim-series-3-ink, var(--sim-series-3))' });
    svg += narr('check', pop(at(0), g));
    return svg;
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const at = (d) => (fr == null ? null : fr + d);
    const svg = step === 0 ? this._line1(st, at) : step === 1 ? this._working(st, at) : this._check(st, at);
    return { svg };
  }

  testState() {
    return { x: X1, below: BELOW, above: ABOVE, work: WORK.map((v) => [v, fl(v)]), check: [X3, fl(X3)], focus: FOCUS_IDS };
  }
}
