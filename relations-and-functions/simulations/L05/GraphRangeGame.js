/**
 * GraphRangeGame - blk-l05-s09, mini-game@1, no beats. GameFrame board (model: L04/VerticalLineGame.js).
 * Four rounds. Each shows ONE graph on its own plane (graph paper), fitted to the board; y may run on a larger
 * unit than x (each grid cell 1 across, sy up) so the graph fills the board (x^3: one cell = 4 up).
 *   R1 y = x^3 (curve, arrows both ends)            range: all real numbers
 *   R2 y = 1/x (two branches, break at 0)           range: all real numbers except 0
 *   R3 y = sqrt x (from O, filled dot, arrow right) range: [0, inf)
 *   R4 y = [x] (steps, filled left / open right)    range: all integers
 * The right chip is computed: the formula is sampled (x from -40 to 40, 0.05 apart) and the images classed
 * (all integers / reaches 0 with no negatives / no negatives / no 0 / everything).
 * Four range chips per round (one line each, >= 44 px). Tap a chip, then Check. On Check the projection on the
 * y-axis sweeps in, right or wrong: a few faint drops across to the y-axis, then the range band (tone 3) in a
 * lane just left of the y-axis (an endless band ends in an arrow; 0 left out = an open dot on the lane; the
 * integers = dots on the lane). The status line gives the coach line for that chip (computed numbers).
 * Second try allowed; after two misses the right chip is marked and Next. A round with no chip picked: "Tap a
 * range first." and no try used.
 * Completion: all four rounds right (first or second try): checkObjective returns { ok: true } only then and
 * the last right Check calls finishGame. A game with a missed round ends on Try again (dead end, no win).
 * Narration focus ids: board (the picture), plane (the graph on its plane), ran-band (the range band),
 * check-btn (Check).
 * Drive hooks: chips .gr-chip[data-el="<key>"] (keys all-real, except0, nonneg, pos, integers, unit, set012),
 * .gr-check (data-act check, data-narr check-btn, also .fc-check), .gr-next, .gr-again; methods pick(key),
 * check(), next(), again(); testState().
 * Colours are tokens only. ASCII only.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { fmtCoord, endDotSvg } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, TEXT, planeFor, plane, graph, endDot, steps, project, band, narr } from '../shared/RelCast.js';

const INF = String.fromCharCode(0x221e), ROOT = String.fromCharCode(0x221a), CUBE = String.fromCharCode(0xb3);
const MINUS = String.fromCharCode(0x2212);
const MATH_RE = new RegExp('([' + INF + ROOT + '])', 'g');
/** Escaped text with the maths signs the body font lacks set in 'Sim Math'. */
const mathHtml = (s) => esc(s).replace(MATH_RE, '<span class="gr-m">$1</span>');
const num = (v) => fmtCoord(v);

const CHIPS = {
  'all-real': 'all real numbers',
  except0: 'all real numbers except 0',
  nonneg: '[0, ' + INF + ')',
  pos: '(0, ' + INF + ')',
  integers: 'all integers',
  unit: '[0, 1]',
  set012: '{0, 1, 2}',
};

