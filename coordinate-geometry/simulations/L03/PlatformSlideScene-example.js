/**
 * PlatformSlideSceneExample - blk-l03-s07 "Reflect, then translate: worked" (3 beats). SvgScene + kit SimPlaneSvg
 * (mirrorSvg, translateSvg) + shared/CoordCast. Standalone. Plane -6..6 by -2..6 (phone -6..6 by -3..7; equal units). The working lives
 * in the slide text; the board shows the picture and ONE chip that ticks through the key results.
 *   b0 The guide y = 2 dashed (y tone), the y-axis lit as the mirror, A on the guide tagged "A(k, 2)" (ptA).
 *      Chip: "A(k, 2)". b0/b1 hide the x tick numbers (A at its true x would give k away); b2 shows them.
 *   b1 Drawn in turn: the mirror join A to B with equal-distance ticks, B tagged "B(-k, 2)"; the run arrow 3 right,
 *      the rise arrow 1 up, C tagged "C(-2, y)" (work). The chip ticks "B(-k, 2)", "C(-k + 3, 3)", "k = 5, y = 3"
 *      (work), k and y computed from C's given x and the moves.
 *   b2 The path replays from A(5, 2): B(-5, 2), then C(-2, 3), all tags in numbers; C ringed with a tick, the chip's
 *      check row "C(-2, 3)" with a tick (check).
 * Landscape: the plane on the left, the chip beside it. Portrait: the chip under the plane.
 * data-narr: ptA work check. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { mirrorSvg, translateSvg, reflectPoint, placeTag, mathSvg, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const XR = [-6, 6], YR = [-2, 6];
// Phone: two more y units (one under, one over) so the plane fills the 380-wide portrait frame (no empty band).
const YR_PORT = [-3, 7];
// The question: A(k, 2) reflected in the y-axis gives B; B moves RUN right and UP up to C(CX, y).
const AY = 2, RUN = 3, UP = 1, CX = -2;
// B(-k, 2), C(-k + RUN, AY + UP); C's x is CX, so k = RUN - CX and y = AY + UP.
const K = RUN - CX, Y = AY + UP;
const A = { x: K, y: AY }, B = reflectPoint(A, 'y'), C = { x: B.x + RUN, y: B.y + UP };
const MINUS = '\u2212';
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const ink = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const col = (t) => `var(--sim-series-${t})`;
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';
const L = 'var(--sim-label)';

const TICK = (x, y, r) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" style="fill:var(--sim-good)"/>`
  + `<path d="M${n1(x - r * 0.45)} ${n1(y + r * 0.02)}L${n1(x - r * 0.1)} ${n1(y + r * 0.38)}L${n1(x + r * 0.5)} ${n1(y - r * 0.36)}" style="fill:none;stroke:var(--sim-bg-surface);stroke-width:${n1(r * 0.28)};stroke-linecap:round;stroke-linejoin:round"/>`;

/** A tag "N(xs, ys)" beside the point (px placement by the kit): xs in the x ink, ys in the y ink. */
function tagAt(f, x, y, name, xs, ys, o) {
  const text = `${name}(${xs}, ${ys})`;
  const at = placeTag(f, f.toPx(x, y), text, { place: o.place, avoid: o.avoid, size: o.size, r: 12 });
  const it = (s) => (/^[a-z]$/.test(s) ? 'font-style:italic;' : '');
  const body = `<tspan style="fill:var(--sim-accent)">${name}(</tspan><tspan style="fill:${ink(TONE.x)}">${xs}</tspan>`
    + `<tspan style="fill:var(--sim-accent)">, </tspan><tspan style="fill:${ink(TONE.y)};${it(ys)}">${ys}</tspan><tspan style="fill:var(--sim-accent)">)</tspan>`;
  return { svg: `<text x="${n1(at.x)}" y="${n1(at.y)}" text-anchor="middle" style="font-size:${o.size}px;font-weight:700;${HALO}">${body}</text>`, box: at.box };
}
const dot = (f, p, r = 9) => { const q = f.toPx(p.x, p.y); return `<circle cx="${n1(q.x)}" cy="${n1(q.y)}" r="${r}" style="fill:var(--sim-accent);stroke:var(--sim-bg-surface);stroke-width:2.5"/>`; };
const inAt = (svg, fresh, d, cls = 'cc-in') => (fresh ? `<g class="${cls}" style="--d:${d}s">${svg}</g>` : svg);

