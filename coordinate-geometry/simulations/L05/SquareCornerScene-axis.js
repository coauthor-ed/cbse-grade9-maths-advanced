/**
 * SquareCornerSceneAxis - blk-l05-s05 "The x-axis and the y-axis" (3 beats). SvgScene + kit SimPlaneSvg +
 * shared/CoordCast. Standalone (no subclass). Plane -2..5 by -2..5 (equal units).
 *   b0 the horizontal line y = 2 (series 1) and the vertical line x = 3 (series 2), each tagged with its equation;
 *      a right-angle mark where they meet, at (3, 2) (computed from the two lines). The slot: "perpendicular".
 *   b1 the slot: each line's slope beside a swatch of it: "m = 0" (horizontal: rise 0 over any run) and
 *      "m undefined" (vertical: run 0); the product card "m_1 m_2" struck through, "no product".
 *   b2 two small pictures in the slot: a parallel pair "m_1 = m_2" and a perpendicular pair "m_1 m_2 = -1"
 *      (the pair drawn with slopes m and -1/m, so its corner is a true right angle).
 * Landscape: the plane on the left, the slot on the right. Portrait: the plane on top, the slot under it.
 * data-narr: horiz vert corner mH mV noprod par perp. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { lineSvg, lineThroughSvg, mathSvg, textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const XR = [-2, 5], YR = [-2, 5];
const HY = 2, VX = 3;                       // the lines y = HY and x = VX
const MEET = [VX, HY];
// Slopes from two points on each line (computed, not typed).
const H1 = [0, HY], H2 = [4, HY], V1 = [VX, 0], V2 = [VX, 4];
const RUN_H = H2[0] - H1[0], RISE_H = H2[1] - H1[1];
const RUN_V = V2[0] - V1[0];
const M_H = RISE_H / RUN_H;
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const col = (t) => `var(--sim-series-${t})`;
const ink = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';
const MUTED = 'var(--sim-label-muted)';

function txt(x, y, s, size, c, anchor = 'middle', weight = 800) {
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}" style="fill:${c};font-size:${size}px;font-weight:${weight};${HALO}">${s}</text>`;
}

function rect(x, y, w, h, lit) {
  return `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${lit ? 4 : 2.5}"/>`;
}

function seg(a, b, tone, w = 5) {
  return `<path d="M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}" style="fill:none;stroke:${col(tone)};stroke-width:${w};stroke-linecap:round"/>`;
}

/** A right-angle mark at corner c (px) between unit directions u and v (px), side s. */
function rightMark(c, u, v, s, stroke = 'var(--sim-label)', w = 3) {
  const p1 = { x: c.x + u.x * s, y: c.y + u.y * s }, p2 = { x: p1.x + v.x * s, y: p1.y + v.y * s }, p3 = { x: c.x + v.x * s, y: c.y + v.y * s };
  return `<path d="M${n1(p1.x)} ${n1(p1.y)}L${n1(p2.x)} ${n1(p2.y)}L${n1(p3.x)} ${n1(p3.y)}" style="fill:none;stroke:${stroke};stroke-width:${w};stroke-linejoin:round;stroke-linecap:round"/>`;
}

/** A small picture card: two lines (kind 'par' | 'perp') in the top part, the word and the rule under it. */
function miniCard(cx, cy, w, h, kind, size) {
  let svg = rect(cx - w / 2, cy - h / 2, w, h, false);
  const ph = h - size * 2.9, pc = { x: cx, y: cy - h / 2 + 10 + ph / 2 }, L = Math.min(w * 0.36, ph * 0.62);
  // Directions in px with equal units: slope m = 1/2 and (perp) -1/m = -2; y down in px.
  const m = 0.5, d1 = { x: 1 / Math.hypot(1, m), y: -m / Math.hypot(1, m) };
  if (kind === 'par') {
    const off = Math.min(ph * 0.22, 22);
    const n = { x: -d1.y, y: d1.x };                                // normal to the lines
    for (const [k, t] of [[-1, TONE.line1], [1, TONE.line2]]) {
      const c = { x: pc.x + n.x * off * k, y: pc.y + n.y * off * k };
      svg += seg({ x: c.x - d1.x * L, y: c.y - d1.y * L }, { x: c.x + d1.x * L, y: c.y + d1.y * L }, t, 4.5);
    }
  } else {
    const d2 = { x: -d1.y, y: d1.x };                               // slope -1/m: the line turned 90 deg
    const L2 = Math.min(L, ph * 0.46 / Math.abs(d2.y));
    svg += seg({ x: pc.x - d1.x * L, y: pc.y - d1.y * L }, { x: pc.x + d1.x * L, y: pc.y + d1.y * L }, TONE.line1, 4.5);
    svg += seg({ x: pc.x - d2.x * L2, y: pc.y - d2.y * L2 }, { x: pc.x + d2.x * L2, y: pc.y + d2.y * L2 }, TONE.line2, 4.5);
    svg += rightMark(pc, d1, { x: -d2.x, y: -d2.y }, 11, 'var(--sim-label)', 2.5);
  }
  const word = kind === 'par' ? 'parallel' : 'perpendicular';
  const yW = cy + h / 2 - size * 1.75, yM = cy + h / 2 - size * 0.45;
  svg += txt(cx, yW, word, size * 0.8, MUTED, 'middle', 700);
  svg += mathSvg(cx, yM, kind === 'par' ? 'm_1 = m_2' : 'm_1 m_2 = -1', { size, anchor: 'middle' }).svg;
  return svg;
}

