/**
 * LaserTriangleGame (file name kept; on screen "Where does it cut the axes?") - blk-l07-s08, mini-game@1, no beats.
 * GameFrame board. Six rounds on one coordinate plane (x -5..6, y -5..6 on a phone; x -6..13 on the side panel;
 * equal units; the aria labels state the range of the orientation shown). Each round gives a line in general form Ax + By + C = 0:
 *   2x + 3y - 6 = 0, x - 2y + 4 = 0, 3x + 2y + 6 = 0, 4x - 3y - 12 = 0, x + y - 5 = 0, 5x - 2y + 10 = 0.
 * The line is NOT drawn (that would give the answer away). The learner taps the x-axis where the line cuts it,
 * then the y-axis (a tap snaps to the nearer axis, a whole unit; tapping again moves that mark; arrow keys too).
 * The axis still to tap is lit. Check judges both marks against the round's own numbers (x = -C/A, y = -C/B):
 *   right   both cuts right: the line draws through them, the triangle it cuts off with the axes shades
 *           (kit cutTriangleSvg) and the side card works its area, 1/2 x |a| x |b|, from the two cuts
 *   a slip  the two cuts swapped (-C/B on the x-axis), a sign lost (the size right, the sign not), one cut
 *           right and the other not, otherwise "put y = 0, then x = 0". Each nudge names it in one kind line.
 * The win is all six rounds right (checkObjective null until then). Colours are tokens only. ASCII only.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS } from 'simulations/base/kit/SimSvg.js';
import { lineThroughSvg, cutTriangleSvg, mathSvg, tickBoxes } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, COORD_CAST_CSS, planeFor, plane, pointChip } from '../shared/CoordCast.js';

const MINUS = '\u2212';
const TIMES = '\u00d7';
const XR = [-5, 6], YR = [-5, 6];          // the phone
const XR_WIDE = [-6, 13];                  // the side panel: the same height, more paper to the right
const PLANE_W = 680;
/** [A, B, C] of Ax + By + C = 0 (A, B not 0; both cuts whole numbers inside the phone range). */
const ROUNDS = [[2, 3, -6], [1, -2, 4], [3, 2, 6], [4, -3, -12], [1, 1, -5], [5, -2, 10]];
const N = ROUNDS.length;
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const num = (v) => (v < 0 ? MINUS + Math.abs(v) : String(v));
/** The cuts of a round: x = -C/A on the x-axis, y = -C/B on the y-axis. */
const cuts = (R) => ({ a: -R[2] / R[0], b: -R[2] / R[1] });

/** Kit maths source for a sum of terms like 2x - 3y + 6 (coefficient 1 written as the bare letter). */
function terms(list) {
  let s = '';
  list.forEach(([k, v]) => {
    if (k === 0) return;
    const mag = Math.abs(k), body = v ? `${mag === 1 ? '' : mag}${v}` : String(mag);
    s += s ? (k < 0 ? ` - ${body}` : ` + ${body}`) : (k < 0 ? `-${body}` : body);
  });
  return s || '0';
}
const eqSrc = (R) => `${terms([[R[0], 'x'], [R[1], 'y'], [R[2], '']])} = 0`;
/** The same as HTML text with real minus signs. */
const eqHtml = (src) => src.replace(/-/g, MINUS).replace(/([xy])/g, '<i>$1</i>');

