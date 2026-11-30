/**
 * TrapClueSceneWorked - blk-l02-s06 "From distances to coordinates: worked" (2 beats). SvgScene + kit SimPlaneSvg +
 * shared/CoordCast. Standalone. Plane -2..8 by -5..3 (equal units). The working lives in the slide text; the board
 * shows the picture and ONE chip that ticks through the key results.
 *   b0 Quadrant IV tinted, numerals I-IV muted and IV lit. The guide lines y = -2 (2 units from the x-axis) and
 *      x = 6 (6 units from the y-axis) dashed, neutral; a "2" distance arrow from the x-axis in the y tone and a "6"
 *      arrow from the y-axis in the x tone (TrapClueScene's tones). M where they cross, tagged "M(?, ?)" (ptM). Chip: "M(a, b)".
 *   b1 M lands at (6, -2), tagged (land); the chip ticks "M(6, -2)" (land) then "4/8 = 1/2" (work), the fraction
 *      computed from a and b. The tick numbers 6 and -2 under the guides are cleared (the arrows carry them).
 * Landscape: the plane on the left at full stage height, the chip beside it. Portrait: the chip under the plane.
 * data-narr: ptM land work. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { quadrantsSvg, mathSvg, textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const XR = [-2, 8], YR = [-5, 3], YR_P = [-6, 4];
// The clue: quadrant IV, 2 units from the x-axis, 6 units from the y-axis. Signs of IV: (+, -).
const DX = 6, DY = 2, SX = 1, SY = -1;
const A = SX * DX, B = SY * DY;
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const NUM = A + B, DEN = A - B, G = gcd(NUM, DEN);
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const ink = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const col = (t) => `var(--sim-series-${t})`;
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';
const L = 'var(--sim-label)';

function txt(x, y, parts, size, anchor = 'middle') {
  const body = parts.map(([t, c]) => `<tspan style="fill:${c}">${t}</tspan>`).join('');
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}" style="font-size:${size}px;font-weight:700;${HALO}">${body}</text>`;
}

/** A double-headed distance arrow p..q (px) in a tone. */
function distArrow(p, q, c) {
  const len = Math.hypot(q.x - p.x, q.y - p.y) || 1, ux = (q.x - p.x) / len, uy = (q.y - p.y) / len, h = Math.min(13, len * 0.3);
  const head = (e, s) => `<path d="M${n1(e.x)} ${n1(e.y)}L${n1(e.x - s * ux * h - uy * h * 0.6)} ${n1(e.y - s * uy * h + ux * h * 0.6)}L${n1(e.x - s * ux * h + uy * h * 0.6)} ${n1(e.y - s * uy * h - ux * h * 0.6)}Z" style="fill:${c}"/>`;
  return `<path d="M${n1(p.x + ux * h)} ${n1(p.y + uy * h)}L${n1(q.x - ux * h)} ${n1(q.y - uy * h)}" style="fill:none;stroke:${c};stroke-width:4;stroke-linecap:round"/>`
    + head(q, 1) + head(p, -1);
}

/** A card centred on (cx, cy), w x h. */
const card = (cx, cy, w, h, lit) => `<rect x="${n1(cx - w / 2)}" y="${n1(cy - h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="14" style="fill:var(--sim-bg-surface);stroke:${lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${lit ? 4 : 2.5}"/>`;

/** "M(x, y)" with x in the x ink and y in the y ink; parts are text. */
const pairParts = (name, xs, ys) => [[`${name}(`, L], [xs, ink(TONE.x)], [', ', L], [ys, ink(TONE.y)], [')', L]];

