/**
 * ShiftMatchGame - blk-l06-s08, mini-game@1, no beats. GameFrame board (model: L05/GraphRangeGame.js).
 * Four rounds. Each round: the target equation large at the top of the board; under it one plane on graph paper
 * (x -5..5, y -3..6, unequal units filling the board, one paper panel under it all; f.major 1000) with the base graph faint
 * (tone 1) and a bright copy of it (series 2) that the learner moves 1 unit per tap with four arrow buttons
 * (left, right, up, down; also the arrow keys). The copy's own equation is never shown; only its lowest point
 * (the corner of |x|) is a dot.
 *   R1 y = x^2 + 2        (dx 0, dy 2)
 *   R2 y = (x + 1)^2      (dx -1)
 *   R3 y = |x - 2|        (dx 2)
 *   R4 y = (x - 2)^2 - 1  (dx 2, dy -1)
 * The target move is computed: the target's lowest point is found by sampling its formula and compared with
 * the base graph's lowest point. Check compares the copy's (dx, dy) with it. On Check the target graph appears
 * dashed (series 4) with its lowest point ringed, right or wrong; on a miss it stays until the next move.
 * The status line gives the coach line computed from the error (sideways first, then up / down), or the move in
 * words when right. No move yet -> "Move the graph first" and no try used. Second try allowed; after two misses
 * the copy slides onto the target and Next shows.
 * Completion: all four rounds right (first or second try): checkObjective returns { ok: true } only then and
 * the last right Check calls finishGame. A game with a missed round ends on Try again (dead end, no win).
 * Narration focus ids: board (the picture), plane (the plane and graphs), target (the target equation),
 * copy (the moved graph), move-btns (the arrow buttons), check-btn (Check).
 * Drive hooks: buttons .sm-left .sm-right .sm-up .sm-down (data-act left|right|up|down), .sm-check (also
 * .fc-check, data-narr check-btn), .sm-next, .sm-again; methods moveTo(dx, dy), move(dir), check(), next(),
 * again(); testState().
 * Colours are tokens only. ASCII only.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS } from 'simulations/base/kit/SimSvg.js';
import { planeFrame, textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { REL_CAST_CSS, TEXT, plane, graph, narr } from '../shared/RelCast.js';

const MINUS = String.fromCharCode(0x2212), SQ = String.fromCharCode(0xb2);
const num = (v) => (v < 0 ? MINUS : '') + String(Math.abs(v));
const f1 = (v) => (+v).toFixed(1);
const units = (n) => `${Math.abs(n)} unit${Math.abs(n) === 1 ? '' : 's'}`;

const BASE = {
  sq: { fn: (x) => x * x, name: 'x' + SQ, form: (inner) => (inner === 'x' ? 'x' + SQ : '(' + inner + ')' + SQ), in: 'the bracket' },
  abs: { fn: (x) => Math.abs(x), name: '|x|', form: (inner) => '|' + inner + '|', in: 'the modulus' },
};

/** A round: y = base(x + k) + c, written as the book writes it. */
function roundOf(base, k, c) {
  const B = BASE[base];
  const inner = k === 0 ? 'x' : `x ${k < 0 ? MINUS : '+'} ${Math.abs(k)}`;
  const form = B.form(inner);
  const name = 'y = ' + form + (c === 0 ? '' : ` ${c < 0 ? MINUS : '+'} ${Math.abs(c)}`);
  const fn = (x) => B.fn(x + k) + c;
  return { base, k, c, inner, form, name, fn, B };
}
const ROUNDS = [roundOf('sq', 0, 2), roundOf('sq', 1, 0), roundOf('abs', -2, 0), roundOf('sq', -2, -1)];
const N = ROUNDS.length;

