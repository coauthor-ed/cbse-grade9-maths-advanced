/**
 * RailCrashScene - blk-l05-s01 predict (host role "setup") AND blk-l05-s02 "Equal slopes never meet" (2 beats).
 * SvgScene + kit SimPlaneSvg + shared/CoordCast. Plane -3..10 by -1..9 (portrait -3..7), equal units.
 * Line l1 through (0, 1) and (2, 2); line l2 through (0, 4) and (2, 5): both slope 1/2 (computed from those points).
 *   setup  Both lines drawn only from x = 0 to x = 3 (the far right is not shown); (0, 1) and (0, 4) tagged; the two
 *          slope readouts beside. No gap marks, nothing that shows whether they meet.
 *   b0 Both lines drawn across the whole plane. The 3-unit gap at x = 0 marked on the y-axis (gap0); the same gap
 *      marked at two other x values (gaps), each "3" computed as l2(x) - l1(x); a gap card beside.
 *   b1 The gap marks dim; both slope readouts lit, an arrow mark on each line (the book's sign for parallel), and the
 *      card "parallel" with m_1 = m_2 (slopes).
 * Landscape: the plane on the left, the readouts on the right. Portrait: the plane on top, the readouts under it.
 * data-narr: line1 line2 gap0 gaps slopes. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { lineThroughSvg, mathSvg, slopeSvg, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
// Two drawn points on each line; every slope and gap below is computed from them.
const L1 = { P: [0, 1], Q: [2, 2] }, L2 = { P: [0, 4], Q: [2, 5] };
const slopeOf = (L) => (L.Q[1] - L.P[1]) / (L.Q[0] - L.P[0]);
const yAt = (L, x) => L.P[1] + slopeOf(L) * (x - L.P[0]);
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const col = (t) => `var(--sim-series-${t})`;
const ink = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';

/** Text at (x, y) baseline. */
function txt(x, y, text, size, c, anchor = 'middle', weight = 800) {
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}" style="fill:${c};font-size:${size}px;font-weight:${weight};${HALO}">${text}</text>`;
}

/** A segment of line L from data x a to b (the setup draws only part of each line). */
function segSvg(f, L, a, b, tone) {
  const p = f.toPx(a, yAt(L, a)), q = f.toPx(b, yAt(L, b));
  return `<path d="M${n1(p.x)} ${n1(p.y)}L${n1(q.x)} ${n1(q.y)}" style="fill:none;stroke:${col(tone)};stroke-width:5;stroke-linecap:round"/>`;
}

/** The vertical gap between the lines at data x: a bar with end caps in the y tone, the number beside it. */
function gapSvg(f, x, size, o = {}) {
  const ya = yAt(L1, x), yb = yAt(L2, x), a = f.toPx(x, ya), b = f.toPx(x, yb), c = col(TONE.y), w = o.axis ? 7 : 5;
  let s = `<path d="M${n1(a.x)} ${n1(a.y - 9)}V${n1(b.y + 9)}" style="fill:none;stroke:${c};stroke-width:${w};stroke-linecap:round"/>`;
  s += `<path d="M${n1(a.x - 9)} ${n1(a.y - 9)}H${n1(a.x + 9)}M${n1(b.x - 9)} ${n1(b.y + 9)}H${n1(b.x + 9)}" style="fill:none;stroke:${c};stroke-width:4;stroke-linecap:round"/>`;
  s += txt(a.x + 14, (a.y + b.y) / 2 + size * 0.35, fmtCoord(yb - ya), size, ink(TONE.y), 'start');
  return s;
}

