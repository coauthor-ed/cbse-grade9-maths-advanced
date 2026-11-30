/**
 * SquareRoomGame (file name kept; on screen "Parallel or perpendicular") - blk-l05-s07, mini-game@1, no beats. GameFrame board.
 * Six rounds on one coordinate plane, 0..8 by 0..8 (0..14 across on a wide board; equal units). Each round draws
 * a line l through two lattice points and a point A, and asks for the line through A that is parallel or
 * perpendicular to l. The learner drags Q (or taps a grid point, or uses the arrow keys); the line AQ, its step
 * triangle (rise, run from the drawn points) and its slope m2 follow live; m1 is computed from l's two points.
 * Round 4 is the horizontal-vertical case (l horizontal; the answer is vertical, slope undefined).
 * Check judges with the direction vectors r = L2 - L1 and d = Q - A (exact integers):
 *   parallel        right when r x d = 0; slips: Q on l (the line meets l), -m only, 1/m only, perpendicular
 *   perpendicular   right when r . d = 0; slips: -m only, 1/m only ("both: flip and change the sign"), parallel
 * Each nudge names the slip in one kind line. The win is all six rounds right (checkObjective null until then).
 * Colours are tokens only. ASCII only.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS } from 'simulations/base/kit/SimSvg.js';
import { lineThroughSvg, planeHit, pointSvg, tickBoxes } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, COORD_CAST_CSS, planeFor, plane, pointChip, stepTri, slopeReadout } from '../shared/CoordCast.js';

const MINUS = '\u2212';
const TIMES = '\u00d7';
const XR = [0, 8], YR = [0, 8];
const XR_WIDE = [0, 14];
const PLANE_W = 680;
/** The drawn paper starts a little below 0 on both axes, so the tick numbers sit on the paper with clearance
 *  (not across the card's edge). Q still clamps to XR / YR (whole units from 0). */
const PAD_X = -0.95, PAD_X_WIDE = -1.4, PAD_Y = -0.9;   // the wide board is height-bound: its extra left paper is free
/** L: line l's two points. A: the given point. want: 'par' | 'perp'. q0: where Q waits when the round opens (no slip kind). */
const ROUNDS = [
  { want: 'par', L: [[0, 1], [4, 3]], A: [1, 5], q0: [3, 3] },
  { want: 'perp', L: [[1, 1], [3, 5]], A: [2, 6], q0: [5, 6] },
  { want: 'perp', L: [[0, 7], [6, 5]], A: [2, 1], q0: [5, 1] },
  { want: 'perp', L: [[1, 2], [7, 2]], A: [4, 6], q0: [6, 7] },
  { want: 'par', L: [[1, 7], [3, 3]], A: [5, 6], q0: [7, 6] },
  { want: 'perp', L: [[0, 1], [4, 4]], A: [2, 7], q0: [4, 7] },
];
const N = ROUNDS.length;
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const num = (v) => (v < 0 ? MINUS + Math.abs(v) : String(v));
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const dirOf = (R) => [R.L[1][0] - R.L[0][0], R.L[1][1] - R.L[0][1]];

/** A slope as HTML: a whole number, or a stacked fraction with the sign in front; run 0: "undefined". */
function slopeHtml(p, q) {
  if (q === 0) return 'undefined';
  if (q < 0) { p = -p; q = -q; }
  const g = gcd(p, q) || 1; p /= g; q /= g;
  if (q === 1) return num(p);
  return `${p < 0 ? MINUS : ''}<span class="sr-fr"><span>${Math.abs(p)}</span><span>${q}</span></span>`;
}
/** A slope as kit maths source (stacked fraction), reduced. */
function slopeSrc(p, q) {
  if (q < 0) { p = -p; q = -q; }
  const g = gcd(p, q) || 1; p /= g; q /= g;
  if (q === 1) return num(p);
  return `${p < 0 ? '- ' : ''}{${Math.abs(p)}/${q}}`;
}
/** A slope in brackets when it is negative (for a product). */
const paren = (p, q) => ((p < 0) !== (q < 0) && p !== 0 ? `(${slopeHtml(p, q)})` : slopeHtml(p, q));
const M1 = '<i>m</i><sub>1</sub>', M2 = '<i>m</i><sub>2</sub>';

