/**
 * LaserTargetGame (file name kept; on screen "Set m and c") - blk-l06-s07, mini-game@1, no beats. GameFrame board.
 * Six rounds on one coordinate plane (x -5..6, y -5..7 on a phone; wider on the side panel; equal units). Each
 * round shows two or three points; the learner sets m (steps of 1/2) and c (steps of 1) with the + and - buttons
 * beside y = mx + c (or the arrow keys on the plane: left / right m, up / down c). The line y = mx + c is drawn live,
 * (0, c) is ringed on the y-axis, and each point the line passes turns green. Rounds (the answer, from the points):
 *   (3, 2), (5, 6): m = 2, c = -4          (-2, 5), (4, -1): m = -1, c = 3      (-4, -1), (4, 3): m = 1/2, c = 1
 *   (1, 3), (2, 0), (3, -3): m = -3, c = 6  (-2, 3), (4, 0): m = -1/2, c = 2     (2, 0), (4, 3): m = 3/2, c = -3
 * Check judges exactly (2y = 2m x + 2c at every point, in halves):
 *   right   the line passes every point
 *   a slip  c taken from the x-axis cut (m right, c = the x-intercept), the sign of m, x and y swapped (the line
 *           passes every point with its coordinates swapped), one point passed but not the other, otherwise
 *           "m = rise / run between two points, then c". Each nudge names it in one kind line.
 * The win is all six rounds right (checkObjective null until then). Colours are tokens only. ASCII only.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS } from 'simulations/base/kit/SimSvg.js';
import { lineSvg, mathSvg } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, COORD_CAST_CSS, planeFor, plane, pointChip } from '../shared/CoordCast.js';

const MINUS = '\u2212';
const XR = [-5, 6], YR = [-5, 7];          // the phone
const XR_WIDE = [-6, 13];                  // the side panel: the same height, more paper to the right
const PLANE_W = 680;
const MH = [-8, 8], CR = [-6, 7];          // m in halves (-4..4), c whole
const NAMES = ['P', 'Q', 'R'];
/** pts: the round's points. The answer (m, c) is computed from the first two; every point lies on it. */
const ROUNDS = [
  { pts: [[3, 2], [5, 6]] },
  { pts: [[-2, 5], [4, -1]] },
  { pts: [[-4, -1], [4, 3]] },
  { pts: [[1, 3], [2, 0], [3, -3]] },
  { pts: [[-2, 3], [4, 0]] },
  { pts: [[2, 0], [4, 3]] },
];
const N = ROUNDS.length;
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const num = (v) => (v < 0 ? MINUS + Math.abs(v) : String(v));
/** The round's line: m in halves (mh = 2m) and c, from its first two points. */
function answer(R) {
  const [[x1, y1], [x2, y2]] = R.pts;
  const m = (y2 - y1) / (x2 - x1);
  return { mh: Math.round(2 * m), c: y1 - m * x1 };
}
/** Does y = (mh/2) x + c pass (x, y)? Exact in halves. */
const passes = (mh, c, [x, y]) => 2 * y === mh * x + 2 * c;
/** m (in halves) as HTML. */
function mHtml(mh) {
  if (mh % 2 === 0) return num(mh / 2);
  return `${mh < 0 ? MINUS : ''}<span class="mc-fr"><span>${Math.abs(mh)}</span><span>2</span></span>`;
}
/** y = mx + c as kit maths source, written the book's way (y = 2x - 4, y = -x + 3, y = 3). */
function eqSrc(mh, c) {
  let mt = '';
  if (mh !== 0) {
    const neg = mh < 0, a = Math.abs(mh);
    const k = a % 2 === 0 ? (a === 2 ? '' : String(a / 2)) : `{${a}/2}`;
    mt = `${neg ? '-' : ''}${k}x`;
  }
  const ct = c === 0 ? '' : mt ? (c < 0 ? ` - ${-c}` : ` + ${c}`) : (c < 0 ? `-${-c}` : String(c));
  return `y = ${mt}${ct}` + (mt || ct ? '' : '0');
}
const pt = (p) => `(${num(p[0])}, ${num(p[1])})`;