/** The lowest point of a graph, found by sampling its formula (never typed). */
function lowOf(fn) {
  let b = [0, Infinity];
  for (let i = -800; i <= 800; i++) { const x = i / 100, y = fn(x); if (y < b[1] - 1e-12) b = [x, y]; }
  return [Math.round(b[0] * 100) / 100, Math.round(b[1] * 100) / 100];
}
/** The move from the base graph to the target, computed from the two lowest points. */
const MOVE = ROUNDS.map((R) => {
  const a = lowOf(R.B.fn), b = lowOf(R.fn);
  return [b[0] - a[0], b[1] - a[1]];
});
const LIM = { x: [-4, 4], y: [-3, 4] };

/** The move in words: "2 units right and 1 unit down". */
function words(dx, dy) {
  const p = [];
  if (dx) p.push(`${units(dx)} ${dx > 0 ? 'right' : 'left'}`);
  if (dy) p.push(`${units(dy)} ${dy > 0 ? 'up' : 'down'}`);
  return p.length ? p.join(' and ') : 'nowhere';
}

/** Board svg sizes: landscape (left of the side column) and phone (320 design, 4 px padding). */
const BOARD = { side: { W: 690, H: 326 }, phone: { W: 312, H: 236 } };
/** The plane's x and y ranges (the brief's x -5..5 on both layouts; unequal units fill the board). */
const XR = [-5, 5], YR = [-3, 6];
const PAD_ICON = {
  left: 'M17 6 L7 15 L17 24 M8 15 L26 15', right: 'M13 6 L23 15 L13 24 M22 15 L4 15',
  up: 'M6 13 L15 4 L24 13 M15 5 L15 26', down: 'M6 17 L15 26 L24 17 M15 25 L15 4',
};
const PAD_WORD = { left: 'Move left', right: 'Move right', up: 'Move up', down: 'Move down' };

