/**
 * TrapHideGame (file name kept; on screen "Place the point from its clues") - blk-l02-s07, mini-game@1, no beats.
 * GameFrame board. Six rounds on one coordinate plane, x and y -5..5 (equal units), quadrants I to IV marked faintly.
 * Each round gives the distance from the x-axis, the distance from the y-axis and the quadrant (one round: on the
 * x-axis, left of O). The point is computed from the clues: the distance from the x-axis is |y|, from the y-axis |x|,
 * the quadrant gives the signs. The learner taps a grid point (or uses the arrow keys) and presses Check.
 *   right   the tapped point is the clue point
 *   a slip  the sizes swapped ("distance from the x-axis is how far up or down: that is y"), a sign wrong for the
 *           quadrant (the nudge names the quadrant the tap is in), a point on an axis (in no quadrant), the wrong
 *           axis for the on-the-x-axis round, otherwise "count the units". One kind line each.
 * After Check the plane shows the tapped point's two drops: down (or up) to the x-axis in the y colour, across to the
 * y-axis in the x colour, each labelled with its length. Clues are in one neutral ink (no colour hints the answer).
 * The win is all six rounds right (checkObjective returns null until then). Colours are tokens only. ASCII only.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS } from 'simulations/base/kit/SimSvg.js';
import { planeHit, fmtCoord, tickBoxes } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, COORD_CAST_CSS, planeFor, plane, pointChip } from '../shared/CoordCast.js';

const XR = [-5, 5], YR = [-5, 5];
/** fromX: distance from the x-axis; fromY: distance from the y-axis; q: quadrant, or 'xL' (on the x-axis, left of O). */
const ROUNDS = [
  { fromX: 4, fromY: 2, q: 'II' },
  { fromX: 3, fromY: 5, q: 'III' },
  { fromX: 2, fromY: 4, q: 'IV' },
  { fromX: 0, fromY: 3, q: 'xL' },
  { fromX: 5, fromY: 1, q: 'I' },
  { fromX: 3, fromY: 1, q: 'IV' },
];
const SIGNS = { I: [1, 1], II: [-1, 1], III: [-1, -1], IV: [1, -1], xL: [-1, 0] };
/** The point the clues fix: the sizes from the distances, the signs from the quadrant. */
const answer = (R) => [SIGNS[R.q][0] * R.fromY, SIGNS[R.q][1] * R.fromX];
const quadOf = (p) => (p[0] === 0 || p[1] === 0 ? null : p[0] > 0 ? (p[1] > 0 ? 'I' : 'IV') : (p[1] > 0 ? 'II' : 'III'));
const SIGN_WORDS = { I: 'x and y are both positive', II: 'x is negative and y is positive', III: 'x and y are both negative', IV: 'x is positive and y is negative' };
const N = ROUNDS.length;
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const same = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const X = (v) => `<b class="th-x">${fmtCoord(v)}</b>`;
const Y = (v) => `<b class="th-y">${fmtCoord(v)}</b>`;
const pt = (p) => `(${X(p[0])}, ${Y(p[1])})`;
const units = (n) => `${n} unit${n === 1 ? '' : 's'}`;

