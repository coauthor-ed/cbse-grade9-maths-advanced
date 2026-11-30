/**
 * FunctionCheckGame - blk-l03-s09, mini-game@1, no beats. GameFrame board (model: coordinate-geometry RampBuilderGame).
 * Six rounds. Each shows a relation from A: rounds 1-3 as an arrow diagram (the elements of A are tappable),
 * rounds 4-6 as roster chips "R = {(1, 3), ...}" with the elements of A as a tappable row "A = {...}".
 * The learner taps Function, or taps the element of A that breaks it. The verdict is computed by the kit
 * faults(A, pairs): an element with no image or with two images. A round is right on the first or second try;
 * after two misses the answer shows (a warning ring on the element, or the words for a function) and Next.
 * Completion: all six rounds right (first or second try): checkObjective returns { ok: true } only then and the
 * last right answer calls finishGame. A game with a missed round ends on a Try again (dead end, no win).
 * Narration focus ids: board (the picture), fn-btn (the Function button), a-row (the tappable A row; roster rounds).
 * Diagram taps: transparent HTML buttons over A's elements (SVG role=button groups have no click() for the tools).
 * Diagram ids from SimMapSvg: oval-a, oval-b, a-<v>, b-<v>, ar-<a>-<b>; roster chips pair-<i>.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS } from 'simulations/base/kit/SimSvg.js';
import { faults, imagesOf, elId, fmtEl } from 'simulations/base/kit/SimMapSvg.js';
import { REL_CAST_CSS, TEXT, MOTION, mapFor, rosterFor } from '../shared/RelCast.js';

const ROUNDS = [
  { kind: 'map', A: [1, 2, 3], B: [4, 5, 6], pairs: [[1, 4], [2, 5], [3, 5]] },
  { kind: 'map', A: [1, 2, 3], B: ['a', 'b', 'c'], pairs: [[1, 'a'], [1, 'b'], [2, 'c'], [3, 'c']] },
  { kind: 'map', A: [2, 4, 6], B: [1, 2, 3], pairs: [[2, 1], [4, 2]] },
  { kind: 'roster', A: [1, 2, 3, 4], pairs: [[1, 3], [2, 3], [3, 3], [4, 3]] },
  { kind: 'roster', A: [-1, 0, 1], pairs: [[-1, 1], [0, 0], [1, 1], [0, 2]] },
  { kind: 'roster', A: ['p', 'q', 'r'], pairs: [['p', 1], ['r', 2]] },
];
const N = ROUNDS.length;
/** The board's svg sizes: landscape (left of the side panel) and phone (320 design, 4 px padding). */
const BOARD = { side: { W: 600, H: 372 }, phone: { W: 312, H: 236 } };

/** The verdict of a round, from the pairs: bad = the elements that break it, with why. */
function verdictOf(R) {
  const f = faults(R.A, R.pairs);
  const bad = [...f.manyImages.map((v) => ({ v, why: 'two images' })), ...f.noImage.map((v) => ({ v, why: 'no image' }))];
  return { fn: bad.length === 0, bad };
}