const CSS = `
.gm.ct { gap: 0; padding: 10px 18px 10px 12px; }
.ct h2 { font-size: 23px; }
.ct .kicker { font-size: 19px; }
.ct i { font-style: italic; }
.ct .ct-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 20px; align-items: start; }
.ct .ct-plane { outline: none; touch-action: none; cursor: crosshair; border-radius: var(--sim-radius-md); }
.ct .ct-plane svg { display: block; }
.ct .ct-plane:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.ct .ct-side { display: flex; flex-direction: column; gap: 12px; min-width: 0; padding-top: 2px; }
.ct .ct-side .gm-head { order: 0; }
.ct .ct-dots { order: 1; }
.ct .ct-read { order: 2; }
.ct .ct-btns { order: 3; }
.ct .ct-say { order: 4; }
.gm-quill .ct .gm-head, .gm-quill .ct .ct-dots { padding-right: 66px; }
.ct .ct-dots { display: flex; align-items: center; gap: 8px; font: 800 18px/1 var(--sim-font); color: var(--sim-label-muted); }
.ct .ct-dot { width: 18px; height: 18px; border-radius: 50%; border: 2.5px solid var(--sim-stroke); background: var(--sim-bg-surface); }
.ct .ct-dot[data-s="now"] { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 30%, var(--sim-bg-surface)); }
.ct .ct-dot[data-s="won"] { border-color: var(--sim-good); background: var(--sim-good); }
.ct .ct-read { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.ct .ct-eq, .ct .ct-area { flex: none; width: auto; }
.ct .ct-area:empty { display: none; }
.ct .ct-say { margin: 0; font-size: 18px; font-weight: 700; line-height: 1.35; color: var(--sim-label); padding: 7px 12px; min-height: 52px;
              border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); border-left: 8px solid var(--sim-stroke); }
.ct .ct-say[data-tone="good"] { border-left-color: var(--sim-good); }
.ct .ct-say[data-tone="bad"] { border-left-color: var(--sim-bad); }
.ct .ct-say[data-tone="calm"] { color: var(--sim-label-muted); }
.ct .ct-btns { display: flex; gap: 12px; }
.ct .ct-go { min-width: 160px; font-size: 18px; font-weight: 800; }
.ct .ct-check { border: 0; background: var(--sim-accent); color: var(--sim-bg-deep);
                box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label)); }
.ct .ct-go[hidden] { display: none; }

/* Phone: a short title, the dots, the equation, Check, the hint, then the plane.
   The app puts the game's top near y 370 at 390 x 844, so Check sits above the plane, in view on landing. */
.sim-dom-root--portrait .gm.ct { padding: 2px 4px 6px; gap: 0; }
.sim-dom-root--portrait .ct h2 { font-size: 19px; line-height: 1.2; }
.sim-dom-root--portrait .ct .kicker { font-size: 17px; }
.sim-dom-root--portrait .ct .ct-main { display: flex; flex-direction: column; gap: 6px; }
.sim-dom-root--portrait .ct .ct-side { display: contents; }
.sim-dom-root--portrait .ct .gm-head { order: 0; }
.sim-dom-root--portrait .ct .ct-dots { order: 1; font-size: 17px; gap: 6px; }
.sim-dom-root--portrait .ct .ct-dot { width: 15px; height: 15px; }
.sim-dom-root--portrait .ct .ct-plane { order: 5; align-self: center; }
.sim-dom-root--portrait .ct .ct-long { display: none; }
.sim-dom-root--portrait .ct .ct-read { order: 2; gap: 8px; }
.sim-dom-root--portrait .ct .ct-btns { order: 3; }
.sim-dom-root--portrait .ct .ct-btns .ct-go { min-width: 0; width: 140px; padding: 6px 8px; font-size: 17px; }
.sim-dom-root--portrait .ct .ct-say { order: 4; font-size: 16px; padding: 6px 10px; border-left-width: 6px; min-height: 0; }
`;

