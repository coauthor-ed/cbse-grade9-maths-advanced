/**
 * VerticalLineGame - blk-l04-s08, mini-game@1, no beats. GameFrame board (model: L03/FunctionCheckGame.js).
 * Four rounds. Each shows ONE graph on its own plane (graph paper, equal units, fitted to the board) and a
 * dashed vertical line the learner drags left / right (drag anywhere on the plane, or the handle under the
 * line's foot; arrow keys on the handle, 0.5 a step). The meetings at the line's x are computed live with
 * meetingsAt and ringed; the status line reads "x = 2: meets twice".
 *   R1 points {(-2, 1), (-1, 3), (1, 3), (2, 0), (3, 2)}: function.
 *   R2 points {(-1, 2), (1, 1), (1, 3), (2, -1), (3, 0)}: not a function (x = 1).
 *   R3 the constant line y = 2 for x in [-4, 4]: function (it meets every vertical line at most once).
 *   R4 x = |y| for y in [-3, 3], a sideways V: not a function (any x in (0, 3]).
 * The verdict is computed: a graph fails when some vertical line (scanned in 0.5 steps) meets it twice or more.
 * Two buttons: Function / Not a function. "Not a function" counts only when the graph fails AND the line rests
 * where it meets the graph twice or more; otherwise (graph fails, line elsewhere) the status coaches "Leave the
 * line where it meets the graph twice." and no try is used. A round is right on the first or second try; after
 * two misses the answer shows (the line moves to a failing x, or the words for a function) and Next.
 * Completion: all four rounds right (first or second try): checkObjective returns { ok: true } only then and
 * the last right answer calls finishGame. A game with a missed round ends on a Try again (dead end, no win).
 * Narration focus ids: board (the picture), plane (the graph on its plane), vl (the vertical line),
 * fn-btn (Function), not-btn (Not a function).
 * Drive hooks: buttons .vl-fn (data-act fn), .vl-not (data-act not), .vl-next, .vl-again; handle .vl-handle;
 * methods setLine(x), tapFunction(), tapNot(), next(), again(); testState().
 * Colours are tokens only. ASCII only.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS } from 'simulations/base/kit/SimSvg.js';
import { pointSvg, meetingsAt, meetWords, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, TEXT, planeFor, plane, graph, endDot, vline, narr } from '../shared/RelCast.js';

const absAt = (k) => (k < -1e-9 || k > 3 + 1e-9 ? [] : Math.abs(k) < 1e-9 ? [0] : [k, -k]);
const ROUNDS = [
  { kind: 'pts', pts: [[-2, 1], [-1, 3], [1, 3], [2, 0], [3, 2]] },
  { kind: 'pts', pts: [[-1, 2], [1, 1], [1, 3], [2, -1], [3, 0]] },
  { kind: 'const', c: 2, from: -4, to: 4 },
  { kind: 'abs', top: 3 },
];
const N = ROUNDS.length;
const SNAP = 0.5;
/** Board svg sizes: landscape (left of the side column) and phone (320 design, 4 px padding). */
const BOARD = { side: { W: 600, H: 382 }, phone: { W: 312, H: 286 } };
const HANDLE = { side: 56, phone: 46 };

/** What the vertical line meets in round R: items for meetingsAt. */
function itemsOf(R) {
  if (R.kind === 'pts') return R.pts;
  if (R.kind === 'const') return { at: (k) => (k >= R.from - 1e-9 && k <= R.to + 1e-9 ? [R.c] : []) };
  return { at: absAt };
}
/** The data box the graph needs (before fitting the plane to the board). */
function boxOf(R) {
  if (R.kind === 'pts') {
    const xs = R.pts.map((p) => p[0]), ys = R.pts.map((p) => p[1]);
    return { x: [Math.min(...xs) - 1, Math.max(...xs) + 1], y: [Math.min(...ys) - 1, Math.max(...ys) + 1] };
  }
  if (R.kind === 'const') return { x: [R.from - 1, R.to + 1], y: [-1, R.c + 1] };
  return { x: [-1, R.top + 1], y: [-R.top - 1, R.top + 1] };
}
/** The verdict, computed: scan vertical lines across the graph's box in SNAP steps. failX = a failing x
 *  (integers first, so the coach names a whole number when there is one). */