const CSS = `
.gm.mc { gap: 0; padding: 10px 18px 10px 12px; }
.mc h2 { font-size: 23px; }
.mc .kicker { font-size: 19px; }
.mc i { font-style: italic; }
.mc .mc-fr { display: inline-flex; flex-direction: column; vertical-align: middle; text-align: center; font-size: 0.72em; line-height: 1.05; margin: 0 1px; }
.mc .mc-fr > span:first-child { border-bottom: 2px solid currentColor; padding: 0 2px; }
.mc .mc-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 20px; align-items: start; }
.mc .mc-plane { outline: none; touch-action: none; border-radius: var(--sim-radius-md); }
.mc .mc-plane svg { display: block; }
.mc .mc-plane:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.mc .mc-side { display: flex; flex-direction: column; gap: 8px; min-width: 0; padding-top: 2px; }
.mc .mc-side .gm-head { order: 0; }
.mc .mc-dots { order: 1; }
.mc .mc-eq { order: 2; align-self: flex-start; }
.mc .mc-steps { order: 3; }
.mc .mc-btns { order: 4; }
.mc .mc-say { order: 5; }
.gm-quill .mc .gm-head, .gm-quill .mc .mc-dots { padding-right: 66px; }
.mc .mc-dots { display: flex; align-items: center; gap: 8px; font: 800 18px/1 var(--sim-font); color: var(--sim-label-muted); }
.mc .mc-dot { width: 18px; height: 18px; border-radius: 50%; border: 2.5px solid var(--sim-stroke); background: var(--sim-bg-surface); }
.mc .mc-dot[data-s="now"] { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 30%, var(--sim-bg-surface)); }
.mc .mc-dot[data-s="won"] { border-color: var(--sim-good); background: var(--sim-good); }
.mc .mc-steps { display: flex; gap: 12px; flex-wrap: nowrap; }
.mc .mc-step { display: flex; align-items: center; gap: 2px; padding: 3px; border-radius: var(--sim-radius-lg);
               background: var(--sim-bg-surface); border: var(--sim-border); }
.mc .mc-k { font: italic 800 22px/1 var(--sim-font-display, var(--sim-font)); padding: 0 3px; }
.mc .mc-step[data-k="m"] .mc-k, .mc .mc-step[data-k="m"] .mc-v { color: var(--sim-series-${TONE.line2}-ink, var(--sim-series-${TONE.line2})); }
.mc .mc-step[data-k="c"] .mc-k, .mc .mc-step[data-k="c"] .mc-v { color: var(--sim-series-${TONE.y}-ink, var(--sim-series-${TONE.y})); }
.mc .mc-v { min-width: 40px; text-align: center; font: 800 24px/1.1 var(--sim-font-display, var(--sim-font)); }
.mc .mc-pm { width: 44px; height: 44px; min-width: 44px; padding: 0; font-size: 26px; font-weight: 800; line-height: 1; }
.mc .mc-say { margin: 0; font-size: 17px; font-weight: 700; line-height: 1.35; color: var(--sim-label); padding: 7px 12px; min-height: 52px;
              border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); border-left: 8px solid var(--sim-stroke); }
.mc .mc-say[data-tone="good"] { border-left-color: var(--sim-good); }
.mc .mc-say[data-tone="bad"] { border-left-color: var(--sim-bad); }
.mc .mc-say[data-tone="calm"] { color: var(--sim-label-muted); }
.mc .mc-btns { display: flex; gap: 12px; }
.mc .mc-go { min-width: 160px; font-size: 18px; font-weight: 800; }
.mc .mc-check { border: 0; background: var(--sim-accent); color: var(--sim-bg-deep);
                box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label)); }
.mc .mc-go[hidden] { display: none; }

/* Phone: a short title, the dots, the two steppers, then the equation with Check beside it, the hint, then
   the plane (a grid, so the readout and Check share one row and the board fits one view).
   The app puts the game's top near y 370 at 390 x 844, so Check sits above the plane, in view on landing. */
.sim-dom-root--portrait .gm.mc { padding: 2px 4px 6px; gap: 0; }
.sim-dom-root--portrait .mc h2 { font-size: 19px; line-height: 1.2; }
.sim-dom-root--portrait .mc .kicker { font-size: 17px; }
.sim-dom-root--portrait .mc .mc-main { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 10px; row-gap: 5px; align-items: center;
  grid-template-areas: "head head" "dots dots" "steps steps" "eq btns" "say say" "plane plane"; }
.sim-dom-root--portrait .mc .gm-head { grid-area: head; }
.sim-dom-root--portrait .mc .mc-dots { grid-area: dots; }
.sim-dom-root--portrait .mc .mc-steps { grid-area: steps; }
.sim-dom-root--portrait .mc .mc-eq { grid-area: eq; align-self: center; }
.sim-dom-root--portrait .mc .mc-btns { grid-area: btns; }
.sim-dom-root--portrait .mc .mc-say { grid-area: say; }
.sim-dom-root--portrait .mc .mc-side { display: contents; }
.sim-dom-root--portrait .mc .gm-head { order: 0; }
.sim-dom-root--portrait .mc .mc-dots { order: 1; font-size: 17px; gap: 6px; }
.sim-dom-root--portrait .mc .mc-dot { width: 15px; height: 15px; }
.sim-dom-root--portrait .mc .mc-plane { grid-area: plane; justify-self: center; }
.sim-dom-root--portrait .mc .mc-long { display: none; }
.sim-dom-root--portrait .mc .mc-steps { gap: 8px; flex-wrap: nowrap; justify-content: space-between; }
.sim-dom-root--portrait .mc .mc-step { gap: 0; padding: 2px; }
.sim-dom-root--portrait .mc .mc-v { min-width: 34px; font-size: 21px; }
.sim-dom-root--portrait .mc .mc-k { font-size: 21px; padding: 0 3px; }
.sim-dom-root--portrait .mc .mc-pm { width: 44px; height: 44px; min-width: 44px; }
.sim-dom-root--portrait .mc .mc-btns .mc-go { min-width: 0; width: 100%; max-width: 160px; padding: 6px 8px; font-size: 17px; }
.sim-dom-root--portrait .mc .mc-say { font-size: 16px; padding: 6px 10px; border-left-width: 6px; min-height: 0; }
`;