export class TrapClueSceneWorked extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static ARIA_LABEL = 'The coordinate plane, x from -2 to 8, y from -5 to 3, with quadrant IV shaded. A dashed line 2 units below the x-axis and a dashed line 6 units right of the y-axis cross in quadrant IV at the point M. In quadrant IV x is positive and y is negative, so M is (6, -2). Then (a + b) / (a - b) = 4 / 8 = 1 / 2.';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 1); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, XR, st.portrait ? YR_P : YR, { tick: { side: 24, phone: 22 }, labelEvery: st.portrait ? 2 : 1, alignX: 0 });
  }

  paint(st) {
    const v = this.view, f = this.frame(st), por = st.portrait, T = f.text;
    const fresh = this.arrivalStep() === v;
    let svg = plane(f, { hideNumbers: { x: [A, -1], y: [B] } });

    // Quadrant IV tinted, its numeral lit (bottom right, clear of the guides).
    // Numerals I-IV muted (as TrapClueScene), IV lit; II and III clear of the y-axis tick numbers.
    const nx = por ? -1.5 : -1.3;
    svg += quadrantsSvg(f, { tint: ['IV'], lit: ['IV'], size: por ? 24 : 30, at: { I: [4, 1.8], II: [nx, por ? 3 : 2.5], III: [nx, por ? -2.2 : -3.6], IV: [7.1, por ? -5 : -4.3] } });

    // The two guide lines (every point 2 from the x-axis, every point 6 from the y-axis) neutral dashed; the distance
    // arrows carry the tones (as TrapClueScene): to the x-axis in the y tone, to the y-axis in the x tone.
    const gs = 'fill:none;stroke:var(--sim-label-muted);stroke-width:3.5;stroke-dasharray:10 7;stroke-linecap:round';
    const gy = `<path d="M${n1(f.px(0))} ${n1(f.py(B))}H${n1(f.px(f.x1))}" style="${gs}"/>`;
    const gx = `<path d="M${n1(f.px(A))} ${n1(f.py(0))}V${n1(f.py(f.y0))}" style="${gs}"/>`;
    const ls = T.label + 2;
    const ay = distArrow(f.toPx(0.5, 0), f.toPx(0.5, B), col(TONE.y));
    const ayT = txt(f.px(0.5) + 12, f.py(-1.4) + ls * 0.36, [[String(DY), ink(TONE.y)]], ls, 'start');
    const ayx = por ? -4.4 : -4.2;
    const ax = distArrow(f.toPx(0, ayx), f.toPx(A, ayx), col(TONE.x));
    const axT = txt(f.px(A / 2), por ? f.py(ayx) + ls + 4 : f.py(ayx) - 12, [[String(DX), ink(TONE.x)]], ls);
    svg += `<g style="opacity:${v === 1 ? 0.7 : 1}">${gy}${gx}${ay}${ayT}${ax}${axT}</g>`;

    // M: "?" before the working, its pair once it lands.
    const ts = T.label;
    if (v === 0) {
      const p = f.toPx(A, B), r = 15;
      const q = `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="${r}" style="fill:var(--sim-bg-surface);stroke:var(--sim-accent);stroke-width:4"/>`
        + `<text x="${n1(p.x)}" y="${n1(p.y + 8)}" text-anchor="middle" style="font-size:22px;font-weight:800;fill:var(--sim-accent)">?</text>`
        + txt(p.x - r - 6, p.y + r + ts + 2, [['M(?, ?)', 'var(--sim-accent)']], ts, 'end');
      svg += narr('ptM', q);
    } else {
      svg += pointChip(f, 'M', A, B, { narr: 'land', place: 'sw', r: 10, size: ts + 2, avoid: [{ x: f.px(0.5) - 4, y: f.py(0), w: 40, h: f.py(B) - f.py(0) }], ...(fresh ? { cls: 'cc-pop', delay: 0.2 } : {}) }).svg;
    }

    // The chip: beside the plane (landscape) or under it (portrait).
    const colX = f.plot.x + f.plot.w + f.arrow + 18;
    // Portrait: one row under the plane, the pair on the left, the fraction (or the quadrant) on the right.
    const cx = por ? st.W / 2 - 88 : (colX + st.W) / 2, cx2 = por ? st.W / 2 + 92 : cx;
    const cs = por ? 30 : 34;
    const r1y = por ? f.bottom + 30 : f.plot.y + f.plot.h * 0.3;
    const xs = v === 0 ? 'a' : fmtCoord(A), ys = v === 0 ? 'b' : fmtCoord(B);
    const w1 = textWidth(`M(${xs}, ${ys})`, cs) * 0.92 + cs;
    const row1 = card(cx, r1y, w1, cs * 1.55, v === 1) + txt(cx, r1y + cs * 0.35, pairParts('M', xs, ys), cs);
    svg += v === 0 ? narr('chipM', row1) : narr('land', row1, fresh ? { cls: 'cc-pop', delay: 0.6 } : {});
    if (v === 1) {
      const src = `{${NUM}/${DEN}} = {${NUM / G}/${DEN / G}}`;
      const m = mathSvg(0, 0, src, { size: cs });
      const r2y = por ? r1y : r1y + 108;
      const base = r2y - (m.top + m.bottom) / 2;
      const w2 = m.w + cs, h2 = m.h + cs * 0.6;
      const g = card(cx2, r2y, w2, h2, false) + mathSvg(cx2, base, src, { size: cs, anchor: 'middle' }).svg;
      svg += narr('work', g, fresh ? { cls: 'cc-pop', delay: 1.6 } : {});
    } else if (!por) {
      svg += txt(cx, r1y + 74, [['quadrant IV', 'var(--sim-accent)']], T.small + 2);
    } else {
      svg += txt(cx2, r1y + 8, [['quadrant IV', 'var(--sim-accent)']], T.small + 2);
    }
    return { svg };
  }

  testState() {
    return { view: this.view, M: this.view === 1 ? [A, B] : null, fromX: DY, fromY: DX, quadrant: 'IV', ratio: [NUM, DEN], reduced: [NUM / G, DEN / G] };
  }
}