const CSS = `
.gm.th { gap: 0; padding: 10px 18px 10px 12px; }
.th h2 { font-size: 24px; }
.th .kicker { font-size: 19px; }
.th b.th-x { color: var(--sim-series-5-ink, var(--sim-series-5)); }
.th b.th-y { color: var(--sim-series-3-ink, var(--sim-series-3)); }
.th .th-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 20px; align-items: start; }
.th .th-plane { outline: none; touch-action: none; cursor: crosshair; border-radius: var(--sim-radius-md); }
.th .th-plane svg { display: block; }
.th .th-plane:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.th .th-side { display: flex; flex-direction: column; gap: 14px; min-width: 0; padding-top: 2px; }
.th .th-act { display: contents; }
.th .th-side .gm-head { order: 0; }
.th .th-dots { order: 1; }
.th .th-read { order: 2; }
.th .th-say { order: 3; }
.th .th-btns { order: 4; }
.gm-quill .th .gm-head, .gm-quill .th .th-dots { padding-right: 66px; }
.th .th-dots { display: flex; align-items: center; gap: 8px; font: 800 19px/1 var(--sim-font); color: var(--sim-label-muted); }
.th .th-dot { width: 18px; height: 18px; border-radius: 50%; border: 2.5px solid var(--sim-stroke); background: var(--sim-bg-surface); }
.th .th-dot[data-s="now"] { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 30%, var(--sim-bg-surface)); }
.th .th-dot[data-s="won"] { border-color: var(--sim-good); background: var(--sim-good); }
.th .th-read { display: flex; align-items: baseline; gap: 12px; }
.th .th-k { font: 700 20px/1.2 var(--sim-font); color: var(--sim-label-muted); }
.th .th-t { font: 800 40px/1.1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap;
            padding: 4px 14px; border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); }
.th .th-say { margin: 0; font-size: 19px; font-weight: 700; line-height: 1.35; color: var(--sim-label); padding: 7px 12px; min-height: 52px;
              border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); border-left: 8px solid var(--sim-stroke); }
.th .th-say[data-tone="good"] { border-left-color: var(--sim-good); }
.th .th-say[data-tone="bad"] { border-left-color: var(--sim-bad); }
.th .th-say[data-tone="calm"] { color: var(--sim-label-muted); }
.th .th-btns { display: flex; gap: 12px; }
.th .th-go { min-width: 160px; font-size: 19px; font-weight: 800; }
.th .th-check { border: 0; background: var(--sim-accent); color: var(--sim-bg-deep);
                box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label)); }
.th .th-go[hidden] { display: none; }

/* Phone: a one-line title, the dots, the point to plot and Check in one row, the hint, then the plane.
   The app puts the game's top near y 370 at 390 x 844, so Check sits above the plane, in view on landing. */
.sim-dom-root--portrait .gm.th { padding: 2px 4px 6px; gap: 0; }
.sim-dom-root--portrait .th h2 { font-size: 19px; line-height: 1.2; }
.sim-dom-root--portrait .th .th-main { display: flex; flex-direction: column; gap: 6px; }
.sim-dom-root--portrait .th .th-side { display: contents; }
.sim-dom-root--portrait .th .gm-head { order: 0; }
.sim-dom-root--portrait .th .th-dots { order: 1; font-size: 17px; gap: 6px; }
.sim-dom-root--portrait .th .th-dot { width: 15px; height: 15px; }
.sim-dom-root--portrait .th .th-plane { order: 4; align-self: center; }
.sim-dom-root--portrait .th .th-long { display: none; }
.sim-dom-root--portrait .th .th-act { order: 2; display: flex; align-items: center; gap: 10px; }
.sim-dom-root--portrait .th .th-read { flex: 1 1 auto; gap: 8px; }
.sim-dom-root--portrait .th .th-k { display: none; }
.sim-dom-root--portrait .th .th-t { font-size: 28px; padding: 2px 10px; }
.sim-dom-root--portrait .th .th-btns { flex: none; }
.sim-dom-root--portrait .th .th-btns .th-go { min-width: 0; width: 104px; padding: 6px 8px; font-size: 17px; }
.sim-dom-root--portrait .th .th-say { order: 3; font-size: 16px; padding: 6px 10px; border-left-width: 6px; min-height: 0; }
.th .th-clue { list-style: none; margin: 0; padding: 8px 16px; font: 800 24px/1.4 var(--sim-font-display, var(--sim-font)); color: var(--sim-label);
               border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); }
.sim-dom-root--portrait .th .th-clue { font-size: 17px; line-height: 1.3; padding: 5px 10px; }
`;