export class LaserTriangleGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Each round gives a line in general form. Tap where it cuts the x-axis and the y-axis to show the triangle it cuts off with the axes.' } };
  static ARIA_LABEL = 'Where does it cut the axes? A coordinate plane with equal units. Each of six rounds gives a line in general form, such as 2x + 3y - 6 = 0; the line is not drawn. Tap the x-axis where the line cuts it, then the y-axis (a tap goes to the nearer axis; tap again to move it), or use the arrow keys, then press Check. A right pair draws the line and shades the triangle it cuts off with the axes, with its area. A wrong pair gets a hint that names the slip, such as the two cuts swapped or a sign lost.';

  async setup() {
    await super.setup();
    mountGame(this, { css: SIM_SVG_CSS + COORD_CAST_CSS + CSS, check: false, html: this._skeleton(), onResize: () => this._refit() });
    const gm = this.root.querySelector('.ct');
    const pl = this.root.querySelector('.ct-plane');
    this._onClickFn = (e) => {
      const b = e.target.closest?.('[data-act]');
      if (b) this._act(b.dataset.act);
    };
    this._pd = (e) => { this._hitPlane(e); };
    this._onKeyFn = (e) => {
      const k = e.key;
      if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); this.tapX((this._xm ?? 0) + (k === 'ArrowRight' ? 1 : -1)); }
      else if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); this.tapY((this._ym ?? 0) + (k === 'ArrowUp' ? 1 : -1)); }
      else if (k === 'Enter') { e.preventDefault(); this._act(this._won[this._round] ? 'next' : 'check'); }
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
    const xr = this._xr();
    if (this._xm != null) this._xm = Math.max(xr[0], Math.min(xr[1], this._xm));
    this._paintPlane();
  }

  resetChallenge() { super.resetChallenge?.(); this._resetGame(); this._paintAll(); }

  _resetGame() {
    this._round = 0;
    this._won = ROUNDS.map(() => false);
    this._xm = null;
    this._ym = null;
    this._last = null;
    this._done = false;
  }

  _skeleton() {
    const dots = ROUNDS.map(() => '<span class="ct-dot"></span>').join('');
    return '<div class="gm ct">'
      + '<div class="ct-main">'
      + '<div class="ct-plane sv-stage" tabindex="0" role="application" aria-label="Plane: tap the x-axis, then the y-axis; arrow keys move the marks"></div>'
      + '<div class="ct-side">'
      + '<div class="gm-head"><p class="kicker">Challenge</p><h2 class="ct-title" aria-live="polite"></h2></div>'
      + `<div class="ct-dots" aria-hidden="true">${dots}<span class="ct-n"></span></div>`
      + '<div class="ct-read"><div class="ct-eq sv-stage"></div><div class="ct-area sv-stage" aria-live="polite"></div></div>'
      + '<div class="ct-btns"><button type="button" class="tap btn ct-go ct-check" data-act="check">Check</button>'
      + '<button type="button" class="tap btn ct-go ct-next" data-act="next" hidden>Next round</button></div>'
      + '<p class="ct-say" aria-live="polite"></p>'
      + '</div></div></div>';
  }

  /* ---- input ------------------------------------------------------------ */

  _portrait() { return !!this.root?.classList.contains('sim-dom-root--portrait'); }
  _xr() { return this._portrait() ? XR : XR_WIDE; }

  _frame() {
    return this._portrait()
      ? planeFor({ W: 312, portrait: true }, XR, YR, { labelEvery: 2, tick: { side: 24, phone: 22 } })
      : planeFor({ W: PLANE_W, portrait: false }, XR_WIDE, YR, { h: 365, alignX: 0, labelEvery: 2, tick: { side: 24, phone: 22 } });
  }

  /** A tap goes to the nearer axis (in px), as a whole unit along it. */
  _hitPlane(e) {
    const svg = this.root.querySelector('.ct-plane svg');
    const f = this._f;
    if (!svg || !f || this._won[this._round]) return false;
    const m = svg.getScreenCTM?.();
    if (!m) return false;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const P = f.plot, slop = 24;
    if (pt.x < P.x - slop || pt.x > P.x + P.w + slop || pt.y < P.y - slop || pt.y > P.y + P.h + slop) return false;
    const O = f.toPx(0, 0), d = f.toData(pt.x, pt.y);
    if (Math.abs(pt.y - O.y) <= Math.abs(pt.x - O.x)) this.tapX(d.x);
    else this.tapY(d.y);
    return true;
  }

  /** Put the x-axis mark at (x, 0), a whole unit inside the plane. For the pointer, the keys and tests alike. */
  tapX(x) {
    if (this._won[this._round]) return this.testState();
    const xr = this._xr();
    this._xm = Math.max(xr[0], Math.min(xr[1], Math.round(x)));
    this._last = null;
    this._paintPlane();
    this._paintSay();
    return this.testState();
  }

  /** Put the y-axis mark at (0, y). */
  tapY(y) {
    if (this._won[this._round]) return this.testState();
    this._ym = Math.max(YR[0], Math.min(YR[1], Math.round(y)));
    this._last = null;
    this._paintPlane();
    this._paintSay();
    return this.testState();
  }

  _act(a) {
    if (a === 'check') this.check();
    else if (a === 'next') this._next();
  }

  _judge() {
    const { a, b } = cuts(ROUNDS[this._round]), x = this._xm, y = this._ym;
    if (x == null || y == null) return { kind: 'missing' };
    if (x === a && y === b) return { kind: 'right' };
    if (x === b && y === a) return { kind: 'swap' };
    const xs = x === -a, ys = y === -b;
    if ((xs || x === a) && (ys || y === b)) return { kind: 'sign', x: xs, y: ys };
    if (x === a) return { kind: 'xonly' };
    if (y === b) return { kind: 'yonly' };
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
    this._xm = null;
    this._ym = null;
    this._last = null;
    this._paintAll();
    this.root.querySelector('.ct-plane')?.focus?.({ preventScroll: true });
  }

  checkObjective() { return this._won.every(Boolean) ? { ok: true } : null; }

  testState() {
    const R = ROUNDS[this._round], { a, b } = cuts(R);
    return { round: this._round + 1, line: eqSrc(R), a, b, x: this._xm, y: this._ym,
      area: Math.abs(a * b) / 2, last: this._last?.kind ?? null, won: this._won.slice(), done: this._done };
  }

  /* ---- paint ------------------------------------------------------------ */

  _q$(sel) { return this.root?.querySelector(sel); }

  _paintAll() {
    if (!this._q$('.ct')) return;
    this._q$('.ct-title').innerHTML = this._done
      ? 'All six triangles are right'
      : `Round ${this._round + 1}: <span class="ct-long">tap </span>where the line cuts the axes`;
    this.root.querySelectorAll('.ct-dot').forEach((el, i) => {
      el.dataset.s = this._won[i] ? 'won' : i === this._round ? 'now' : '';
    });
    this._q$('.ct-n').textContent = `${this._won.filter(Boolean).length} of ${N}`;
    const won = this._won[this._round];
    this._q$('.ct-check').hidden = won;
    this._q$('.ct-next').hidden = !won || this._round >= N - 1;
    this._paintPlane();
    this._paintRead();
    this._paintSay();
  }

  _paintPlane() {
    const box = this._q$('.ct-plane');
    if (!box) return;
    const f = this._frame();
    this._f = f;
    const T = f.text, won = this._won[this._round], x = this._xm, y = this._ym;
    const W = f.rect.w, H = Math.round(f.bottom + 4);
    const hide = { x: x == null ? [] : [x], y: y == null ? [] : [y] };
    let svg = '';
    // The axis still to tap, lit in its role colour (x-axis first).
    const lit = won ? null : x == null ? 'x' : y == null ? 'y' : null;
    if (lit === 'x') {
      const a = f.toPx(f.x0, 0), b = f.toPx(f.x1, 0);
      svg += `<path d="M${n1(a.x)} ${n1(a.y)}H${n1(b.x)}" style="stroke:var(--sim-series-${TONE.x});stroke-width:12;stroke-opacity:0.35;stroke-linecap:round"/>`;
    } else if (lit === 'y') {
      const a = f.toPx(0, f.y0), b = f.toPx(0, f.y1);
      svg += `<path d="M${n1(a.x)} ${n1(a.y)}V${n1(b.y)}" style="stroke:var(--sim-series-${TONE.y});stroke-width:12;stroke-opacity:0.35;stroke-linecap:round"/>`;
    }
    if (won) {
      svg += cutTriangleSvg(f, { P: [x, 0], Q: [0, y] }, { area: false });
      svg += lineThroughSvg(f, [x, 0], [0, y], { tone: 'good', width: 5 });
    } else if (x != null && y != null && (x !== 0 || y !== 0)) {
      // The line through your two marks, dashed: it shows what the marks say, not the answer.
      svg += lineThroughSvg(f, [x, 0], [0, y], { tone: TONE.line2, width: 4, dash: true });
    }
    const avoid = x != null && y != null && (x !== 0 || y !== 0) ? [{ P: [x, 0], Q: [0, y] }] : [];
    // A tag never sits on the drawn line, and keeps GAP px from tick numbers, the O and the other tag.
    // Pass 1: a place clear of everything. Pass 2: a place in the tick row (x cut) or column (y cut), clear of the
    // line, the O and the other tag; the tick numbers it touches are hidden (the tag carries the cut there).
    const line = avoid.length ? [f.toPx(x, 0), f.toPx(0, y)] : null;
    const ticks = tickBoxes(f, { hideNumbers: hide });
    const oBox = tickBoxes(f, { numbers: false });
    const GAP = 6;
    const hit = (bx, o) => o.w != null && bx.x - GAP < o.x + o.w && bx.x + bx.w + GAP > o.x && bx.y - GAP < o.y + o.h && bx.y + bx.h + GAP > o.y;
    const clear = (bx, others, useTicks = true) => {
      if (!bx) return true;
      if (bx.x < f.rect.x || bx.x + bx.w > f.rect.x + f.rect.w || bx.y < f.rect.y || bx.y + bx.h > f.rect.y + f.rect.h) return false;
      if ([...others, ...oBox, ...(useTicks ? ticks : [])].some((o) => hit(bx, o))) return false;
      if (!line) return true;
      const [A, B] = line, side = (px, py) => Math.sign((B.x - A.x) * (py - A.y) - (B.y - A.y) * (px - A.x));
      const x0 = bx.x - GAP, x1 = bx.x + bx.w + GAP, y0 = bx.y - GAP, y1 = bx.y + bx.h + GAP;
      const c = [side(x0, y0), side(x1, y0), side(x0, y1), side(x1, y1)];
      return c.every((v) => v === c[0] && v !== 0);
    };
    const PLACES = {
      x: [['n', 'ne', 'nw', 's', 'se', 'sw'], ['s', 'sw', 'se', 'n', 'ne', 'nw']],
      y: [['e', 'w', 'ne', 'nw', 'se', 'sw'], ['w', 'nw', 'sw', 'e', 'ne', 'se']],
    };
    const tag = (px, py, tone, ax) => {
      const chip = (place) => pointChip(f, '', px, py, { tone, roles: false, avoid, place, size: T.label });
      const strict = PLACES[ax][0].map(chip).find((ch) => clear(ch.box, avoid));
      if (strict) return strict;
      const ch = PLACES[ax][1].map(chip).find((c) => clear(c.box, avoid, false)) ?? chip(undefined);
      if (ch.box) keep.push(ch.box);
      return ch;
    };
    const shown = { x: [], y: [] }, keep = [];
    if (x != null) { const p = tag(x, 0, TONE.x, 'x'); svg += p.svg; if (p.box) avoid.push(p.box); shown.x.push(x); }
    if (y != null) { const p = tag(0, y, TONE.y, 'y'); svg += p.svg; shown.y.push(y); }
    const marked = (v, ax) => shown[ax].some((w) => Math.abs(w - v) < 1e-9);
    // A tick number the drawn line runs over is hidden too (the line is drawn across the whole plot).
    const crossed = (b) => {
      if (!line || !b) return false;
      const [A, B] = line, side = (px, py) => Math.sign((B.x - A.x) * (py - A.y) - (B.y - A.y) * (px - A.x));
      const c = [side(b.x - 2, b.y - 2), side(b.x + b.w + 2, b.y - 2), side(b.x - 2, b.y + b.h + 2), side(b.x + b.w + 2, b.y + b.h + 2)];
      return !c.every((v) => v === c[0] && v !== 0);
    };
    svg = plane(f, { hideNumbers: (v, ax, b) => marked(v, ax) || keep.some((k) => b && hit(k, b)) || crossed(b) }) + svg;
    const xr = this._xr(), rng = `x from ${xr[0]} to ${xr[1]} and y from ${YR[0]} to ${YR[1]}`;
    box.setAttribute('aria-label', `Plane, equal units, ${rng}: tap the x-axis, then the y-axis; arrow keys move the marks`);
    this.root.setAttribute('aria-label', LaserTriangleGame.ARIA_LABEL.replace('equal units.', `equal units, ${rng}.`));
    box.innerHTML = `<svg viewBox="0 0 ${n1(W)} ${H}" width="${n1(W)}" height="${H}" aria-hidden="true">${svg}</svg>`;
  }

  _paintRead() {
    const R = ROUNDS[this._round], PT = this._portrait(), won = this._won[this._round];
    const size = PT ? 24 : 32;
    const card = (src, o = {}) => {
      const m = mathSvg(0, 0, src, { size: o.size ?? size, tone: o.tone });
      const pad = 10, w = Math.ceil(m.box.w + 2 * pad), h = Math.ceil(m.box.h + 2 * pad);
      const rim = o.lit ? 'stroke:var(--sim-accent);stroke-width:4' : 'stroke:var(--sim-stroke);stroke-width:2.5';
      const g = mathSvg(pad, pad - m.top, src, { size: o.size ?? size, tone: o.tone });
      return `<svg style="width:${w}px;height:${h}px" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><rect x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" rx="12" style="fill:var(--sim-bg-surface);${rim}"/>${g.svg}</svg>`;
    };
    this._q$('.ct-eq').innerHTML = card(eqSrc(R));
    const area = this._q$('.ct-area');
    if (won) {
      const { a, b } = cuts(R), A2 = Math.abs(a * b);
      const val = A2 % 2 === 0 ? String(A2 / 2) : `{${A2}/2}`;
      area.innerHTML = card(`area = {1/2} ${TIMES} ${Math.abs(a)} ${TIMES} ${Math.abs(b)} = ${val}`, { tone: TONE.cut, lit: true, size: PT ? 22 : 28 });
    } else area.innerHTML = '';
  }

  _paintSay() {
    const el = this._q$('.ct-say');
    if (!el) return;
    const R = ROUNDS[this._round], j = this._last, { a, b } = cuts(R);
    const onX = eqHtml(`${terms([[R[0], 'x'], [R[2], '']])} = 0`), onY = eqHtml(`${terms([[R[1], 'y'], [R[2], '']])} = 0`);
    let tone = 'calm', say;
    if (this._done) { tone = 'good'; say = 'All six triangles are right. Put y = 0 for the x-axis cut, and x = 0 for the y-axis cut.'; }
    else if (this._won[this._round]) { tone = 'good'; say = `Right: the line cuts the axes at (${num(a)}, 0) and (0, ${num(b)}).`; }
    else if (!j || j.kind === 'missing') {
      if (j) tone = 'bad';
      say = this._xm == null ? 'Tap the x-axis where the line cuts it.'
        : this._ym == null ? 'Now tap the y-axis where the line cuts it.'
          : 'Tap again to move a mark. Then press Check.';
    } else {
      tone = 'bad';
      if (j.kind === 'swap') say = `The two cuts are swapped. On the x-axis <i>y</i> = 0, so ${onX}: that gives <i>x</i>. On the y-axis <i>x</i> = 0.`;
      else if (j.kind === 'sign' && j.x && j.y) say = `Both signs are lost. Put <i>y</i> = 0: ${onX}. Move the number across: its sign changes. The same for <i>x</i> = 0.`;
      else if (j.kind === 'sign') say = `A sign is lost on the ${j.x ? 'x' : 'y'}-axis. ${j.x ? `Put <i>y</i> = 0: ${onX}` : `Put <i>x</i> = 0: ${onY}`}. Move the number across: its sign changes.`;
      else if (j.kind === 'xonly') say = `The x-axis cut is right. For the y-axis cut, put <i>x</i> = 0: ${onY}.`;
      else if (j.kind === 'yonly') say = `The y-axis cut is right. For the x-axis cut, put <i>y</i> = 0: ${onX}.`;
      else say = 'Put <i>y</i> = 0 to find where the line cuts the x-axis, and <i>x</i> = 0 for the y-axis.';
    }
    el.dataset.tone = tone;
    el.innerHTML = say;
  }
}