const CSS = `
.gm.fc { gap: 0; padding: 10px 18px 10px 12px; }
.fc .fc-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: ${BOARD.side.W}px minmax(0, 1fr); gap: 20px; align-items: start; }
.fc .fc-board { display: flex; flex-direction: column; align-items: center; gap: 4px; outline: none; }
.fc .fc-board:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; border-radius: 8px; }
.fc .fc-board svg { display: block; overflow: visible; }
.fc .sm-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; min-height: 50px; }
.fc .sm-target { font-size: 34px; font-weight: 800; color: var(--sim-label); white-space: nowrap; line-height: 1.2; padding: 2px 16px;
                 background: var(--sim-bg-surface); border: var(--sim-border); border-radius: var(--sim-radius-lg); }
.fc .sm-target i { font-weight: 700; }
.fc .fc-side { display: flex; flex-direction: column; gap: 10px; min-width: 0; padding-top: 2px; }
.fc .gm-head { display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap; }
.gm-quill .fc .gm-head { padding-right: 66px; }
.fc h2 { font-size: 22px; margin: 0; color: var(--sim-label); background: var(--sim-bg-surface); border: var(--sim-border);
         border-radius: var(--sim-radius-lg); padding: 3px 12px; line-height: 1.25; }
.fc .fc-dots { display: flex; align-items: center; gap: 8px; font-size: 17px; font-weight: 700; color: var(--sim-label-muted); }
.fc .fc-dot { width: 18px; height: 18px; border-radius: 50%; border: 2.5px solid var(--sim-stroke); background: var(--sim-bg-surface); }
.fc .fc-dot[data-s="now"] { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 30%, var(--sim-bg-surface)); }
.fc .fc-dot[data-s="won"] { border-color: var(--sim-good); background: var(--sim-good); }
.fc .fc-dot[data-s="lost"] { border-color: var(--sim-warning); background: var(--sim-bg-surface); border-style: dashed; }
.fc .fc-row { display: flex; align-items: flex-end; gap: 16px; }
.fc .sm-pad { display: grid; grid-template-columns: repeat(3, 52px); grid-template-rows: repeat(3, 50px); gap: 5px;
              grid-template-areas: ". up ." "left . right" ". down ."; }
.fc .sm-mv { display: flex; align-items: center; justify-content: center; padding: 0; min-height: 0; width: 100%; height: 100%;
             border: 2.5px solid var(--sim-stroke); background: var(--sim-bg-surface); color: var(--sim-series-2-ink, var(--sim-series-2)); }
.fc .sm-mv svg { width: 30px; height: 30px; }
.fc .sm-mv svg path { fill: none; stroke: currentColor; stroke-width: 3.6; stroke-linecap: round; stroke-linejoin: round; }
.fc .sm-mv:disabled { color: var(--sim-label-muted); opacity: 0.45; cursor: default; }
.fc .sm-left { grid-area: left; } .fc .sm-right { grid-area: right; } .fc .sm-up { grid-area: up; } .fc .sm-down { grid-area: down; }
.fc .sm-acts { display: flex; flex-direction: column; gap: 10px; align-items: stretch; }
.fc .sm-acts { flex: 1 1 0; min-width: 0; }
.fc .fc-go { min-width: 0; min-height: 52px; font-size: 20px; font-weight: 800; }
.fc .sm-check { border: 0; background: var(--sim-accent); color: var(--sim-bg-deep);
                box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label)); }
.fc .fc-go[hidden] { display: none; }
.fc .fc-say { margin: 0; font-size: 21px; font-weight: 700; line-height: 1.3; color: var(--sim-label); padding: 7px 12px; min-height: 90px;
              border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); border-left: 8px solid var(--sim-stroke); }
.fc .fc-say[data-tone="good"] { border-left-color: var(--sim-good); }
.fc .fc-say[data-tone="coach"] { border-left-color: var(--sim-warning); }
.fc .fc-say[data-tone="live"] { border-left-color: var(--sim-accent); }

/* Phone: the status line (beside Quill), the target and round dots, the board, then the arrows and Check in one row. */
.sim-dom-root--portrait .gm.fc { padding: 2px 4px 6px; gap: 0; }
.sim-dom-root--portrait .fc .gm-head { display: none; }
.sim-dom-root--portrait .fc .fc-main { display: flex; flex-direction: column; align-items: stretch; gap: 6px; }
.sim-dom-root--portrait .fc .fc-side { display: contents; }
.sim-dom-root--portrait .fc .fc-say { order: 0; font-size: 16px; padding: 4px 10px; border-left-width: 6px; height: 82px; min-height: 0; margin-right: 56px;
                                      display: flex; align-items: center; overflow: hidden; line-height: 1.25; }
.sim-dom-root--portrait .fc .fc-board { order: 1; gap: 2px; }
.sim-dom-root--portrait .fc .sm-head { min-height: 36px; }
.sim-dom-root--portrait .fc .sm-target { font-size: 24px; padding: 1px 12px; }
.sim-dom-root--portrait .fc .fc-dots { gap: 5px; font-size: 16px; }
.sim-dom-root--portrait .fc .fc-dot { width: 14px; height: 14px; }
.sim-dom-root--portrait .fc .fc-row { order: 2; gap: 8px; }
.sim-dom-root--portrait .fc .sm-pad { grid-template-columns: repeat(4, 48px); grid-template-rows: 48px; gap: 6px; grid-template-areas: "left right up down"; }
.sim-dom-root--portrait .fc .sm-mv svg { width: 26px; height: 26px; }
.sim-dom-root--portrait .fc .fc-go { min-width: 0; min-height: 48px; padding: 6px 4px; font-size: 17px; white-space: nowrap; }
`;