export class TrapHideGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Place the point from its clues: its distance from each axis gives the sizes, and its quadrant gives the signs.' } };
  static ARIA_LABEL = 'Place the point from its clues. A coordinate plane with equal units, x and y from -5 to 5, quadrants I to IV marked. Each of six rounds gives the distance of a point from the x-axis, its distance from the y-axis and its quadrant; one round puts the point on the x-axis, left of O. Tap the point, or use the arrow keys, then press Check. After Check the plane shows the point\'s distances to both axes. A wrong point gets a hint that names the slip, such as the two distances swapped or a sign wrong for the quadrant.';

  async setup() {
    await super.setup();
    mountGame(this, { css: SIM_SVG_CSS + COORD_CAST_CSS + CSS, check: false, html: this._skeleton(), onResize: () => this._refit() });
    const gm = this.root.querySelector('.th');
    const pl = this.root.querySelector('.th-plane');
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
    const dots = ROUNDS.map(() => '<span class="th-dot"></span>').join('');
    return '<div class="gm th">'
      + '<div class="th-main">'
      + '<div class="th-plane sv-stage" tabindex="0" role="application" aria-label="Plane: tap a grid point, or use the arrow keys"></div>'
      + '<div class="th-side">'
      + '<div class="gm-head"><p class="kicker">Challenge</p><h2 class="th-title" aria-live="polite"></h2></div>'
      + `<div class="th-dots" aria-hidden="true">${dots}<span class="th-n"></span></div>`
      + '<div class="th-act">'
      + '<div class="th-read"><ul class="th-clue"></ul></div>'
      + '<div class="th-btns"><button type="button" class="tap btn th-go th-check" data-act="check">Check</button>'
      + '<button type="button" class="tap btn th-go th-next" data-act="next" hidden>Next round</button></div>'
      + '</div>'
      + '<p class="th-say" aria-live="polite"></p>'
      + '</div></div></div>';
  }

  /* ---- input ------------------------------------------------------------ */

  _portrait() { return !!this.root?.classList.contains('sim-dom-root--portrait'); }

  _frame() {
    return this._portrait()
      ? planeFor({ W: 312, portrait: true }, XR, YR, {})
      : planeFor({ W: 640, portrait: false }, XR, YR, { h: 383, alignX: 0, labelEvery: 1 });
  }

  _clamp(x, y) {
    return [Math.max(XR[0], Math.min(XR[1], Math.round(x))), Math.max(YR[0], Math.min(YR[1], Math.round(y)))];
  }

  _hitPlane(e) {
    const svg = this.root.querySelector('.th-plane svg');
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

  /** Judge the tapped point against the point the clues fix. */
  _judge() {
    const R = ROUNDS[this._round], t = answer(R), p = this._pick;
    if (!p) return { kind: 'none' };
    if (same(p, t)) return { kind: 'right' };
    const ax = Math.abs(p[0]), ay = Math.abs(p[1]);
    if (R.q === 'xL') {
      if (p[0] === 0 && ay === R.fromY) return { kind: 'wrongAxis' };
      if (p[1] === 0 && ax === R.fromY) return { kind: 'sign' };
      return { kind: 'other' };
    }
    if (R.fromX !== R.fromY && ax === R.fromX && ay === R.fromY) return { kind: 'swap' };
    if (ax === R.fromY && ay === R.fromX) return { kind: 'sign', q: quadOf(p) };
    if (!quadOf(p)) return { kind: 'onAxis' };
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
    this.root.querySelector('.th-plane')?.focus?.({ preventScroll: true });
  }

  checkObjective() { return this._won.every(Boolean) ? { ok: true } : null; }

  testState() {
    const R = ROUNDS[this._round];
    return { round: this._round + 1, clue: { ...R }, target: answer(R), pick: this._pick?.slice() ?? null,
      last: this._last?.kind ?? null, won: this._won.slice(), done: this._done };
  }

  /* ---- paint ------------------------------------------------------------ */

  _q$(sel) { return this.root?.querySelector(sel); }

  _paintAll() {
    if (!this._q$('.th')) return;
    const R = ROUNDS[this._round];
    this._q$('.th-title').innerHTML = this._done
      ? 'All six points are right'
      : `Round ${this._round + 1}: place the point<span class="th-long"> from its clues</span>`;
    const clues = R.q === 'xL'
      ? ['on the x-axis', `${units(R.fromY)} from the y-axis`, 'left of O']
      : [`${units(R.fromX)} from the x-axis`, `${units(R.fromY)} from the y-axis`, `in quadrant ${R.q}`];
    this._q$('.th-clue').innerHTML = clues.map((c) => `<li>${c}</li>`).join('');
    this.root.querySelectorAll('.th-dot').forEach((el, i) => {
      el.dataset.s = this._won[i] ? 'won' : i === this._round ? 'now' : '';
    });
    this._q$('.th-n').textContent = `${this._won.filter(Boolean).length} of ${N}`;
    const won = this._won[this._round];
    this._q$('.th-check').hidden = won;
    this._q$('.th-next').hidden = !won || this._round >= N - 1;
    this._paintPlane();
    this._paintSay();
  }

  /** A point's drops: to the x-axis (its length is |y|, y colour) and to the y-axis (|x|, x colour), labelled. */
  _drops(f, p, size, avoid) {
    const A = f.toPx(p[0], p[1]), Fx = f.toPx(p[0], 0), Fy = f.toPx(0, p[1]);
    const st = (t) => `fill:none;stroke:var(--sim-series-${t});stroke-width:5;stroke-linecap:round;stroke-dasharray:10 7`;
    const lab = (s, x, y, t) => `<text x="${n1(x)}" y="${n1(y)}" text-anchor="middle" style="font-size:${size}px;font-weight:800;fill:var(--sim-series-${t}-ink, var(--sim-series-${t}));stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round">${s}</text>`;
    let s = '';
    if (p[1] !== 0) {
      s += `<path d="M${n1(A.x)} ${n1(A.y)}V${n1(Fx.y)}" style="${st(TONE.y)}"/>`;
      // the |y| label beside the vertical drop, inside the box between the point and the axes (the tag goes outside)
      const dx = (p[0] >= 0 ? -1 : 1) * (size * 0.75);
      s += lab(String(Math.abs(p[1])), A.x + dx, (A.y + Fx.y) / 2 + size * 0.36, TONE.y);
    }
    if (p[0] !== 0) {
      s += `<path d="M${n1(A.x)} ${n1(A.y)}H${n1(Fy.x)}" style="${st(TONE.x)}"/>`;
      const dy = (p[1] >= 0 ? 1 : -1) * (size * 0.6);
      s += lab(String(Math.abs(p[0])), (A.x + Fy.x) / 2, A.y + dy + size * 0.36, TONE.x);
    }
    const O = f.toPx(0, 0), m = size * 0.4;
    avoid.push({ x: Math.min(A.x, O.x) - m, y: Math.min(A.y, O.y) - m, w: Math.abs(A.x - O.x) + 2 * m, h: Math.abs(A.y - O.y) + 2 * m });
    return s;
  }

  _paintPlane() {
    const box = this._q$('.th-plane');
    if (!box) return;
    const f = this._frame();
    this._f = f;
    const T = f.text, PT = this._portrait();
    const won = this._won[this._round], j = this._last, p = this._pick;
    const W = PT ? f.rect.w : Math.ceil(f.plot.x + f.plot.w + 44), H = Math.round(f.plot.y + f.plot.h + 26);
    const judged = !!p && !!j && j.kind !== 'none';
    const hide = judged ? { x: p[1] !== 0 ? [p[0]] : [], y: p[0] !== 0 ? [p[1]] : [] } : null;
    let svg = plane(f, hide ? { hideNumbers: hide } : {});
    // Quadrant numerals in the corner cells, muted; one that the point or its tag would touch is left out.
    const QAT = { I: [4.5, 4.5], II: [-4.5, 4.5], III: [-4.5, -4.5], IV: [4.5, -4.5] }, qs = Math.max(30, f.size * 1.5);
    const qBox = (at) => { const c = f.toPx(at[0], at[1]); return { x: c.x - qs * 0.8, y: c.y - qs * 0.8, w: qs * 1.6, h: qs * 1.6, c }; };
    const hits = (a, b) => !!a && !!b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const taken = [];
    let top = '';
    if (p) {
      const avoid = [...tickBoxes(f), ...Object.values(QAT).map(qBox)];
      if (judged) top += this._drops(f, p, T.label, avoid);
      const tone = won ? 'good' : judged ? 'bad' : TONE.point;
      const chip = pointChip(f, '', p[0], p[1], { tone, coords: judged, drag: !judged, size: T.label + 2, r: 9, avoid });
      top += chip.svg;
      const d = f.toPx(p[0], p[1]);
      taken.push({ x: d.x - 12, y: d.y - 12, w: 24, h: 24 });
      if (chip.box) taken.push(chip.box);
    }
    for (const [n, at] of Object.entries(QAT)) {
      const b = qBox(at);
      if (taken.some((t) => hits(t, b))) continue;
      svg += `<text x="${n1(b.c.x)}" y="${n1(b.c.y + qs * 0.36)}" text-anchor="middle" style="font-size:${n1(qs)}px;font-weight:800;fill:var(--sim-label-muted);opacity:0.6">${n}</text>`;
    }
    svg += top;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${svg}</svg>`;
  }

  _paintSay() {
    const el = this._q$('.th-say');
    if (!el) return;
    const R = ROUNDS[this._round], t = answer(R), j = this._last, p = this._pick;
    let tone = 'calm', say;
    if (this._done) { tone = 'good'; say = 'All six points are right. The distance from the x-axis gives y, from the y-axis x; the quadrant gives the signs.'; }
    else if (this._won[this._round]) {
      tone = 'good';
      say = R.q === 'xL'
        ? `Right: ${pt(t)} is on the x-axis (y = ${Y(0)}), ${units(R.fromY)} left of O.`
        : `Right: ${pt(t)} is ${units(R.fromX)} ${t[1] > 0 ? 'above' : 'below'} the x-axis and ${units(R.fromY)} ${t[0] > 0 ? 'right' : 'left'} of the y-axis, in quadrant ${R.q}.`;
    }
    else if (!j) say = p ? 'Press Check when your point is in place.' : 'Tap the point the clues describe, or use the arrow keys. Then press Check.';
    else {
      tone = 'bad';
      const you = `You placed ${pt(p)}.`;
      if (j.kind === 'none') { tone = 'calm'; say = 'Tap a point on the grid first.'; }
      else if (j.kind === 'swap') say = `${you} The sizes are swapped. Distance from the x-axis is how far up or down: that is y. So y is ${units(R.fromX)} from 0, and x is ${units(R.fromY)} from 0.`;
      else if (j.kind === 'sign' && R.q === 'xL') say = `${you} That is right of O. Left of O means x is negative.`;
      else if (j.kind === 'sign') say = `${you} The sizes are right, but that point is in quadrant ${j.q}. In quadrant ${R.q}, ${SIGN_WORDS[R.q]}.`;
      else if (j.kind === 'wrongAxis') say = `${you} That is on the y-axis. On the x-axis, y = ${Y(0)}: the point is ${units(R.fromY)} left of O.`;
      else if (j.kind === 'onAxis') say = `${you} That point is on an axis, so it is in no quadrant. Count ${units(R.fromX)} from the x-axis for y.`;
      else if (R.q === 'xL') say = `${you} On the x-axis, y = ${Y(0)}. Count ${units(R.fromY)} from the y-axis, to the left.`;
      else say = `${you} Count the units: ${units(R.fromX)} from the x-axis gives the size of y, ${units(R.fromY)} from the y-axis the size of x.`;
    }
    el.dataset.tone = tone;
    el.innerHTML = say;
  }
}
