/**
 * SignQuadrantScene - blk-l07-s05 "Which quadrants a line misses" (3 beats). SvgScene + kit SimPlaneSvg + shared/CoordCast.
 * The slide gives only signs (A > 0, B < 0, C > 0), no numbers, so the plane shows "a line like this": a sample rising
 * line through (-3, 0) and (0, 2), with no tick numbers. Plane -5..5 by -4..5 (portrait -5..6), equal units.
 *   b0 The line and an unlabelled step triangle on it that goes right and up; the tag "m > 0" (rise).
 *   b1 The y-axis cut ringed, above O, tagged "-C/B > 0" (yint); the x-axis cut ringed, left of O, tagged "-C/A < 0" (xint).
 *   b2 Quadrant numerals; III, II and I (the ones the line really enters, computed by sampling the drawn line) lit
 *      (pass); IV tinted and tagged "never" (q4).
 * Landscape: the plane on the left, the signs and one status chip on the right. Portrait: the plane on top, both under it.
 * data-narr: rise yint xint pass q4. No face, no character on the plane. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { lineThroughSvg, mathSvg, quadrantsSvg, textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, stepTri, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const XC = [-3, 0], YC = [0, 2];                  // the sample line's cuts: left of O, above O
const SL = (YC[1] - XC[1]) / (YC[0] - XC[0]);     // its slope (2/3 > 0): never printed
const yAt = (x) => YC[1] + SL * x;
const XR = [-5, 5];
const MINUS = String.fromCharCode(0x2212);
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const INK = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';

/** The quadrants the line enters on [x0, x1] (sampled; a point on an axis is in no quadrant). */
function quadsOn(x0, x1) {
  const out = new Set();
  for (let i = 0; i <= 400; i++) {
    const x = x0 + ((x1 - x0) * i) / 400, y = yAt(x);
    if (Math.abs(x) < 1e-9 || Math.abs(y) < 1e-9) continue;
    out.add(x > 0 ? (y > 0 ? 'I' : 'IV') : (y > 0 ? 'II' : 'III'));
  }
  return out;
}

/** A card behind a box. */
function card(b, lit, pad = 10, col) {
  return `<rect x="${n1(b.x - pad)}" y="${n1(b.y - pad * 0.6)}" width="${n1(b.w + 2 * pad)}" height="${n1(b.h + pad * 1.2)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${col ?? (lit ? 'var(--sim-accent)' : 'var(--sim-stroke)')};stroke-width:${lit ? 4 : 2.5}"/>`;
}

/** A maths tag on a card, centred at px (x, y). */
function tag(x, y, src, size, o = {}) {
  const m0 = mathSvg(0, 0, src, { size });
  const m = mathSvg(x, y - (m0.top + m0.bottom) / 2, src, { size, anchor: 'middle', col: o.col });
  return card(m.box, o.lit, 8, o.rim) + m.svg;
}

const ringSvg = (f, P) => { const p = f.toPx(P[0], P[1]); return `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="12" style="fill:none;stroke:var(--sim-accent);stroke-width:5"/>`; };