export class ShiftMatchGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Get all four rounds right: move the graph to match each equation.' } };
  static ARIA_LABEL = 'Moving-graph game. Four rounds. Each round shows an equation and a coordinate plane with the graph of y = x squared or y = |x| faint, and a bright copy of it. Move the copy with the four arrow buttons or the arrow keys, 1 unit a tap, until it is the graph of the equation, then Check. Round 1: y = x squared + 2. Round 2: y = (x + 1) squared. Round 3: y = |x - 2|. Round 4: y = (x - 2) squared - 1. On Check the graph of the equation shows dashed. Two tries per round.';

  async setup() {
    await super.setup();
    mountGame(this, { css: SIM_SVG_CSS + REL_CAST_CSS + CSS, check: false, html: this._skeleton(), onResize: () => this._refit() });
    const gm = this.root.querySelector('.fc');
    this._onClickFn = (e) => {
      const b = e.target.closest?.('[data-act]');
      if (b && !b.disabled) this._act(b.dataset.act);
    };
    this._onKeyFn = (e) => {
      const dir = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key];
      if (!dir) return;
      e.preventDefault();
      this.move(dir);
    };
    gm?.addEventListener('click', this._onClickFn);
    gm?.addEventListener('keydown', this._onKeyFn);
    this._resetGame();
    this._paintAll();
  }

  _refit() {
    const P = this._portrait();
    if (P === this._wasPortrait) return;
    this._wasPortrait = P;
    this._fresh = false;
    this._slide = null;
    this._paintAll();
  }

  resetChallenge() { super.resetChallenge?.(); this._resetGame(); this._paintAll(); }

  _resetGame() {
    this._round = 0;
    this._won = ROUNDS.map(() => false);
    this._state = ROUNDS.map(() => 'open');
    this._done = false;
    this._startRound();
  }

  _startRound() {
    this._miss = 0;
    this._pos = [0, 0];
    this._moved = false;
    this._last = null;
    this._showTarget = false;
    this._targetFresh = false;
    this._fresh = true;
    this._slide = null;
  }

  _skeleton() {
    const dots = ROUNDS.map(() => '<span class="fc-dot"></span>').join('');
    const pad = ['up', 'left', 'right', 'down'].map((d) => `<button type="button" class="tap btn sm-mv sm-${d}" data-act="${d}" aria-label="${PAD_WORD[d]}">`
      + `<svg viewBox="0 0 30 30" aria-hidden="true"><path d="${PAD_ICON[d]}"/></svg></button>`).join('');
    return '<div class="gm fc"><div class="fc-main">'
      + '<div class="fc-board" data-narr="board" tabindex="0" aria-label="The plane. Arrow keys move the bright graph.">'
      + `<div class="sm-head"><div class="sm-target" data-narr="target" aria-live="polite"></div><div class="fc-dots" aria-hidden="true">${dots}</div></div>`
      + '<div class="sm-pic sv-stage"></div></div>'
      + '<div class="fc-side">'
      + '<div class="gm-head"><h2 class="fc-title" aria-live="polite"></h2></div>'
      + '<div class="fc-row">'
      + `<div class="sm-pad" role="group" aria-label="Move the bright graph" data-narr="move-btns">${pad}</div>`
      + '<div class="sm-acts">'
      + '<button type="button" class="tap btn fc-go sm-check fc-check" data-act="check" data-narr="check-btn">Check</button>'
      + '<button type="button" class="tap btn fc-go sm-check sm-next" data-act="next" hidden>Next round</button>'
      + '<button type="button" class="tap btn fc-go sm-check sm-again" data-act="again" hidden>Try again</button>'
      + '</div></div>'
      + '<p class="fc-say" aria-live="polite"></p>'
      + '</div></div></div>';
  }

  _portrait() { return !!this.root?.classList.contains('sim-dom-root--portrait'); }

  /* ---- play ------------------------------------------------------------- */

  _act(a) {
    if (a === 'check') this.check();
    else if (a === 'next') this.next();
    else if (a === 'again') this.again();
    else this.move(a);
  }

  _open() { return !this._done && this._state[this._round] === 'open'; }

  /** One unit left / right / up / down (clamped to the plane). */
  move(dir) {
    const d = { left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] }[dir];
    if (!d) return this.testState();
    return this.moveTo(this._pos[0] + d[0], this._pos[1] + d[1]);
  }

  /** Put the copy at (dx, dy) from the base graph (whole units, clamped). */
  moveTo(dx, dy) {
    if (!this._open()) return this.testState();
    const x = Math.max(LIM.x[0], Math.min(LIM.x[1], Math.round(dx)));
    const y = Math.max(LIM.y[0], Math.min(LIM.y[1], Math.round(dy)));
    if (x === this._pos[0] && y === this._pos[1]) return this.testState();
    this._slide = this._pos.slice();
    this._pos = [x, y];
    this._moved = true;
    this._showTarget = false;
    this._last = null;
    this._paintAll();
    return this.testState();
  }

  check() {
    const i = this._round;
    if (!this._open()) return this.testState();
    if (!this._moved) { this._last = { kind: 'none' }; this._paintSay(); return this.testState(); }
    const [tx, ty] = MOVE[i], [dx, dy] = this._pos;
    this._showTarget = true;
    this._targetFresh = true;
    if (dx === tx && dy === ty) {
      this._state[i] = 'right';
      this._won[i] = true;
      this._last = { kind: 'right' };
      this.quill?.perform?.('hop');
    } else {
      this._miss++;
      this._last = { kind: dx !== tx ? 'side' : 'updown', pos: [dx, dy] };
      if (this._miss >= 2) {
        this._state[i] = 'shown';
        this._slide = this._pos.slice();
        this._pos = [tx, ty];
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
    const i = this._round;
    return { round: i + 1, target: ROUNDS[i].name, move: MOVE[i].slice(), pos: this._pos.slice(), moved: this._moved,
      state: this._state[i], misses: this._miss, shown: this._showTarget, last: this._last?.kind ?? null,
      won: this._won.slice(), done: this._done, solved: !!this.solved };
  }

  /* ---- paint ------------------------------------------------------------ */

  _q$(sel) { return this.root?.querySelector(sel); }
  _dims() { return this._portrait() ? BOARD.phone : BOARD.side; }

  _paintAll() {
    if (!this._q$('.fc')) return;
    const i = this._round, st = this._state[i], allWon = this._won.every(Boolean), open = this._open();
    this._q$('.fc-title').textContent = this._done && allWon ? 'All four moves are right' : `Round ${i + 1} of ${N}: move the graph`;
    this._q$('.sm-target').innerHTML = eqHtml(ROUNDS[i].name);
    this.root.querySelectorAll('.fc-dot').forEach((el, k) => {
      el.dataset.s = this._won[k] ? 'won' : this._state[k] === 'shown' ? 'lost' : k === i && !this._done ? 'now' : '';
    });
    this._q$('.fc-check').hidden = st !== 'open';
    this._q$('.sm-next').hidden = st === 'open' || i >= N - 1;
    this._q$('.sm-again').hidden = !(this._done && !allWon);
    const [x, y] = this._pos;
    const lim = { left: x <= LIM.x[0], right: x >= LIM.x[1], down: y <= LIM.y[0], up: y >= LIM.y[1] };
    this.root.querySelectorAll('.sm-mv').forEach((b) => { b.disabled = !open || lim[b.dataset.act]; });
    this._paintBoard();
    this._paintSay();
  }

  /** The plane fitted to the board: x -5..5 fills the width and y -3..6 the height (unequal units, as L05 uFrame). */
  _frame() {
    const PT = this._portrait(), D = this._dims(), size = PT ? TEXT.phone.tick : TEXT.side.tick;
    const arrow = 16, rect = { x: 0, y: 0, w: D.W, h: D.H };
    const pad = { l: arrow + 10, r: arrow + 14 + textWidth('x', size), t: arrow + 10 + size, b: arrow + 10 };
    const f = planeFrame(rect, XR, YR, { size, pad, arrow, labelEvery: 1 });
    const [x0, x1] = XR, [y0, y1] = YR;
    const plot = { x: pad.l, y: pad.t, w: D.W - pad.l - pad.r, h: D.H - pad.t - pad.b };
    const ux = plot.w / (x1 - x0), uy = plot.h / (y1 - y0);
    const px = (x) => plot.x + (x - x0) * ux, py = (y) => plot.y + (y1 - y) * uy;
    const vx = (X) => x0 + (X - plot.x) / ux, vy = (Y) => y1 - (Y - plot.y) / uy;
    Object.assign(f, {
      plot, ux, uy, unit: Math.min(ux, uy), px, py, vx, vy, x0, x1, y0, y1,
      toPx: (x, y) => ({ x: px(x), y: py(y) }), toData: (X, Y) => ({ x: vx(X), y: vy(Y) }),
      ox: px(0), oy: py(0), major: 1000, text: TEXT,
      // Regular numbers: x every 1 on the side board, every 2 on the phone; y every 2.
      labelEvery: { x: PT ? 2 : 1, y: 2 },
    });
    return f;
  }

  _paintBoard() {
    const box = this._q$('.sm-pic');
    if (!box) return;
    const PT = this._portrait(), D = this._dims(), i = this._round, R = ROUNDS[i];
    const f = this._frame(), base = R.B.fn, [dx, dy] = this._pos, [tx, ty] = MOVE[i];
    const d = this._fresh ? 0.1 : null, td = this._targetFresh ? 0.05 : null;
    const slide = this._slide;
    this._fresh = false;
    this._targetFresh = false;
    this._slide = null;
    // Lowest points on an axis hide the axis number under them.
    const lows = [[dx, dy]];
    if (this._showTarget) lows.push([tx, ty]);
    // The end numbers x = -5 / 5 sit under the axis arrowheads and y = 6 under the curves' end arrows: left out.
    const atEnd = (v, ax) => (ax === 'x' ? Math.abs(v) === XR[1] : v === YR[1]);
    const hideNumbers = (v, ax) => atEnd(v, ax) || lows.some(([lx, ly]) => (ax === 'x' ? ly === 0 && Math.abs(v - lx) < 1e-9 : lx === 0 && Math.abs(v - ly) < 1e-9));
    // One paper panel under the whole board, so the x / y letters past the arrowheads sit on paper too.
    let g = `<rect x="1" y="1" width="${D.W - 2}" height="${D.H - 2}" rx="12" style="fill:var(--sim-bg-surface);stroke:var(--sim-stroke);stroke-width:2;stroke-opacity:0.5"/>`;
    g += plane(f, { hideNumbers, panel: false });
    const P = f.plot;
    g += `<defs><clipPath id="sm-clip"><rect x="${f1(P.x)}" y="${f1(P.y)}" width="${f1(P.w)}" height="${f1(P.h)}"/></clipPath></defs>`;
    // The base graph, faint (tone 1).
    g += graph(f, base, { faint: true, draw: d });
    // The bright copy (series 2): base moved by (dx, dy); its lowest point a dot. Slides from where it was.
    const cfn = (x) => base(x - dx) + dy;
    let c = graph(f, cfn, { tone: 2, width: 5, draw: d == null ? null : d + 0.5 }) + dotSvg(f, dx, dy, 'var(--sim-series-2)');
    if (slide) {
      const sx = (slide[0] - dx) * f.ux, sy = (dy - slide[1]) * f.uy;
      const dur = Math.max(0.28, 0.2 * Math.hypot(slide[0] - dx, slide[1] - dy));
      c = `<g class="spl-shift" style="--d:0s;--dur:${f1(dur)}s;--sx:${f1(sx)}px;--sy:${f1(sy)}px">${c}</g>`;
    }
    g += narr('copy', `<g clip-path="url(#sm-clip)">${c}</g>`);
    // The target, dashed, on Check (series 4), over the copy so a match shows, with its lowest point ringed.
    if (this._showTarget) {
      const t = graph(f, R.fn, { tone: 4, dash: '13 9', width: 4 }) + ringSvg(f, tx, ty, 'var(--sim-series-4-ink, var(--sim-series-4))');
      g += narr('target-graph', td == null ? t : `<g class="spl-in" style="--d:${f1(td)}s">${t}</g>`);
    }
    box.innerHTML = `<svg viewBox="0 0 ${D.W} ${D.H}" width="${D.W}" height="${D.H}" role="img" aria-label="${esc(this._aria())}">`
      + narr('plane', g) + '</svg>';
  }

  _aria() {
    const i = this._round, R = ROUNDS[i], [dx, dy] = this._pos;
    const b = R.base === 'sq' ? 'y = x squared' : 'y = |x|';
    const s = `The graph of ${b}, faint, and a bright copy moved ${words(dx, dy)}.`;
    return this._showTarget ? `${s} The graph of the equation, dashed: ${R.name.replace(MINUS, '-').replace(SQ, ' squared')}, moved ${words(MOVE[i][0], MOVE[i][1])}.` : s;
  }

  /** The coach line, computed from the error: the sideways part first, then up / down. */
  _why(R, [tx, ty], kind) {
    if (kind === 'side') {
      if (R.k === 0) return `Nothing is added to x inside ${R.B.form('x')}, so there is no move sideways: the lowest point stays at x = ${num(tx)}.`;
      return `Inside ${R.B.in}, ${R.inner} moves the graph ${tx < 0 ? 'left' : 'right'}: ${R.form} is ${num(R.B.fn(tx + R.k))} at x = ${num(tx)}.`;
    }
    if (R.c === 0) return `Nothing is added after ${R.form}, so there is no move up or down.`;
    return `${R.c > 0 ? '+' : MINUS} ${Math.abs(R.c)} after ${R.form} ${R.c > 0 ? 'lifts' : 'lowers'} every point ${units(R.c)} ${R.c > 0 ? 'up' : 'down'}.`;
  }

  _paintSay() {
    const el = this._q$('.fc-say');
    if (!el) return;
    const i = this._round, R = ROUNDS[i], st = this._state[i], j = this._last, mv = MOVE[i];
    const tail = i < N - 1 || this._won.every(Boolean) ? '' : ` ${this._won.filter(Boolean).length} of ${N} right: get all four to win.`;
    let tone = 'live', say = this._moved ? 'Match the equation, then tap Check.' : 'Move the bright graph to match the equation, then Check.';
    if (this._done && this._won.every(Boolean)) { tone = 'good'; say = 'All four right. A number inside the bracket moves the graph sideways; a number after it moves it up or down.'; }
    else if (st === 'right') { tone = 'good'; say = `Yes: every point moved ${words(mv[0], mv[1])}.` + tail; }
    else if (st === 'shown') { tone = 'coach'; say = `${this._why(R, mv, j.kind)} The move: ${words(mv[0], mv[1])}.` + tail; }
    else if (j?.kind === 'none') { tone = 'coach'; say = 'Move the graph first: tap the arrows.'; }
    else if (j?.kind === 'side' || j?.kind === 'updown') { tone = 'coach'; say = `${this._why(R, mv, j.kind)} Try once more.`; }
    el.dataset.tone = tone;
    el.textContent = say;
  }
}

/** The equation as HTML: x and y italic. */
function eqHtml(s) { return esc(s).replace(/\b([xy])\b/g, '<i>$1</i>'); }

/** The copy's lowest point: a solid dot in the copy colour (r 9), a thin paper rim over the tick under it. */
function dotSvg(f, x, y, ink) {
  const p = f.toPx(x, y), r = 9;
  return `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${r + 3}" style="fill:var(--sim-bg-surface)"/>`
    + `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${r}" style="fill:${ink}"/>`;
}
/** The target's lowest point: a ring in its colour. */
function ringSvg(f, x, y, ink) {
  const p = f.toPx(x, y);
  return `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="15" style="fill:none;stroke:${ink};stroke-width:3;stroke-dasharray:6 4"/>`;
}