const ROUNDS = [
  {
    key: 'cube', name: 'y = x' + CUBE, fn: (x) => x * x * x, sy: 4, box: { x: [-2.5, 2.5], y: [-10, 10] },
    chips: ['except0', 'nonneg', 'all-real', 'integers'], drops: [-2, -1.4, 1.4, 2],
    right: 'Yes: x' + CUBE + ' takes every real value.',
    why: {
      nonneg: '[0, ' + INF + ') misses the negative cubes: (' + MINUS + '2)' + CUBE + ' = ' + num((-2) ** 3) + '.',
      except0: '0' + CUBE + ' = ' + num(0 ** 3) + ', so 0 is in the range.',
      integers: 'x' + CUBE + ' takes values between integers too: 1.5' + CUBE + ' = ' + num(1.5 ** 3) + '.',
    },
  },
  {
    key: 'recip', name: 'y = 1/x', fn: (x) => 1 / x, sy: 1, box: { x: [-4, 4], y: [-4.5, 4.5] }, breaks: [0], lim: 4.2, phone: { sy: 2 },
    chips: ['except0', 'nonneg', 'all-real', 'integers'], drops: [-2, -0.5, 0.5, 2],
    right: 'Yes: 1/x takes every value except 0.',
    why: {
      'all-real': '1/x is never 0: the range leaves out 0.',
      nonneg: '1/x is negative when x is: 1/(' + MINUS + '2) = ' + num(1 / -2) + '.',
      integers: '1/x takes values between integers too: 1/2 = ' + num(1 / 2) + '.',
    },
  },
  {
    key: 'root', name: 'y = ' + ROOT + 'x', fn: (x) => Math.sqrt(x), sy: 1, box: { x: [-1, 9.5], y: [-1, 3.6] }, from: 0,
    chips: ['all-real', 'pos', 'nonneg', 'unit'], drops: [1, 4, 9],
    right: 'Yes: ' + ROOT + 'x takes 0 and every value above it.',
    why: {
      'all-real': ROOT + 'x is never negative: the range starts at 0.',
      pos: ROOT + 'x starts at 0, and ' + ROOT + '0 = ' + num(Math.sqrt(0)) + ' is in the range.',
      unit: ROOT + 'x goes on growing: ' + ROOT + '9 = ' + num(Math.sqrt(9)) + '.',
    },
  },
  {
    key: 'floor', name: 'y = [x]', fn: (x) => Math.floor(x), sy: 1, box: { x: [-3, 4], y: [-3.5, 3.5] }, step: true, numsRight: true,
    phone: { box: { x: [-2.5, 3.5], y: [-2.5, 3.5] } },
    chips: ['all-real', 'integers', 'nonneg', 'set012'], drops: [-2, -1, 1, 2, 3],
    right: 'Yes: [x] takes every integer, and only integers.',
    why: {
      'all-real': '[x] is always an integer: the range is the integers.',
      nonneg: '[x] is negative for negative x: [' + MINUS + '1.5] = ' + num(Math.floor(-1.5)) + '.',
      set012: '[x] goes on both ways: [3.5] = ' + num(Math.floor(3.5)) + ', [' + MINUS + '1.5] = ' + num(Math.floor(-1.5)) + '.',
    },
  },
];
const N = ROUNDS.length;
/** Scale and box of round R on this frame: data y = y / sy (one grid cell is 1 across and sy up). */
const geo = (R, PT) => ({ sy: (PT && R.phone?.sy) || R.sy, box: (PT && R.phone?.box) || R.box });

/** The range, computed from the images: sample the formula and class what comes out. */
function rangeKind(R) {
  const vals = [];
  for (let i = -800; i <= 800; i++) { const v = R.fn(i / 20); if (Number.isFinite(v)) vals.push(v); }
  const neg = vals.some((v) => v < -1e-9), zero = vals.some((v) => Math.abs(v) < 1e-9);
  if (vals.every((v) => Number.isInteger(v))) return 'integers';
  if (!neg) return zero ? 'nonneg' : 'pos';
  return zero ? 'all-real' : 'except0';
}
const ANSWER = ROUNDS.map(rangeKind);

/** Board svg sizes: landscape (left of the side column) and phone (320 design, 4 px padding). */
const BOARD = { side: { W: 600, H: 382 }, phone: { W: 312, H: 208 } };
/** The range lane: its centre this far left of the y-axis; the y numbers sit left of it. */
const LANE = { side: 18, phone: 14 };
const n1 = (v) => (Math.round(v * 10) / 10).toString();

