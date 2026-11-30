/**
 * PlatformSlideScene - blk-l03-s06 "Translation: sliding a point" (3 beats). SvgScene + kit SimPlaneSvg (translateSvg) +
 * shared/CoordCast. Standalone. Plane -1..8 by -1..7 (equal units). P(1, 2) moves 3 right, then 4 up.
 *   b0 P(1, 2) (ptP); the run arrow 3 units right in the x tone, "3 right", landing at (4, 2) (run). Chip "(4, 2)",
 *      status "x + 3" (x tone).
 *   b1 the run stays (quiet); the rise arrow 4 units up in the y tone, "4 up" (rise); the image P'(4, 6) (img).
 *      Chip "(4, 6)", status "y + 4".
 *   b2 four arrow buttons drawn into the picture, left / right in the x tone, up / down in the y tone (steppers);
 *      each press moves P' one unit (arrow keys too) and the chip reads the live pair; the last move in the status
 *      line ("x + 1", "y - 1"); quiet arrows show the whole move from P. Every pair is computed from the point.
 * Landscape: the plane on the left, the chip and the buttons beside it. Portrait: chip row and button row under it.
 * data-narr: ptP run rise img steppers. Colours are tokens only. ASCII only.
 */
import { SvgScene, shade } from 'simulations/base/kit/SimSvg.js';
import { translateSvg, textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const XR = [-1, 8], YR = [-1, 7];
const P = { x: 1, y: 2 }, DX = 3, DY = 4;
const C = { x: P.x + DX, y: P.y }, IMG = { x: P.x + DX, y: P.y + DY };
const MINUS = '\u2212', PRIME = '\u2032';
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const ink = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const col = (t) => `var(--sim-series-${t})`;
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';
const L = 'var(--sim-label)';
// The four steppers: direction, the change, the tone of the coordinate it changes.
const BTNS = [
  { id: 'left', d: [-1, 0], tone: TONE.x, key: 'ArrowLeft' },
  { id: 'right', d: [1, 0], tone: TONE.x, key: 'ArrowRight' },
  { id: 'down', d: [0, -1], tone: TONE.y, key: 'ArrowDown' },
  { id: 'up', d: [0, 1], tone: TONE.y, key: 'ArrowUp' },
];

const STEP_CSS = `
.ps-step { position: absolute; margin: 0; padding: 0; border: 0; border-radius: 14px; background: transparent; cursor: pointer; touch-action: manipulation; }
.ps-step:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.ps-step[aria-disabled="true"] { cursor: default; }
`;

function txt(x, y, parts, size, anchor = 'middle') {
  const body = parts.map(([t, c]) => `<tspan style="fill:${c}">${t}</tspan>`).join('');
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}" style="font-size:${size}px;font-weight:700;${HALO}">${body}</text>`;
}
const pairParts = (name, x, y) => [[`${name}(`, L], [fmtCoord(x), ink(TONE.x)], [', ', L], [fmtCoord(y), ink(TONE.y)], [')', L]];
/** The pair chip on a card centred at (cx, cy). */
function pairChip(cx, cy, name, x, y, size, lit) {
  const w = textWidth(`${name}(${fmtCoord(x)}, ${fmtCoord(y)})`, size) * 0.92 + size * 0.9, h = size * 1.55;
  return `<rect x="${n1(cx - w / 2)}" y="${n1(cy - h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="14" style="fill:var(--sim-bg-surface);stroke:${lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${lit ? 4 : 2.5}"/>`
    + txt(cx, cy + size * 0.35, pairParts(name, x, y), size);
}
/** "x + 3": the coordinate in its tone, then the change. */
const changeParts = (axis, v) => [[axis, ink(axis === 'x' ? TONE.x : TONE.y)], [` ${v < 0 ? MINUS : '+'} ${Math.abs(v)}`, L]];

/** A flat button with a lip, an arrow glyph pointing d. Box centred at (cx, cy), side s. */
function stepBtn(b, cx, cy, s, off) {
  const c = col(b.tone), r = s * 0.22, lip = 5;
  const [dx, dy] = b.d, g = s * 0.24;
  // The triangle points along (dx, -dy) on screen.
  const ux = dx, uy = -dy, tip = { x: cx + ux * g * 1.15, y: cy + uy * g * 1.15 };
  const bx = cx - ux * g * 0.85, by = cy - uy * g * 0.85;
  const tri = `M${n1(tip.x)} ${n1(tip.y)}L${n1(bx - uy * g)} ${n1(by + ux * g)}L${n1(bx + uy * g)} ${n1(by - ux * g)}Z`;
  return `<g aria-hidden="true" style="opacity:${off ? 0.35 : 1}">`
    + `<rect x="${n1(cx - s / 2)}" y="${n1(cy - s / 2 + lip)}" width="${n1(s)}" height="${n1(s)}" rx="${n1(r)}" style="fill:${shade(c, 70)}"/>`
    + `<rect x="${n1(cx - s / 2)}" y="${n1(cy - s / 2)}" width="${n1(s)}" height="${n1(s)}" rx="${n1(r)}" style="fill:${c}"/>`
    + `<path d="${tri}" style="fill:var(--sim-bg-surface);stroke:var(--sim-bg-surface);stroke-width:3;stroke-linejoin:round"/></g>`;
}

