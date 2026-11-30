/**
 * GeneralFormScene - blk-l07-s03 "The general form" (3 beats). SvgScene + kit SimPlaneSvg + shared/CoordCast.
 * Plane -2..6 by -3..5, equal units. The line 2x + 3y - 6 = 0 (A = 2, B = 3, C = -6), drawn through its two cuts,
 * which are computed from A, B and C: (0, -C/B) = (0, 2) and (-C/A, 0) = (3, 0).
 *   b0 The line and its equation chip, A in the x tone, B in the y tone, C in a third tone; "A = 2, B = 3, C = -6"
 *      under it (line).
 *   b1 The step triangle from (0, 2) to (3, 0): run 3, rise -2 (labels from the points), and the readout
 *      m = -2/3 computed from the legs (slope); (0, 2) ringed (yint).
 *   b2 (3, 0) ringed (xint); the vertical line x = 4 in the second line tone with the chip "x - 4 = 0", B = 0 (vert).
 * Landscape: the plane on the left, the chips on the right. Portrait: the plane on top, one chip row under it.
 * data-narr: line slope yint xint vert. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { lineThroughSvg, mathSvg, slopeSvg, placeTag, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, stepTri, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const A = 2, B = 3, C = -6;                       // 2x + 3y - 6 = 0
const YI = [0, -C / B], XI = [-C / A, 0];         // (0, 2) and (3, 0)
const VX = 4;                                      // the vertical line x - 4 = 0
const XR = [-2, 6], YR = [-3, 5];
const TA = TONE.x, TB = TONE.y, TC = TONE.tri2;    // the colours of A, B and C
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const INK = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';
const MINUS = String.fromCharCode(0x2212);

/** One row of maths parts [src, colour | null, gap before (em)], centred at cx on baseline-centre cy. */
function rowSvg(cx, cy, parts, size) {
  const ms = parts.map(([s]) => mathSvg(0, 0, s, { size }));
  const W = ms.reduce((t, m, i) => t + m.w + (i ? parts[i][2] * size : 0), 0);
  const top = Math.min(...ms.map((m) => m.top)), bot = Math.max(...ms.map((m) => m.bottom));
  const base = cy - (top + bot) / 2;
  let x = cx - W / 2, svg = '';
  parts.forEach(([s, col, g], i) => {
    if (i) x += g * size;
    svg += mathSvg(x, base, s, { size, col: col ?? 'var(--sim-label)' }).svg;
    x += ms[i].w;
  });
  return { svg, box: { x: cx - W / 2, y: base + top, w: W, h: bot - top } };
}

/** A card behind a box. */
function card(b, lit, pad = 12) {
  return `<rect x="${n1(b.x - pad)}" y="${n1(b.y - pad * 0.6)}" width="${n1(b.w + 2 * pad)}" height="${n1(b.h + pad * 1.2)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${lit ? 4 : 2.5}"/>`;
}

/** A ring on a point with a tag "(x, y)" placed clear of o.avoid. */
function ring(f, P, size, o = {}) {
  const p = f.toPx(P[0], P[1]), r = 12;
  let svg = `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="${r}" style="fill:none;stroke:var(--sim-accent);stroke-width:5"/>`;
  const tag = `(${fmtCoord(P[0])}, ${fmtCoord(P[1])})`;
  const at = placeTag(f, p, tag, { place: o.place, avoid: o.avoid, size, r: r + 3 });
  svg += `<text x="${n1(at.x)}" y="${n1(at.y)}" text-anchor="middle" style="fill:var(--sim-accent);font-size:${size}px;font-weight:800;${HALO}">${tag}</text>`;
  return { svg, box: at.box };
}