const CSS = `
.gm.fc { gap: 0; padding: 10px 18px 10px 12px; }
.fc .fc-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: ${BOARD.side.W}px minmax(0, 1fr); gap: 22px; align-items: start; }
.fc .fc-board { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 22px; min-height: ${BOARD.side.H}px; }
.fc .fc-board svg { display: block; overflow: visible; }
.fc .fc-pic { position: relative; }
.fc .fc-hit { position: absolute; width: 64px; height: 64px; border-radius: 50%; padding: 0; margin: 0; cursor: pointer;
              background: transparent; border: 3px solid transparent; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
.fc .fc-hit:focus { outline: none; }
.fc .fc-hit:focus-visible { border-color: var(--sim-accent); }
@media (hover: hover) { .fc .fc-hit:hover { border-color: color-mix(in oklab, var(--sim-accent) 60%, transparent); } }
.fc .fc-row { display: flex; flex-direction: column; gap: 14px; }
.fc .fc-side { display: flex; flex-direction: column; gap: 14px; min-width: 0; padding-top: 2px; }
.gm-quill .fc .gm-head, .gm-quill .fc .fc-dots { padding-right: 66px; }
.fc h2 { font-size: 24px; }
.fc .fc-dots { display: flex; align-items: center; gap: 8px; font-size: 17px; font-weight: 700; color: var(--sim-label-muted); }
.fc .fc-dot { width: 18px; height: 18px; border-radius: 50%; border: 2.5px solid var(--sim-stroke); background: var(--sim-bg-surface); }
.fc .fc-dot[data-s="now"] { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 30%, var(--sim-bg-surface)); }
.fc .fc-dot[data-s="won"] { border-color: var(--sim-good); background: var(--sim-good); }
.fc .fc-dot[data-s="lost"] { border-color: var(--sim-warning); background: var(--sim-bg-surface); border-style: dashed; }
.fc .fc-say { margin: 0; font-size: 18px; font-weight: 700; line-height: 1.35; color: var(--sim-label); padding: 8px 12px; min-height: 76px;
              border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); border-left: 8px solid var(--sim-stroke); }
.fc .fc-say[data-tone="good"] { border-left-color: var(--sim-good); }
.fc .fc-say[data-tone="coach"] { border-left-color: var(--sim-warning); }
.fc .fc-say[data-tone="calm"] { color: var(--sim-label-muted); }
.fc .fc-btns { display: flex; gap: 12px; flex-wrap: wrap; }
.fc .fc-go { min-width: 170px; font-size: 19px; font-weight: 800; }
.fc .fc-fn { border: 0; background: var(--sim-accent); color: var(--sim-bg-deep);
             box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label)); }
.fc .fc-go[hidden], .fc .fc-arow[hidden] { display: none; }
.fc .fc-arow { display: flex; align-items: center; justify-content: center; gap: 6px; flex-wrap: wrap;
               font: 700 30px/1 var(--sim-font); color: var(--sim-label); }
.fc .fc-arow .fc-el { min-width: 64px; min-height: 60px; font-size: 30px; font-weight: 700; padding: 4px 12px;
                      border-color: color-mix(in oklab, var(--sim-series-1) 70%, var(--sim-stroke));
                      background: color-mix(in oklab, var(--sim-series-1) 14%, var(--sim-bg-surface)); }
.fc .fc-arow .fc-el[data-s="miss"] { border-style: dashed; color: var(--sim-label-muted); }
.fc .fc-arow .fc-el[data-s="warn"] { outline: 4px solid var(--sim-warning); outline-offset: 3px; }
.fc .fc-arow .fc-el:disabled { cursor: default; }

/* Phone: title, then dots and the button in one row, the status line, then the board; all above the action bar. */
.sim-dom-root--portrait .gm.fc { padding: 2px 4px 6px; gap: 0; }
.sim-dom-root--portrait .fc h2 { font-size: 20px; line-height: 1.2; }
.sim-dom-root--portrait .fc .fc-main { display: flex; flex-direction: column; gap: 5px; }
.sim-dom-root--portrait .fc .fc-side { display: contents; }
.sim-dom-root--portrait .fc .gm-head { order: 0; }
.sim-dom-root--portrait .fc .fc-row { order: 1; display: flex; flex-direction: row; align-items: center; justify-content: space-between; gap: 8px; }
.sim-dom-root--portrait .fc .fc-dots, .gm-quill .sim-dom-root--portrait .fc .fc-dots { gap: 5px; font-size: 15px; padding-right: 0; }
.sim-dom-root--portrait .fc .fc-dot { width: 14px; height: 14px; }
.sim-dom-root--portrait .fc .fc-btns { flex: none; flex-wrap: nowrap; }
.sim-dom-root--portrait .fc .fc-go { min-width: 0; width: 132px; padding: 6px 8px; font-size: 18px; }
.sim-dom-root--portrait .fc .fc-say { order: 2; font-size: 16px; padding: 6px 10px; border-left-width: 6px; min-height: 0; }
.sim-dom-root--portrait .fc .fc-board { order: 3; min-height: 0; gap: 12px; }
.sim-dom-root--portrait .fc .fc-arow { font-size: 24px; gap: 4px; }
.sim-dom-root--portrait .fc .fc-arow .fc-el { min-width: 52px; min-height: 50px; font-size: 24px; padding: 2px 8px; }
`;

