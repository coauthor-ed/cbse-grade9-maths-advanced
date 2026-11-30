/**
 * MirrorPuzzleGame (file name kept; on screen "Reflect the point") - blk-l03-s08, mini-game@1, no beats. GameFrame board.
 * Six rounds on one coordinate plane, x and y -5..5 (equal units). Each round shows a point P and names a mirror:
 *   P(3, 2) in the x-axis, P(-4, 1) in the y-axis, P(2, 4) in the origin, P(-3, -2) in the x-axis,
 *   P(4, 3) in the x-axis then in the y-axis, P(-2, 4) in the y-axis then in the origin.
 * The named mirror is lit on the plane (the axis in series 6, a ring at O). The learner taps the image (or moves
 * a point with the arrow keys) and presses Check. Every answer is computed from P and the mirrors (refl), never typed.
 *   right   the tapped point is the image
 *   a slip  the wrong axis ("the x-axis mirror flips up and down: y changes sign"), both signs changed for an axis,
 *           one sign only for the origin ("the origin changes both signs"), only the last step kept, only the
 *           first step done, P itself, otherwise "the same distance on the other side". One kind line each.
 * After a right answer the plane shows the join(s) from P to the image with equal-distance ticks (kit mirrorSvg).
 * The win is all six rounds right (checkObjective returns null until then). Colours are tokens only. ASCII only.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS } from 'simulations/base/kit/SimSvg.js';
import { planeHit, fmtCoord, mirrorSvg, tickBoxes } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, COORD_CAST_CSS, planeFor, plane, pointChip } from '../shared/CoordCast.js';

const XR = [-5, 5], YR = [-5, 5];
const ROUNDS = [
  { P: [3, 2], m: ['x'] },
  { P: [-4, 1], m: ['y'] },
  { P: [2, 4], m: ['O'] },
  { P: [-3, -2], m: ['x'] },
  { P: [4, 3], m: ['x', 'y'] },
  { P: [-2, 4], m: ['y', 'O'] },
];
const N = ROUNDS.length;
const MNAME = { x: 'the x-axis', y: 'the y-axis', O: 'the origin' };
const MSHORT = { x: 'x-axis', y: 'y-axis', O: 'origin' };
/** The image of p in a mirror: the x-axis changes the sign of y, the y-axis the sign of x, the origin both. */
const refl = (p, m) => (m === 'x' ? [p[0], -p[1]] : m === 'y' ? [-p[0], p[1]] : [-p[0], -p[1]]);
const chain = (P, ms) => ms.reduce((p, m) => refl(p, m), P);
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const same = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const X = (v) => `<b class="mp-x">${fmtCoord(v)}</b>`;
const Y = (v) => `<b class="mp-y">${fmtCoord(v)}</b>`;
const pt = (p) => `(${X(p[0])}, ${Y(p[1])})`;
const RULE = {
  x: 'the x-axis mirror flips up and down: y changes sign, x stays',
  y: 'the y-axis mirror flips left and right: x changes sign, y stays',
  O: 'the origin changes both signs: (x, y) goes to (\u2212x, \u2212y)',
};

