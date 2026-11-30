/**
 * ProductBuildGame - blk-l01-s08, mini-game@1, no beats. GameFrame board (model: L03 FunctionCheckGame).
 * Four rounds on one arrow diagram (A oval left, B oval right, arrows A to B), shown before the first tap.
 * R1, R2 build: A = {1, 2}, B = {3, 4, 5}; A = {a, b}, B = {1, 2}. Tap an element of A, then one of B: that
 *   arrow draws in and its pair chip joins the row "A x B = {...}"; the count "k of n pairs" (n = |A| x |B|,
 *   computed). Tapping a drawn pair again: "(1, 3) is already in." The round is right when every pair is drawn.
 * R3, R4 rule: A = {1, 3, 5}, B = {4, 9}, "first element less than second"; A = {2, 3, 4}, B = {4, 6, 8},
 *   "second element is twice the first". Every pair of A x B is drawn faintly; tapping a pair chip keeps it
 *   (its arrow goes bright). Check compares the kept set with the set the rule gives (computed from the rule
 *   function): a wrong keep is named with why, a missed pair is counted. Two tries; after two misses the
 *   answer shows and Next.
 * Completion: all four rounds right. checkObjective returns { ok: true } only then; the last right Check calls
 * finishGame. A missed rule round ends the game on a Try again (dead end, no win).
 * Narration focus ids: board (the picture), oval-a, oval-b (the set ovals), check-btn (the Check button);
 * also roster (the pair-chip row), count (the pair counter). Elements a-<v> / b-<v>, arrows ar-<a>-<b>.
 * Diagram taps: transparent HTML buttons over the elements (SVG role=button groups have no click()).
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS } from 'simulations/base/kit/SimSvg.js';
import { elId, arId, fmtEl } from 'simulations/base/kit/SimMapSvg.js';
import { REL_CAST_CSS, TEXT, mapFor } from '../shared/RelCast.js';

const X = '\u00d7';
const ROUNDS = [
  { kind: 'build', A: [1, 2], B: [3, 4, 5] },
  { kind: 'build', A: ['a', 'b'], B: [1, 2] },
  { kind: 'rule', A: [1, 3, 5], B: [4, 9], rule: 'first element less than second',
    ok: (a, b) => a < b, why: (a, b) => `${fmtEl(a)} is not less than ${fmtEl(b)}.` },
  { kind: 'rule', A: [2, 3, 4], B: [4, 6, 8], rule: 'second element is twice the first',
    ok: (a, b) => b === 2 * a, why: (a, b) => `${fmtEl(b)} is not twice ${fmtEl(a)}.` },
];
const N = ROUNDS.length;
/** Diagram svg sizes: landscape (left of the side panel) and phone (312 design). */
const BOARD = { side: { W: 600, build: 280, rule: 264 }, phone: { W: 312, build: 210, rule: 200 } };

/** Every pair of A x B, first element in A order. */
function productOf(A, B) { const out = []; for (const a of A) for (const b of B) out.push([a, b]); return out; }
const same = (p, q) => String(p[0]) === String(q[0]) && String(p[1]) === String(q[1]);
const pairText = (p) => `(${fmtEl(p[0])}, ${fmtEl(p[1])})`;