/** The book's parallel sign: an arrow mark (a chevron) on line L at data x, pointing along it. */
function chevronSvg(f, L, x, tone) {
  const p = f.toPx(x, yAt(L, x)), q = f.toPx(x + 1, yAt(L, x + 1));
  const d = Math.hypot(q.x - p.x, q.y - p.y), ux = (q.x - p.x) / d, uy = (q.y - p.y) / d, s = 13;
  const tip = { x: p.x + ux * s * 0.6, y: p.y + uy * s * 0.6 };
  const a = { x: tip.x - ux * s - uy * s * 0.85, y: tip.y - uy * s + ux * s * 0.85 };
  const b = { x: tip.x - ux * s + uy * s * 0.85, y: tip.y - uy * s - ux * s * 0.85 };
  return `<path d="M${n1(a.x)} ${n1(a.y)}L${n1(tip.x)} ${n1(tip.y)}L${n1(b.x)} ${n1(b.y)}" style="fill:none;stroke:${col(tone)};stroke-width:5;stroke-linecap:round;stroke-linejoin:round"/>`;
}

/** A surface card centred at (cx, cy), w x h; o.lit an accent rim. */
function cardRect(cx, cy, w, h, o = {}) {
  return `<rect x="${n1(cx - w / 2)}" y="${n1(cy - h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${o.lit ? 4 : 2.5}"/>`;
}

