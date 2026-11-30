/**
 * RampBuilderGame (file name kept; on screen "Slope builder") - blk-l04-s08, mini-game@1, no beats. GameFrame board.
 * Six rounds on one coordinate plane, 0..8 by 0..7 (equal units). Each round fixes a start point P and names a slope:
 *   m = 2, m = -1/2, m = 0, m = 3/4, m undefined, m = -3.
 * The learner drags Q (or taps a grid point, or uses the arrow keys); the line through P and Q, its step triangle
 * (run, rise: signed, from the drawn points) and the m readout follow live. Check judges the round:
 *   right   rise * den = num * run (numeric), rise = 0 (m = 0), run = 0 (undefined)
 *   a slip  run over rise (m = 1/target), the sign (m = -target), horizontal and vertical swapped (0 vs undefined),
 *           otherwise "count the rise, then the run"; each nudge names it in one kind line.
 * The win is all six rounds right (checkObjective returns null until then). No runner, no climbing rule.
 * Colours are tokens only. ASCII only.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS } from 'simulations/base/kit/SimSvg.js';
import { lineThroughSvg, planeHit } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, COORD_CAST_CSS, planeFor, plane, pointChip, stepTri, slopeReadout } from '../shared/CoordCast.js';

const MINUS = '\u2212';
const XR = [0, 8], YR = [0, 7];
const XR_WIDE = [0, 14];       // the wide board: the same unit as the height allows, more paper to the right
const PLANE_W = 680;
/** m: [num, den] (den > 0) or null for undefined. P: the start point. q0: where Q waits when the round opens. */
const ROUNDS = [
  { m: [2, 1], P: [1, 1], q0: [3, 2] },
  { m: [-1, 2], P: [1, 5], q0: [3, 6] },
  { m: [0, 1], P: [2, 3], q0: [4, 5] },
  { m: [3, 4], P: [1, 1], q0: [4, 2] },
  { m: null, P: [4, 1], q0: [6, 1] },
  { m: [-3, 1], P: [2, 6], q0: [4, 4] },
];
const N = ROUNDS.length;
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const num = (v) => (v < 0 ? MINUS + Math.abs(v) : String(v));
const n1 = (v) => (Math.round(v * 10) / 10).toString();

/** A slope as HTML: a whole number, or a stacked fraction with the sign in front. */
function slopeHtml(p, q) {
  if (q < 0) { p = -p; q = -q; }
  const g = gcd(p, q) || 1; p /= g; q /= g;
  if (q === 1) return num(p);
  return `${p < 0 ? MINUS : ''}<span class="rb-fr"><span>${Math.abs(p)}</span><span>${q}</span></span>`;
}
const targetHtml = (R) => (R.m ? `<i>m</i> = ${slopeHtml(R.m[0], R.m[1])}` : 'undefined');

