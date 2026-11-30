/**
 * PivotFamilyScene - blk-l07-s09 "Many lines through one point: worked" (3 beats; the block sits in the L06 lesson).
 * SvgScene + kit SimPlaneSvg + shared/CoordCast. Standalone. Plane -3..5 by -7..2 (equal units).
 * The family Ax + By + C = 0 with A + C = 3B: (A, B, C) = (1, 1, 2), (2, 1, 1), (1, 2, 5), (-1, 1, 4), (3, 1, 0),
 * (1, 0, -1) (the last is the vertical line x = 1). Each is checked against the rule in FAMILY below (testState).
 * The working lives in the slide text; the board shows the lines and ONE chip.
 *   b0 Every member drawn (family), one lit (2x + y + 1 = 0 first, never the b2 line); a real button "next line" (and the arrow keys) lights the next one;
 *      the chip shows the lit member's equation and its rule check "A + C = 3B: 1 + 2 = 3(1)" (computed).
 *   b1 (1, -3) ringed (fixed); the chip ticks "x = 1, y = -3".
 *   b2 x + y + 2 = 0 lit, the rest dim; (1, -3) on it with a tick (check); the chip "1 - 3 + 2 = 0" with a tick.
 * Kit O hidden; our own O sits up-right of the origin (the only corner no member crosses: 3x + y = 0 passes
 * through O, 2x + y + 1 = 0 cuts the lower-left and upper-left corners).
 * Landscape: the plane on the left, the chip on the right. Portrait: the plane on top, the chip under it.
 * data-narr: family fixed check work. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { mathSvg, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const FAMILY = [[1, 1, 2], [2, 1, 1], [1, 2, 5], [-1, 1, 4], [3, 1, 0], [1, 0, -1]];
const FIX = [1, -3];                      // A(1) + B(-3) + C = A - 3B + C = 0 for every member
const CHECK = 0;                          // x + y + 2 = 0
const START = 1;                          // b0 opens on 2x + y + 1 = 0 (not the b2 line)
const XR = [-3, 5], YR = [-7, 2];
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const col = (t) => (typeof t === 'number' ? `var(--sim-series-${t})` : `var(--sim-${t})`);

const TICK = (x, y, r) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" style="fill:var(--sim-good)"/>`
  + `<path d="M${n1(x - r * 0.45)} ${n1(y + r * 0.02)}L${n1(x - r * 0.1)} ${n1(y + r * 0.38)}L${n1(x + r * 0.5)} ${n1(y - r * 0.36)}" style="fill:none;stroke:var(--sim-bg-surface);stroke-width:${n1(r * 0.28)};stroke-linecap:round;stroke-linejoin:round"/>`;

/** "x + y + 2 = 0" from (A, B, C): unit coefficients dropped, zero terms left out, real minus via mathSvg. */
function eqSrc([a, b, c]) {
  const term = (k, v, first) => {
    if (!k) return '';
    const s = k < 0 ? '-' : (first ? '' : '+'), m = Math.abs(k), body = v ? (m === 1 ? v : `${m}${v}`) : String(m);
    return first ? `${s}${body}` : ` ${s} ${body}`;
  };
  let out = term(a, 'x', true);
  out += term(b, 'y', !out);
  out += term(c, '', !out);
  return `${out} = 0`;
}

/** The part of Ax + By + C = 0 inside the frame, as two data points. */
function clipABC(f, [a, b, c]) {
  if (!b) { const x = -c / a; return [[x, f.y0], [x, f.y1]]; }
  const m = -a / b, k = -c / b, pts = [];
  const push = (x, y) => { if (x >= f.x0 - 1e-9 && x <= f.x1 + 1e-9 && y >= f.y0 - 1e-9 && y <= f.y1 + 1e-9) pts.push([x, y]); };
  push(f.x0, m * f.x0 + k); push(f.x1, m * f.x1 + k);
  if (m) { push((f.y0 - k) / m, f.y0); push((f.y1 - k) / m, f.y1); }
  pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  return [pts[0], pts[pts.length - 1]];
}

/** One chip: maths parts side by side on one card centred at (cx, cy); part i > 0 writes in at delays[i] when fresh. */
function tickChip(cx, cy, parts, o) {
  const size = o.size, gap = size * 0.5;
  const ms = parts.map((s) => mathSvg(0, 0, s, { size }));
  const tw = o.tick ? size * 1.1 : 0;
  const W = tw + ms.reduce((s, m) => s + m.w, 0) + gap * (parts.length - 1);
  const top = Math.min(...ms.map((m) => m.top)), bot = Math.max(...ms.map((m) => m.bottom));
  const base = cy - (top + bot) / 2, pad = size * 0.4;
  const b = { x: cx - W / 2 - pad, y: base + top - pad * 0.7, w: W + 2 * pad, h: bot - top + pad * 1.4 };
  let svg = `<rect x="${n1(b.x)}" y="${n1(b.y)}" width="${n1(b.w)}" height="${n1(b.h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${o.lit ? 4 : 2.5}"/>`;
  let x = cx - W / 2;
  if (o.tick) { svg += TICK(x + size * 0.42, cy, size * 0.42); x += tw; }
  parts.forEach((s, i) => {
    const m = mathSvg(x, base, s, { size, col: o.tick ? 'var(--sim-good)' : (o.cols?.[i] ?? 'var(--sim-label)') });
    svg += i > 0 && o.fresh ? `<g class="cc-in" style="--d:${o.delays[i]}s">${m.svg}</g>` : m.svg;
    x += m.w + gap;
  });
  return { svg, box: b };
}

