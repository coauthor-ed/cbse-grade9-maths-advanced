/**
 * CoinPlacerGame (file name kept; on screen "Plot the point") - blk-l01-s08, mini-game@1, no beats. GameFrame board.
 * Six rounds on one coordinate plane (x -5..7, y -3..6 wide; x -3..7, y -2..6 on a phone; equal units). Each round
 * names a point: A(3, 5), B(5, 3), C(0, 4), D(6, 0), E(-2, 3), F(4, -1). The learner taps a grid point (or moves
 * it with the arrow keys) and presses Check. The plane shows the tapped point only; its coordinates appear after
 * Check, with the path from O: across along the x-axis (x colour), then up or down (y colour).
 * Check judges the round against the round's own numbers:
 *   right   the tapped point is (x, y)
 *   a slip  the numbers swapped ((y, x): "x first: count across, then up"), a sign slip (right sizes, a minus
 *           on the wrong side of O), the wrong axis (a point with a 0 put on the other axis), otherwise
 *           "count from O". Each nudge names it in one kind line.
 * The win is all six rounds right (checkObjective returns null until then). Colours are tokens only. ASCII only.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS } from 'simulations/base/kit/SimSvg.js';
import { planeHit, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, COORD_CAST_CSS, planeFor, plane, pointChip } from '../shared/CoordCast.js';

const XR = [-5, 7], YR = [-3, 6];            // the wide board
const XR_PH = [-3, 7], YR_PH = [-2, 6];      // the phone: bigger units for a finger
const ROUNDS = [
  { name: 'A', at: [3, 5] },
  { name: 'B', at: [5, 3] },
  { name: 'C', at: [0, 4] },
  { name: 'D', at: [6, 0] },
  { name: 'E', at: [-2, 3] },
  { name: 'F', at: [4, -1] },
];
const N = ROUNDS.length;
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const same = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const X = (v) => `<b class="cp-x">${fmtCoord(v)}</b>`;
const Y = (v) => `<b class="cp-y">${fmtCoord(v)}</b>`;
const pt = (p) => `(${X(p[0])}, ${Y(p[1])})`;
const across = (x) => (x === 0 ? 'no units across' : `${Math.abs(x)} unit${Math.abs(x) === 1 ? '' : 's'} ${x > 0 ? 'right' : 'left'}`);
const upDown = (y) => (y === 0 ? 'no units up or down' : `${Math.abs(y)} unit${Math.abs(y) === 1 ? '' : 's'} ${y > 0 ? 'up' : 'down'}`);

const CSS = `
.gm.cp { gap: 0; padding: 10px 18px 10px 12px; }
.cp h2 { font-size: 24px; }
.cp .kicker { font-size: 19px; }
.cp b.cp-x { color: var(--sim-series-5-ink, var(--sim-series-5)); }
.cp b.cp-y { color: var(--sim-series-3-ink, var(--sim-series-3)); }
.cp .cp-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 20px; align-items: start; }
.cp .cp-plane { outline: none; touch-action: none; cursor: crosshair; border-radius: var(--sim-radius-md); }
.cp .cp-plane svg { display: block; }
.cp .cp-plane:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.cp .cp-side { display: flex; flex-direction: column; gap: 14px; min-width: 0; padding-top: 2px; }
.cp .cp-act { display: contents; }
.cp .cp-side .gm-head { order: 0; }
.cp .cp-dots { order: 1; }
.cp .cp-read { order: 2; }
.cp .cp-say { order: 3; }
.cp .cp-btns { order: 4; }
.gm-quill .cp .gm-head, .gm-quill .cp .cp-dots { padding-right: 66px; }
.cp .cp-dots { display: flex; align-items: center; gap: 8px; font: 800 19px/1 var(--sim-font); color: var(--sim-label-muted); }
.cp .cp-dot { width: 18px; height: 18px; border-radius: 50%; border: 2.5px solid var(--sim-stroke); background: var(--sim-bg-surface); }
.cp .cp-dot[data-s="now"] { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 30%, var(--sim-bg-surface)); }
.cp .cp-dot[data-s="won"] { border-color: var(--sim-good); background: var(--sim-good); }
.cp .cp-read { display: flex; align-items: baseline; gap: 12px; }
.cp .cp-k { font: 700 20px/1.2 var(--sim-font); color: var(--sim-label-muted); }
.cp .cp-t { font: 800 40px/1.1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap;
            padding: 4px 14px; border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); }
.cp .cp-say { margin: 0; font-size: 19px; font-weight: 700; line-height: 1.35; color: var(--sim-label); padding: 7px 12px; min-height: 52px;
              border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); border-left: 8px solid var(--sim-stroke); }
.cp .cp-say[data-tone="good"] { border-left-color: var(--sim-good); }
.cp .cp-say[data-tone="bad"] { border-left-color: var(--sim-bad); }
.cp .cp-say[data-tone="calm"] { color: var(--sim-label-muted); }
.cp .cp-btns { display: flex; gap: 12px; }
.cp .cp-go { min-width: 160px; font-size: 19px; font-weight: 800; }
.cp .cp-check { border: 0; background: var(--sim-accent); color: var(--sim-bg-deep);
                box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label)); }
.cp .cp-go[hidden] { display: none; }

/* Phone: a one-line title, the dots, the point to plot and Check in one row, the hint, then the plane.
   The app puts the game's top near y 370 at 390 x 844, so Check sits above the plane, in view on landing. */