const CSS = `
.gm.fc { gap: 0; padding: 10px 18px 10px 12px; }
.fc .fc-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: ${BOARD.side.W}px minmax(0, 1fr); gap: 22px; align-items: start; }
.fc .fc-board { display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 10px; }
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
.fc .fc-n { margin-left: 6px; color: var(--sim-label); }
.fc .fc-dot { width: 18px; height: 18px; border-radius: 50%; border: 2.5px solid var(--sim-stroke); background: var(--sim-bg-surface); }
.fc .fc-dot[data-s="now"] { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 30%, var(--sim-bg-surface)); }
.fc .fc-dot[data-s="won"] { border-color: var(--sim-good); background: var(--sim-good); }
.fc .fc-dot[data-s="lost"] { border-color: var(--sim-warning); background: var(--sim-bg-surface); border-style: dashed; }
.fc .fc-say { margin: 0; font-size: 24px; font-weight: 700; line-height: 1.35; color: var(--sim-label); padding: 8px 12px; min-height: 76px;
              border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); border-left: 8px solid var(--sim-stroke); }
.fc .fc-say[data-tone="good"] { border-left-color: var(--sim-good); }
.fc .fc-say[data-tone="coach"] { border-left-color: var(--sim-warning); }
.fc .fc-say[data-tone="calm"] { color: var(--sim-label-muted); }
.fc .fc-btns { display: flex; gap: 12px; flex-wrap: wrap; }
.fc .fc-go { min-width: 170px; font-size: 19px; font-weight: 800; }
.fc .fc-fn { border: 0; background: var(--sim-accent); color: var(--sim-bg-deep);
             box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label)); }
.fc .fc-go[hidden] { display: none; }
.fc .pb-roster { display: flex; align-items: center; justify-content: center; gap: 6px; flex-wrap: wrap; max-width: ${BOARD.side.W}px;
                 font: 700 26px/1 var(--sim-font); color: var(--sim-label); min-height: 48px; }
.fc .pb-chip { white-space: nowrap; display: inline-flex; align-items: center; justify-content: center; font: 700 24px/1 var(--sim-font); color: var(--sim-label);
               padding: 6px 8px; border-radius: var(--sim-radius-sm); background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-surface)); }
.fc .pb-chip.pb-new { animation: pb-pop 0.35s ease-out both; }
@keyframes pb-pop { from { opacity: 0; scale: 0.6; } to { opacity: 1; scale: 1; } }
.fc .pb-roster button.pb-chip { min-height: 48px; min-width: 84px; padding: 4px 10px; font-size: 24px; color: var(--sim-label-muted);
               border-color: var(--sim-stroke); background: var(--sim-bg-surface); }
.fc .pb-roster button.pb-chip[aria-pressed="true"] { color: var(--sim-label); border-color: var(--sim-accent);
               background: color-mix(in oklab, var(--sim-accent) 22%, var(--sim-bg-surface)); }
.fc .pb-roster button.pb-chip[data-s="warn"] { outline: 4px solid var(--sim-warning); outline-offset: 2px; }
.fc .pb-roster button.pb-chip:disabled { cursor: default; }
.fc .pb-empty { color: var(--sim-label-muted); font-size: 20px; font-weight: 700; }

/* Phone: title, then dots and the button in one row, the status line, then the board; all above the action bar. */
.sim-dom-root--portrait .gm.fc { padding: 2px 4px 6px; gap: 0; }
.sim-dom-root--portrait .fc h2 { font-size: 19px; line-height: 1.2; }
.sim-dom-root--portrait .fc .fc-main { display: flex; flex-direction: column; gap: 5px; }
.sim-dom-root--portrait .fc .fc-side { display: contents; }
.sim-dom-root--portrait .fc .gm-head { order: 0; }
.sim-dom-root--portrait .fc .fc-row { order: 1; display: flex; flex-direction: row; align-items: center; justify-content: space-between; gap: 8px; }
.sim-dom-root--portrait .fc .fc-dots, .gm-quill .sim-dom-root--portrait .fc .fc-dots { gap: 5px; font-size: 15px; padding-right: 0; }
.sim-dom-root--portrait .fc .fc-dot { width: 14px; height: 14px; }
.sim-dom-root--portrait .fc .fc-btns { flex: none; flex-wrap: nowrap; }
.sim-dom-root--portrait .fc .fc-go { min-width: 0; width: 120px; padding: 6px 8px; font-size: 18px; }
.sim-dom-root--portrait .fc .fc-say { order: 2; font-size: 16px; padding: 6px 10px; border-left-width: 6px; min-height: 0; }
.sim-dom-root--portrait .fc .fc-board { order: 3; gap: 4px; }
.sim-dom-root--portrait .fc .fc-hit { width: 52px; height: 52px; }
.sim-dom-root--portrait .fc .pb-roster { font-size: 17px; gap: 4px; min-height: 30px; max-width: ${BOARD.phone.W}px; }
.sim-dom-root--portrait .fc .pb-chip { font-size: 15px; padding: 3px 4px; }
.sim-dom-root--portrait .fc .gm-head .kicker { display: none; }
.sim-dom-root--portrait .fc .pb-roster.pb-keep { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px 6px; width: ${BOARD.phone.W}px; }
.sim-dom-root--portrait .fc .pb-roster.pb-keep .pb-brace { display: none; }
.sim-dom-root--portrait .fc .pb-roster button.pb-chip { min-height: 46px; min-width: 0; font-size: 20px; padding: 0; }
.sim-dom-root--portrait .fc .pb-empty { font-size: 15px; }
`;