export class PlatformSlideScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'The coordinate plane, x from -1 to 8, y from -1 to 7. The point P(1, 2) moves 3 units to the right: x goes from 1 to 4, and it lands at (4, 2). Then it moves 4 units up: y goes from 2 to 6, and it lands at P\'(4, 6). Then four arrow buttons, left, right, up and down, move the point one unit at a time; the arrow keys work too. Left or right changes x by 1; up or down changes y by 1. The pair beside the plane shows where the point is.';

  async setup() {
    this.q = { ...IMG };
    this.last = null;
    this._btns = [];
    await super.setup();
    if (!this.root.hasAttribute('tabindex')) this.root.setAttribute('tabindex', '0');
    this._key = (e) => {
      if (this.view !== 2) return;
      const b = BTNS.find((k) => k.key === e.key);
      if (!b) return;
      e.preventDefault();
      this.press(b.id);
    };
    this.root.addEventListener('keydown', this._key);
    // The steppers are real buttons on the overlay, over the drawn ones.
    this._click = (e) => {
      const b = e.target?.closest?.('[data-act]');
      if (!b) return;
      e.preventDefault();
      this._focusAct = b.dataset.act;
      this.press(b.dataset.act);
    };
    this.root.addEventListener('click', this._click);
  }

  repaint() {
    super.repaint();
    if (!this._focusAct || !this.root) return;
    const b = this.root.querySelector(`[data-act="${this._focusAct}"]`);
    this._focusAct = null;
    b?.focus?.({ preventScroll: true });
  }

  destroy() {
    this.root?.removeEventListener('keydown', this._key);
    this.root?.removeEventListener('click', this._click);
    super.destroy();
  }

  css() { return COORD_CAST_CSS + STEP_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  enter() {
    this.q = { ...IMG };
    this.last = null;
  }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, XR, YR, { tick: { side: 24, phone: 22 }, labelEvery: 1, alignX: 0 });
  }

  canMove(b) {
    const x = this.q.x + b.d[0], y = this.q.y + b.d[1];
    return x >= XR[0] && x <= XR[1] && y >= YR[0] && y <= YR[1];
  }

  /** One press: move the point one unit; returns true when it moved. */
  press(id) {
    const b = BTNS.find((k) => k.id === id);
    if (!b || this.view !== 2 || !this.canMove(b)) return false;
    this.q = { x: this.q.x + b.d[0], y: this.q.y + b.d[1] };
    this.last = b;
    this.repaint();
    return true;
  }

  paint(st) {
    const v = this.view, f = this.frame(st), por = st.portrait, T = f.text;
    const fresh = this.arrivalStep() === v;
    const q = v === 2 ? this.q : v === 1 ? IMG : C;
    const hide = { x: [-1, ...(q.y === 0 ? [q.x] : [])], y: [-1, ...(q.x === 0 ? [q.y] : [])] };
    let svg = plane(f, { hideNumbers: hide });
    const ts = T.label, size = ts + 2;

    if (v === 0) {
      const run = translateSvg(f, P, DX, 0, { points: false, size, narr: { run: 'run' } });
      svg += fresh ? `<g class="cc-in" style="--d:0.3s">${run}</g>` : run;
      svg += pointChip(f, '', C.x, C.y, { narr: 'run', place: 'se', size: ts, ...(fresh ? { cls: 'cc-pop', delay: 0.9 } : {}) }).svg;
      svg += pointChip(f, 'P', P.x, P.y, { narr: 'ptP', place: 'se', r: 10, size: ts }).svg;
    } else if (v === 1) {
      svg += `<g style="opacity:0.55">${translateSvg(f, P, DX, 0, { points: false, size, narr: { run: 'run' } })}</g>`;
      const rise = translateSvg(f, C, 0, DY, { points: false, size, narr: { rise: 'rise' } });
      svg += fresh ? `<g class="cc-in" style="--d:0.3s">${rise}</g>` : rise;
      const c = f.toPx(C.x, C.y);
      svg += `<circle cx="${n1(c.x)}" cy="${n1(c.y)}" r="6" style="fill:var(--sim-label-muted);opacity:0.6"/>`;
      svg += pointChip(f, 'P', P.x, P.y, { narr: 'ptP', place: 'se', r: 10, size: ts }).svg;
      svg += pointChip(f, `P${PRIME}`, IMG.x, IMG.y, { narr: 'img', place: 'e', r: 10, size: ts, ...(fresh ? { cls: 'cc-pop', delay: 1.0 } : {}) }).svg;
    } else {
      const dx = q.x - P.x, dy = q.y - P.y;
      svg += `<g style="opacity:0.45">${translateSvg(f, P, dx, dy, { points: false, runLabel: false, riseLabel: false, width: 4 })}</g>`;
      svg += pointChip(f, 'P', P.x, P.y, { narr: 'ptP', place: 'se', r: 9, size: ts, dim: true }).svg;
      svg += pointChip(f, `P${PRIME}`, q.x, q.y, { coords: false, narr: 'img', place: q.x > 6 ? 'w' : 'e', r: 11, lit: true, size: ts }).svg;
    }

    // The chip, the status line and (b2) the steppers: beside the plane, or under it on a phone.
    const cs = por ? 28 : 34, ss = por ? 26 : 30;
    const name = v === 2 ? `P${PRIME}` : v === 1 ? `P${PRIME}` : '';
    let status;
    if (v === 0) status = changeParts('x', DX);
    else if (v === 1) status = changeParts('y', DY);
    else status = this.last ? changeParts(this.last.d[0] ? 'x' : 'y', this.last.d[0] || this.last.d[1]) : [['1 press, 1 unit', 'var(--sim-label-muted)']];
    let side = '';
    this._btns = [];
    if (por) {
      const y1 = f.bottom + 24;
      const twoRows = v === 2;
      if (twoRows) {
        side += pairChip(st.W / 2 - 80, y1, name, q.x, q.y, cs, true) + txt(st.W / 2 + 90, y1 + ss * 0.36, status, ss);
        const s = 50, yb = y1 + 66, xs = [st.W / 2 - 150, st.W / 2 - 90, st.W / 2 + 90, st.W / 2 + 150];
        BTNS.forEach((b, i) => this._btns.push({ id: b.id, cx: xs[i], cy: yb, s }));
      } else {
        side += pairChip(st.W / 2, y1, name, q.x, q.y, cs, false) + txt(st.W / 2, y1 + 62, status, ss + 4);
      }
    } else {
      const colX = f.plot.x + f.plot.w + f.arrow + 18, cx = (colX + st.W) / 2;
      const y1 = f.plot.y + 34;
      side += pairChip(cx, y1, name, q.x, q.y, cs, v === 2) + txt(cx, y1 + 66, status, ss + 2);
      if (v === 2) {
        const s = 56, gap = 62, cy = f.plot.y + f.plot.h * 0.66;
        const at = { left: [cx - gap, cy], right: [cx + gap, cy], down: [cx, cy + gap], up: [cx, cy - gap] };
        BTNS.forEach((b) => this._btns.push({ id: b.id, cx: at[b.id][0], cy: at[b.id][1], s }));
      }
    }
    const btns = this._btns.map((b) => stepBtn(BTNS.find((k) => k.id === b.id), b.cx, b.cy, b.s, !this.canMove(BTNS.find((k) => k.id === b.id)))).join('');
    if (v === 2) svg += narr('steppers', side + btns, fresh ? { cls: 'cc-in', delay: 0.2 } : {});
    else svg += narr('chip', side, fresh ? { cls: 'cc-pop', delay: v === 0 ? 1.1 : 1.2 } : {});
    const over = this._btns.map((b) => {
      const off = !this.canMove(BTNS.find((k) => k.id === b.id));
      return `<button type="button" class="sv-hit ps-step" data-act="${b.id}" aria-label="move ${b.id}"${off ? ' aria-disabled="true"' : ''} style="left:${n1(b.cx - b.s / 2 - 3)}px;top:${n1(b.cy - b.s / 2 - 3)}px;width:${n1(b.s + 6)}px;height:${n1(b.s + 9)}px"></button>`;
    }).join('');
    return { svg, over };
  }

  testState() {
    const q = this.view === 2 ? this.q : this.view === 1 ? IMG : C;
    return { view: this.view, P: [P.x, P.y], image: [q.x, q.y], move: [q.x - P.x, q.y - P.y], last: this.last?.id ?? null };
  }
}