.sim-dom-root--portrait .gm.cp { padding: 2px 4px 6px; gap: 0; }
.sim-dom-root--portrait .cp h2 { font-size: 19px; line-height: 1.2; }
.sim-dom-root--portrait .cp .cp-main { display: flex; flex-direction: column; gap: 6px; }
.sim-dom-root--portrait .cp .cp-side { display: contents; }
.sim-dom-root--portrait .cp .gm-head { order: 0; }
.sim-dom-root--portrait .cp .cp-dots { order: 1; font-size: 17px; gap: 6px; }
.sim-dom-root--portrait .cp .cp-dot { width: 15px; height: 15px; }
.sim-dom-root--portrait .cp .cp-plane { order: 4; align-self: center; }
.sim-dom-root--portrait .cp .cp-long { display: none; }
.sim-dom-root--portrait .cp .cp-act { order: 2; display: flex; align-items: center; gap: 10px; }
.sim-dom-root--portrait .cp .cp-read { flex: 1 1 auto; gap: 8px; }
.sim-dom-root--portrait .cp .cp-k { display: none; }
.sim-dom-root--portrait .cp .cp-t { font-size: 28px; padding: 2px 10px; }
.sim-dom-root--portrait .cp .cp-btns { flex: none; }
.sim-dom-root--portrait .cp .cp-btns .cp-go { min-width: 0; width: 104px; padding: 6px 8px; font-size: 17px; }
.sim-dom-root--portrait .cp .cp-say { order: 3; font-size: 16px; padding: 6px 10px; border-left-width: 6px; min-height: 0; }
`;

export class CoinPlacerGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Plot each point the round names: count x units across from O first, then y units up or down.' } };
  static ARIA_LABEL = 'Plot the point. A coordinate plane with equal units, x from -5 to 7 and y from -3 to 6. Each of six rounds names a point: (3, 5), (5, 3), (0, 4), (6, 0), (-2, 3), (4, -1). Tap a grid point, or use the arrow keys, then press Check. After Check the plane shows the point you placed and its path from O: across first, then up or down. A wrong point gets a hint that names the slip, such as the numbers swapped or a sign on the wrong side of O.';

  async setup() {
    await super.setup();
    mountGame(this, { css: SIM_SVG_CSS + COORD_CAST_CSS + CSS, check: false, html: this._skeleton(), onResize: () => this._refit() });
    const gm = this.root.querySelector('.cp');
    const pl = this.root.querySelector('.cp-plane');
    this._onClickFn = (e) => {
      const b = e.target.closest?.('[data-act]');
      if (b) this._act(b.dataset.act);
    };
    this._pd = (e) => { this._hitPlane(e); };
    this._onKeyFn = (e) => {
      const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (d) { e.preventDefault(); const p = this._pick ?? [0, 0]; this.pick(p[0] + (this._pick ? d[0] : 0), p[1] + (this._pick ? d[1] : 0)); }
      else if (e.key === 'Enter') { e.preventDefault(); this._act(this._won[this._round] ? 'next' : 'check'); }
    };
    gm?.addEventListener('click', this._onClickFn);
    pl?.addEventListener('pointerdown', this._pd);
    pl?.addEventListener('keydown', this._onKeyFn);
    this._resetGame();
    this._paintAll();
  }

  _refit() {
    const P = this._portrait();
    if (P === this._wasPortrait) return;
    this._wasPortrait = P;
    if (this._pick) this._pick = this._clamp(this._pick[0], this._pick[1]);
    this._paintPlane();
  }

  resetChallenge() { super.resetChallenge?.(); this._resetGame(); this._paintAll(); }

  _resetGame() {
    this._round = 0;
    this._won = ROUNDS.map(() => false);
    this._pick = null;
    this._last = null;
    this._done = false;
  }

  _skeleton() {
    const dots = ROUNDS.map(() => '<span class="cp-dot"></span>').join('');
    return '<div class="gm cp">'
      + '<div class="cp-main">'
      + '<div class="cp-plane sv-stage" tabindex="0" role="application" aria-label="Plane: tap a grid point, or use the arrow keys"></div>'
      + '<div class="cp-side">'
      + '<div class="gm-head"><p class="kicker">Challenge</p><h2 class="cp-title" aria-live="polite"></h2></div>'
      + `<div class="cp-dots" aria-hidden="true">${dots}<span class="cp-n"></span></div>`
      + '<div class="cp-act">'
      + '<div class="cp-read"><span class="cp-k">Plot</span><span class="cp-t"></span></div>'
      + '<div class="cp-btns"><button type="button" class="tap btn cp-go cp-check" data-act="check">Check</button>'
      + '<button type="button" class="tap btn cp-go cp-next" data-act="next" hidden>Next round</button></div>'
      + '</div>'
      + '<p class="cp-say" aria-live="polite"></p>'
      + '</div></div></div>';
  }

  /* ---- input ------------------------------------------------------------ */

  _portrait() { return !!this.root?.classList.contains('sim-dom-root--portrait'); }
  _xr() { return this._portrait() ? XR_PH : XR; }
  _yr() { return this._portrait() ? YR_PH : YR; }

  /** The plane frame in the plane box's own design px. Wide: the full board height; the box is as wide as the plane. */
  _frame() {
    return this._portrait()
      ? planeFor({ W: 312, portrait: true }, XR_PH, YR_PH, { labelEvery: 2, tick: { side: 24, phone: 22 } })
      : planeFor({ W: 640, portrait: false }, XR, YR, { h: 383, alignX: 0, labelEvery: 2, tick: { side: 24, phone: 22 } });
  }

  _clamp(x, y) {
    const xr = this._xr(), yr = this._yr();
    return [Math.max(xr[0], Math.min(xr[1], Math.round(x))), Math.max(yr[0], Math.min(yr[1], Math.round(y)))];
  }

  _hitPlane(e) {
    const svg = this.root.querySelector('.cp-plane svg');
    const f = this._f;
    if (!svg || !f || this._won[this._round]) return false;
    const m = svg.getScreenCTM?.();
    if (!m) return false;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const h = planeHit(f, { x: p.x, y: p.y }, { snap: 1 });
    if (!h) return false;
    this.pick(h.x, h.y);
    return true;
  }

  /** Put the learner's point at (x, y), clamped into the plane. For the pointer, the keys and tests alike. */
  pick(x, y) {
    if (this._won[this._round]) return this.testState();
    const p = this._clamp(x, y);
    if (!same(p, this._pick)) {
      this._pick = p;
      this._last = null;
      this._paintPlane();
      this._paintSay();
    }
    return this.testState();
  }

  _act(a) {
    if (a === 'check') this.check();
    else if (a === 'next') this._next();
  }

  /** Judge the tapped point against the round's point. */
  _judge() {
    const t = ROUNDS[this._round].at, p = this._pick;
    if (!p) return { kind: 'none' };
    if (same(p, t)) return { kind: 'right' };
    const [x, y] = t;
    // A point with a 0 put on the other axis: (0, 4) at (4, 0), or (6, 0) at (0, 6).
    if ((x === 0 || y === 0) && same(p, [y, x])) return { kind: 'axis' };
    if (x !== y && same(p, [y, x])) return { kind: 'swap' };
    if (Math.abs(p[0]) === Math.abs(x) && Math.abs(p[1]) === Math.abs(y)) return { kind: 'sign', sx: p[0] !== x, sy: p[1] !== y };
    if (x !== y && Math.abs(p[0]) === Math.abs(y) && Math.abs(p[1]) === Math.abs(x)) return { kind: 'swap' };
    return { kind: 'other' };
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
    this._pick = null;
    this._last = null;
    this._paintAll();
    this.root.querySelector('.cp-plane')?.focus?.({ preventScroll: true });
  }

  checkObjective() { return this._won.every(Boolean) ? { ok: true } : null; }

  testState() {
    const R = ROUNDS[this._round];
    return { round: this._round + 1, target: R.at.slice(), pick: this._pick?.slice() ?? null,
      last: this._last?.kind ?? null, won: this._won.slice(), done: this._done };
  }

  /* ---- paint ------------------------------------------------------------ */

  _q$(sel) { return this.root?.querySelector(sel); }

  _paintAll() {
    if (!this._q$('.cp')) return;
    const R = ROUNDS[this._round];
    this._q$('.cp-title').innerHTML = this._done
      ? 'All six points are right'
      : `Round ${this._round + 1}: plot<span class="cp-long"> this point</span>`;
    this._q$('.cp-t').innerHTML = `${R.name}${pt(R.at)}`;
    this.root.querySelectorAll('.cp-dot').forEach((el, i) => {
      el.dataset.s = this._won[i] ? 'won' : i === this._round ? 'now' : '';
    });
    this._q$('.cp-n').textContent = `${this._won.filter(Boolean).length} of ${N}`;
    const won = this._won[this._round];
    this._q$('.cp-check').hidden = won;
    this._q$('.cp-next').hidden = !won || this._round >= N - 1;
    this._paintPlane();
    this._paintSay();
  }

  /** The path from O to p: across along the x-axis (x colour), then up or down (y colour). */
  _path(f, p) {
    const O = f.toPx(0, 0), A = f.toPx(p[0], 0), B = f.toPx(p[0], p[1]);
    const st = (t) => `fill:none;stroke:var(--sim-series-${t});stroke-width:5;stroke-linecap:round;opacity:0.9`;
    let s = '';
    if (p[0] !== 0) s += `<path d="M${n1(O.x)} ${n1(O.y)}H${n1(A.x)}" style="${st(TONE.x)}"/>`;
    if (p[1] !== 0) s += `<path d="M${n1(A.x)} ${n1(A.y)}V${n1(B.y)}" style="${st(TONE.y)};stroke-dasharray:10 7"/>`;
    return s;
  }

  _paintPlane() {
    const box = this._q$('.cp-plane');
    if (!box) return;
    const f = this._frame();
    this._f = f;
    const T = f.text, PT = this._portrait();
    const won = this._won[this._round], j = this._last, p = this._pick;
    const W = PT ? f.rect.w : Math.ceil(f.plot.x + f.plot.w + 44), H = Math.round(f.y0 < 0 ? f.plot.y + f.plot.h + 26 : f.bottom + 4);
    let svg = plane(f);
    if (p) {
      const judged = !!j && j.kind !== 'none';
      if (judged) svg += this._path(f, p);
      const tone = won ? 'good' : judged ? 'bad' : TONE.point;
      const chip = pointChip(f, '', p[0], p[1], { tone, coords: judged, drag: !judged, size: T.label + 2, r: 9 });
      svg += chip.svg;
    }
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${svg}</svg>`;
  }

  _paintSay() {
    const el = this._q$('.cp-say');
    if (!el) return;
    const R = ROUNDS[this._round], t = R.at, j = this._last, p = this._pick;
    let tone = 'calm', say;
    if (this._done) { tone = 'good'; say = 'All six points are right. x first, across; then y, up or down.'; }
    else if (this._won[this._round]) { tone = 'good'; say = `Right: from O, ${across(t[0])}, then ${upDown(t[1])}. That is ${R.name}${pt(t)}.`; }
    else if (!j) say = p ? 'Press Check when your point is in place.' : 'Tap the point on the grid, or use the arrow keys. Then press Check.';
    else {
      tone = 'bad';
      const you = `You placed ${pt(p)}.`;
      if (j.kind === 'none') { tone = 'calm'; say = 'Tap a point on the grid first.'; }
      else if (j.kind === 'axis') {
        say = t[0] === 0
          ? `${you} ${R.name} has x = ${X(0)}: no units across, so it sits on the y-axis, ${upDown(t[1])}.`
          : `${you} ${R.name} has y = ${Y(0)}: no units up or down, so it sits on the x-axis, ${across(t[0])}.`;
      }
      else if (j.kind === 'swap') say = `${you} The numbers are the other way round. x first: count ${across(t[0])}, then ${upDown(t[1])}.`;
      else if (j.kind === 'sign') {
        const bits = [];
        if (j.sx) bits.push(t[0] < 0 ? `a minus x is left of O` : `a plus x is right of O`);
        if (j.sy) bits.push(t[1] < 0 ? `a minus y is below O` : `a plus y is above O`);
        say = `${you} The sizes are right, but ${bits.join(', and ')}.`;
      }
      else say = `${you} Count the units from O: ${across(t[0])} first, then ${upDown(t[1])}.`;
    }
    el.dataset.tone = tone;
    el.innerHTML = say;
  }
}