const CSS = `
.gm.rb { gap: 0; padding: 10px 18px 10px 12px; }
.rb h2 { font-size: 23px; }
.rb h2 .rb-t { color: var(--sim-accent); white-space: nowrap; }
.rb .rb-fr { display: inline-flex; flex-direction: column; vertical-align: middle; text-align: center; font-size: 0.78em; line-height: 1.05; margin: 0 1px; }
.rb .rb-fr > span:first-child { border-bottom: 2px solid currentColor; padding: 0 2px; }
.rb .rb-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 20px; align-items: start; }
.rb .rb-plane { outline: none; touch-action: none; cursor: crosshair; border-radius: var(--sim-radius-md); }
.rb .rb-plane svg { display: block; }
.rb .rb-plane:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.rb .rb-side { display: flex; flex-direction: column; gap: 12px; min-width: 0; padding-top: 2px; }
.rb .rb-side .gm-head { order: 0; }
.rb .rb-dots { order: 1; }
.rb .rb-act { display: contents; }
.rb .rb-read { order: 2; }
.rb .rb-say { order: 3; }
.rb .rb-btns { order: 4; }
.gm-quill .rb .gm-head, .gm-quill .rb .rb-dots { padding-right: 66px; }
.rb .rb-dots { display: flex; align-items: center; gap: 8px; font: 800 18px/1 var(--sim-font); color: var(--sim-label-muted); }
.rb .rb-dot { width: 18px; height: 18px; border-radius: 50%; border: 2.5px solid var(--sim-stroke); background: var(--sim-bg-surface); }
.rb .rb-dot[data-s="now"] { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 30%, var(--sim-bg-surface)); }
.rb .rb-dot[data-s="won"] { border-color: var(--sim-good); background: var(--sim-good); }
.rb .rb-read { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.rb .rb-m { flex: none; }
.rb .rb-legs { display: flex; flex-direction: column; gap: 4px; font: 800 20px/1.2 var(--sim-font-display, var(--sim-font)); }
.rb .rb-legs .r { color: var(--sim-series-3-ink, var(--sim-series-3)); }
.rb .rb-legs .u { color: var(--sim-series-5-ink, var(--sim-series-5)); }
.rb .rb-say { margin: 0; font-size: 18px; font-weight: 700; line-height: 1.35; color: var(--sim-label); padding: 7px 12px; min-height: 52px;
              border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); border-left: 8px solid var(--sim-stroke); }
.rb .rb-say[data-tone="good"] { border-left-color: var(--sim-good); }
.rb .rb-say[data-tone="bad"] { border-left-color: var(--sim-bad); }
.rb .rb-say[data-tone="calm"] { color: var(--sim-label-muted); }
.rb .rb-btns { display: flex; gap: 12px; }
.rb .rb-go { min-width: 160px; font-size: 18px; font-weight: 800; }
.rb .rb-check { border: 0; background: var(--sim-accent); color: var(--sim-bg-deep);
                box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label)); }
.rb .rb-go[hidden] { display: none; }

/* Phone: a one-line title, the readout and Check in one row, the hint, then the plane. The app puts the game's top
   near y 370 at 390 x 844, so Check sits above the plane to be in view on landing and while dragging. */
.sim-dom-root--portrait .gm.rb { padding: 2px 4px 6px; gap: 0; }
.sim-dom-root--portrait .rb h2 { font-size: 19px; line-height: 1.2; }
.sim-dom-root--portrait .rb .rb-main { display: flex; flex-direction: column; gap: 6px; }
.sim-dom-root--portrait .rb .rb-side { display: contents; }
.sim-dom-root--portrait .rb .gm-head { order: 0; }
.sim-dom-root--portrait .rb .rb-dots { order: 1; font-size: 17px; gap: 6px; }
.sim-dom-root--portrait .rb .rb-dot { width: 15px; height: 15px; }
.sim-dom-root--portrait .rb .rb-plane { order: 4; align-self: center; }
.sim-dom-root--portrait .rb .rb-long { display: none; }
.sim-dom-root--portrait .rb .rb-act { order: 2; display: flex; align-items: center; gap: 10px; }
.sim-dom-root--portrait .rb .rb-read { flex: 1 1 auto; gap: 8px; flex-wrap: nowrap; }
.sim-dom-root--portrait .rb .rb-legs { font-size: 17px; gap: 2px; }
.sim-dom-root--portrait .rb .rb-btns { flex: none; }
.sim-dom-root--portrait .rb .rb-btns .rb-go { min-width: 0; width: 104px; padding: 6px 8px; font-size: 17px; }
.sim-dom-root--portrait .rb .rb-say { order: 3; font-size: 16px; padding: 6px 10px; border-left-width: 6px; min-height: 0; }
`;