export class ProductBuildGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Build A \u00d7 B in two rounds, then pick the pairs that meet the rule in two more.' } };
  static ARIA_LABEL = 'Build A \u00d7 B. Four rounds on an arrow diagram from set A to set B. Round 1: A = {1, 2}, B = {3, 4, 5}; round 2: A = {a, b}, B = {1, 2}: tap an element of A, then an element of B, to draw the arrow for that pair, until every pair of A \u00d7 B is drawn. Round 3: A = {1, 3, 5}, B = {4, 9}, keep the pairs whose first element is less than the second. Round 4: A = {2, 3, 4}, B = {4, 6, 8}, keep the pairs whose second element is twice the first. In rounds 3 and 4 every pair is drawn faintly; tap a pair to keep it, then Check. Two tries per rule round.';

  async setup() {
    await super.setup();
    mountGame(this, { css: SIM_SVG_CSS + REL_CAST_CSS + CSS, check: false, html: this._skeleton(), onResize: () => this._refit() });
    const gm = this.root.querySelector('.fc');
    this._onClickFn = (e) => {
      const b = e.target.closest?.('[data-act], [data-el], [data-pair]');
      if (!b || b.disabled) return;
      if (b.dataset.act) this._act(b.dataset.act);
      else if (b.dataset.pair != null) this.togglePair(Number(b.dataset.pair));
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
    this._fresh = true;
    this._paintBoard();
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
    const R = ROUNDS[this._round];
    this._all = productOf(R.A, R.B);
    this._drawn = [];
    this._keep = new Set();
    this._pick = null;
    this._miss = 0;
    this._flag = -1;
    this._last = null;
    this._newArrow = null;
    this._fresh = true;
  }

  _skeleton() {
    const dots = ROUNDS.map(() => '<span class="fc-dot"></span>').join('');
    return '<div class="gm fc"><div class="fc-main">'
      + '<div class="fc-board" data-narr="board">'
      + '<div class="fc-pic sv-stage"></div>'
      + '<div class="pb-roster" data-narr="roster" aria-live="polite"></div>'
      + '</div>'
      + '<div class="fc-side">'
      + '<div class="gm-head"><p class="kicker fc-kick"></p><h2 class="fc-title" aria-live="polite"></h2></div>'
      + '<div class="fc-row">'
      + `<div class="fc-dots" aria-hidden="true">${dots}<span class="fc-n" data-narr="count"></span></div>`
      + '<div class="fc-btns">'
      + '<button type="button" class="tap btn fc-go fc-fn fc-check" data-act="check" data-narr="check-btn">Check</button>'
      + '<button type="button" class="tap btn fc-go fc-next" data-act="next" hidden>Next round</button>'
      + '<button type="button" class="tap btn fc-go fc-again" data-act="again" hidden>Try again</button>'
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
  }

  /** data-el "a:<v>" or "b:<v>". */
  _tapEl(s) {
    const str = String(s ?? ''), side = str.slice(0, 1), key = str.slice(2);
    const R = ROUNDS[this._round], v = (side === 'a' ? R.A : R.B).find((x) => String(x) === key);
    if (v === undefined) return;
    if (side === 'a') this.tapA(v); else this.tapB(v);
  }

  /** Build rounds: pick the first element. */
  tapA(v) {
    const R = ROUNDS[this._round];
    if (this._done || R.kind !== 'build' || this._state[this._round] !== 'open') return this.testState();
    this._pick = v;
    this._newArrow = null;
    this._last = { kind: 'pick', v };
    this._paintAll();
    return this.testState();
  }

  /** Build rounds: pick the second element; draws the arrow (picked, v). */
  tapB(v) {
    const i = this._round, R = ROUNDS[i];
    if (this._done || R.kind !== 'build' || this._state[i] !== 'open') return this.testState();
    this._newArrow = null;
    if (this._pick == null) { this._last = { kind: 'need-a' }; this._paintAll(); return this.testState(); }
    const p = [this._pick, v];
    this._pick = null;
    if (this._drawn.some((q) => same(q, p))) this._last = { kind: 'again', p };
    else {
      this._drawn.push(p);
      this._newArrow = arId(p[0], p[1]);
      this._last = { kind: 'drawn', p };
      if (this._all.every((q) => this._drawn.some((d) => same(d, q)))) {
        this._state[i] = 'right';
        this._won[i] = true;
        this._last = { kind: 'built' };
        this.quill?.perform?.('hop');
      }
    }
    this._paintAll();
    return this.testState();
  }

  /** Rule rounds: keep or drop pair k of A x B. */
  togglePair(k) {
    const i = this._round, R = ROUNDS[i];
    if (this._done || R.kind !== 'rule' || this._state[i] !== 'open' || !this._all[k]) return this.testState();
    if (this._keep.has(k)) this._keep.delete(k); else this._keep.add(k);
    this._flag = -1;
    this._last = { kind: 'toggle' };
    this._paintAll();
    return this.testState();
  }

  /** The indices of A x B that meet the round's rule (computed). */
  _right() { const R = ROUNDS[this._round]; return this._all.map((p, k) => (R.ok(p[0], p[1]) ? k : -1)).filter((k) => k >= 0); }

  check() {
    const i = this._round, R = ROUNDS[i];
    if (this._done || R.kind !== 'rule' || this._state[i] !== 'open') return this.testState();
    if (!this._keep.size) { this._last = { kind: 'none' }; this._paintAll(); return this.testState(); }
    const right = this._right();
    const wrong = [...this._keep].filter((k) => !right.includes(k)).sort((a, b) => a - b);
    const missed = right.filter((k) => !this._keep.has(k));
    if (!wrong.length && !missed.length) {
      this._state[i] = 'right';
      this._won[i] = true;
      this._last = { kind: 'right', n: right.length };
      this.quill?.perform?.('hop');
    } else {
      this._miss++;
      this._flag = wrong.length ? wrong[0] : -1;
      this._last = wrong.length ? { kind: 'wrong', p: this._all[wrong[0]] } : { kind: 'missed', n: missed.length };
      if (this._miss >= 2) { this._state[i] = 'shown'; this._keep = new Set(right); this._flag = -1; }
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
    const R = ROUNDS[this._round];
    return { round: this._round + 1, kind: R.kind, state: this._state[this._round], drawn: this._drawn.length, of: this._all.length,
      keep: [...this._keep].sort((a, b) => a - b), right: R.kind === 'rule' ? this._right() : null, misses: this._miss,
      last: this._last?.kind ?? null, won: this._won.slice(), done: this._done, solved: !!this.solved };
  }

  /* ---- paint ------------------------------------------------------------ */

  _q$(sel) { return this.root?.querySelector(sel); }

  _paintAll() {
    if (!this._q$('.fc')) return;
    const i = this._round, R = ROUNDS[i], st = this._state[i], allWon = this._won.every(Boolean);
    this._q$('.fc-kick').textContent = `Round ${i + 1} of ${N}`;
    this._q$('.fc-title').textContent = this._done && allWon ? 'All four rounds are right'
      : R.kind === 'build' ? `Draw every pair of A\u00a0${X}\u00a0B` : `Rule: ${R.rule}`;
    this.root.querySelectorAll('.fc-dot').forEach((el, k) => {
      el.dataset.s = this._won[k] ? 'won' : this._state[k] === 'shown' ? 'lost' : k === i && !this._done ? 'now' : '';
    });
    this._q$('.fc-n').textContent = R.kind === 'build' ? `${this._drawn.length} of ${this._all.length} pairs` : `${this._keep.size} kept`;
    this._q$('.fc-check').hidden = R.kind !== 'rule' || st !== 'open';
    this._q$('.fc-next').hidden = st === 'open' || i >= N - 1;
    this._q$('.fc-again').hidden = !(this._done && !allWon);
    this._paintBoard();
    this._paintSay();
  }

  _paintBoard() {
    const box = this._q$('.fc-pic'), row = this._q$('.pb-roster');
    if (!box || !row) return;
    const PT = this._portrait(), D = PT ? BOARD.phone : BOARD.side, T = PT ? TEXT.phone : TEXT.side;
    const i = this._round, R = ROUNDS[i], open = this._state[i] === 'open', H = D[R.kind];
    const build = R.kind === 'build', W = D.W;
    const st = { W, portrait: PT };
    const pairs = build ? this._drawn : this._all;
    const keptIds = [...this._keep].map((k) => arId(...this._all[k]));
    let draw, fresh, each = 0.5;
    if (this._fresh) { draw = 0.15; each = build ? 0.5 : 0.3; }
    else if (this._newArrow) { draw = 0; fresh = [this._newArrow]; }
    const m = mapFor(st, R.A, R.B, pairs, {
      box: { x: 0, y: 0, w: W, h: H }, size: PT ? (build ? T.el : 28) : 40, ovalNarr: true,
      lit: build ? (this._pick != null ? [elId('a', this._pick)] : []) : keptIds,
      ring: build && this._pick != null ? [elId('a', this._pick)] : [],
      dim: build ? [] : this._all.map((p) => arId(...p)).filter((id) => !keptIds.includes(id)),
      draw, fresh, each,
    });
    this._fresh = false;
    this._newArrow = null;
    const hs = PT ? 26 : 32;
    const hits = build && open ? [...m.L.a.items.map((it) => ['a', it]), ...m.L.b.items.map((it) => ['b', it])]
      .map(([s, it]) => `<button type="button" class="fc-hit" data-el="${s}:${String(it.v)}" aria-label="${fmtEl(it.v)} in ${s.toUpperCase()}" style="left:${(it.x - hs).toFixed(1)}px;top:${(it.y - hs).toFixed(1)}px"></button>`).join('') : '';
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Arrow diagram from A to B">${m.svg}</svg>${hits}`;
    // The pair row: built pairs (build) or every pair of A x B as a keep toggle (rule).
    const last = this._last?.kind === 'drawn' ? this._drawn.length - 1 : -1;
    let chips;
    if (build) {
      chips = this._drawn.length ? this._drawn.map((p, k) => `<span class="pb-chip${k === last ? ' pb-new' : ''}">${pairText(p)}</span>`).join('<span>,</span>')
        : '<span class="pb-empty">no pairs yet</span>';
      row.className = 'pb-roster';
    } else {
      chips = this._all.map((p, k) => {
        const s = k === this._flag ? 'warn' : '';
        return `<button type="button" class="tap btn pb-chip" data-pair="${k}" data-narr="pair-${k}" data-s="${s}" aria-pressed="${this._keep.has(k)}"${open ? '' : ' disabled'}>${pairText(p)}</button>`;
      }).join('');
      row.className = 'pb-roster pb-keep';
    }
    row.innerHTML = `<span class="pb-brace">A ${X} B = {</span>${chips}<span class="pb-brace">}</span>`;
  }

  _paintSay() {
    const el = this._q$('.fc-say');
    if (!el) return;
    const i = this._round, R = ROUNDS[i], st = this._state[i], j = this._last;
    let tone = 'calm', say;
    const tail = i < N - 1 || this._won.every(Boolean) ? '' : ` ${this._won.filter(Boolean).length} of ${N} right: get all four to win.`;
    if (this._done && this._won.every(Boolean)) { tone = 'good'; say = `All four right. A ${X} B holds every pair (a, b) with a in A and b in B.`; }
    else if (st === 'right') {
      tone = 'good';
      say = j?.kind === 'built' ? `Yes: all ${this._all.length} pairs of A ${X} B are drawn.` : `Yes: all ${j?.n ?? this._right().length} pairs.`;
      say += tail;
    } else if (st === 'shown') {
      tone = 'coach';
      say = `The answer: ${this._right().map((k) => pairText(this._all[k])).join(', ')}.` + tail;
    } else if (!j) {
      say = R.kind === 'build' ? 'Tap an element of A, then an element of B.' : 'Tap the pairs that meet the rule, then Check.';
    } else if (j.kind === 'pick') say = `${fmtEl(j.v)} picked. Now tap an element of B.`;
    else if (j.kind === 'need-a') { tone = 'coach'; say = 'Tap an element of A first.'; }
    else if (j.kind === 'again') { tone = 'coach'; say = `${pairText(j.p)} is already in.`; }
    else if (j.kind === 'drawn') say = `${pairText(j.p)} is in. Tap the next element of A.`;
    else if (j.kind === 'none') { tone = 'coach'; say = 'Tap the pairs that meet the rule first.'; }
    else if (j.kind === 'wrong') { tone = 'coach'; say = `${pairText(j.p)}: ${R.why(j.p[0], j.p[1])}`; }
    else if (j.kind === 'missed') { tone = 'coach'; say = j.n === 1 ? 'One more pair meets the rule.' : `${j.n} more pairs meet the rule.`; }
    else say = 'Tap the pairs that meet the rule, then Check.';
    el.dataset.tone = tone;
    el.textContent = say;
  }
}