function verdictOf(R) {
  const b = boxOf(R), items = itemsOf(R), fails = [];
  for (let k = b.x[0]; k <= b.x[1] + 1e-9; k += SNAP) if (meetingsAt(items, k).length >= 2) fails.push(+k.toFixed(6));
  const failX = fails.find((k) => Number.isInteger(k)) ?? fails[0] ?? null;
  return { fn: fails.length === 0, failX };
}
const n1 = (v) => (Math.round(v * 10) / 10).toString();

const CSS = `
.gm.fc { gap: 0; padding: 10px 18px 10px 12px; }
.fc .fc-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: ${BOARD.side.W}px minmax(0, 1fr); gap: 22px; align-items: start; }
.fc .fc-board { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: ${BOARD.side.H}px; }
.fc .fc-board svg { display: block; overflow: visible; }
.fc .vl-pic { position: relative; touch-action: pan-y; cursor: ew-resize; user-select: none; -webkit-user-select: none; }
.fc .vl-handle { position: absolute; width: ${HANDLE.side}px; height: ${HANDLE.side}px; padding: 0; margin: 0; border-radius: 50%; cursor: ew-resize;
                 display: flex; align-items: center; justify-content: center; touch-action: none; -webkit-tap-highlight-color: transparent;
                 border: 3px solid color-mix(in oklab, var(--sim-accent) 70%, var(--sim-label)); background: var(--sim-accent); color: var(--sim-bg-deep);
                 box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label)); }
.fc .vl-handle svg { width: 60%; height: 60%; }
.fc .vl-handle:focus { outline: none; }
.fc .vl-handle:focus-visible { outline: 4px solid var(--sim-label); outline-offset: 3px; }
.fc .fc-row { display: flex; flex-direction: column; gap: 14px; }
.fc .fc-side { display: flex; flex-direction: column; gap: 14px; min-width: 0; padding-top: 2px; }
.gm-quill .fc .gm-head, .gm-quill .fc .fc-dots { padding-right: 66px; }
.fc h2 { font-size: 24px; }
.fc .fc-dots { display: flex; align-items: center; gap: 8px; font-size: 17px; font-weight: 700; color: var(--sim-label-muted); }
.fc .fc-dot { width: 18px; height: 18px; border-radius: 50%; border: 2.5px solid var(--sim-stroke); background: var(--sim-bg-surface); }
.fc .fc-dot[data-s="now"] { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 30%, var(--sim-bg-surface)); }
.fc .fc-dot[data-s="won"] { border-color: var(--sim-good); background: var(--sim-good); }
.fc .fc-dot[data-s="lost"] { border-color: var(--sim-warning); background: var(--sim-bg-surface); border-style: dashed; }
.fc .fc-say { margin: 0; font-size: 24px; font-weight: 700; line-height: 1.3; color: var(--sim-label); padding: 8px 12px; min-height: 96px;
              border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); border-left: 8px solid var(--sim-stroke); }
.fc .fc-say[data-tone="good"] { border-left-color: var(--sim-good); }
.fc .fc-say[data-tone="coach"] { border-left-color: var(--sim-warning); }
.fc .fc-say[data-tone="live"] { border-left-color: var(--sim-accent); }
.fc .fc-btns { display: flex; gap: 12px; flex-wrap: wrap; }
.fc .fc-go { min-width: 170px; font-size: 19px; font-weight: 800; }
.fc .vl-fn, .fc .vl-not { border: 0; background: var(--sim-accent); color: var(--sim-bg-deep);
             box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label)); }
.fc .fc-go[hidden] { display: none; }

/* Phone: the status line (beside Quill), the two buttons, the board; round dots under the board. All above the action bar. */
.sim-dom-root--portrait .gm.fc { padding: 2px 4px 6px; gap: 0; }
.sim-dom-root--portrait .fc .gm-head { display: none; }
.sim-dom-root--portrait .fc .fc-main { display: flex; flex-direction: column; align-items: stretch; gap: 5px; }
.sim-dom-root--portrait .fc .fc-side, .sim-dom-root--portrait .fc .fc-row { display: contents; }
.sim-dom-root--portrait .fc .fc-say { order: 0; font-size: 16px; padding: 5px 10px; border-left-width: 6px; min-height: 62px; margin-right: 56px;
                                      display: flex; align-items: center; }
.sim-dom-root--portrait .fc .fc-btns { order: 1; flex-wrap: nowrap; gap: 8px; }
.sim-dom-root--portrait .fc .fc-go { min-width: 0; flex: 1 1 0; padding: 6px 4px; font-size: 16px; white-space: nowrap; }
.sim-dom-root--portrait .fc .fc-board { order: 2; min-height: 0; }
.sim-dom-root--portrait .fc .fc-dots, .gm-quill .sim-dom-root--portrait .fc .fc-dots { order: 3; gap: 5px; font-size: 16px; padding: 0 4px; }
.sim-dom-root--portrait .fc .fc-dot { width: 14px; height: 14px; }
.sim-dom-root--portrait .fc .vl-handle { width: ${HANDLE.phone}px; height: ${HANDLE.phone}px; }
`;