const CSS = `
.gm.mp { gap: 0; padding: 10px 18px 10px 12px; }
.mp h2 { font-size: 24px; }
.mp .kicker { font-size: 19px; }
.mp b.mp-x { color: var(--sim-series-5-ink, var(--sim-series-5)); }
.mp b.mp-y { color: var(--sim-series-3-ink, var(--sim-series-3)); }
.mp .mp-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 20px; align-items: start; }
.mp .mp-plane { outline: none; touch-action: none; cursor: crosshair; border-radius: var(--sim-radius-md); }
.mp .mp-plane svg { display: block; }
.mp .mp-plane:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.mp .mp-side { display: flex; flex-direction: column; gap: 14px; min-width: 0; padding-top: 2px; }
.mp .mp-act { display: contents; }
.mp .mp-side .gm-head { order: 0; }
.mp .mp-dots { order: 1; }
.mp .mp-read { order: 2; }
.mp .mp-say { order: 3; }
.mp .mp-btns { order: 4; }
.gm-quill .mp .gm-head, .gm-quill .mp .mp-dots { padding-right: 66px; }
.mp .mp-dots { display: flex; align-items: center; gap: 8px; font: 800 19px/1 var(--sim-font); color: var(--sim-label-muted); }
.mp .mp-dot { width: 18px; height: 18px; border-radius: 50%; border: 2.5px solid var(--sim-stroke); background: var(--sim-bg-surface); }
.mp .mp-dot[data-s="now"] { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 30%, var(--sim-bg-surface)); }
.mp .mp-dot[data-s="won"] { border-color: var(--sim-good); background: var(--sim-good); }
.mp .mp-read { display: flex; align-items: baseline; gap: 12px; }
.mp .mp-k { font: 700 20px/1.2 var(--sim-font); color: var(--sim-label-muted); }
.mp .mp-t { font: 800 40px/1.1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap;
            padding: 4px 14px; border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); }
.mp .mp-say { margin: 0; font-size: 19px; font-weight: 700; line-height: 1.35; color: var(--sim-label); padding: 7px 12px; min-height: 52px;
              border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); border-left: 8px solid var(--sim-stroke); }
.mp .mp-say[data-tone="good"] { border-left-color: var(--sim-good); }
.mp .mp-say[data-tone="bad"] { border-left-color: var(--sim-bad); }
.mp .mp-say[data-tone="calm"] { color: var(--sim-label-muted); }
.mp .mp-btns { display: flex; gap: 12px; }
.mp .mp-go { min-width: 160px; font-size: 19px; font-weight: 800; }
.mp .mp-check { border: 0; background: var(--sim-accent); color: var(--sim-bg-deep);
                box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label)); }
.mp .mp-go[hidden] { display: none; }

/* Phone: a one-line title, the dots, the point to plot and Check in one row, the hint, then the plane.
   The app puts the game's top near y 370 at 390 x 844, so Check sits above the plane, in view on landing. */
.sim-dom-root--portrait .gm.mp { padding: 2px 4px 6px; gap: 0; }
.sim-dom-root--portrait .mp h2 { font-size: 19px; line-height: 1.2; }
.sim-dom-root--portrait .mp .mp-main { display: flex; flex-direction: column; gap: 6px; }
.sim-dom-root--portrait .mp .mp-side { display: contents; }
.sim-dom-root--portrait .mp .gm-head { order: 0; }
.sim-dom-root--portrait .mp .mp-dots { order: 1; font-size: 17px; gap: 6px; }
.sim-dom-root--portrait .mp .mp-dot { width: 15px; height: 15px; }
.sim-dom-root--portrait .mp .mp-plane { order: 4; align-self: center; }
.sim-dom-root--portrait .mp .mp-long { display: none; }
.sim-dom-root--portrait .mp .mp-act { order: 2; display: flex; align-items: center; gap: 10px; }
.sim-dom-root--portrait .mp .mp-read { flex: 1 1 auto; gap: 8px; }
.sim-dom-root--portrait .mp .mp-k { display: none; }
.sim-dom-root--portrait .mp .mp-t { font-size: 28px; padding: 2px 10px; }
.sim-dom-root--portrait .mp .mp-btns { flex: none; }
.sim-dom-root--portrait .mp .mp-btns .mp-go { min-width: 0; width: 104px; padding: 6px 8px; font-size: 17px; }
.sim-dom-root--portrait .mp .mp-say { order: 3; font-size: 16px; padding: 6px 10px; border-left-width: 6px; min-height: 0; }
.mp b.mp-m { color: var(--sim-series-6-ink, var(--sim-series-6)); }
.mp .mp-then { font-size: 20px; color: var(--sim-label-muted); }
.sim-dom-root--portrait .mp .mp-t { font-size: 22px; white-space: normal; line-height: 1.15; }
.sim-dom-root--portrait .mp .mp-then { font-size: 16px; }
`;