export class SignQuadrantScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper with no numbers, and a line like the one in the question: A > 0, B < 0 and C > 0. The slope m = -A/B is positive, so the line rises from left to right. Its y-intercept -C/B is positive, so it cuts the y-axis above O; its x-intercept -C/A is negative, so it cuts the x-axis left of O. Such a line passes through quadrants III, II and I and never enters quadrant IV.';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, XR, st.portrait ? [-5, 6] : [-4, 5], { alignX: 0, tick: { side: 24, phone: 22 } });
  }

  paint(st) {
    const v = this.view, f = this.frame(st), por = !!st.portrait, T = f.text;
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const ts = por ? 22 : 25;
    let svg = plane(f, { numbers: false });

    // b2: quadrant IV tinted (under everything else), the numerals.
    const passed = quadsOn(f.x0, f.x1);
    if (v === 2) {
      const a = f.toPx(0, 0), b = f.toPx(f.x1, f.y0);
      svg += narr('q4', `<rect x="${n1(a.x)}" y="${n1(a.y)}" width="${n1(b.x - a.x)}" height="${n1(b.y - a.y)}" style="fill:var(--sim-bad);opacity:0.14"/>`, pop(1.6));
      const lit = ['I', 'II', 'III'].filter((q) => passed.has(q));
      const at = { I: [3.2, 1.1], II: [-2.3, 3.4], III: [-2.4, por ? -3 : -2.5], IV: [2.5, por ? -2 : -1.6] };
      const nar = {}; for (const q of lit) nar[q] = 'pass';
      if (!passed.has('IV')) nar.IV = 'q4';
      svg += quadrantsSvg(f, { lit, at, narr: nar, size: por ? 34 : 38 });
    }

    // The line (lit in b0 and b2).
    svg += lineThroughSvg(f, XC, YC, { tone: TONE.line1, width: v === 1 ? 5 : 6 });

    // b0: a step triangle that goes right and up; tag "m > 0" right of its rise leg.
    {
      const P = [0, yAt(0)], Q = [3, yAt(3)];
      const t = stepTri(f, P, Q, { labels: false, draw: fresh && v === 0 ? 0.3 : undefined });
      // Under the run leg, in the empty corner between the leg and the x-axis (the line is above the leg there).
      const q = f.toPx((P[0] + Q[0]) / 2, P[1] - 0.85);
      const body = t.svg + (v === 2 ? '' : narr(null, tag(q.x, q.y, 'm > 0', ts + 2, { lit: v === 0, col: INK(TONE.line1) }), v === 0 ? pop(1.3) : {}));
      svg += narr('rise', body, { dim: v >= 1 });
    }
    // b1: the two cuts, ringed and tagged with their signs.
    if (v >= 1) {
      const py = f.toPx(...YC), px = f.toPx(...XC);
      const d = (k) => (v === 1 ? pop(0.3 + 0.9 * k) : {});
      svg += narr('yint', ringSvg(f, YC) + (v === 2 ? '' : narr(null, tag(py.x - (por ? 62 : 74), py.y - (por ? 34 : 38), `${MINUS}{C/B} > 0`, ts, { lit: v === 1 }), d(0))), { dim: v === 2 });
      svg += narr('xint', ringSvg(f, XC) + (v === 2 ? '' : narr(null, tag(px.x + (por ? 20 : 26), px.y + (por ? 44 : 48), `${MINUS}{C/A} < 0`, ts, { lit: v === 1 }), d(1))), { dim: v === 2 });
    }
    if (v === 2 && !passed.has('IV')) {
      const p = f.toPx(2.5, por ? -3.7 : -2.9);
      svg += narr('q4', `<text x="${n1(p.x)}" y="${n1(p.y + 8)}" text-anchor="middle" style="fill:var(--sim-bad);font-size:${ts + 2}px;font-weight:800;${HALO}">never</text>`, pop(1.9));
    }

    // The slot: the given signs, then one status chip.
    const left = f.plot.x + f.plot.w + f.arrow + 24;
    const cx = por ? st.W / 2 : (left + st.W - 6) / 2;
    const gs = por ? 21 : 26;
    if (por) {
      const y = f.plot.y + f.plot.h + 34;
      svg += narr(null, tag(cx, y, 'A > 0,  B < 0,  C > 0', gs, {}));
      svg += this.status(cx, y + 50, v, passed, 22, pop);
    } else {
      const y0 = f.plot.y + 40;
      ['A > 0', 'B < 0', 'C > 0'].forEach((s, i) => {
        svg += mathSvg(cx, y0 + i * 44, s, { size: gs, anchor: 'middle', col: 'var(--sim-label)' }).svg;
      });
      svg += `<path d="M${n1(cx - 70)} ${n1(y0 + 2 * 44 + 26)}H${n1(cx + 70)}" style="stroke:var(--sim-stroke);stroke-width:2;stroke-dasharray:6 6"/>`;
      svg += this.status(cx, y0 + 2 * 44 + 90, v, passed, 25, pop);
    }
    return { svg };
  }

  /** One status chip: what the current beat says about the line. */
  status(cx, cy, v, passed, size, pop) {
    if (v === 0) return `<text x="${n1(cx)}" y="${n1(cy + size * 0.35)}" text-anchor="middle" style="fill:var(--sim-label-muted);font-size:${size}px;font-weight:700">a line like this</text>`;
    if (v === 1) return `<text x="${n1(cx)}" y="${n1(cy + size * 0.35)}" text-anchor="middle" style="fill:var(--sim-label-muted);font-size:${size}px;font-weight:700">two cuts</text>`;
    const enters = ['III', 'II', 'I'].filter((q) => passed.has(q)).join(', ');
    const s = size + 2, w = textWidth(enters, s);
    const box = { x: cx - w / 2, y: cy - s * 0.5, w, h: s };
    const t = `<text x="${n1(cx)}" y="${n1(cy + s * 0.36)}" text-anchor="middle" style="fill:var(--sim-accent);font-size:${s}px;font-weight:800">${enters}</text>`;
    return narr('pass', card(box, true, 12) + t, pop(0.4));
  }

  testState() {
    const q = quadsOn(-5, 5);
    return { view: this.view, slope: SL, rises: SL > 0, yCut: YC[1], xCut: XC[0], quadrants: [...q], missesIV: !q.has('IV') };
  }
}