export class FunctionCheckGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Get all six relations right: tap Function, or tap the element of A that breaks it.' } };
  static ARIA_LABEL = 'Function or not. Six rounds, each a relation from a set A. Rounds 1 to 3 are arrow diagrams: A = {1, 2, 3} to B = {4, 5, 6} with 1 to 4, 2 to 5, 3 to 5; A = {1, 2, 3} to B = {a, b, c} with 1 to a, 1 to b, 2 to c, 3 to c; A = {2, 4, 6} to B = {1, 2, 3} with 2 to 1, 4 to 2. Rounds 4 to 6 are rosters: A = {1, 2, 3, 4}, R = {(1, 3), (2, 3), (3, 3), (4, 3)}; A = {-1, 0, 1}, R = {(-1, 1), (0, 0), (1, 1), (0, 2)}; A = {p, q, r}, R = {(p, 1), (r, 2)}. Tap Function if every element of A has exactly one image, or tap the element of A that has two images or no image. Two tries per round.';

  async setup() {
    await super.setup();
    mountGame(this, { css: SIM_SVG_CSS + REL_CAST_CSS + CSS, check: false, html: this._skeleton(), onResize: () => this._refit() });
    const gm = this.root.querySelector('.fc');
    this._onClickFn = (e) => {
      const b = e.target.closest?.('[data-act], [data-el]');
      if (!b) return;
      if (b.dataset.act) this._act(b.dataset.act);
      else this._tapEl(b.dataset.el);
    };
    gm?.addEventListener('click', this._onClickFn);
    this._resetGame();
    this._paintAll();
  }

  _refit() {
    const P = this._portrait();
    if (P === this._wasPortrait) return;
    this._wasPortrait = P;
    this._paintBoard();
  }

  resetChallenge() { super.resetChallenge?.(); this._resetGame(); this._paintAll(); }

  _resetGame() {
    this._round = 0;
    this._won = ROUNDS.map(() => false);
    this._state = ROUNDS.map(() => 'open');
    this._miss = [];
    this._last = null;
    this._done = false;
    this._fresh = true;
  }

  _skeleton() {
    const dots = ROUNDS.map(() => '<span class="fc-dot"></span>').join('');
    return '<div class="gm fc"><div class="fc-main">'
      + '<div class="fc-board" data-narr="board">'
      + '<div class="fc-pic sv-stage"></div>'
      + '<div class="fc-arow" data-narr="a-row" role="group" aria-label="The elements of A" hidden></div>'
      + '</div>'
      + '<div class="fc-side">'
      + '<div class="gm-head"><p class="kicker">Challenge</p><h2 class="fc-title" aria-live="polite"></h2></div>'
      + '<div class="fc-row">'
      + `<div class="fc-dots" aria-hidden="true">${dots}<span class="fc-n"></span></div>`
      + '<div class="fc-btns">'
      + '<button type="button" class="tap btn fc-go fc-fn" data-act="fn" data-narr="fn-btn">Function</button>'
      + '<button type="button" class="tap btn fc-go fc-next" data-act="next" hidden>Next round</button>'
      + '<button type="button" class="tap btn fc-go fc-again" data-act="again" hidden>Try again</button>'
      + '</div></div>'
      + '<p class="fc-say" aria-live="polite"></p>'
      + '</div></div></div>';
  }

  _portrait() { return !!this.root?.classList.contains('sim-dom-root--portrait'); }

  /* ---- play ------------------------------------------------------------- */

  _act(a) {
    if (a === 'fn') this.tapFunction();
    else if (a === 'next') this.next();
    else if (a === 'again') this.again();
  }

  /** data-el "a:<v>" (diagram) or "<v>" (A row): only elements of A count. */
  _tapEl(s) {
    const str = String(s ?? '');
    if (str.startsWith('b:')) return;
    const key = str.startsWith('a:') ? str.slice(2) : str;
    const v = ROUNDS[this._round].A.find((x) => String(x) === key);
    if (v !== undefined) this.tapElement(v);
  }

  /** The learner says: this relation is a function. */
  tapFunction() { return this._answer({ fn: true }); }

  /** The learner says: element v of A breaks it. */
  tapElement(v) { return this._answer({ v }); }

  _answer(ans) {
    const i = this._round, R = ROUNDS[i];
    if (this._done || this._state[i] !== 'open') return this.testState();
    const V = verdictOf(R);
    const hit = ans.fn ? V.fn : V.bad.find((b) => b.v === ans.v);
    if (hit) {
      this._state[i] = 'right';
      this._won[i] = true;
      this._last = ans.fn ? { kind: 'right-fn' } : { kind: 'right-el', v: ans.v, why: hit.why };
      this.quill?.perform?.('hop');
    } else {
      this._miss.push(ans.fn ? 'fn' : ans.v);
      this._last = ans.fn ? { kind: 'fn-wrong' } : V.fn ? { kind: 'el-on-fn', v: ans.v } : { kind: 'el-wrong', v: ans.v, n: imagesOf(ans.v, R.pairs).length };
      if (this._miss.length >= 2) this._state[i] = 'shown';
    }
    if (this._state[i] !== 'open' && i === N - 1) this._done = true;
    this._paintAll();
    if (this._done && this._won.every(Boolean)) finishGame(this);
    return this.testState();
  }

  next() {
    if (this._state[this._round] === 'open' || this._round >= N - 1) return this.testState();
    this._round++;
    this._miss = [];
    this._last = null;
    this._fresh = true;
    this._paintAll();
    return this.testState();
  }

  /** Dead end: start the six rounds again. */
  again() {
    if (!this._done || this._won.every(Boolean)) return this.testState();
    this._resetGame();
    this._paintAll();
    return this.testState();
  }

  checkObjective() { return this._won.every(Boolean) ? { ok: true } : null; }

  testState() {
    const R = ROUNDS[this._round];
    return { round: this._round + 1, kind: R.kind, state: this._state[this._round], misses: this._miss.slice(),
      last: this._last?.kind ?? null, won: this._won.slice(), done: this._done, solved: !!this.solved };
  }

  /* ---- paint ------------------------------------------------------------ */

  _q$(sel) { return this.root?.querySelector(sel); }

  _paintAll() {
    if (!this._q$('.fc')) return;
    const i = this._round, st = this._state[i], allWon = this._won.every(Boolean);
    this._q$('.fc-title').innerHTML = this._done && allWon ? 'All six relations are right'
      : `Round ${i + 1} of ${N}<span class="fc-long">: function or not?</span>`;
    this.root.querySelectorAll('.fc-dot').forEach((el, k) => {
      el.dataset.s = this._won[k] ? 'won' : this._state[k] === 'shown' ? 'lost' : k === i && !this._done ? 'now' : '';
    });
    this._q$('.fc-n').textContent = `${this._won.filter(Boolean).length} of ${N}`;
    this._q$('.fc-fn').hidden = st !== 'open';
    this._q$('.fc-next').hidden = st === 'open' || i >= N - 1;
    this._q$('.fc-again').hidden = !(this._done && !allWon);
    this._paintBoard();
    this._paintSay();
  }

  /** Element states for the board: warn = the answer (once the round is over), miss = wrong taps. */
  _marks() {
    const i = this._round, R = ROUNDS[i], st = this._state[i];
    const warn = st === 'open' ? [] : verdictOf(R).bad.map((b) => b.v);
    const miss = this._miss.filter((m) => m !== 'fn');
    return { warn, miss };
  }

  _paintBoard() {
    const box = this._q$('.fc-pic'), row = this._q$('.fc-arow');
    if (!box || !row) return;
    const PT = this._portrait(), D = PT ? BOARD.phone : BOARD.side, T = PT ? TEXT.phone : TEXT.side;
    const st = { W: D.W, portrait: PT };
    const R = ROUNDS[this._round], open = this._state[this._round] === 'open';
    const { warn, miss } = this._marks();
    const draw = this._fresh ? 0.15 : undefined;
    this._fresh = false;
    let svg, H, hits = '';
    if (R.kind === 'map') {
      const m = mapFor(st, R.A, R.B, R.pairs, {
        box: { x: 0, y: 0, w: D.W, h: D.H }, size: PT ? T.el : 40, ovalNarr: true,
        warn: warn.map((v) => elId('a', v)), ring: miss.map((v) => elId('a', v)),
        draw, each: MOTION.arrow * 0.8,
      });
      svg = m.svg; H = D.H;
      // Real buttons over the elements of A (64 px circles): keyboard and click come for free.
      hits = open ? m.L.a.items.map((it) => `<button type="button" class="fc-hit" data-el="a:${String(it.v)}" aria-label="${fmtEl(it.v)} in A" style="left:${(it.x - 32).toFixed(1)}px;top:${(it.y - 32).toFixed(1)}px"></button>`).join('') : '';
      row.hidden = true;
      row.innerHTML = '';
    } else {
      const size = PT ? 22 : 34;
      const ringI = [], litI = [];
      R.pairs.forEach(([a], k) => { if (warn.includes(a)) ringI.push(k); });
      const r = rosterFor(st, R.pairs, { x: 0, y: 4, w: D.W, size, ring: ringI, lit: litI, draw, each: 0.25 });
      svg = r.svg; H = Math.ceil(r.h + 12);
      row.hidden = false;
      const els = R.A.map((v) => {
        const s = warn.includes(v) ? 'warn' : miss.includes(v) ? 'miss' : '';
        return `<button type="button" class="tap btn fc-el" data-el="${String(v)}" data-s="${s}"${open ? '' : ' disabled'} aria-label="${fmtEl(v)} in A">${fmtEl(v)}</button>`;
      });
      row.innerHTML = `<span>A = {</span>${els.join('<span>,</span>')}<span>}</span>`;
    }
    box.innerHTML = `<svg viewBox="0 0 ${D.W} ${H}" width="${D.W}" height="${H}" role="img" aria-label="${R.kind === 'map' ? 'Arrow diagram from A to B' : 'The pairs of R'}">${svg}</svg>${hits}`;
  }

  _paintSay() {
    const el = this._q$('.fc-say');
    if (!el) return;
    const i = this._round, R = ROUNDS[i], st = this._state[i], j = this._last, V = verdictOf(R);
    let tone = 'calm', say;
    const tail = i < N - 1 ? '' : this._won.every(Boolean) ? '' : ` ${this._won.filter(Boolean).length} of ${N} right: get all six to win.`;
    if (this._done && this._won.every(Boolean)) { tone = 'good'; say = 'All six right. A function gives each element of A exactly one image.'; }
    else if (st === 'right') {
      tone = 'good';
      say = j.kind === 'right-fn' ? 'Yes: each element of A has exactly one image.' : `Yes: ${fmtEl(j.v)} has ${j.why}.`;
      say += tail;
    } else if (st === 'shown') {
      tone = 'coach';
      say = V.fn ? 'The answer: Function. Each element has exactly one image.'
        : `The answer: ${fmtEl(V.bad[0].v)} has ${V.bad[0].why}, so this is not a function.`;
      say += tail;
    } else if (!j) say = R.kind === 'map' ? 'Tap Function, or tap the element of A that breaks it.' : 'Read the pairs. Tap Function, or tap the element of A that breaks it.';
    else {
      tone = 'coach';
      if (j.kind === 'fn-wrong') say = 'Look again: one element has two images, or none.';
      else if (j.kind === 'el-on-fn') say = 'Each element here has one image. Sharing an image is allowed.';
      else say = `${fmtEl(j.v)} has exactly one image. Look for another.`;
    }
    el.dataset.tone = tone;
    el.textContent = say;
  }
}