export class LaserTargetGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Set m and c so that the line y = mx + c passes through every point the round shows.' } };
  static ARIA_LABEL = 'Set m and c. A coordinate plane with equal units, x from -5 to 6 and y from -5 to 7. Each of six rounds shows two or three points. Set the slope m (in steps of one half) and c (in whole steps) with the plus and minus buttons, or with the arrow keys on the plane; the line y = mx + c is drawn as you change them, the point (0, c) is ringed on the y-axis, and each point the line passes turns green. Press Check: a wrong line gets a hint that names the slip, such as c taken from the x-axis cut, the wrong sign of m, or x and y swapped.';

  async setup() {
    await super.setup();
    mountGame(this, { css: SIM_SVG_CSS + COORD_CAST_CSS + CSS, check: false, html: this._skeleton(), onResize: () => this._refit() });
    const gm = this.root.querySelector('.mc');
    const pl = this.root.querySelector('.mc-plane');
    this._onClickFn = (e) => {
      const b = e.target.closest?.('[data-act]');
      if (b) this._act(b.dataset.act);
    };
    this._onKeyFn = (e) => {
      const a = { ArrowRight: 'm+', ArrowLeft: 'm-', ArrowUp: 'c+', ArrowDown: 'c-' }[e.key];
      if (a) { e.preventDefault(); this._act(a); }
      else if (e.key === 'Enter') { e.preventDefault(); this._act(this._won[this._round] ? 'next' : 'check'); }
    };
    gm?.addEventListener('click', this._onClickFn);
    pl?.addEventListener('keydown', this._onKeyFn);
    this._resetGame();
    this._paintAll();
  }

  _refit() {
    const P = this._portrait();
    if (P === this._wasPortrait) return;
    this._wasPortrait = P;
    this._paintPlane();
  }

  resetChallenge() { super.resetChallenge?.(); this._resetGame(); this._paintAll(); }

  _resetGame() {
    this._round = 0;
    this._won = ROUNDS.map(() => false);
    this._mh = 2;
    this._c = 0;
    this._last = null;
    this._done = false;
  }

  _skeleton() {
    const dots = ROUNDS.map(() => '<span class="mc-dot"></span>').join('');
    const step = (k, label) => `<div class="mc-step" data-k="${k}">`
      + `<span class="mc-k">${k}</span>`
      + `<button type="button" class="tap btn mc-pm" data-act="${k}-" aria-label="${label} down">${MINUS}</button>`
      + `<span class="mc-v" aria-live="polite"></span>`
      + `<button type="button" class="tap btn mc-pm" data-act="${k}+" aria-label="${label} up">+</button></div>`;
    return '<div class="gm mc">'
      + '<div class="mc-main">'
      + '<div class="mc-plane sv-stage" tabindex="0" role="application" aria-label="Plane: arrow keys left and right change m, up and down change c"></div>'
      + '<div class="mc-side">'
      + '<div class="gm-head"><p class="kicker">Challenge</p><h2 class="mc-title" aria-live="polite"></h2></div>'
      + `<div class="mc-dots" aria-hidden="true">${dots}<span class="mc-n"></span></div>`
      + '<div class="mc-eq sv-stage"></div>'
      + `<div class="mc-steps">${step('m', 'slope m')}${step('c', 'c')}</div>`
      + '<div class="mc-btns"><button type="button" class="tap btn mc-go mc-check" data-act="check">Check</button>'
      + '<button type="button" class="tap btn mc-go mc-next" data-act="next" hidden>Next round</button></div>'
      + '<p class="mc-say" aria-live="polite"></p>'
      + '</div></div></div>';
  }

  /* ---- input ------------------------------------------------------------ */

  _portrait() { return !!this.root?.classList.contains('sim-dom-root--portrait'); }

  _frame() {
    return this._portrait()
      ? planeFor({ W: 312, portrait: true }, XR, YR, { labelEvery: 2, tick: { side: 24, phone: 22 } })
      : planeFor({ W: PLANE_W, portrait: false }, XR_WIDE, YR, { h: 365, alignX: 0, labelEvery: 2, tick: { side: 24, phone: 22 } });
  }

  /** Set m (any number; kept to halves in -4..4) and c (whole, -6..7). For the buttons, the keys and tests alike. */
  setLine(m, c) {
    if (this._won[this._round]) return this.testState();
    const mh = Math.max(MH[0], Math.min(MH[1], Math.round(2 * m))), cc = Math.max(CR[0], Math.min(CR[1], Math.round(c)));
    if (mh !== this._mh || cc !== this._c) {
      this._mh = mh;
      this._c = cc;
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
    else if (a === 'm+') this.setLine((this._mh + 1) / 2, this._c);
    else if (a === 'm-') this.setLine((this._mh - 1) / 2, this._c);
    else if (a === 'c+') this.setLine(this._mh / 2, this._c + 1);
    else if (a === 'c-') this.setLine(this._mh / 2, this._c - 1);
  }

  _judge() {
    const R = ROUNDS[this._round], ans = answer(R), mh = this._mh, c = this._c;
    const hit = R.pts.map((p) => passes(mh, c, p));
    if (hit.every(Boolean)) return { kind: 'right' };
    const xint = -ans.c / (ans.mh / 2);
    if (mh === ans.mh && c === xint) return { kind: 'cx', xint };
    if (R.pts.every(([x, y]) => passes(mh, c, [y, x]))) return { kind: 'swap' };
    if (mh === -ans.mh) return { kind: 'sign' };
    const i = hit.indexOf(true);
    if (i >= 0) return { kind: 'one', on: i, off: hit.indexOf(false) };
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
    this._mh = 2;
    this._c = 0;
    this._last = null;
    this._paintAll();
    this.root.querySelector('.mc-plane')?.focus?.({ preventScroll: true });
  }

  checkObjective() { return this._won.every(Boolean) ? { ok: true } : null; }

  testState() {
    const R = ROUNDS[this._round], ans = answer(R);
    return { round: this._round + 1, pts: R.pts.map((p) => p.slice()), m: this._mh / 2, c: this._c,
      target: { m: ans.mh / 2, c: ans.c }, passes: R.pts.map((p) => passes(this._mh, this._c, p)),
      last: this._last?.kind ?? null, won: this._won.slice(), done: this._done };
  }

  /* ---- paint ------------------------------------------------------------ */

  _q$(sel) { return this.root?.querySelector(sel); }

  _paintAll() {
    if (!this._q$('.mc')) return;
    const R = ROUNDS[this._round];
    this._q$('.mc-title').innerHTML = this._done
      ? 'All six lines are right'
      : `Round ${this._round + 1}: through ${R.pts.length === 3 ? 'all three points' : 'both points'}`;
    this.root.querySelectorAll('.mc-dot').forEach((el, i) => {
      el.dataset.s = this._won[i] ? 'won' : i === this._round ? 'now' : '';
    });
    this._q$('.mc-n').textContent = `${this._won.filter(Boolean).length} of ${N}`;
    const won = this._won[this._round];
    this._q$('.mc-check').hidden = won;
    this._q$('.mc-next').hidden = !won || this._round >= N - 1;
    this.root.querySelectorAll('.mc-pm').forEach((b) => { b.disabled = won; });
    this._paintPlane();
    this._paintRead();
    this._paintSay();
  }

  _paintPlane() {
    const box = this._q$('.mc-plane');
    if (!box) return;
    const f = this._frame();
    this._f = f;
    const T = f.text, R = ROUNDS[this._round], won = this._won[this._round], mh = this._mh, c = this._c, m = mh / 2;
    const W = f.rect.w, H = Math.round(f.bottom + 4);
    let svg = plane(f, { hideNumbers: { y: [c] } });
    svg += lineSvg(f, m, c, { tone: won ? 'good' : TONE.line2, width: 5 });
    // (0, c): where the line cuts the y-axis, ringed in the c colour.
    if (c >= f.y0 && c <= f.y1) {
      const O = f.toPx(0, c);
      svg += `<circle cx="${n1(O.x)}" cy="${n1(O.y)}" r="11" style="fill:none;stroke:var(--sim-series-${TONE.y});stroke-width:4"/>`;
    }
    const avoid = [{ a: m, b: c }];
    R.pts.forEach((p, i) => {
      const on = passes(mh, c, p);
      const ch = pointChip(f, NAMES[i], p[0], p[1], { tone: on ? 'good' : TONE.point, lit: on, avoid, size: T.label });
      svg += ch.svg;
      if (ch.box) avoid.push(ch.box);
    });
    box.innerHTML = `<svg viewBox="0 0 ${n1(W)} ${H}" width="${n1(W)}" height="${H}" aria-hidden="true">${svg}</svg>`;
  }

  _paintRead() {
    const PT = this._portrait(), won = this._won[this._round];
    const size = PT ? 26 : 28, src = eqSrc(this._mh, this._c);
    const m = mathSvg(0, 0, src, { size });
    const pad = 10, w = Math.ceil(m.box.w + 2 * pad), h = Math.ceil(m.box.h + 2 * pad);
    const rim = won ? 'stroke:var(--sim-accent);stroke-width:4' : 'stroke:var(--sim-stroke);stroke-width:2.5';
    const g = mathSvg(pad, pad - m.top, src, { size });
    this._q$('.mc-eq').style.width = `${w}px`;
    this._q$('.mc-eq').innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><rect x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" rx="12" style="fill:var(--sim-bg-surface);${rim}"/>${g.svg}</svg>`;
    const v = this.root.querySelectorAll('.mc-v');
    v[0].innerHTML = mHtml(this._mh);
    v[1].innerHTML = num(this._c);
  }

  _paintSay() {
    const el = this._q$('.mc-say');
    if (!el) return;
    const R = ROUNDS[this._round], j = this._last, ans = answer(R);
    let tone = 'calm', say;
    if (this._done) { tone = 'good'; say = 'All six lines are right. <i>m</i> is rise over run; <i>c</i> is where the line cuts the y-axis.'; }
    else if (this._won[this._round]) { tone = 'good'; say = `Right: <i>m</i> = ${mHtml(ans.mh)} and the line cuts the y-axis at (0, ${num(ans.c)}).`; }
    else if (!j) say = 'Press + or \u2212 to set <i>m</i> and <i>c</i>. Then press Check.';
    else {
      tone = 'bad';
      const P = R.pts;
      if (j.kind === 'cx') say = `The slope is right. But <i>c</i> is where the line cuts the y-axis (<i>x</i> = 0), not the x-axis: you used <i>x</i> = ${num(j.xint)}.`;
      else if (j.kind === 'swap') say = `Your line passes the points with <i>x</i> and <i>y</i> swapped. <i>x</i> first: ${pt(P[0])} is ${Math.abs(P[0][0])} across, ${Math.abs(P[0][1])} ${P[0][1] < 0 ? 'down' : 'up'}.`;
      else if (j.kind === 'sign') say = `Your line ${this._mh > 0 ? 'rises' : 'falls'} from left to right, but the points ${ans.mh > 0 ? 'rise' : 'fall'}: change the sign of <i>m</i>.`;
      else if (j.kind === 'one') say = `Your line passes ${NAMES[j.on]}${pt(P[j.on])} but not ${NAMES[j.off]}${pt(P[j.off])}. Find <i>m</i> = rise over run between the two points.`;
      else say = 'Find <i>m</i> = rise over run between two points. Then find <i>c</i>: where the line cuts the y-axis.';
    }
    el.dataset.tone = tone;
    el.innerHTML = say;
  }
}