const CSS = `
.gm.fc { gap: 0; padding: 10px 18px 10px 12px; }
.fc .fc-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: ${BOARD.side.W}px minmax(0, 1fr); gap: 22px; align-items: start; }
.fc .fc-board { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: ${BOARD.side.H}px; }
.fc .fc-board svg { display: block; overflow: visible; }
.fc .gr-m { font-family: 'Sim Math', var(--sim-font), sans-serif; }
.fc .fc-side { display: flex; flex-direction: column; gap: 12px; min-width: 0; padding-top: 2px; }
.fc .gm-head { display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap; }
.gm-quill .fc .gm-head { padding-right: 66px; }
.fc h2 { font-size: 24px; margin: 0; }
.fc .fc-dots { display: flex; align-items: center; gap: 8px; font-size: 17px; font-weight: 700; color: var(--sim-label-muted); }
.fc .fc-dot { width: 18px; height: 18px; border-radius: 50%; border: 2.5px solid var(--sim-stroke); background: var(--sim-bg-surface); }
.fc .fc-dot[data-s="now"] { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 30%, var(--sim-bg-surface)); }
.fc .fc-dot[data-s="won"] { border-color: var(--sim-good); background: var(--sim-good); }
.fc .fc-dot[data-s="lost"] { border-color: var(--sim-warning); background: var(--sim-bg-surface); border-style: dashed; }
.fc .gr-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.fc .gr-chip { min-height: 48px; padding: 6px 14px; font-size: 21px; font-weight: 800; white-space: nowrap; line-height: 1.2;
               border: 2.5px solid var(--sim-stroke); background: var(--sim-bg-surface); color: var(--sim-label); }
.fc .gr-chip[data-s="pick"] { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 26%, var(--sim-bg-surface)); }
.fc .gr-chip[data-s="right"] { border-color: var(--sim-good); background: color-mix(in oklab, var(--sim-good) 26%, var(--sim-bg-surface)); }
.fc .gr-chip[data-s="wrong"] { border-color: var(--sim-warning); border-style: dashed; color: var(--sim-label-muted); }
.fc .gr-chip:disabled { cursor: default; }
.fc .fc-row { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.fc .fc-go { min-width: 150px; font-size: 19px; font-weight: 800; }
.fc .gr-check { border: 0; background: var(--sim-accent); color: var(--sim-bg-deep);
                box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label)); }
.fc .fc-go[hidden] { display: none; }
.fc .fc-say { margin: 0; font-size: 24px; font-weight: 700; line-height: 1.3; color: var(--sim-label); padding: 8px 12px; min-height: 76px;
              border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); border-left: 8px solid var(--sim-stroke); }
.fc .fc-say[data-tone="good"] { border-left-color: var(--sim-good); }
.fc .fc-say[data-tone="coach"] { border-left-color: var(--sim-warning); }
.fc .fc-say[data-tone="live"] { border-left-color: var(--sim-accent); }

/* Phone: the status line (beside Quill), the board, the chips, then Check and the round dots. All above the action bar. */
.sim-dom-root--portrait .gm.fc { padding: 2px 4px 6px; gap: 0; }
.sim-dom-root--portrait .fc .gm-head { display: none; }
.sim-dom-root--portrait .fc .fc-main { display: flex; flex-direction: column; align-items: stretch; gap: 6px; }
.sim-dom-root--portrait .fc .fc-side { display: contents; }
.sim-dom-root--portrait .fc .fc-say { order: 0; font-size: 16px; padding: 4px 10px; border-left-width: 6px; height: 62px; min-height: 0; margin-right: 56px;
                                      display: flex; align-items: center; overflow: hidden; line-height: 1.25; }
.sim-dom-root--portrait .fc .fc-board { order: 1; min-height: 0; }
.sim-dom-root--portrait .fc .gr-chips { order: 2; gap: 6px; }
.sim-dom-root--portrait .fc .gr-chip { min-height: 44px; padding: 4px 10px; font-size: 16px; flex: 1 1 auto; }
.sim-dom-root--portrait .fc .fc-row { order: 3; flex-wrap: nowrap; gap: 10px; }
.sim-dom-root--portrait .fc .fc-go { min-width: 0; flex: 1 1 0; padding: 6px 4px; font-size: 16px; white-space: nowrap; }
.sim-dom-root--portrait .fc .fc-dots { flex: 0 0 auto; gap: 5px; font-size: 16px; }
.sim-dom-root--portrait .fc .fc-dot { width: 14px; height: 14px; }
`;