export class PlatformSlideSceneExample extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'The coordinate plane, x from -6 to 6, with the y-axis as the mirror and a dashed line y = 2. A(k, 2) lies on that line. Reflected in the y-axis it gives B(-k, 2). Moving 3 units right and 1 unit up gives C(-k + 3, 3). C is (-2, y), so k = 5 and y = 3. Check: from A(5, 2) the mirror gives (-5, 2), and 3 right and 1 up give (-2, 3), which is C.';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, XR, st.portrait ? YR_PORT : YR, { tick: { side: 24, phone: 22 }, alignX: 0, right: st.portrait ? 0 : 174 });
  }

  paint(st) {
    const v = this.view, f = this.frame(st), por = st.portrait, T = f.text;
    const fresh = this.arrivalStep() === v;
    const ts = T.label;
    // The tick number 2 on the y-axis sits under the guide, 3 beside the rise label; the tags carry them.
    // b0/b1 hide every x number: A sits at its true x, so a visible x scale would give k away before the working.
    const hideY = v === 0 ? [AY] : [AY, C.y];
    let svg = plane(f, { hideNumbers: (val, ax) => (ax === 'x' ? v < 2 : hideY.some((w) => Math.abs(w - val) < 1e-9)) });

    // The y-axis as the mirror (series 6, as kit mirrorSvg draws it).
    const m0 = f.toPx(0, f.y0), m1 = f.toPx(0, f.y1), mc = col(TONE.mirror);
    svg += `<path d="M${n1(m0.x)} ${n1(m0.y)}V${n1(m1.y)}" style="fill:none;stroke:${mc};stroke-width:12;stroke-linecap:round;opacity:0.28"/>`
      + `<path d="M${n1(m0.x)} ${n1(m0.y)}V${n1(m1.y)}" style="fill:none;stroke:${mc};stroke-width:4;stroke-linecap:round"/>`;
    // The guide y = 2.
    svg += `<path d="M${n1(f.px(f.x0))} ${n1(f.py(AY))}H${n1(f.px(f.x1))}" style="fill:none;stroke:${col(TONE.y)};stroke-width:3;stroke-dasharray:10 7;stroke-linecap:round;opacity:${v === 0 ? 0.9 : 0.5}"/>`;
    if (v === 0) {
      svg += mathSvg(f.px(-4.5), f.py(AY) + ts + 6, 'y = 2', { size: ts, tone: TONE.y, anchor: 'middle', halo: true }).svg;
      svg += mathSvg(f.px(0) + 12, f.py(f.y1 - 0.45) + ts * 0.36, 'mirror', { size: T.small, tone: TONE.mirror }).svg;
    }

    const num = v === 2;
    const tA = tagAt(f, A.x, A.y, 'A', num ? fmtCoord(A.x) : 'k', fmtCoord(A.y), { place: 'n', size: ts });
    svg += narr('ptA', dot(f, A, 10) + tA.svg);

    if (v >= 1) {
      // A to B across the mirror, then B to C: drawn in turn.
      const d0 = num ? 0.3 : 0.3;
      const join = mirrorSvg(f, 'y', A, { names: null, mirror: false, r: 9 });
      const tB = tagAt(f, B.x, B.y, 'B', num ? fmtCoord(B.x) : `${MINUS}k`, fmtCoord(B.y), { place: 's', size: ts });
      // Labels drawn here: "3 right" over the run arrow, left of centre (clear of C's ring; B's tag is under B),
      // "1 up" right of the short rise arrow.
      const run = translateSvg(f, B, RUN, 0, { points: false, runLabel: false, size: ts })
        + `<text x="${n1(f.px(B.x + RUN * 0.36))}" y="${n1(f.py(B.y) - 12)}" text-anchor="middle" style="font-size:${ts}px;font-weight:700;fill:${ink(TONE.run)};${HALO}">${RUN} right</text>`;
      const rise = translateSvg(f, { x: B.x + RUN, y: B.y }, 0, UP, { points: false, riseLabel: false, size: ts });
      const rp = f.toPx(C.x, (B.y + C.y) / 2);
      const riseL = `<text x="${n1(rp.x + 20)}" y="${n1(rp.y + T.small * 0.36)}" text-anchor="start" style="font-size:${T.small}px;font-weight:700;fill:${ink(TONE.rise)};${HALO}">${UP} up</text>`;
      const upW = T.small * 0.62 * 4;
      const upBox = { x: rp.x + 20, y: rp.y - T.small * 0.7, w: upW, h: T.small * 1.1 };
      const tC = tagAt(f, C.x, C.y, 'C', fmtCoord(C.x), num ? fmtCoord(C.y) : 'y', { place: 'nw', size: ts, avoid: [tB.box, upBox] });
      let path = inAt(join, fresh, d0) + inAt(tB.svg, fresh, d0 + 0.5, 'cc-pop')
        + inAt(run, fresh, d0 + 1.1) + inAt(rise + riseL, fresh, d0 + 1.7) + inAt(dot(f, C, 10) + tC.svg, fresh, d0 + 2.2, 'cc-pop');
      svg += narr('work', path);
      if (num) {
        const c = f.toPx(C.x, C.y);
        const ring = `<circle cx="${n1(c.x)}" cy="${n1(c.y)}" r="14" style="fill:none;stroke:var(--sim-good);stroke-width:4"/>`;
        svg += narr('check', ring, fresh ? { cls: 'cc-pop', delay: 2.8 } : {});
      }
    }

    // The chip: one card whose rows tick in.
    const cs = por ? 28 : 27, gap = por ? 46 : 50;
    const colX = f.plot.x + f.plot.w + f.arrow + 16;
    const cx = por ? st.W / 2 : (colX + st.W) / 2;
    let rows;
    if (v === 0) rows = [{ src: 'A(k, 2)' }];
    // A literal minus before k: the kit's maths text makes '-' a minus only before a digit.
    else if (v === 1) rows = [{ src: `B(${MINUS}k, 2)`, d: 0.9 }, { src: `C(${MINUS}k + ${RUN}, ${AY + UP})`, d: 2.7 }, { src: `k = ${K}, y = ${Y}`, d: 3.4, strong: true }];
    else rows = [{ src: `k = ${K}, y = ${Y}`, muted: true }, { src: `C(${C.x}, ${C.y})`, tick: true, d: 3.0 }];
    const ms = rows.map((r) => mathSvg(0, 0, r.src, { size: cs }));
    const tw = cs * 1.15;
    const W = Math.max(...ms.map((m, i) => m.w + (rows[i].tick ? tw : 0))) + cs * 1.0;
    const H = gap * rows.length + cs * 0.3;
    // Portrait: the chip centred in the space under the plane (a one-row chip leaves no band under it).
    const top = por ? f.bottom + Math.max(6, (this.stageHeight(st) - f.bottom - H) / 2) : f.plot.y + 20;
    let chip = `<rect x="${n1(cx - W / 2)}" y="${n1(top)}" width="${n1(W)}" height="${n1(H)}" rx="14" style="fill:var(--sim-bg-surface);stroke:${v === 0 ? 'var(--sim-stroke)' : 'var(--sim-accent)'};stroke-width:${v === 0 ? 2.5 : 4}"/>`;
    let chk = '';
    rows.forEach((r, i) => {
      const yc = top + cs * 0.15 + gap * (i + 0.5), m = ms[i];
      const base = yc - (m.top + m.bottom) / 2;
      const c = r.tick ? 'var(--sim-good)' : r.muted ? 'var(--sim-label-muted)' : r.strong ? 'var(--sim-accent)' : 'var(--sim-label)';
      const w = m.w + (r.tick ? tw : 0);
      let g = mathSvg(cx - w / 2 + (r.tick ? tw : 0), base, r.src, { size: cs, col: c }).svg;
      if (r.tick) g = TICK(cx - w / 2 + cs * 0.42, yc, cs * 0.42) + g;
      if (r.tick) chk += inAt(g, fresh, r.d ?? 0, 'cc-pop');
      else chip += inAt(g, fresh && r.d != null, r.d ?? 0);
    });
    if (v === 0) svg += narr('chipA', chip);
    else if (v === 1) svg += narr('work', chip);
    else svg += narr(null, chip) + narr('check', chk);
    return { svg };
  }

  testState() {
    return { view: this.view, A: [A.x, A.y], B: [B.x, B.y], C: [C.x, C.y], k: K, y: Y, givenCx: CX, cMatches: C.x === CX };
  }
}