const CSS = `
.gm.sr { gap: 0; padding: 10px 18px 10px 12px; }
.sr h2 { font-size: 23px; }
.sr .kicker { font-size: 19px; }
.sr h2 .sr-t { color: var(--sim-accent); white-space: nowrap; }
.sr .sr-fr { display: inline-flex; flex-direction: column; vertical-align: middle; text-align: center; font-size: 0.78em; line-height: 1.05; margin: 0 1px; }
.sr .sr-fr > span:first-child { border-bottom: 2px solid currentColor; padding: 0 2px; }
.sr sub { font-size: 0.75em; }
.sr .sr-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 20px; align-items: start; }
.sr .sr-plane { outline: none; touch-action: none; cursor: crosshair; border-radius: var(--sim-radius-md); }
.sr .sr-plane svg { display: block; }
.sr .sr-plane:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.sr .sr-side { display: flex; flex-direction: column; gap: 12px; min-width: 0; padding-top: 2px; }
.sr .sr-side .gm-head { order: 0; }
.sr .sr-dots { order: 1; }
.sr .sr-read { order: 2; }
.sr .sr-say { order: 3; }
.sr .sr-btns { order: 4; }
.gm-quill .sr .gm-head, .gm-quill .sr .sr-dots { padding-right: 66px; }
.sr .sr-dots { display: flex; align-items: center; gap: 8px; font: 800 18px/1 var(--sim-font); color: var(--sim-label-muted); }
.sr .sr-dot { width: 18px; height: 18px; border-radius: 50%; border: 2.5px solid var(--sim-stroke); background: var(--sim-bg-surface); }
.sr .sr-dot[data-s="now"] { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 30%, var(--sim-bg-surface)); }
.sr .sr-dot[data-s="won"] { border-color: var(--sim-good); background: var(--sim-good); }
.sr .sr-read { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.sr .sr-m1, .sr .sr-m2 { flex: none; }
.sr .sr-say { margin: 0; font-size: 18px; font-weight: 700; line-height: 1.35; color: var(--sim-label); padding: 7px 12px; min-height: 52px;
              border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); border-left: 8px solid var(--sim-stroke); }
.sr .sr-say[data-tone="good"] { border-left-color: var(--sim-good); }
.sr .sr-say[data-tone="bad"] { border-left-color: var(--sim-bad); }
.sr .sr-say[data-tone="calm"] { color: var(--sim-label-muted); }
.sr .sr-btns { display: flex; gap: 12px; }
.sr .sr-go { min-width: 160px; font-size: 18px; font-weight: 800; }
.sr .sr-check { border: 0; background: var(--sim-accent); color: var(--sim-bg-deep);
                box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label)); }
.sr .sr-go[hidden] { display: none; }

/* Phone: a short title, the dots, both slopes and Check in one row, the hint, then the plane.
   The app puts the game's top near y 370 at 390 x 844, so Check sits above the plane, in view on landing. */
.sim-dom-root--portrait .gm.sr { padding: 2px 4px 6px; gap: 0; }
.sim-dom-root--portrait .sr h2 { font-size: 19px; line-height: 1.2; }
.sim-dom-root--portrait .sr .kicker { font-size: 17px; }
.sim-dom-root--portrait .sr .sr-main { display: flex; flex-direction: column; gap: 6px; }
.sim-dom-root--portrait .sr .sr-side { display: contents; }
.sim-dom-root--portrait .sr .gm-head { order: 0; }
.sim-dom-root--portrait .sr .sr-dots { order: 1; font-size: 17px; gap: 6px; }
.sim-dom-root--portrait .sr .sr-dot { width: 15px; height: 15px; }
.sim-dom-root--portrait .sr .sr-plane { order: 5; align-self: center; }
.sim-dom-root--portrait .sr .sr-long { display: none; }
.sim-dom-root--portrait .sr .sr-read { order: 2; gap: 8px; flex-wrap: nowrap; }
.sim-dom-root--portrait .sr .sr-btns { order: 3; }
.sim-dom-root--portrait .sr .sr-btns .sr-go { min-width: 0; width: 140px; padding: 6px 8px; font-size: 17px; }
.sim-dom-root--portrait .sr .sr-say { order: 4; font-size: 16px; padding: 6px 10px; border-left-width: 6px; min-height: 0; }
`;