export class GeneralFormScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper, x from -2 to 6, y from -3 to 5. The line 2x + 3y - 6 = 0, so A = 2, B = 3 and C = -6. A step triangle from (0, 2) to (3, 0) has run 3 and rise -2, so the slope is -2/3. The line cuts the y-axis at (0, 2) and the x-axis at (3, 0). A second line, the vertical line x = 4, is written x - 4 = 0, with B = 0.';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, XR, YR, { alignX: 0, labelEvery: 2, tick: { side: 24, phone: 22 } });
  }

  paint(st) {
    const v = this.view, f = this.frame(st), por = !!st.portrait, T = f.text;
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const hideY = v >= 1 ? [YI[1]] : [], hideX = v === 2 ? [XI[0] - 1, VX] : [];
    let svg = plane(f, { hideNumbers: { x: hideX, y: hideY } });

    // The slot: right of the plane (landscape) or under it (portrait).
    const left = f.plot.x + f.plot.w + f.arrow + 26;
    const cx = por ? st.W / 2 : (left + st.W - 8) / 2;
    const top = por ? f.bottom : f.plot.y;
    const es = por ? 26 : 28, ts = T.label;

    // The line through its two cuts (computed from A, B, C).
    const avoid = [{ P: YI, Q: XI }];
    svg += narr('line', lineThroughSvg(f, YI, XI, { tone: TONE.line1, width: v === 0 ? 6 : 5 }));

    // b1 on: the step triangle (0, 2) -> (3, 0); legs from the points.
    const rise = XI[1] - YI[1], run = XI[0] - YI[0];
    if (v >= 1) {
      const t = stepTri(f, YI, XI, { labels: v === 1 ? 'signed' : false, size: ts + 2, draw: fresh && v === 1 ? 0.2 : undefined });
      avoid.push(...t.boxes);
      svg += narr('slope', t.svg, { dim: v === 2 });
    }
    if (v >= 1) {
      const r = ring(f, YI, ts, { place: 'w', avoid });
      avoid.push(r.box);
      svg += narr('yint', r.svg, { dim: v === 2, ...(v === 1 ? pop(1.4) : {}) });
    }
    if (v === 2) {
      const vl = lineThroughSvg(f, [VX, XR[0]], [VX, XR[1]], { tone: TONE.line2, width: 6 });
      const r = ring(f, XI, ts, { place: 'sw', avoid: [...avoid, { x: f.px(VX) - 6, y: f.plot.y, w: 12, h: f.plot.h }] });
      svg += narr('xint', r.svg, pop(0.2));
      svg += narr('vert', vl, pop(0.9));
    }

    // The equation chip: 2x + 3y - 6 = 0, A, B and C in their tones (computed from A, B, C).
    const sgn = (n) => (n < 0 ? `${MINUS} ${-n}` : `+ ${n}`);
    const eqParts = [[String(A), INK(TA), 0], ['x', null, 0.04], ['+', null, 0.25], [String(B), INK(TB), 0.25], ['y', null, 0.04], [sgn(C), INK(TC), 0.25], ['= 0', null, 0.25]];
    const eqY = por ? top + 34 : top + 52;
    if (!(por && v >= 1)) {
      const eq = rowSvg(cx, eqY, eqParts, es);
      svg += narr('line', card(eq.box, v === 0) + eq.svg, { dim: v >= 1 });
      if (v === 0) {
        const ks = por ? 21 : 23;
        const kv = (k, n, t) => [[`${k} =`, INK(t), 0.7], [n < 0 ? `${MINUS}${-n}` : String(n), INK(t), 0.22]];
        const row = rowSvg(cx, eqY + (por ? 52 : 60), [...kv('A', A, TA), ...kv('B', B, TB), ...kv('C', C, TC)].map((p, i) => (i === 0 ? [p[0], p[1], 0] : p)), ks);
        svg += narr('line', row.svg, pop(0.5));
      }
    }
    // b1: the slope readout computed from the legs.
    if (v >= 1 && !(por && v === 2)) {
      const sy = por ? top + 34 : top + 150;
      const m = slopeSvg(cx, sy, rise, run, { size: por ? 28 : 30, anchor: 'middle', tone: TONE.line1 });
      svg += narr('slope', card(m.box, v === 1) + m.svg, { dim: v === 2, ...(v === 1 ? pop(1.0) : {}) });
    }
    // b2: the vertical line's chip.
    if (v === 2) {
      const vy = por ? top + 34 : top + 252;
      const vx = rowSvg(cx, vy, [['x', INK(TONE.line2), 0], [`${MINUS} ${VX}`, INK(TONE.line2), 0.25], ['= 0', null, 0.25]], por ? 28 : 30);
      let chip = card(vx.box, true) + vx.svg;
      if (!por) chip += mathSvg(cx, vx.box.y + vx.box.h + 40, 'B = 0', { size: 23, anchor: 'middle', col: 'var(--sim-label-muted)' }).svg;
      svg += narr('vert', chip, pop(1.2));
    }
    return { svg };
  }

  testState() {
    return { view: this.view, A, B, C, yint: YI, xint: XI, rise: XI[1] - YI[1], run: XI[0] - YI[0], m: (XI[1] - YI[1]) / (XI[0] - YI[0]), vert: VX };
  }
}
