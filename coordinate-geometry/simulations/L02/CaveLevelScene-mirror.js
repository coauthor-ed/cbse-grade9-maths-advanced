/**
 * CaveLevelScene-mirror - blk-l02-s08 "Distance from each axis" (2 beats). SvgScene + kit SimPlaneSvg + shared/CoordCast.
 * The coordinate plane -5..5 by -2..7 (equal units). The point P(-3, 5) with its tag.
 *   b0 the drop from P straight down to the x-axis (y tone, right-angle mark, "5") (dX) and the drop from P straight
 *      across to the y-axis (x tone, right-angle mark, "3") (dY). Beside the plane (under it on a phone) the two
 *      distances, each with its axis: computed from P (|y| and |x|).
 *   b1 the x-coordinate -3 splits in two: the leg to the y-axis keeps its length "3" and the card "3 units" (size),
 *      and gains an arrowhead pointing left with the card "left" (side); the bar line |-3| = 3 under them.
 *      The drop to the x-axis dims.
 * Landscape: the plane on the left, the readouts on the right. Portrait: the plane on top, the readouts under it.
 * data-narr: ptP dX dY size side. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const XR = [-5, 5], YR = [-2, 7];
const P = { x: -3, y: 5 };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const col = (t) => `var(--sim-series-${t})`;
const ink = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';
const L = 'var(--sim-label)';
const MUTED = 'var(--sim-label-muted)';

/** Text at (x, y) baseline with tspans [[text, colour]]. */
function txt(x, y, parts, size, anchor = 'middle', weight = 700) {
  const body = parts.map(([t, c]) => `<tspan style="fill:${c}">${t}</tspan>`).join('');
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}" style="font-size:${size}px;font-weight:${weight};${HALO}">${body}</text>`;
}

/** A card with one line of text centred at (cx, cy); o.lit: accent rim; o.c: text colour. */
function card(cx, cy, text, size, o = {}) {
  const w = textWidth(text, size) * 0.92 + size * 0.9, h = size * 1.55;
  return `<rect x="${n1(cx - w / 2)}" y="${n1(cy - h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${o.lit ? 4 : 2.5}"/>`
    + `<text x="${n1(cx)}" y="${n1(cy + size * 0.35)}" text-anchor="middle" style="fill:${o.c ?? L};font-size:${size}px;font-weight:800">${text}</text>`;
}

/** A distance leg from A to B (data): a thick line in the tone, a right-angle mark at B (on the axis), an arrowhead at
 *  A when o.head; o.draw (s): draws in from then. */
function legSvg(f, A, B, tone, o = {}) {
  const a = f.toPx(A[0], A[1]), b = f.toPx(B[0], B[1]);
  const len = Math.hypot(b.x - a.x, b.y - a.y), ux = (a.x - b.x) / len, uy = (a.y - b.y) / len;
  const dr = o.draw != null, dur = 0.6, w = 7;
  // The line runs from the foot B to just short of P (the dot covers the end).
  const end = { x: a.x - ux * 10, y: a.y - uy * 10 };
  let svg = `<path${dr ? ' class="cc-draw" pathLength="1"' : ''} d="M${n1(b.x)} ${n1(b.y)}L${n1(end.x)} ${n1(end.y)}" style="fill:none;stroke:${col(tone)};stroke-width:${w};stroke-linecap:round${dr ? `;--d:${o.draw}s;--dur:${dur}s` : ''}"/>`;
  // Right-angle mark at the foot, on the side the leg comes from and toward the plane's inside (o.markDir: px sign).
  const s = 14, mx = o.markDir?.[0] ?? 1, my = o.markDir?.[1] ?? -1;
  svg += `<path d="M${n1(b.x + ux * s)} ${n1(b.y + uy * s)}L${n1(b.x + ux * s + mx * s * Math.abs(uy))} ${n1(b.y + uy * s + my * s * Math.abs(ux))}L${n1(b.x + mx * s * Math.abs(uy))} ${n1(b.y + my * s * Math.abs(ux))}" style="fill:none;stroke:${col(tone)};stroke-width:3"/>`;
  return svg;
}