const GRIP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6L3 12L9 18Z M15 6L21 12L15 18Z" style="fill:currentColor"/></svg>';

export class VerticalLineGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Get all four rounds right: use the vertical line to decide if each graph is a function.' } };
  static ARIA_LABEL = 'Vertical line test. Four rounds, each one graph on a coordinate plane with a vertical line you can move left and right; the points where the line meets the graph are ringed and counted. Round 1: the points (-2, 1), (-1, 3), (1, 3), (2, 0), (3, 2). Round 2: the points (-1, 2), (1, 1), (1, 3), (2, -1), (3, 0). Round 3: the line y = 2 for x from -4 to 4. Round 4: x = |y| for y from -3 to 3, a V on its side. Tap Function if no vertical line meets the graph twice; if one does, leave the line there and tap Not a function. Two tries per round.';

  async setup() {
    await super.setup();
    mountGame(this, { css: SIM_SVG_CSS + REL_CAST_CSS + CSS, check: false, html: this._skeleton(), onResize: () => this._refit() });
    const gm = this.root.querySelector('.fc');
    this._onClickFn = (e) => {
      const b = e.target.closest?.('[data-act]');
      if (b) this._act(b.dataset.act);
    };
    gm?.addEventListener('click', this._onClickFn);
    this._bindDrag();
    this._resetGame();
    this._paintAll();
  }

  _refit() {
    const P = this._portrait();
    if (P === this._wasPortrait) return;
    this._wasPortrait = P;
    this._fresh = false;
    this._paintBoard();
  }

  resetChallenge() { super.resetChallenge?.(); this._resetGame(); this._paintAll(); }

  _resetGame() {
    this._round = 0;
    this._won = ROUNDS.map(() => false);
    this._state = ROUNDS.map(() => 'open');
    this._startRound();
    this._done = false;
  }

  _startRound() {
    this._miss = 0;
    this._last = null;
    this._fresh = true;
    this._lineX = null;   // set at paint: the plane's left side
  }

  _skeleton() {
    const dots = ROUNDS.map(() => '<span class="fc-dot"></span>').join('');
    return '<div class="gm fc"><div class="fc-main">'
      + '<div class="fc-board" data-narr="board"><div class="vl-pic sv-stage"></div></div>'
      + '<div class="fc-side">'
      + '<div class="gm-head"><p class="kicker">Challenge</p><h2 class="fc-title" aria-live="polite"></h2></div>'
      + '<div class="fc-row">'
      + `<div class="fc-dots" aria-hidden="true">${dots}<span class="fc-n"></span></div>`
      + '<div class="fc-btns">'
      + '<button type="button" class="tap btn fc-go vl-fn" data-act="fn" data-narr="fn-btn">Function</button>'
      + '<button type="button" class="tap btn fc-go vl-not" data-act="not" data-narr="not-btn">Not a function</button>'
      + '<button type="button" class="tap btn fc-go vl-next" data-act="next" hidden>Next round</button>'
      + '<button type="button" class="tap btn fc-go vl-again" data-act="again" hidden>Try again</button>'
      + '</div></div>'
      + '<p class="fc-say" aria-live="polite"></p>'
      + '</div></div></div>';
  }

  _portrait() { return !!this.root?.classList.contains('sim-dom-root--portrait'); }

  /* ---- the line --------------------------------------------------------- */

  _bindDrag() {
    const pic = this.root.querySelector('.vl-pic');
    if (!pic) return;
    this._dragging = false;
    const toX = (e) => {
      const svg = pic.querySelector('svg'), f = this._f;
      if (!svg || !f) return null;
      const r = svg.getBoundingClientRect(), D = this._dims();
      if (!r.width) return null;
      return f.vx((e.clientX - r.left) * (D.W / r.width));
    };
    this._onDown = (e) => {
      if (e.button != null && e.button > 0) return;
      const x = toX(e);
      if (x == null) return;
      this._dragging = true;
      try { pic.setPointerCapture?.(e.pointerId); } catch (_) { /* no capture */ }
      this.setLine(x);
    };
    this._onMove = (e) => { if (this._dragging) { const x = toX(e); if (x != null) this.setLine(x); } };
    this._onUp = () => { this._dragging = false; };
    this._onKey = (e) => {
      if (!e.target.closest?.('.vl-handle')) return;
      const s = SNAP * (e.shiftKey ? 2 : 1);
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { this.setLine(this._lineX - s); e.preventDefault(); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { this.setLine(this._lineX + s); e.preventDefault(); }
    };
    pic.addEventListener('pointerdown', this._onDown);
    pic.addEventListener('pointermove', this._onMove);
    pic.addEventListener('pointerup', this._onUp);
    pic.addEventListener('pointercancel', this._onUp);
    pic.addEventListener('keydown', this._onKey);
  }

  /** Move the line to x (snapped to 0.5, kept inside the plane). Clears a stale coach line in an open round. */
  setLine(x) {
    const f = this._f;
    if (!f || !Number.isFinite(x)) return this.testState();
    const k = Math.max(f.x0 + SNAP, Math.min(f.x1 - SNAP, Math.round(x / SNAP) * SNAP)) + 0;
    if (k === this._lineX) return this.testState();
    this._lineX = k;
    if (this._state[this._round] === 'open') this._last = null;
    this._paintLine();
    this._paintSay();
    return this.testState();
  }

  _meets(k = this._lineX) { return k == null ? 0 : meetingsAt(itemsOf(ROUNDS[this._round]), k).length; }

  /* ---- play ------------------------------------------------------------- */

  _act(a) {
    if (a === 'fn') this.tapFunction();
    else if (a === 'not') this.tapNot();
    else if (a === 'next') this.next();
    else if (a === 'again') this.again();
  }

  tapFunction() { return this._answer(true); }
  tapNot() { return this._answer(false); }

  _answer(saysFn) {
    const i = this._round, R = ROUNDS[i];
    if (this._done || this._state[i] !== 'open') return this.testState();
    const V = verdictOf(R);
    if (!saysFn && !V.fn && this._meets() < 2) {
      // Right idea, but the line is not resting on the evidence: no try used.
      this._last = { kind: 'leave' };
      this._paintSay();
      return this.testState();
    }
    if (saysFn === V.fn) {
      this._state[i] = 'right';
      this._won[i] = true;
      this._last = { kind: saysFn ? 'right-fn' : 'right-not', k: this._lineX };
      this.quill?.perform?.('hop');
    } else {
      this._miss++;
      this._last = { kind: saysFn ? 'fn-wrong' : 'not-wrong', k: V.failX };
      if (this._miss >= 2) {
        this._state[i] = 'shown';
        if (!V.fn) this._lineX = V.failX;
      }
    }
    if (this._state[i] !== 'open' && i === N - 1) this._done = true;
    this._paintAll();
    if (this._done && this._won.every(Boolean)) finishGame(this);
    return this.testState();
  }

  next() {
    if (this._state[this._round] === 'open' || this._round >= N - 1) return this.testState();
    this._round++;
    this._startRound();
    this._paintAll();
    return this.testState();
  }

  /** Dead end: start the four rounds again. */
  again() {
    if (!this._done || this._won.every(Boolean)) return this.testState();
    this._resetGame();
    this._paintAll();
    return this.testState();
  }

  checkObjective() { return this._won.every(Boolean) ? { ok: true } : null; }

  testState() {
    const R = ROUNDS[this._round], V = verdictOf(R);
    return { round: this._round + 1, kind: R.kind, fn: V.fn, failX: V.failX, lineX: this._lineX, meets: this._meets(),
      state: this._state[this._round], misses: this._miss, last: this._last?.kind ?? null,
      won: this._won.slice(), done: this._done, solved: !!this.solved };
  }

  /* ---- paint ------------------------------------------------------------ */

  _q$(sel) { return this.root?.querySelector(sel); }
  _dims() { return this._portrait() ? BOARD.phone : BOARD.side; }

  _paintAll() {
    if (!this._q$('.fc')) return;
    const i = this._round, st = this._state[i], allWon = this._won.every(Boolean);
    this._q$('.fc-title').textContent = this._done && allWon ? 'All four graphs are right' : `Round ${i + 1} of ${N}: function or not?`;
    this.root.querySelectorAll('.fc-dot').forEach((el, k) => {
      el.dataset.s = this._won[k] ? 'won' : this._state[k] === 'shown' ? 'lost' : k === i && !this._done ? 'now' : '';
    });
    this._q$('.fc-n').textContent = this._portrait() ? `Round ${i + 1} of ${N}` : `${this._won.filter(Boolean).length} of ${N}`;
    this._q$('.vl-fn').hidden = st !== 'open';
    this._q$('.vl-not').hidden = st !== 'open';
    this._q$('.vl-next').hidden = st === 'open' || i >= N - 1;
    this._q$('.vl-again').hidden = !(this._done && !allWon);
    this._paintBoard();
    this._paintSay();
  }

  /** The plane of round R fitted to the board (equal units), with room under it for the handle. */
  _frame() {
    const PT = this._portrait(), D = this._dims(), b = boxOf(ROUNDS[this._round]);
    const st = { W: D.W, portrait: PT };
    const h = D.H - HANDLE[PT ? 'phone' : 'side'] * 0.62;
    return planeFor(st, b.x, b.y, { h, ph: h, fit: 'widen', tick: { side: 24, phone: 17 }, labelEvery: 2, text: TEXT });
  }

  _paintBoard() {
    const box = this._q$('.vl-pic');
    if (!box) return;
    const PT = this._portrait(), D = this._dims(), R = ROUNDS[this._round];
    const f = this._frame();
    this._f = f;
    if (this._lineX == null) this._lineX = f.x0 + SNAP;
    this._lineX = Math.max(f.x0 + SNAP, Math.min(f.x1 - SNAP, this._lineX));
    const d = this._fresh ? 0.15 : null;
    this._fresh = false;
    const r = PT ? 6.5 : 8;
    let g = plane(f);
    if (R.kind === 'pts') {
      g += R.pts.map((P, j) => {
        const dot = pointSvg(f, P[0], P[1], { tone: 1, r, lit: true });
        return d == null ? dot : `<g class="spl-pop" style="--d:${n1(d + j * 0.22)}s">${dot}</g>`;
      }).join('');
    } else if (R.kind === 'const') {
      g += graph(f, () => R.c, { from: R.from, to: R.to, ends: false, draw: d });
      const ends = endDot(f, R.from, R.c, { r }) + endDot(f, R.to, R.c, { r });
      g += d == null ? ends : `<g class="spl-in" style="--d:${n1(d + 0.6)}s">${ends}</g>`;
    } else {
      g += graph(f, (x) => x, { from: 0, to: R.top, ends: false, draw: d });
      g += graph(f, (x) => -x, { from: 0, to: R.top, ends: false, draw: d });
      const ends = endDot(f, R.top, R.top, { r }) + endDot(f, R.top, -R.top, { r });
      g += d == null ? ends : `<g class="spl-in" style="--d:${n1(d + 0.6)}s">${ends}</g>`;
    }
    box.innerHTML = `<svg viewBox="0 0 ${D.W} ${D.H}" width="${D.W}" height="${D.H}" role="img" aria-label="${this._aria()}">`
      + narr('plane', g) + '<g class="vl-layer"></g></svg>'
      + `<button type="button" class="vl-handle" role="slider" aria-label="The vertical line: x" aria-valuemin="${f.x0 + SNAP}" aria-valuemax="${f.x1 - SNAP}">${GRIP}</button>`;
    this._paintLine();
  }

  _aria() {
    const R = ROUNDS[this._round];
    if (R.kind === 'pts') return 'The points ' + R.pts.map(([x, y]) => `(${x}, ${y})`).join(', ');
    if (R.kind === 'const') return `The line y = ${R.c} for x from ${R.from} to ${R.to}`;
    return `x = |y| for y from -${R.top} to ${R.top}`;
  }

  /** The line layer and the handle only (cheap: runs on every drag step). */
  _paintLine() {
    const layer = this._q$('.vl-layer'), h = this._q$('.vl-handle'), f = this._f;
    if (!layer || !f) return;
    const PT = this._portrait(), k = this._lineX;
    layer.innerHTML = vline(f, k, { items: itemsOf(ROUNDS[this._round]), count: false, label: false, r: PT ? 11 : 14, narr: 'vl' });
    if (h) {
      const s = HANDLE[PT ? 'phone' : 'side'], D = this._dims();
      const cx = f.px(k), top = Math.min(f.plot.y + f.plot.h + 4, D.H - s);
      h.style.left = `${n1(cx - s / 2)}px`;
      h.style.top = `${n1(top)}px`;
      h.setAttribute('aria-valuenow', String(k));
      h.setAttribute('aria-valuetext', `x = ${fmtCoord(k)}, ${meetWords(this._meets())}`);
    }
  }

  _paintSay() {
    const el = this._q$('.fc-say');
    if (!el) return;
    const i = this._round, st = this._state[i], j = this._last, V = verdictOf(ROUNDS[i]);
    const live = `x = ${fmtCoord(this._lineX ?? 0)}: ${meetWords(this._meets())}`;
    const tail = i < N - 1 || this._won.every(Boolean) ? '' : ` ${this._won.filter(Boolean).length} of ${N} right: get all four to win.`;
    let tone = 'live', say = live;
    if (this._done && this._won.every(Boolean)) { tone = 'good'; say = 'All four right. A graph is a function when no vertical line meets it twice.'; }
    else if (st === 'right') {
      tone = 'good';
      say = j.kind === 'right-fn' ? 'Yes: no vertical line meets it twice.' : `Yes: x = ${fmtCoord(j.k)} has two images.`;
      say += tail;
    } else if (st === 'shown') {
      tone = 'coach';
      say = V.fn ? 'The answer: Function. Every vertical line meets it once at most.'
        : `The answer: not a function. At x = ${fmtCoord(V.failX)} the line meets it twice.`;
      say += tail;
    } else if (j) {
      tone = 'coach';
      if (j.kind === 'leave') say = 'Leave the line where it meets the graph twice.';
      else if (j.kind === 'fn-wrong') say = `Look again: at x = ${fmtCoord(j.k)} the line meets it twice.`;
      else say = 'Every vertical line meets this graph once at most.';
    }
    el.dataset.tone = tone;
    el.textContent = say;
  }
}