export class SquareRoomGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Draw the line each round asks for through the given point: parallel or perpendicular to the line shown.' } };
  static ARIA_LABEL = 'Parallel or perpendicular. A coordinate plane, x from 0 to 8 (to 14 on a wide screen) and y from 0 to 8. Each of six rounds draws a line l and a point A and asks for the line through A that is parallel or perpendicular to l. Drag the second point Q, tap a grid point, or use the arrow keys; the line AQ, its rise and run and its slope m2 update as you move, beside the slope m1 of l. Press Check: a wrong line gets a hint that names the slip, such as changing the sign only or flipping only.';

  async setup() {
    await super.setup();
    mountGame(this, { css: SIM_SVG_CSS + COORD_CAST_CSS + CSS, check: false, html: this._skeleton(), onResize: () => this._refit() });
    const gm = this.root.querySelector('.sr');
    const pl = this.root.querySelector('.sr-plane');
    this._onClickFn = (e) => {
      const b = e.target.closest?.('[data-act]');
      if (b) this._act(b.dataset.act);
    };
    this._pd = (e) => { if (this._hitPlane(e)) { this._grab = true; try { pl.setPointerCapture(e.pointerId); } catch (_) { /* synthetic */ } } };
    this._pm = (e) => { if (this._grab) this._hitPlane(e); };
    this._pu = () => { if (this._grab) { this._grab = false; this._paintPlane(); } };
    this._onKeyFn = (e) => {
      const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (d) { e.preventDefault(); this.setQ(this._q[0] + d[0], this._q[1] + d[1]); }
      else if (e.key === 'Enter') { e.preventDefault(); this._act(this._won[this._round] ? 'next' : 'check'); }
    };
    gm?.addEventListener('click', this._onClickFn);
    pl?.addEventListener('pointerdown', this._pd);
    pl?.addEventListener('pointermove', this._pm);
    pl?.addEventListener('pointerup', this._pu);
    pl?.addEventListener('pointercancel', this._pu);
    pl?.addEventListener('keydown', this._onKeyFn);
    this._resetGame();
    this._paintAll();
  }

  _refit() {
    const P = this._portrait();
    if (P === this._wasPortrait) return;
    this._wasPortrait = P;
    const xr = this._xr();
    this._q = [Math.min(this._q[0], xr[1]), this._q[1]];
    this._paintPlane();
    this._paintRead();
  }

  resetChallenge() { super.resetChallenge?.(); this._resetGame(); this._paintAll(); }

  _resetGame() {
    this._round = 0;
    this._won = ROUNDS.map(() => false);
    this._q = ROUNDS[0].q0.slice();
    this._last = null;
    this._grab = false;
    this._done = false;
  }

  _skeleton() {
    const dots = ROUNDS.map(() => '<span class="sr-dot"></span>').join('');
    return '<div class="gm sr">'
      + '<div class="sr-main">'
      + '<div class="sr-plane sv-stage" tabindex="0" role="application" aria-label="Plane: drag Q, tap a grid point, or use the arrow keys"></div>'
      + '<div class="sr-side">'
      + '<div class="gm-head"><p class="kicker">Challenge</p><h2 class="sr-title" aria-live="polite"></h2></div>'
      + `<div class="sr-dots" aria-hidden="true">${dots}<span class="sr-n"></span></div>`
      + '<div class="sr-read"><div class="sr-m1 sv-stage"></div><div class="sr-m2 sv-stage" aria-live="polite"></div></div>'
      + '<div class="sr-btns"><button type="button" class="tap btn sr-go sr-check" data-act="check">Check</button>'
      + '<button type="button" class="tap btn sr-go sr-next" data-act="next" hidden>Next round</button></div>'
      + '<p class="sr-say" aria-live="polite"></p>'
      + '</div></div></div>';
  }

  /* ---- input ------------------------------------------------------------ */

  _portrait() { return !!this.root?.classList.contains('sim-dom-root--portrait'); }
  _xr() { return this._portrait() ? XR : XR_WIDE; }

  _frame() {
    return this._portrait()
      ? planeFor({ W: 356, portrait: true }, [PAD_X, XR[1]], [PAD_Y, YR[1]], { labelEvery: 2, tick: { side: 24, phone: 22 } })
      : planeFor({ W: PLANE_W, portrait: false }, [PAD_X_WIDE, XR_WIDE[1]], [PAD_Y, YR[1]], { h: 383, alignX: 0, labelEvery: 2, tick: { side: 24, phone: 22 } });
  }

  _hitPlane(e) {
    const svg = this.root.querySelector('.sr-plane svg');
    const f = this._f;
    if (!svg || !f || this._won[this._round]) return false;
    const m = svg.getScreenCTM?.();
    if (!m) return false;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const h = planeHit(f, { x: pt.x, y: pt.y }, { snap: 1 });
    if (!h) return false;
    this.setQ(h.x, h.y);
    return true;
  }

  /** Move Q to (x, y), clamped into the plane; never onto A. For the pointer, the keys and tests alike. */
  setQ(x, y) {
    if (this._won[this._round]) return this.testState();
    const xr = this._xr();
    const nx = Math.max(xr[0], Math.min(xr[1], Math.round(x))), ny = Math.max(YR[0], Math.min(YR[1], Math.round(y)));
    const A = ROUNDS[this._round].A;
    if ((nx !== A[0] || ny !== A[1]) && (nx !== this._q[0] || ny !== this._q[1])) {
      this._q = [nx, ny];
      this._last = null;
      this._paintPlane();
      this._paintRead();
      this._paintSay();
    }
    return this.testState();
  }

  _act(a) {
    if (a === 'check') this.check();
    else if (a === 'next') this._next();
  }

  /** Judge the line AQ against l and the round's demand, from the integer direction vectors. */
  _judge() {
    const R = ROUNDS[this._round], [rx, ry] = dirOf(R), A = R.A, Q = this._q;
    const dx = Q[0] - A[0], dy = Q[1] - A[1];
    const cross = rx * dy - ry * dx, dot = rx * dx + ry * dy;
    const k = { rise: dy, run: dx };
    const onL = (Q[0] - R.L[0][0]) * ry - (Q[1] - R.L[0][1]) * rx === 0;
    const flat = ry === 0 || rx === 0;
    if (R.want === 'par') {
      if (cross === 0) return { kind: 'right', ...k };
      if (onL) return { kind: 'onl', ...k };
      if (dot === 0) return { kind: 'perp', ...k };
      if (!flat && dy * rx === -ry * dx) return { kind: 'sign', ...k };
      if (!flat && dy * ry === rx * dx) return { kind: 'flip', ...k };
      return { kind: 'other', ...k };
    }
    if (dot === 0) return { kind: 'right', ...k };
    if (cross === 0) return { kind: 'par', ...k };
    if (!flat && dy * rx === -ry * dx) return { kind: 'sign', ...k };
    if (!flat && dy * ry === rx * dx) return { kind: 'flip', ...k };
    return { kind: 'other', ...k };
  }

  check() {
    if (this._won[this._round]) return this.testState();
    const j = this._judge();
    this._last = j;
    if (j.kind === 'right') {
      this._won[this._round] = true;
      if (this._won.every(Boolean)) this._done = true;
      this.quill?.perform?.('hop');
    }
    this._paintAll();
    if (this._done) finishGame(this);
    return this.testState();
  }

  _next() {
    if (!this._won[this._round] || this._round >= N - 1) return;
    this._round++;
    this._q = ROUNDS[this._round].q0.slice();
    this._last = null;
    this._paintAll();
    this.root.querySelector('.sr-plane')?.focus?.({ preventScroll: true });
  }

  checkObjective() { return this._won.every(Boolean) ? { ok: true } : null; }

  testState() {
    const R = ROUNDS[this._round], [rx, ry] = dirOf(R), A = R.A, Q = this._q;
    const rise = Q[1] - A[1], run = Q[0] - A[0];
    return { round: this._round + 1, want: R.want, m1: rx === 0 ? 'undefined' : ry / rx, A: A.slice(), Q: Q.slice(), rise, run,
      m2: run === 0 ? 'undefined' : rise / run, last: this._last?.kind ?? null, won: this._won.slice(), done: this._done };
  }

  /* ---- paint ------------------------------------------------------------ */

  _q$(sel) { return this.root?.querySelector(sel); }

  _paintAll() {
    if (!this._q$('.sr')) return;
    const R = ROUNDS[this._round];
    const word = R.want === 'par' ? 'parallel' : 'perpendicular';
    this._q$('.sr-title').innerHTML = this._done
      ? 'All six lines are right'
      : `Round ${this._round + 1}: <span class="sr-long">through A, </span><span class="sr-t">${word}</span> to l`;
    this.root.querySelectorAll('.sr-dot').forEach((el, i) => {
      el.dataset.s = this._won[i] ? 'won' : i === this._round ? 'now' : '';
    });
    this._q$('.sr-n').textContent = `${this._won.filter(Boolean).length} of ${N}`;
    const won = this._won[this._round];
    this._q$('.sr-check').hidden = won;
    this._q$('.sr-next').hidden = !won || this._round >= N - 1;
    this._paintPlane();
    this._paintRead();
    this._paintSay();
  }

  /** A right-angle mark where l and AQ meet (px), when that point is on the grid. */
  _rightMark(f, R, Q) {
    const [rx, ry] = dirOf(R), L0 = R.L[0], A = R.A;
    const dx = Q[0] - A[0], dy = Q[1] - A[1];
    const den = rx * dy - ry * dx;
    if (den === 0) return '';
    const t = ((A[0] - L0[0]) * dy - (A[1] - L0[1]) * dx) / den;
    const X = [L0[0] + t * rx, L0[1] + t * ry];
    if (X[0] < f.x0 || X[0] > f.x1 || X[1] < f.y0 || X[1] > f.y1) return '';
    const P = f.toPx(X[0], X[1]);
    // Unit vectors in px (y down), pointing from the meeting point towards A (on AQ) and towards the inside of l.
    const u = (vx, vy) => { const h = Math.hypot(vx, vy) || 1; return [vx / h, vy / h]; };
    const toA = Math.hypot(A[0] - X[0], A[1] - X[1]) > 1e-9 ? [A[0] - X[0], A[1] - X[1]] : [Q[0] - X[0], Q[1] - X[1]];
    const u1 = u(toA[0], -toA[1]);
    const u2 = u(rx, -ry);
    const s = 16;
    const a = [P.x + s * u1[0], P.y + s * u1[1]], b = [a[0] + s * u2[0], a[1] + s * u2[1]], c = [P.x + s * u2[0], P.y + s * u2[1]];
    return `<path d="M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}L${n1(c[0])} ${n1(c[1])}" style="fill:none;stroke:var(--sim-label);stroke-width:3;stroke-linejoin:round"/>`;
  }

  _paintPlane() {
    const box = this._q$('.sr-plane');
    if (!box) return;
    const f = this._frame();
    this._f = f;
    const T = f.text;
    const R = ROUNDS[this._round], A = R.A, Q = this._q, won = this._won[this._round];
    // The x numbers sit on the paper (y from PAD_Y), so the svg ends at the card (plot + 10 px) plus 4.
    const W = f.rect.w, H = Math.round(f.plot.y + f.plot.h + 14);
    // The plane goes in last ('<!--plane-->'): a tick number under a point tag is hidden (kit hideNumbers).
    let svg = '<!--plane--><!--l-->';
    // Lines stop at the 0..8 grid (fc), not in the paper margin below 0 where the tick numbers sit.
    const fc = { ...f, x0: 0, y0: 0 };
    // Line l: thick, series 1, through its two drawn points; its "l" tag is placed last, clear of the other tags.
    const lPts = pointSvg(f, R.L[0][0], R.L[0][1], { tone: TONE.line1, r: 6 }) + pointSvg(f, R.L[1][0], R.L[1][1], { tone: TONE.line1, r: 6 });
    // The learner's line AQ: series 2 (good when right), its step triangle (signed rise and run).
    svg += lineThroughSvg(fc, A, Q, { tone: won ? 'good' : TONE.line2, width: 5 });
    const tri = stepTri(f, A, Q, { labels: 'signed', size: T.label });
    svg += tri.svg;
    if (won && R.want === 'perp') svg += this._rightMark(f, R, Q);
    const avoid = [{ P: A, Q }, { P: R.L[0], Q: R.L[1] }, ...tri.boxes];
    // A tag: the kit's own place first, then the first direction whose box stays on the paper card (plot + 10 px)
    // and meets no other label box, tick number or line; when none is clear, the direction that overlaps least.
    const card = { x: f.plot.x - 10, y: f.plot.y - 10, w: f.plot.w + 20, h: f.plot.h + 20 };
    const xMax = fc.x1, yMax = fc.y1;
    const lineDots = [];
    for (const [p, q] of [[A, Q], R.L]) {
      const dx = q[0] - p[0], dy = q[1] - p[1];
      if (dx === 0 && dy === 0) continue;
      for (let t = -20; t <= 20; t += 0.125) {
        const x = p[0] + (dx === 0 ? 0 : t), y = dx === 0 ? t * Math.sign(dy) + p[1] : p[1] + (dy / dx) * t;
        if (dx === 0 && (y < 0 || y > yMax)) continue;
        if (x < 0 || x > xMax || y < 0 || y > yMax) continue;
        const c = f.toPx(x, y);
        lineDots.push({ x: c.x - 3, y: c.y - 3, w: 6, h: 6 });
      }
    }
    const boxes = [...tri.boxes], ticks = tickBoxes(f, { arrows: 'positive' });
    const meet = (a, o, g) => Math.max(0, Math.min(a.x + a.w, o.x + o.w) - Math.max(a.x, o.x) + g) * Math.max(0, Math.min(a.y + a.h, o.y + o.h) - Math.max(a.y, o.y) + g);
    // ap: the tagged point (px); the lines through it are bound to pass near its tag, so dots within 18 px do not count.
    const cost = (bx, ap) => {
      if (!bx) return 0;
      const out = Math.max(0, card.x - bx.x) + Math.max(0, bx.x + bx.w - card.x - card.w) + Math.max(0, card.y - bx.y) + Math.max(0, bx.y + bx.h - card.y - card.h);
      return out * 1000 + boxes.reduce((n, o) => n + meet(bx, o, 5), 0) + ticks.reduce((n, o) => n + 0.2 * meet(bx, o, 3), 0)
        + lineDots.reduce((n, o) => n + (Math.hypot(o.x + 3 - ap.x, o.y + 3 - ap.y) < 18 ? 0 : meet(bx, o, 1)), 0);
    };
    const chip = (name, at, o) => {
      let best = null, bestCost = Infinity;
      for (const place of [undefined, 'nw', 'ne', 'sw', 'se', 'n', 's', 'w', 'e']) {
        const ch = pointChip(f, name, at[0], at[1], { ...o, avoid: [...avoid, ...boxes], place });
        const c = cost(ch.box, f.toPx(at[0], at[1]));
        if (c === 0) { best = ch; break; }
        if (c < bestCost) { best = ch; bestCost = c; }
      }
      if (best.box) boxes.push(best.box);
      return best;
    };
    const pa = chip('A', A, { coords: true, size: T.label });
    // Q carries its coordinates too (a proper tag, not a bare letter beside the rise number).
    const pq = chip('Q', Q, { coords: true, drag: !won, lit: this._grab, size: T.label });
    const lAvoid = [...avoid, pa.box, pq.box].filter(Boolean);
    svg = svg.replace('<!--l-->', lineThroughSvg(fc, R.L[0], R.L[1], { tone: TONE.line1, width: 6, label: 'l', avoid: lAvoid }) + lPts);
    svg += pa.svg + pq.svg;
    const tags = [pa.box, pq.box].filter(Boolean);
    const under = (v, ax, b) => tags.some((t) => meet(b, t, 3) > 0);
    svg = svg.replace('<!--plane-->', plane(f, { arrows: 'positive', hideNumbers: under }));
    box.innerHTML = `<svg viewBox="0 0 ${n1(W)} ${H}" width="${n1(W)}" height="${H}" aria-hidden="true">${svg}</svg>`;
  }

  _paintRead() {
    const R = ROUNDS[this._round], [rx, ry] = dirOf(R), A = R.A, Q = this._q;
    const rise = Q[1] - A[1], run = Q[0] - A[0];
    const PT = this._portrait();
    const size = PT ? 22 : 30;
    const put = (sel, r) => {
      const w = Math.ceil(r.box.x + r.box.w + 4), h = Math.ceil(r.box.y + r.box.h + 4);
      const el = this._q$(sel);
      el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${r.svg}</svg>`;
      el.style.width = `${w}px`;
    };
    const m1src = rx === 0 ? 'm_1 undefined' : `m_1 = ${slopeSrc(ry, rx)}`;
    put('.sr-m1', slopeReadout(8, size * 1.45, 0, 1, { size, src: m1src, tone: TONE.line1 }));
    put('.sr-m2', slopeReadout(8, size * 1.45, rise, run, { size, lead: 'm_2 =', tone: TONE.line2, lit: this._won[this._round] }));
  }

  _paintSay() {
    const el = this._q$('.sr-say');
    if (!el) return;
    const R = ROUNDS[this._round], [rx, ry] = dirOf(R), j = this._last;
    const m1 = slopeHtml(ry, rx);
    const want = R.want === 'par' ? slopeHtml(ry, rx) : slopeHtml(-rx, ry);
    let tone = 'calm', say;
    if (this._done) { tone = 'good'; say = 'All six lines are right. Parallel: equal slopes. Perpendicular: the product of the slopes is ' + MINUS + '1.'; }
    else if (this._won[this._round]) {
      tone = 'good';
      if (R.want === 'par') say = `Right: ${M2} = ${M1} = ${m1}, so the lines are parallel.`;
      else if (ry === 0) say = 'Right: a vertical line meets a horizontal line at a right angle.';
      else say = `Right: ${paren(ry, rx)} ${TIMES} ${paren(-rx, ry)} = ${MINUS}1, so the lines are perpendicular.`;
    } else if (!j) say = 'Drag Q, or tap a point on the grid. Then press Check.';
    else {
      tone = 'bad';
      const m2 = slopeHtml(j.rise, j.run);
      if (j.kind === 'onl') say = `Q is on line l, so your line meets l at Q. A parallel line never meets l: from A, use the same rise and run as l.`;
      else if (j.kind === 'perp') say = `Your line is perpendicular to l. Parallel lines have equal slopes: ${M2} = ${M1} = ${m1}.`;
      else if (j.kind === 'par') say = `Your line is parallel to l (equal slopes). A perpendicular line meets l at a right angle: ${M1} ${M2} = ${MINUS}1.`;
      else if (j.kind === 'sign' && R.want === 'par') say = `Your line has ${M2} = ${m2}: the right steepness, but the wrong sign. Parallel lines have equal slopes: ${M2} = ${m1}.`;
      else if (j.kind === 'flip' && R.want === 'par') say = `Your line has ${M2} = ${m2}: that is ${M1} flipped. Parallel lines have equal slopes: ${M2} = ${m1}.`;
      else if (j.kind === 'sign') say = `Your line has ${M2} = ${m2}: you changed the sign only. Do both: flip ${M1} and change the sign.`;
      else if (j.kind === 'flip') say = `Your line has ${M2} = ${m2}: you flipped ${M1} only. Do both: flip it and change the sign.`;
      else if (R.want === 'perp' && ry === 0) say = `Line l is horizontal (${M1} = 0). A line perpendicular to it is vertical: run 0, slope undefined.`;
      else if (R.want === 'par') say = `Your line has ${M2} = ${m2}. A line parallel to l has ${M2} = ${M1} = ${m1}.`;
      else say = `Your line has ${M2} = ${m2}. A line perpendicular to l has ${M2} = ${want}, so that ${M1} ${M2} = ${MINUS}1.`;
    }
    el.dataset.tone = tone;
    el.innerHTML = say;
  }
}