/** An arrowhead at P pointing from B to A (px). */
function headSvg(f, A, B, tone) {
  const a = f.toPx(A[0], A[1]), b = f.toPx(B[0], B[1]);
  const len = Math.hypot(a.x - b.x, a.y - b.y), ux = (a.x - b.x) / len, uy = (a.y - b.y) / len;
  const tip = { x: a.x - ux * 12, y: a.y - uy * 12 }, hl = 22, hw = 13;
  const e = { x: tip.x - ux * hl, y: tip.y - uy * hl };
  return `<path d="M${n1(tip.x)} ${n1(tip.y)}L${n1(e.x - uy * hw)} ${n1(e.y + ux * hw)}L${n1(e.x + uy * hw)} ${n1(e.y - ux * hw)}Z" style="fill:${col(tone)};stroke:${col(tone)};stroke-width:2;stroke-linejoin:round"/>`;
}

export class CaveLevelSceneMirror extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static ARIA_LABEL = 'The coordinate plane with the point P(-3, 5). A line drops from P straight down to the x-axis: it is 5 units long, so P is 5 units from the x-axis. A line runs from P straight across to the y-axis: it is 3 units long, so P is 3 units from the y-axis. Then the x-coordinate -3 splits into two parts: the size 3 units, and the side, left of the y-axis. The size of -3 is written |-3| = 3.';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 1); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, XR, YR, { tick: { side: 24, phone: 22 }, labelEvery: 2, alignX: 0 });
  }

  /** Where the readouts go: beside the plane (side panel) or under it (phone). */
  slot(st, f) {
    if (st.portrait) return { cx: st.W / 2, top: f.bottom, bot: CAST_SIZE.PORTRAIT_STAGE, por: true };
    const left = f.plot.x + f.plot.w + f.arrow + 30;
    return { cx: (left + st.W) / 2, left, top: f.plot.y, bot: f.plot.y + f.plot.h, por: false };
  }

  paint(st) {
    const v = this.view, f = this.frame(st), por = st.portrait;
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const dist = { x: Math.abs(P.y), y: Math.abs(P.x) };   // from the x-axis: |y|; from the y-axis: |x|
    const footX = [P.x, 0], footY = [0, P.y];
    // The feet sit on tick numbers -3 and 5: those are cleared (the legs carry the numbers).
    let svg = plane(f, { hideNumbers: { x: [P.x], y: [P.y] } });
    const ls = por ? 26 : 30;
    const avoid = [];

    // Drop to the x-axis (dX): y tone, "5" to its left.
    const mX = f.toPx(P.x, P.y / 2);
    const dXleg = legSvg(f, [P.x, P.y], footX, TONE.y, { markDir: [1, -1], draw: fresh && v === 0 ? 0.3 : undefined })
      + txt(mX.x - 14, mX.y + ls * 0.35, [[String(dist.x), ink(TONE.y)]], ls, 'end', 800);
    // Drop to the y-axis (dY): x tone, "3" under its middle.
    const mY = f.toPx(P.x / 2, P.y);
    const dYleg = legSvg(f, [P.x, P.y], footY, TONE.x, { markDir: [-1, 1], draw: fresh && v === 0 ? 1.0 : undefined });
    const dYnum = txt(mY.x, mY.y + ls + 10, [[String(dist.y), ink(TONE.x)]], ls, 'middle', 800);

    const s = this.slot(st, f);
    if (v === 0) {
      svg += narr('dX', dXleg);
      svg += narr('dY', dYleg + dYnum);
      // The readouts: each distance with its axis.
      const big = por ? 30 : 36, small = por ? 20 : 22;
      if (por) {
        const y1 = s.top + 30, y2 = y1 + 34, xa = st.W * 0.27, xb = st.W * 0.73;
        svg += narr('dX', txt(xa, y1, [[`${dist.x} units`, ink(TONE.y)]], big, 'middle', 800) + txt(xa, y2, [['from the x-axis', MUTED]], small), pop(0.9));
        svg += narr('dY', txt(xb, y1, [[`${dist.y} units`, ink(TONE.x)]], big, 'middle', 800) + txt(xb, y2, [['from the y-axis', MUTED]], small), pop(1.6));
      } else {
        const y1 = s.top + 70, y3 = y1 + 140;
        svg += narr('dX', txt(s.cx, y1, [[`${dist.x} units`, ink(TONE.y)]], big, 'middle', 800) + txt(s.cx, y1 + 36, [['from the x-axis', MUTED]], small), pop(0.9));
        svg += narr('dY', txt(s.cx, y3, [[`${dist.y} units`, ink(TONE.x)]], big, 'middle', 800) + txt(s.cx, y3 + 36, [['from the y-axis', MUTED]], small), pop(1.6));
      }
    } else {
      // b1: the drop to the x-axis dims; the leg to the y-axis is the x-coordinate: its size and its side.
      svg += narr('dX', dXleg, { dim: true });
      // "left" sits under the leg, below its "3" (clear of P's tag above the leg).
      const ss = por ? 22 : 26, sw = textWidth('left', ss);
      const sideTag = { x: mY.x - 12, y: mY.y + ls + 10 + ss + 16 + 22 };   // nudged left, clear of the y tick numbers
      avoid.push({ x: sideTag.x - sw / 2 - 6, y: sideTag.y - 22 - ss, w: sw + 12, h: ss + 8 });
      svg += narr('size', dYleg + dYnum);
      svg += narr('side', headSvg(f, [P.x, P.y], footY, TONE.x)
        + txt(sideTag.x, sideTag.y - 22, [['left', ink(TONE.x)]], ss, 'middle', 800), pop(0.2));

      // The column: -3 forks into "3 units" (size) and "left" (side); |-3| = 3 under them.
      const xs = fmtCoord(P.x), cs = por ? 26 : 28, big = por ? 34 : 42;
      const line = (x1, y1, x2, y2) => `<path d="M${n1(x1)} ${n1(y1)}L${n1(x2)} ${n1(y2)}" style="fill:none;stroke:var(--sim-stroke);stroke-width:3;stroke-linecap:round"/>`;
      let top, cardA, cardB, bars;
      if (por) {
        const y = s.top + 32, ax = 64, sx = 214, dx = 322;
        top = txt(ax, y + big * 0.35, [[xs, ink(TONE.x)]], big, 'middle', 800);
        cardA = { x: sx, y }; cardB = { x: dx, y };
        const ex = sx - 70, arrow = `<path d="M${n1(ex)} ${n1(y)}l-12 -8v16z" style="fill:var(--sim-stroke);stroke:var(--sim-stroke);stroke-width:2;stroke-linejoin:round"/>`;
        svg += narr(null, top + line(ax + 34, y, ex - 8, y) + arrow, pop(0.4));
        bars = { x: st.W / 2, y: y + 70 };
      } else {
        const y0 = s.top + 46, y1 = y0 + 116, w = s.bot - s.top;
        top = txt(s.cx, y0 + big * 0.35, [[xs, ink(TONE.x)]], big, 'middle', 800);
        cardA = { x: s.cx - 62, y: y1 }; cardB = { x: s.cx + 66, y: y1 };
        svg += narr(null, top + line(s.cx - 8, y0 + 26, cardA.x, y1 - 26) + line(s.cx + 8, y0 + 26, cardB.x, y1 - 26), pop(0.4));
        bars = { x: s.cx, y: y1 + Math.min(110, w - 160) };
      }
      svg += narr('size', card(cardA.x, cardA.y, `${dist.y} units`, cs, { c: ink(TONE.x) }), pop(0.8));
      svg += narr('side', card(cardB.x, cardB.y, 'left', cs, { c: ink(TONE.x) }), pop(1.1));
      svg += narr(null, txt(bars.x, bars.y, [['|', L], [xs, ink(TONE.x)], ['| = ', L], [String(dist.y), ink(TONE.x)]], por ? 30 : 36, 'middle', 800), pop(1.5));
    }

    // The point last, over its legs.
    svg += pointChip(f, 'P', P.x, P.y, { place: v === 0 ? 'n' : 'nw', coords: v === 0, avoid, r: 10, narr: 'ptP', ...pop(0.05) }).svg;
    return { svg };
  }

  testState() {
    return { view: this.view, P: [P.x, P.y], fromXaxis: Math.abs(P.y), fromYaxis: Math.abs(P.x), side: P.x < 0 ? 'left' : 'right', abs: `|${P.x}| = ${Math.abs(P.x)}` };
  }
}