export class GraphRangeGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Get all four rounds right: tap the range of each graph.' } };
  static ARIA_LABEL = 'Range game. Four rounds, each one graph on a coordinate plane with four range chips: tap the range of the graph, then Check. Round 1: y = x cubed. Round 2: y = 1/x. Round 3: y = the square root of x. Round 4: y = [x], the greatest integer function. On Check the range band shows on the y-axis. Two tries per round.';

  async setup() {
    await super.setup();
    mountGame(this, { css: SIM_SVG_CSS + REL_CAST_CSS + CSS, check: false, html: this._skeleton(), onResize: () => this._refit() });
    const gm = this.root.querySelector('.fc');
    this._onClickFn = (e) => {
      const c = e.target.closest?.('[data-el]');
      if (c) { this.pick(c.dataset.el); return; }
      const b = e.target.closest?.('[data-act]');
      if (b) this._act(b.dataset.act);
    };
    gm?.addEventListener('click', this._onClickFn);
    this._resetGame();
    this._paintAll();
  }

  _refit() {
    const P = this._portrait();
    if (P === this._wasPortrait) return;
    this._wasPortrait = P;
    this._fresh = false;
    this._bandFresh = false;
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
    this._pick = null;
    this._tried = [];
    this._last = null;
    this._band = false;
    this._fresh = true;
    this._bandFresh = false;
  }

  _skeleton() {
    const dots = ROUNDS.map(() => '<span class="fc-dot"></span>').join('');
    return '<div class="gm fc"><div class="fc-main">'
      + '<div class="fc-board" data-narr="board"><div class="gr-pic sv-stage"></div></div>'
      + '<div class="fc-side">'
      + '<div class="gm-head"><h2 class="fc-title" aria-live="polite"></h2></div>'
      + '<div class="gr-chips" role="group" aria-label="Range chips"></div>'
      + '<div class="fc-row">'
      + '<button type="button" class="tap btn fc-go gr-check fc-check" data-act="check" data-narr="check-btn">Check</button>'
      + '<button type="button" class="tap btn fc-go gr-check gr-next" data-act="next" hidden>Next round</button>'
      + '<button type="button" class="tap btn fc-go gr-check gr-again" data-act="again" hidden>Try again</button>'
      + `<div class="fc-dots" aria-hidden="true">${dots}<span class="fc-n"></span></div>`
      + '</div>'
      + '<p class="fc-say" aria-live="polite"></p>'
      + '</div></div></div>';
  }

  _portrait() { return !!this.root?.classList.contains('sim-dom-root--portrait'); }

  /* ---- play ------------------------------------------------------------- */

  _act(a) {
    if (a === 'check') this.check();
    else if (a === 'next') this.next();
    else if (a === 'again') this.again();
  }

  /** Tap a chip (only in an open round, only a chip of this round not already ruled out). */
  pick(key) {
    const i = this._round, R = ROUNDS[i];
    if (this._done || this._state[i] !== 'open' || !R.chips.includes(key) || this._tried.includes(key)) return this.testState();
    this._pick = key;
    this._last = null;
    this._paintChips();
    this._paintSay();
    return this.testState();
  }

  check() {
    const i = this._round;
    if (this._done || this._state[i] !== 'open') return this.testState();
    if (!this._pick) { this._last = { kind: 'none' }; this._paintSay(); return this.testState(); }
    const k = this._pick;
    if (!this._band) { this._band = true; this._bandFresh = true; }
    if (k === ANSWER[i]) {
      this._state[i] = 'right';
      this._won[i] = true;
      this._last = { kind: 'right', k };
      this.quill?.perform?.('hop');
    } else {
      this._miss++;
      this._tried.push(k);
      this._pick = null;
      this._last = { kind: 'wrong', k };
      if (this._miss >= 2) this._state[i] = 'shown';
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
    return { round: i + 1, graph: ROUNDS[i].key, answer: ANSWER[i], pick: this._pick, tried: this._tried.slice(),
      state: this._state[i], misses: this._miss, band: this._band, last: this._last?.kind ?? null,
      won: this._won.slice(), done: this._done, solved: !!this.solved };
  }

  /* ---- paint ------------------------------------------------------------ */

  _q$(sel) { return this.root?.querySelector(sel); }
  _dims() { return this._portrait() ? BOARD.phone : BOARD.side; }

  _paintAll() {
    if (!this._q$('.fc')) return;
    const i = this._round, st = this._state[i], allWon = this._won.every(Boolean);
    this._q$('.fc-title').textContent = this._done && allWon ? 'All four ranges are right' : `Round ${i + 1} of ${N}: the range?`;
    this.root.querySelectorAll('.fc-dot').forEach((el, k) => {
      el.dataset.s = this._won[k] ? 'won' : this._state[k] === 'shown' ? 'lost' : k === i && !this._done ? 'now' : '';
    });
    this._q$('.fc-n').textContent = `${this._won.filter(Boolean).length} of ${N}`;
    this._q$('.fc-check').hidden = st !== 'open';
    this._q$('.gr-next').hidden = st === 'open' || i >= N - 1;
    this._q$('.gr-again').hidden = !(this._done && !allWon);
    this._paintChips();
    this._paintBoard();
    this._paintSay();
  }

  _paintChips() {
    const box = this._q$('.gr-chips');
    if (!box) return;
    const i = this._round, R = ROUNDS[i], st = this._state[i], open = st === 'open' && !this._done;
    box.innerHTML = R.chips.map((key) => {
      let s = '';
      if (st === 'right' && key === this._last?.k) s = 'right';
      else if (st === 'shown' && key === ANSWER[i]) s = 'right';
      else if (this._tried.includes(key)) s = 'wrong';
      else if (key === this._pick) s = 'pick';
      const off = !open || this._tried.includes(key);
      return `<button type="button" class="tap btn gr-chip" data-el="${key}" data-s="${s}" aria-pressed="${key === this._pick}"${off ? ' disabled' : ''}>${mathHtml(CHIPS[key])}</button>`;
    }).join('');
  }

  /** The plane of round R fitted to the board: data y is y / sy, so one grid cell is 1 across and sy up. */
  _frame() {
    const PT = this._portrait(), D = this._dims(), R = ROUNDS[this._round];
    const st = { W: D.W, portrait: PT }, G = geo(R, PT);
    const yr = G.box.y.map((v) => v / G.sy);
    return planeFor(st, G.box.x, yr, { h: D.H, ph: D.H, fit: 'widen', tick: { side: 24, phone: 17 }, text: TEXT });
  }

  /** The y numbers (true values: v * sy), left of the range lane. */
  _yNumbers(f, R, lane, sy) {
    const right = !!R.numsRight, size = f.size, need = size * 1.1 + 6;
    const every = [1, 2, 5, 10].find((k) => k * f.unit >= need) ?? 10;
    let s = '';
    for (let v = Math.ceil(f.y0 / every) * every; v <= f.y1 + 1e-9; v += every) {
      if (Math.abs(v) < 1e-9) continue;
      const y = f.py(v);
      if (Math.abs(y - f.oy) < size * 0.5 + 5) continue;
      if (v < 0 && y - size * 0.5 < f.oy + size + 10 && f.x0 < 0) continue;
      if (right && v < 0 && y - size * 0.5 < f.oy + size + 10) continue;
      const tx = right ? f.ox + 11 : f.ox - lane - 11;
      s += `<text x="${n1(tx)}" y="${n1(y + size * 0.36)}" text-anchor="${right ? 'start' : 'end'}" style="fill:var(--sim-label);font-size:${size}px;font-weight:700;stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round">${fmtCoord(+(v * sy).toFixed(6))}</text>`;
    }
    return s;
  }

  _graphSvg(f, R, d, sy, PT) {
    const fy = (x) => R.fn(x) / sy;
    if (R.step) return steps(f, { draw: d, each: 0.12, r: PT ? 6 : 8, width: PT ? 4 : 5 });
    if (R.from === 0) {
      const g = graph(f, fy, { from: 0, ends: 'end', draw: d });
      const o = endDot(f, 0, 0);
      return g + (d == null ? o : `<g class="spl-in" style="--d:${n1(d)}s">${o}</g>`);
    }
    if (R.breaks) {
      // Each branch drawn to |y| = lim so both arrowheads land on the paper.
      const a = 1 / R.lim;
      return graph(f, fy, { from: a, to: f.x1, ends: 'both', draw: d })
        + graph(f, fy, { from: f.x0, to: -a, ends: 'both', draw: d == null ? null : d + 0.7 });
    }
    return graph(f, fy, { ends: 'both', draw: d, dur: 1.2 });
  }

  /** The projection on the y-axis: faint drops, then the band in the lane left of the y-axis. */
  _bandSvg(f, R, lane, PT, d, sy) {
    const at = (t) => (d == null ? null : d + t);
    let drops = '';
    R.drops.forEach((x, j) => {
      const y = R.fn(x) / sy;
      if (y < f.y0 || y > f.y1) return;
      drops += project(f, [x, y], 'y', { draw: at(0.15 * j), dim: true });
    });
    const t0 = at(0.15 * R.drops.length + 0.3);
    const w = PT ? 8 : 10, kind = ANSWER[this._round];
    let b = '';
    if (kind === 'integers') {
      for (let k = Math.ceil(f.y0); k <= Math.floor(f.y1); k++) b += endDotSvg(f, 0, k, { tone: 3, r: PT ? 6 : 7 });
    } else if (kind === 'except0') {
      b += band(f, [-Infinity, 0], 'y', { width: w, openHi: true }) + band(f, [0, Infinity], 'y', { width: w, openLo: true });
    } else if (kind === 'nonneg' || kind === 'pos') {
      b += band(f, [0, Infinity], 'y', { width: w, openLo: kind === 'pos' });
    } else {
      b += band(f, [-Infinity, Infinity], 'y', { width: w });
    }
    const lb = `<g transform="translate(${-lane} 0)">${b}</g>`;
    return `<g style="opacity:0.75">${drops}</g>`
      + narr('ran-band', t0 == null ? lb : `<g class="spl-in" style="--d:${n1(t0)}s">${lb}</g>`);
  }

  _paintBoard() {
    const box = this._q$('.gr-pic');
    if (!box) return;
    const PT = this._portrait(), D = this._dims(), R = ROUNDS[this._round];
    const f = this._frame(), lane = LANE[PT ? 'phone' : 'side'], sy = geo(R, PT).sy;
    const d = this._fresh ? 0.15 : null, bd = this._bandFresh ? 0.05 : null;
    this._fresh = false;
    this._bandFresh = false;
    let g = plane(f, { hideNumbers: (v, ax) => ax === 'y', originLabel: this._band ? false : undefined });
    g += this._yNumbers(f, R, lane, sy);
    let pic = this._graphSvg(f, R, d, sy, PT);
    let over = '';
    if (this._band) over = this._bandSvg(f, R, lane, PT, bd, sy);
    // The graph's name in the top-left corner of the paper (clear of the curve in every round).
    const size = PT ? 18 : 26;
    const nx = f.plot.x + 10, ny = f.plot.y + size + 4;
    const name = `<text x="${n1(nx)}" y="${n1(ny)}" style="fill:var(--sim-series-1-ink, var(--sim-series-1));font-size:${size}px;font-weight:800;font-style:italic;stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round">${mathSvgText(R.name)}</text>`;
    box.innerHTML = `<svg viewBox="0 0 ${D.W} ${D.H}" width="${D.W}" height="${D.H}" role="img" aria-label="${esc(this._aria())}">`
      + narr('plane', g + over + pic + name) + '</svg>';
  }

  _aria() {
    const i = this._round, R = ROUNDS[i];
    const g = ['The graph of y = x cubed', 'The graph of y = 1/x, two branches, none at x = 0', 'The graph of y = square root of x, from O to the right', 'The step graph of y = [x]'][i];
    return this._band ? `${g}. The range band on the y-axis: ${CHIPS[ANSWER[i]].replace(INF, 'infinity')}.` : `${g}. ${R.name.replace(CUBE, ' cubed').replace(ROOT, 'root ')}`;
  }

  _paintSay() {
    const el = this._q$('.fc-say');
    if (!el) return;
    const i = this._round, R = ROUNDS[i], st = this._state[i], j = this._last;
    const tail = i < N - 1 || this._won.every(Boolean) ? '' : ` ${this._won.filter(Boolean).length} of ${N} right: get all four to win.`;
    let tone = 'live', say = this._pick ? `${CHIPS[this._pick]}: now tap Check.` : 'Tap the range of this graph, then Check.';
    if (this._done && this._won.every(Boolean)) { tone = 'good'; say = 'All four right. The range is every y the graph reaches.'; }
    else if (st === 'right') { tone = 'good'; say = R.right + tail; }
    else if (st === 'shown') { tone = 'coach'; say = `${R.why[j.k]} The range: ${CHIPS[ANSWER[i]]}.` + tail; }
    else if (j?.kind === 'none') { tone = 'coach'; say = 'Tap a range first.'; }
    else if (j?.kind === 'wrong') { tone = 'coach'; say = `${R.why[j.k]} Try once more.`; }
    el.dataset.tone = tone;
    el.innerHTML = mathHtml(say);
  }
}

/** SVG text body for a graph name: escaped, with the maths signs in a 'Sim Math' tspan. */
function mathSvgText(s) {
  return esc(s).replace(MATH_RE, '<tspan style="font-family:\'Sim Math\', var(--sim-font), sans-serif">$1</tspan>');
}