export class RailCrashScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static ARIA_LABEL = 'Graph paper with two lines of slope 1/2. Line l1 crosses the y-axis at (0, 1) and line l2 crosses it at (0, 4), 3 units higher. Both rise 1 unit for every 2 units across, so the gap between them is 3 units at every x: the lines never meet. They are parallel, and their slopes are equal.';

  // The predict slide mounts this scene with host role "setup": the start of both lines only.
  get isSetup() {
    const cfg = this.config || {};
    return (this.hostRole ?? cfg.role ?? cfg.simulationRole) === 'setup';
  }

  css() { return COORD_CAST_CSS; }

  get view() { return this.isSetup ? -1 : Math.min(this.stepIndex ?? 0, 1); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, st.portrait ? [-3, 7] : [-3, 10], [-1, 9], { alignX: 0, labelEvery: 2, tick: { side: 24, phone: 22 } });
  }

  /** The slot beside (landscape) or under (portrait) the plane. */
  slot(st, f) {
    if (st.portrait) return { cx: st.W / 2, top: f.bottom, bot: CAST_SIZE.PORTRAIT_STAGE, por: true };
    const left = f.plot.x + f.plot.w + f.arrow + 40;
    return { cx: (left + st.W - 6) / 2, left, top: f.plot.y, bot: f.plot.y + f.plot.h, por: false };
  }

  paint(st) {
    const v = this.view, f = this.frame(st), T = f.text, S = this.slot(st, f), por = S.por;
    const fresh = v >= 0 && this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const ls = por ? 24 : 28;
    // (0, 4) is tagged on the left of the y-axis: its tick number goes.
    let svg = plane(f, { hideNumbers: { y: [4] } });

    // The lines: the setup draws x = 0..3 only; the beats draw them across the plane.
    const lit = v === 1, w = lit ? 7 : 5;
    const line = (L, tone) => (v < 0 ? segSvg(f, L, 0, 3, tone) : lineThroughSvg(f, L.P, L.Q, { tone, width: w }));
    const xEnd = v < 0 ? 3 : f.x1 - 0.9;
    const lab = (L, tone, up) => {
      const p = f.toPx(xEnd, yAt(L, xEnd));
      const name = tone === TONE.line1 ? 'l_1' : 'l_2';
      return mathSvg(v < 0 ? p.x + 14 : p.x, v < 0 ? p.y + 9 : (up ? p.y - 18 : p.y + 40), name, { size: ls, tone, anchor: v < 0 ? 'start' : 'middle' }).svg;
    };
    let l1 = line(L1, TONE.line1) + lab(L1, TONE.line1, false), l2 = line(L2, TONE.line2) + lab(L2, TONE.line2, true);
    if (lit) {
      const cx = por ? 4.6 : 7.4;
      l1 += chevronSvg(f, L1, cx, TONE.line1);
      l2 += chevronSvg(f, L2, cx, TONE.line2);
    }

    // b0, b1: the gap marks (b1: dimmed). At x = 0 the gap lies on the y-axis: drawn thick over it.
    const GX = por ? [2, 4] : [3, 6];
    if (v >= 0) {
      svg += narr('gap0', gapSvg(f, 0, ls, { axis: true }), { dim: v === 1, ...pop(0.5) });
      svg += narr('gaps', GX.map((x) => gapSvg(f, x, ls)).join(''), { dim: v === 1, ...pop(1.1) });
    }
    svg += narr('line1', l1 + pointChip(f, '', ...L1.P, { place: 'w', size: T.label, r: 9 }).svg);
    svg += narr('line2', l2 + pointChip(f, '', ...L2.P, { place: 'w', size: T.label, r: 9 }).svg);

    // The slot: the two slope readouts (setup, b1), the gap card (b0), "parallel" (b1).
    const rs = por ? 26 : 30;
    const m1 = slopeOf(L1), m2 = slopeOf(L2);
    const readouts = (o) => {
      const r1 = L1.Q[1] - L1.P[1], u1 = L1.Q[0] - L1.P[0], r2 = L2.Q[1] - L2.P[1], u2 = L2.Q[0] - L2.P[0];
      let a, b;
      if (por) {
        const y = S.top + 48;
        a = slopeSvg(st.W * 0.28, y, r1, u1, { lead: 'm_1 =', size: rs, tone: TONE.line1, anchor: 'middle' });
        b = slopeSvg(st.W * 0.72, y, r2, u2, { lead: 'm_2 =', size: rs, tone: TONE.line2, anchor: 'middle' });
      } else {
        a = slopeSvg(S.cx, S.top + 56, r1, u1, { lead: 'm_1 =', size: rs, tone: TONE.line1, anchor: 'middle' });
        b = slopeSvg(S.cx, S.top + 140, r2, u2, { lead: 'm_2 =', size: rs, tone: TONE.line2, anchor: 'middle' });
      }
      const pad = 12, box = (m) => cardRect(m.box.x + m.box.w / 2, m.box.y + m.box.h / 2, m.box.w + 2 * pad, m.box.h + pad, o);
      return box(a) + a.svg + box(b) + b.svg;
    };
    if (v < 0) {
      svg += narr(null, readouts({}));
      // The question only: nothing about the answer.
      const qy = por ? S.top + 118 : S.top + 230;
      svg += txt(S.cx, qy, 'Meet or not?', por ? 22 : 24, 'var(--sim-label-muted)', 'middle', 700);
    } else if (v === 0) {
      const gap = yAt(L2, 0) - yAt(L1, 0), big = por ? 32 : 38, sm = por ? 20 : 22;
      const cy = por ? S.top + 56 : S.top + (S.bot - S.top) * 0.4, cw = por ? 260 : Math.min(200, st.W - S.left - 12);
      const body = cardRect(S.cx, cy, cw, por ? 92 : 104, { lit: true })
        + txt(S.cx, cy + (por ? -6 : -6), `${fmtCoord(gap)} units`, big, ink(TONE.y))
        + txt(S.cx, cy + (por ? 30 : 32), 'at every x', sm, 'var(--sim-label-muted)', 'middle', 600);
      svg += narr('gaps', body, pop(1.6));
    } else {
      let par = readouts({ lit: true });
      const big = por ? 28 : 34, y = por ? S.top + 104 : S.top + 236;
      par += txt(S.cx, y, 'parallel', big, 'var(--sim-label)');
      par += mathSvg(S.cx, y + (por ? 30 : 44), m1 === m2 ? 'm_1 = m_2' : `m_1 ${String.fromCharCode(0x2260)} m_2`, { size: por ? 22 : 26, anchor: 'middle', col: 'var(--sim-label-muted)' }).svg;
      svg += narr('slopes', par, pop(0.2));
    }
    return { svg };
  }

  testState() {
    const gaps = [0, 3, 6].map((x) => yAt(L2, x) - yAt(L1, x));
    return { view: this.view, setup: this.isSetup, m1: slopeOf(L1), m2: slopeOf(L2), gaps, parallel: slopeOf(L1) === slopeOf(L2) };
  }
}