export class MirrorPuzzleGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Place the image of the point after the reflection each round names: in the x-axis, in the y-axis or in the origin.' } };
  static ARIA_LABEL = 'Reflect the point. A coordinate plane with equal units, x and y from -5 to 5. Each of six rounds shows a point P and names a mirror, lit on the plane: the x-axis, the y-axis or the origin; the last two rounds name two mirrors in a row. Tap the image of P, or use the arrow keys, then press Check. A wrong point gets a hint that names the slip, such as the wrong axis or only one sign changed for the origin. A right answer shows the join from P to its image, the same distance on each side of the mirror.';

  async setup() {
    await super.setup();
    mountGame(this, { css: SIM_SVG_CSS + COORD_CAST_CSS + CSS, check: false, html: this._skeleton(), onResize: () => this._refit() });
    const gm = this.root.querySelector('.mp');
    const pl = this.root.querySelector('.mp-plane');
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
    const dots = ROUNDS.map(() => '<span class="mp-dot"></span>').join('');
    return '<div class="gm mp">'
      + '<div class="mp-main">'
      + '<div class="mp-plane sv-stage" tabindex="0" role="application" aria-label="Plane: tap a grid point, or use the arrow keys"></div>'
      + '<div class="mp-side">'
      + '<div class="gm-head"><p class="kicker">Challenge</p><h2 class="mp-title" aria-live="polite"></h2></div>'
      + `<div class="mp-dots" aria-hidden="true">${dots}<span class="mp-n"></span></div>`
      + '<div class="mp-act">'
      + '<div class="mp-read"><span class="mp-k">Mirror</span><span class="mp-t"></span></div>'
      + '<div class="mp-btns"><button type="button" class="tap btn mp-go mp-check" data-act="check">Check</button>'
      + '<button type="button" class="tap btn mp-go mp-next" data-act="next" hidden>Next round</button></div>'
      + '</div>'
      + '<p class="mp-say" aria-live="polite"></p>'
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
    const svg = this.root.querySelector('.mp-plane svg');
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

  /** Judge the tapped point against the image computed from P and the round's mirrors. */
  _judge() {
    const R = ROUNDS[this._round], P = R.P, p = this._pick;
    if (!p) return { kind: 'none' };
    if (same(p, chain(P, R.m))) return { kind: 'right' };
    if (same(p, P)) return { kind: 'self' };
    if (R.m.length === 2) {
      if (same(p, refl(P, R.m[1]))) return { kind: 'lastOnly' };
      if (same(p, refl(P, R.m[0]))) return { kind: 'firstOnly' };
      return { kind: 'other' };
    }
    const m = R.m[0];
    if (m === 'O') {
      if (same(p, refl(P, 'x')) || same(p, refl(P, 'y'))) return { kind: 'oneSign' };
      return { kind: 'other' };
    }
    if (same(p, refl(P, m === 'x' ? 'y' : 'x'))) return { kind: 'wrongAxis' };
    if (same(p, refl(P, 'O'))) return { kind: 'bothSigns' };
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
    this.root.querySelector('.mp-plane')?.focus?.({ preventScroll: true });
  }

  checkObjective() { return this._won.every(Boolean) ? { ok: true } : null; }

  testState() {
    const R = ROUNDS[this._round];
    return { round: this._round + 1, P: R.P.slice(), mirrors: R.m.slice(), image: chain(R.P, R.m), pick: this._pick?.slice() ?? null,
      last: this._last?.kind ?? null, won: this._won.slice(), done: this._done };
  }

  /* ---- paint ------------------------------------------------------------ */

  _q$(sel) { return this.root?.querySelector(sel); }

  _paintAll() {
    if (!this._q$('.mp')) return;
    const R = ROUNDS[this._round];
    this._q$('.mp-title').innerHTML = this._done
      ? 'All six images are right'
      : `Round ${this._round + 1}: reflect P<span class="mp-long">${R.m.length === 2 ? ' twice' : ''}</span>`;
    this._q$('.mp-t').innerHTML = R.m.map((m) => `<b class="mp-m">${MSHORT[m]}</b>`).join('<span class="mp-then">, then </span>');
    this._q$('.mp-k').textContent = 'In the';
    this.root.querySelectorAll('.mp-dot').forEach((el, i) => {
      el.dataset.s = this._won[i] ? 'won' : i === this._round ? 'now' : '';
    });
    this._q$('.mp-n').textContent = `${this._won.filter(Boolean).length} of ${N}`;
    const won = this._won[this._round];
    this._q$('.mp-check').hidden = won;
    this._q$('.mp-next').hidden = !won || this._round >= N - 1;
    this._paintPlane();
    this._paintSay();
  }

  /** The named mirror, lit: an axis as a thick series-6 line over it, the origin as a ring. */
  _mirror(f, m) {
    const c = `var(--sim-series-${TONE.mirror})`;
    if (m === 'O') {
      const O = f.toPx(0, 0);
      return `<circle cx="${n1(O.x)}" cy="${n1(O.y)}" r="${n1(f.unit * 0.45)}" style="fill:${c};fill-opacity:0.22;stroke:${c};stroke-width:4"/>`;
    }
    const a = m === 'x' ? f.toPx(f.x0, 0) : f.toPx(0, f.y0), b = m === 'x' ? f.toPx(f.x1, 0) : f.toPx(0, f.y1);
    const d = `M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}`;
    return `<path d="${d}" style="fill:none;stroke:${c};stroke-width:14;stroke-linecap:round;opacity:0.25"/>`
      + `<path d="${d}" style="fill:none;stroke:${c};stroke-width:5;stroke-linecap:round"/>`;
  }

  _paintPlane() {
    const box = this._q$('.mp-plane');
    if (!box) return;
    const f = this._frame();
    this._f = f;
    const T = f.text, PT = this._portrait();
    const R = ROUNDS[this._round], won = this._won[this._round], j = this._last, p = this._pick;
    const W = PT ? f.rect.w : Math.ceil(f.plot.x + f.plot.w + 44), H = Math.round(f.plot.y + f.plot.h + 26);
    const size = T.label + 2;
    // The joins of a solved round: tags keep off them, and a tick number a join crosses is cleared.
    const joins = [];
    if (won) { let a = R.P; for (const m of R.m) { const b = refl(a, m); joins.push({ P: a, Q: b }); a = b; } }
    const hide = { x: [], y: [] };
    for (const { P: a, Q: b } of joins) {
      if (a[0] === b[0] && a[1] * b[1] < 0) hide.x.push(a[0]);
      if (a[1] === b[1] && a[0] * b[0] < 0) hide.y.push(a[1]);
    }
    let svg = plane(f, { hideNumbers: hide });
    svg += R.m.map((m) => this._mirror(f, m)).join('');
    const boxes = [...tickBoxes(f), ...joins];
    const chip = (name, q, o) => { const c = pointChip(f, name, q[0], q[1], { size, r: 9, avoid: [...boxes], ...o }); if (c.box) boxes.push(c.box); return c.svg; };
    if (won) {
      // The joins, one per mirror, with equal-distance ticks (kit mirrorSvg; tags drawn by pointChip below).
      let from = R.P;
      R.m.forEach((m, i) => {
        svg += mirrorSvg(f, m, from, { mirror: false, tags: false, tone: i === R.m.length - 1 ? 'good' : TONE.point });
        from = refl(from, m);
      });
      svg += chip('P', R.P, {});
      if (R.m.length === 2) svg += chip('P\u2032', refl(R.P, R.m[0]), { coords: false });
      svg += chip(R.m.length === 2 ? 'P\u2033' : 'P\u2032', chain(R.P, R.m), { tone: 'good' });
    } else {
      svg += chip('P', R.P, {});
      if (p) {
        const judged = !!j && j.kind !== 'none';
        svg += chip('', p, { tone: judged ? 'bad' : TONE.point, coords: judged, drag: !judged });
      }
    }
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${svg}</svg>`;
  }

  _paintSay() {
    const el = this._q$('.mp-say');
    if (!el) return;
    const R = ROUNDS[this._round], P = R.P, j = this._last, p = this._pick, img = chain(P, R.m);
    let tone = 'calm', say;
    if (this._done) { tone = 'good'; say = 'All six images are right. One mirror at a time, the same distance on the other side.'; }
    else if (this._won[this._round]) {
      tone = 'good';
      say = R.m.length === 1
        ? `Right: ${RULE[R.m[0]].split(':')[0]}. P${pt(P)} goes to P\u2032${pt(img)}.`
        : `Right: P${pt(P)} goes to P\u2032${pt(refl(P, R.m[0]))} in ${MNAME[R.m[0]]}, then to P\u2033${pt(img)} in ${MNAME[R.m[1]]}.`;
    }
    else if (!j) say = p ? 'Press Check when your point is in place.' : 'Tap where the image of P lands, or use the arrow keys. Then press Check.';
    else {
      tone = 'bad';
      const you = `You placed ${pt(p)}.`, m0 = R.m[0], m1 = R.m[1];
      if (j.kind === 'none') { tone = 'calm'; say = 'Tap a point on the grid first.'; }
      else if (j.kind === 'self') say = 'That is P itself. Its image is on the other side of the mirror, the same distance away.';
      else if (j.kind === 'wrongAxis') say = `${you} That is the reflection in ${MNAME[m0 === 'x' ? 'y' : 'x']}. In ${MNAME[m0]}, ${RULE[m0].split(': ')[1]}.`;
      else if (j.kind === 'bothSigns') say = `${you} You changed both signs: that is the reflection in the origin. In ${MNAME[m0]}, ${RULE[m0].split(': ')[1]}.`;
      else if (j.kind === 'oneSign') say = `${you} You changed one sign only. ${RULE.O[0].toUpperCase()}${RULE.O.slice(1)}.`;
      else if (j.kind === 'lastOnly') say = `${you} That is P reflected in ${MNAME[m1]} only. First reflect P in ${MNAME[m0]}, then reflect that point in ${MNAME[m1]}.`;
      else if (j.kind === 'firstOnly') say = `${you} That is the first step only. Now reflect that point in ${MNAME[m1]} as well.`;
      else if (R.m.length === 2) say = `${you} One mirror at a time: first ${MNAME[m0]}, then ${MNAME[m1]}.`;
      else if (m0 === 'O') say = `${you} The image is as far from O as P is, on the opposite side: ${RULE.O.split(': ')[1]}.`;
      else say = `${you} Count how far P is from ${MNAME[m0]}; the image is the same distance on the other side.`;
    }
    el.dataset.tone = tone;
    el.innerHTML = say;
  }
}