export class PivotFamilyScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper with six lines Ax + By + C = 0 whose numbers obey A + C = 3B: x + y + 2 = 0, 2x + y + 1 = 0, x + 2y + 5 = 0, -x + y + 4 = 0, 3x + y = 0 and x - 1 = 0. The button "next line" lights each one in turn and checks the rule. All six pass through one point, (1, -3), because A(1) + B(-3) + C = A - 3B + C = 0. Check with x + y + 2 = 0: 1 - 3 + 2 = 0.';

  async setup() {
    this.k = START;
    await super.setup();
    if (!this.root.hasAttribute('tabindex')) this.root.setAttribute('tabindex', '0');
    this._key = (e) => {
      if (this.view !== 0) return;
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      this.next(d);
    };
    this.root.addEventListener('keydown', this._key);
    // "next line" is a real button on the overlay, over the drawn one.
    this._click = (e) => {
      const b = e.target?.closest?.('[data-act="next"]');
      if (!b) return;
      e.preventDefault();
      this._refocus = true;
      this.next(1);
    };
    this.root.addEventListener('click', this._click);
  }

  next(d) {
    this.k = (this.k + d + FAMILY.length) % FAMILY.length;
    this.repaint();
  }

  repaint() {
    super.repaint();
    if (!this._refocus || !this.root) return;
    this._refocus = false;
    this.root.querySelector('[data-act="next"]')?.focus?.({ preventScroll: true });
  }

  destroy() {
    this.root?.removeEventListener('keydown', this._key);
    this.root?.removeEventListener('click', this._click);
    super.destroy();
  }

  css() {
    return COORD_CAST_CSS + `
.pf-hit { position: absolute; margin: 0; padding: 0; border: 0; border-radius: 16px; background: transparent; cursor: pointer; touch-action: manipulation; }
.pf-hit:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
`;
  }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  enter() { this.k = (this.stepIndex ?? 0) === 0 ? START : CHECK; }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, XR, YR, { alignX: st.portrait ? 0.5 : 0, labelEvery: 2, tick: { side: 24, phone: 22 }, ph: 368 });
  }

  paint(st) {
    const PT = st.portrait, v = this.view, f = this.frame(st);
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const lit = v === 2 ? CHECK : (v === 0 ? this.k : -1);
    // Tick numbers the lines cross near (1, -3) and the vertical x = 1 stay clean.
    // Any tick number a drawn line passes over is cleared (the lines are the picture).
    const segs = FAMILY.map((L) => clipABC(f, L).map((q) => f.toPx(...q)));
    const crossed = (val, axis, b) => {
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = Math.max(b.w, b.h) / 2 + 3;
      return segs.some(([a, c]) => {
        const dx = c.x - a.x, dy = c.y - a.y, t = Math.max(0, Math.min(1, ((cx - a.x) * dx + (cy - a.y) * dy) / (dx * dx + dy * dy)));
        return Math.hypot(a.x + t * dx - cx, a.y + t * dy - cy) < r;
      });
    };
    let svg = plane(f, { hideNumbers: crossed, originLabel: null });
    // Our own O, up-right of the origin: no member enters the quadrant x > 0, y > 0 left of x = 1.
    { const o = f.toPx(0, 0), os = f.text.tick;
      svg += `<text x="${n1(o.x + 6)}" y="${n1(o.y - 7)}" text-anchor="start" style="fill:var(--sim-label);font-size:${os}px;stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round">O</text>`; }

    // The family: every member; the lit one thick in the second line tone, the rest thin in the first.
    let fam = '';
    FAMILY.forEach((L, i) => {
      if (i === lit) return;
      const [P, Q] = clipABC(f, L), a = f.toPx(...P), b = f.toPx(...Q);
      const anim = fresh && v === 0;
      fam += `<path${anim ? ' class="cc-draw" pathLength="1"' : ''} d="M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}" style="fill:none;stroke:${col(TONE.line1)};stroke-width:3.5;stroke-linecap:round${anim ? `;--d:${n1(0.1 + 0.12 * i)}s;--dur:0.5s` : ''}"/>`;
    });
    svg += narr('family', fam, { dim: v === 2 });
    if (lit >= 0) {
      const [P, Q] = clipABC(f, FAMILY[lit]), a = f.toPx(...P), b = f.toPx(...Q);
      svg += narr(v === 2 ? 'checkLine' : 'litLine', `<path d="M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}" style="fill:none;stroke:${col(TONE.line2)};stroke-width:6;stroke-linecap:round"/>`);
    }

    // The fixed point: plain in b0, ringed and tagged in b1, ticked in b2.
    const p = f.toPx(...FIX), ls = PT ? 22 : 26;
    if (v === 0) svg += `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="6" style="fill:var(--sim-accent)"/>`;
    else {
      const pc = pointChip(f, '', ...FIX, { size: ls, lit: true, place: 'e', avoid: FAMILY.map(([a, b, c]) => (b ? { a: -a / b, b: -c / b } : null)).filter(Boolean) });
      const ring = `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="18" style="fill:none;stroke:${v === 2 ? 'var(--sim-good)' : 'var(--sim-accent)'};stroke-width:4"/>`;
      svg += narr('fixed', ring + pc.svg, v === 1 ? pop(0.1) : {});
      if (v === 2) svg += narr('check', TICK(p.x - 22, p.y + 26, 13), pop(0.5));
    }

    // The chip and the button: right of the plane (landscape) or under it (portrait).
    const colX = f.plot.x + f.plot.w + f.arrow + 30;
    const cx = PT ? st.W / 2 : (colX + st.W - 8) / 2;
    const cy = PT ? f.bottom + 30 : f.plot.y + f.plot.h * 0.2;
    const cs = PT ? 26 : 30;
    let over = '';
    if (v === 0) {
      const L = FAMILY[this.k], [a, b, c] = L;
      const eq = tickChip(cx, cy, [eqSrc(L)], { size: cs, lit: true, cols: [`var(--sim-series-${TONE.line2}-ink, var(--sim-series-${TONE.line2}))`] });
      // Landscape: head, rule, button stacked under the chip. Portrait: the rule left and the button right, one row.
      const ry = PT ? cy + 78 : cy + 112, rx = PT ? st.W * 0.28 : cx;
      const rule = mathSvg(rx, ry, `${fmtCoord(a)} + ${fmtCoord(c)} = 3(${fmtCoord(b)})`, { size: PT ? 24 : 28, anchor: 'middle' });
      const head = mathSvg(cx, cy + 62, 'A + C = 3B', { size: 22, anchor: 'middle', col: 'var(--sim-label-muted)' });
      svg += narr('work', eq.svg + (PT ? '' : head.svg) + rule.svg);
      // The drawn button "next line", under the rule.
      const bw = PT ? 150 : 170, bh = 44, bx = PT ? st.W * 0.74 - bw / 2 : cx - bw / 2, by = PT ? ry - 30 : ry + 30;
      svg += `<rect x="${n1(bx)}" y="${n1(by)}" width="${bw}" height="${bh}" rx="14" style="fill:var(--sim-accent)"/>`
        + `<rect x="${n1(bx)}" y="${n1(by + bh - 5)}" width="${bw}" height="5" rx="2.5" style="fill:color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label))"/>`
        + `<text x="${n1(bx + bw / 2)}" y="${n1(by + bh / 2 + 8)}" text-anchor="middle" style="fill:var(--sim-bg-deep);font-size:22px;font-weight:800">next line</text>`;
      over = `<button type="button" class="sv-hit pf-hit" data-act="next" aria-label="next line of the family" style="left:${n1(bx - 3)}px;top:${n1(by - 3)}px;width:${bw + 6}px;height:${bh + 6}px"></button>`;
    } else if (v === 1) {
      const chip = tickChip(cx, cy, [`x = ${FIX[0]},`, `y = ${fmtCoord(FIX[1])}`], { size: cs + 4, lit: true, fresh, delays: [0, 0.6] });
      svg += narr('work', chip.svg, pop(0.3));
    } else {
      const [a, b, c] = FAMILY[CHECK], val = a * FIX[0] + b * FIX[1] + c;
      const src = `${fmtCoord(a * FIX[0])} - ${fmtCoord(Math.abs(b * FIX[1]))} + ${fmtCoord(c)} = ${fmtCoord(val)}`;
      const chip = tickChip(cx, cy, [src], { size: cs + 2, tick: true, lit: true });
      const eq = mathSvg(cx, cy + (PT ? 52 : 64), eqSrc(FAMILY[CHECK]), { size: PT ? 24 : 28, anchor: 'middle', col: `var(--sim-series-${TONE.line2}-ink, var(--sim-series-${TONE.line2}))` });
      svg += narr('work', chip.svg + eq.svg, pop(0.3));
    }
    return { svg, over };
  }

  testState() {
    return {
      view: this.view, lit: this.k, fixed: FIX,
      family: FAMILY.map(([a, b, c]) => ({ eq: eqSrc([a, b, c]), rule: a + c === 3 * b, throughFixed: a * FIX[0] + b * FIX[1] + c === 0 })),
    };
  }
}