export class RampBuilderGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Draw a line through the start point with the slope each round asks for: positive, negative, zero or undefined.' } };
  static ARIA_LABEL = 'Slope builder. A coordinate plane, x from 0 to 8 (to 14 on a wide screen) and y from 0 to 7, with a fixed start point P. Each of six rounds names a slope: 2, -1/2, 0, 3/4, undefined, -3. Drag the second point Q, tap a grid point, or use the arrow keys; the line through P and Q, its rise and run and its slope m = rise / run update as you move. Press Check: a wrong line gets a hint that names the slip, such as run over rise, or the wrong sign.';

  async setup() {
    await super.setup();
    mountGame(this, { css: SIM_SVG_CSS + COORD_CAST_CSS + CSS, check: false, html: this._skeleton(), onResize: () => this._refit() });
    // Quill stays where GameFrame puts him (top right, bubble beside the title); the footer Quill then keeps quiet.
    const gm = this.root.querySelector('.rb');
    const pl = this.root.querySelector('.rb-plane');
    this._onClickFn = (e) => {
      const b = e.target.closest?.('[data-act]');
      if (b) this._act(b.dataset.act);
    };
    this._pd = (e) => { if (this._hitPlane(e)) { this._grab = true; try { pl.setPointerCapture(e.pointerId); } catch (_) { /* synthetic */ } } };
    this._pm = (e) => { if (this._grab) this._hitPlane(e); };
    this._pu = () => { this._grab = false; };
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

  /** Orientation flip: the plane and the readout have their own sizes per layout. */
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
    const dots = ROUNDS.map(() => '<span class="rb-dot"></span>').join('');
    return '<div class="gm rb">'
      + '<div class="rb-main">'
      + '<div class="rb-plane sv-stage" tabindex="0" role="application" aria-label="Plane: drag Q, tap a grid point, or use the arrow keys"></div>'
      + '<div class="rb-side">'
      + '<div class="gm-head"><p class="kicker">Challenge</p><h2 class="rb-title" aria-live="polite"></h2></div>'
      + `<div class="rb-dots" aria-hidden="true">${dots}<span class="rb-n"></span></div>`
      + '<div class="rb-act">'
      + '<div class="rb-read"><div class="rb-m sv-stage"></div><div class="rb-legs" aria-live="polite"></div></div>'
      + '<div class="rb-btns"><button type="button" class="tap btn rb-go rb-check" data-act="check">Check</button>'
      + '<button type="button" class="tap btn rb-go rb-next" data-act="next" hidden>Next round</button></div>'
      + '</div>'
      + '<p class="rb-say" aria-live="polite"></p>'
      + '</div></div></div>';
  }

  /* ---- input ------------------------------------------------------------ */

  _portrait() { return !!this.root?.classList.contains('sim-dom-root--portrait'); }

  /** The x range: the phone shows 0..8; the wide board widens the paper to the right so the plane fills the board height. */
  _xr() { return this._portrait() ? XR : XR_WIDE; }

  /** The plane frame in the plane box's own design px. Wide: the full board height (405 less the padding). */
  _frame() {
    return this._portrait()
      ? planeFor({ W: 312, portrait: true }, XR, YR, {})
      : planeFor({ W: PLANE_W, portrait: false }, XR_WIDE, YR, { h: 383, alignX: 0 });
  }

  _hitPlane(e) {
    const svg = this.root.querySelector('.rb-plane svg');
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

  /** Move Q to (x, y), clamped into the plane; never onto P. For the pointer, the keys and tests alike. */
  setQ(x, y) {
    if (this._won[this._round]) return this.testState();
    const xr = this._xr();
    const nx = Math.max(xr[0], Math.min(xr[1], Math.round(x))), ny = Math.max(YR[0], Math.min(YR[1], Math.round(y)));
    const P = ROUNDS[this._round].P;
    if ((nx !== P[0] || ny !== P[1]) && (nx !== this._q[0] || ny !== this._q[1])) {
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

  /** Judge the current line against the round's slope. */
  _judge() {
    const R = ROUNDS[this._round], P = R.P, Q = this._q;
    const rise = Q[1] - P[1], run = Q[0] - P[0];
    if (!R.m) {
      if (run === 0) return { kind: 'right' };
      if (rise === 0) return { kind: 'swap', rise, run };
      return { kind: 'other', rise, run };
    }
    const [p, q] = R.m;
    if (p === 0) {
      if (rise === 0) return { kind: 'right' };
      if (run === 0) return { kind: 'swap', rise, run };
      return { kind: 'other', rise, run };
    }
    if (run === 0) return { kind: 'vertical', rise, run };
    if (rise * q === p * run) return { kind: 'right' };
    if (rise === 0) return { kind: 'flat', rise, run };
    if (run * q === p * rise) return { kind: 'flip', rise, run };
    if (rise * q === -p * run) return { kind: 'sign', rise, run };
    return { kind: 'other', rise, run };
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
    this.root.querySelector('.rb-plane')?.focus?.({ preventScroll: true });
  }

  checkObjective() { return this._won.every(Boolean) ? { ok: true } : null; }

  testState() {
    const R = ROUNDS[this._round], P = R.P, Q = this._q;
    const rise = Q[1] - P[1], run = Q[0] - P[0];
    return { round: this._round + 1, target: R.m ? R.m[0] / R.m[1] : 'undefined', P: P.slice(), Q: Q.slice(), rise, run,
      m: run === 0 ? 'undefined' : rise / run, last: this._last?.kind ?? null, won: this._won.slice(), done: this._done };
  }

  /* ---- paint ------------------------------------------------------------ */

  _q$(sel) { return this.root?.querySelector(sel); }

  _paintAll() {
    if (!this._q$('.rb')) return;
    const R = ROUNDS[this._round];
    this._q$('.rb-title').innerHTML = this._done
      ? 'All six lines are right'
      : `Round ${this._round + 1}: <span class="rb-long">draw a line with </span>slope <span class="rb-t">${targetHtml(R)}</span>`;
    this.root.querySelectorAll('.rb-dot').forEach((el, i) => {
      el.dataset.s = this._won[i] ? 'won' : i === this._round ? 'now' : '';
    });
    this._q$('.rb-n').textContent = `${this._won.filter(Boolean).length} of ${N}`;
    const won = this._won[this._round];
    this._q$('.rb-check').hidden = won;
    this._q$('.rb-next').hidden = !won || this._round >= N - 1;
    this._paintPlane();
    this._paintRead();
    this._paintSay();
  }

  _paintPlane() {
    const box = this._q$('.rb-plane');
    if (!box) return;
    const f = this._frame();
    this._f = f;
    const PT = this._portrait(), T = f.text;
    const R = ROUNDS[this._round], P = R.P, Q = this._q, won = this._won[this._round];
    const W = f.rect.w, H = Math.round(f.bottom + 4);
    let svg = plane(f);
    svg += lineThroughSvg(f, P, Q, { tone: won ? 'good' : TONE.line1, width: 5 });
    const tri = stepTri(f, P, Q, { labels: 'signed', size: T.label });
    svg += tri.svg;
    const avoid = [{ P, Q }, ...tri.boxes];
    const pp = pointChip(f, 'P', ...P, { coords: false, avoid, size: T.label + 2 });
    const pq = pointChip(f, 'Q', ...Q, { coords: false, avoid: [...avoid, pp.box], drag: !won, lit: this._grab, size: T.label + 2 });
    svg += pp.svg + pq.svg;
    box.innerHTML = `<svg viewBox="0 0 ${n1(W)} ${H}" width="${n1(W)}" height="${H}" aria-hidden="true">${svg}</svg>`;
  }

  _paintRead() {
    const R = ROUNDS[this._round], P = R.P, Q = this._q;
    const rise = Q[1] - P[1], run = Q[0] - P[0];
    const PT = this._portrait();
    const size = PT ? 24 : 34;
    const r = slopeReadout(8, size * 1.45, rise, run, { size, lit: this._won[this._round] });
    const w = Math.ceil(r.box.x + r.box.w + 4), h = Math.ceil(r.box.y + r.box.h + 4);
    this._q$('.rb-m').innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${r.svg}</svg>`;
    this._q$('.rb-m').style.width = `${w}px`;
    this._q$('.rb-legs').innerHTML = `<span class="r">rise ${num(rise)}</span><span class="u">run ${num(run)}</span>`;
  }

  _paintSay() {
    const el = this._q$('.rb-say');
    if (!el) return;
    const R = ROUNDS[this._round], j = this._last;
    const want = R.m ? `<i>m</i> = ${slopeHtml(R.m[0], R.m[1])}` : 'an undefined slope';
    let tone = 'calm', say;
    if (this._done) { tone = 'good'; say = 'All six lines are right. Rise over run, every time.'; }
    else if (this._won[this._round]) { tone = 'good'; say = `Right: rise ${num(this._q[1] - R.P[1])}, run ${num(this._q[0] - R.P[0])}, so the slope is ${R.m ? want : 'undefined'}.`; }
    else if (!j) say = 'Drag Q, or tap a point on the grid. Then press Check.';
    else {
      tone = 'bad';
      const m = j.run ? `<i>m</i> = ${slopeHtml(j.rise, j.run)}` : '';
      const dir = (v) => (v > 0 ? 'rises' : 'falls');
      if (j.kind === 'swap' && !R.m) say = 'This line is horizontal: rise 0, so <i>m</i> = 0. A line with an undefined slope is vertical: its run is 0.';
      else if (j.kind === 'swap') say = 'This line is vertical: run 0, so its slope is undefined, not 0. For <i>m</i> = 0 the line is flat: rise 0.';
      else if (j.kind === 'vertical') say = `This line is vertical, so its slope is undefined. For ${want} the line must go across as well.`;
      else if (j.kind === 'flat') say = `This line is flat, so <i>m</i> = 0. For ${want} it must go up or down as it goes across.`;
      else if (j.kind === 'flip') say = `Your line has ${m}: that is run over rise. Slope is rise over run: count the rise (up or down), then the run (across).`;
      else if (j.kind === 'sign') say = `Your line has ${m}: the right steepness, but it ${dir(j.rise * j.run)} from left to right. For ${want} it must ${(R.m[0] > 0) ? 'rise' : 'fall'}.`;
      else if (!R.m) say = `This line still goes across (run ${num(j.run)}). For an undefined slope it must go straight up or down: run 0.`;
      else if (R.m[0] === 0) say = `This line ${dir(j.rise * j.run)} (rise ${num(j.rise)}). For <i>m</i> = 0 it must stay flat: rise 0.`;
      else say = `Your line has rise ${num(j.rise)} and run ${num(j.run)}, so ${m}. Count the rise, then the run, so that rise over run gives ${want}.`;
    }
    el.dataset.tone = tone;
    el.innerHTML = say;
  }
}