export class SquareCornerSceneAxis extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'The coordinate plane with the horizontal line y = 2 and the vertical line x = 3. They meet at (3, 2) at a right angle, so they are perpendicular. The horizontal line has slope 0. The vertical line has an undefined slope, so there is no product m1 m2 to work out. Two small pictures: parallel lines have equal slopes, m1 = m2; perpendicular lines that are not vertical have m1 m2 = -1.';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, XR, YR, { tick: { side: 24, phone: 22 }, alignX: 0 });
  }

  /** The slot: right of the plane (landscape) or under it (portrait). */
  slot(st, f) {
    if (st.portrait) return { x: 10, y: f.bottom, w: st.W - 20, h: CAST_SIZE.PORTRAIT_STAGE - f.bottom - 4, por: true };
    const x = f.plot.x + f.plot.w + f.arrow + 26;
    return { x, y: f.plot.y, w: st.W - 8 - x, h: f.plot.h, por: false };
  }

  paint(st) {
    const v = this.view, f = this.frame(st), por = st.portrait, T = f.text;
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const ts = por ? 22 : 26;
    // The lines cross tick numbers 2 (y) and 3 (x): those are cleared; the tags carry the numbers.
    let svg = plane(f, { hideNumbers: { x: [VX, -1], y: [HY, -1] } });

    // b0: the two lines, their tags, the right-angle mark at the meeting point.
    const hp = f.toPx(XR[1] - 0.15, HY), vp = f.toPx(VX, YR[1] - 0.6);
    const hTag = txt(hp.x, hp.y - 14, `y = ${fmtCoord(HY)}`, ts, ink(TONE.line1), 'end');
    const vTag = txt(vp.x - 12, vp.y + ts * 0.35, `x = ${fmtCoord(VX)}`, ts, ink(TONE.line2), 'end');
    svg += narr('horiz', lineSvg(f, 0, HY, { tone: TONE.line1, width: 6 }) + hTag);
    svg += narr('vert', lineThroughSvg(f, V1, V2, { tone: TONE.line2, width: 6 }) + vTag);
    const c = f.toPx(...MEET);
    svg += narr('corner', rightMark(c, { x: -1, y: 0 }, { x: 0, y: 1 }, por ? 16 : 20, 'var(--sim-accent)', 5) + `<circle cx="${n1(c.x)}" cy="${n1(c.y)}" r="9" style="fill:var(--sim-accent)"/>`, pop(0.4));

    const s = this.slot(st, f);
    const cx = s.x + s.w / 2;
    if (v === 0) {
      // "perpendicular": a card with a right-angle glyph.
      const size = por ? 24 : 28, w = Math.min(s.w, textWidth('perpendicular', size) + size * 2.6), h = size * 2;
      const cy = por ? s.y + s.h / 2 : s.y + s.h * 0.42;
      let card = rect(cx - w / 2, cy - h / 2, w, h, true);
      const g = { x: cx - w / 2 + size * 0.75, y: cy + size * 0.42 };
      card += `<path d="M${n1(g.x)} ${n1(g.y - size * 0.9)}V${n1(g.y)}H${n1(g.x + size * 0.9)}" style="fill:none;stroke:var(--sim-label);stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round"/>`
        + rightMark(g, { x: 0, y: -1 }, { x: 1, y: 0 }, size * 0.32, 'var(--sim-label)', 2.5);
      card += txt(g.x + size * 1.3, cy + size * 0.36, 'perpendicular', size, 'var(--sim-label)', 'start');
      svg += narr('corner', card, pop(0.8));
    } else if (v === 1) {
      // Each line's slope beside a swatch of that line, then the struck product.
      const ms = por ? 24 : 28;
      const sw = (x, y, t, vert) => (vert
        ? seg({ x, y: y - ms * 0.75 }, { x, y: y + ms * 0.15 }, t, 5)
        : seg({ x: x - ms * 0.45, y: y - ms * 0.3 }, { x: x + ms * 0.45, y: y - ms * 0.3 }, t, 5));
      const mH = `m = ${fmtCoord(M_H)}`, mV = 'm undefined';
      let rowH, rowV, cardY;
      if (por) {
        const y = s.y + 30, xa = s.x + 14, xb = s.x + s.w * 0.44;
        rowH = sw(xa + 14, y, TONE.line1, false) + mathSvg(xa + 36, y, mH, { size: ms, tone: TONE.line1 }).svg;
        rowV = sw(xb + 6, y, TONE.line2, true) + mathSvg(xb + 20, y, mV, { size: ms, tone: TONE.line2 }).svg;
        cardY = y + 52;
      } else {
        const x = s.x + 10, y1 = s.y + 46, y2 = y1 + 62;
        rowH = sw(x + 16, y1, TONE.line1, false) + mathSvg(x + 42, y1, mH, { size: ms, tone: TONE.line1 }).svg;
        rowV = sw(x + 16, y2, TONE.line2, true) + mathSvg(x + 42, y2, mV, { size: ms, tone: TONE.line2 }).svg;
        cardY = y2 + 92;
      }
      svg += narr('mH', rowH, pop(0.2)) + narr('mV', rowV, pop(0.9));
      // The product card, struck: no product m1 m2 for a vertical line.
      const ps = por ? 26 : 30, m = mathSvg(0, 0, 'm_1 m_2', { size: ps });
      const word = 'no product', wsz = por ? 21 : 23;
      const w = por ? m.w + textWidth(word, wsz) + 56 : Math.max(m.w, textWidth(word, wsz)) + 44;
      const h = por ? ps * 1.75 : ps * 3.1;
      const x0 = cx - w / 2, y0 = cardY - (por ? h / 2 : ps * 1.1);
      let card = rect(x0, y0, w, h, true);
      const mx = por ? x0 + 18 : cx - m.w / 2, my = por ? cardY + ps * 0.32 : y0 + ps * 1.25;
      card += mathSvg(mx, my, 'm_1 m_2', { size: ps }).svg;
      card += `<path d="M${n1(mx - 4)} ${n1(my + 6)}L${n1(mx + m.w + 4)} ${n1(my - ps * 0.9)}" style="fill:none;stroke:var(--sim-bad);stroke-width:4;stroke-linecap:round"/>`;
      card += por ? txt(mx + m.w + 18, my, word, wsz, MUTED, 'start', 700) : txt(cx, my + ps * 1.25, word, wsz, MUTED, 'middle', 700);
      svg += narr('noprod', card, pop(1.6));
    } else {
      // Two small pictures: parallel, perpendicular.
      const size = por ? 22 : 26;
      if (por) {
        const w = (s.w - 12) / 2, h = s.h - 4, cy = s.y + s.h / 2;
        svg += narr('par', miniCard(s.x + w / 2, cy, w, h, 'par', size), pop(0.2));
        svg += narr('perp', miniCard(s.x + s.w - w / 2, cy, w, h, 'perp', size), pop(1.2));
      } else {
        const h = (s.h - 16) / 2, w = s.w;
        svg += narr('par', miniCard(cx, s.y + h / 2, w, h, 'par', size), pop(0.2));
        svg += narr('perp', miniCard(cx, s.y + s.h - h / 2, w, h, 'perp', size), pop(1.2));
      }
    }
    return { svg };
  }

  testState() {
    return { view: this.view, horizontal: { y: HY, m: M_H }, vertical: { x: VX, run: RUN_V, m: RUN_V === 0 ? 'undefined' : null }, meet: MEET, product: RUN_V === 0 ? 'none' : null };
  }
}
