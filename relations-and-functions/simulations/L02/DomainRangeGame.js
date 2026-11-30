/**
 * DomainRangeGame - blk-l02-s08, mini-game@1, no beats. GameFrame board (model: L01 ProductBuildGame).
 * Four rounds on one arrow diagram (A oval left, B oval right, arrows A to B), shown before the first tap.
 * Each round has two phases: tap the elements of A that make the domain, Check; then tap the elements of B
 * that make the range, Check. Taps toggle; a chosen element gets an accent ring. A found domain / range stays
 * lit (accent disc) and is written under the diagram ("domain = {1, 2, 4}").
 * R1 diagram: A = {1, 2, 3, 4}, B = {5, 6, 7}, R = {(1, 5), (2, 5), (4, 7)}.
 * R2 roster: A = {a, b, c}, B = {1, 2, 3}, R = {(a, 2), (c, 2), (c, 3)}: the roster row shows, no arrows.
 * R3 diagram, a relation on A = {1, 2, 3, 4} (both ovals A, tone 1): R = {(a, b) : b = a + 1}, pairs computed.
 * R4 rule: A = {2, 3, 4}, B = {4, 6, 8, 9}, R = {(a, b) : b = 2a}: only the rule shows; pairs computed.
 * In R2 and R4 the arrows of R draw in when the round ends (and the rule row becomes the roster).
 * Answers: domainOf / rangeOf over the pairs (kit). An extra element gets a warning ring and is named with why;
 * a missing one is counted. Two tries per phase; after two misses that phase shows its answer (round lost).
 * Completion: all four rounds right (both phases of each). checkObjective returns { ok: true } only then; the
 * last right Check calls finishGame. A lost round ends the game on a Try again (dead end, no win).
 * Narration focus ids: board (the picture), oval-a, oval-b (the set ovals), check-btn (the Check button);
 * also rel (the R row), found (the domain / range row). Elements a-<v> / b-<v>, arrows ar-<a>-<b>.
 * Diagram taps: transparent HTML buttons over the elements (SVG role=button groups have no click()).
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS } from 'simulations/base/kit/SimSvg.js';
import { elId, fmtEl, domainOf, rangeOf, mapSvg } from 'simulations/base/kit/SimMapSvg.js';
import { REL_CAST_CSS, TEXT, mapFor } from '../shared/RelCast.js';

/** Every pair of A x B that meets ok(a, b), first element in A order. */
function pairsBy(A, B, ok) { const out = []; for (const a of A) for (const b of B) if (ok(a, b)) out.push([a, b]); return out; }
const pairText = (p) => `(${fmtEl(p[0])}, ${fmtEl(p[1])})`;
const setText = (xs) => `{${xs.map(fmtEl).join(', ')}}`;
const rosterText = (pairs) => `R = {${pairs.map(pairText).join(', ')}}`;

const ROUNDS = [
  { show: 'diagram', A: [1, 2, 3, 4], B: [5, 6, 7], pairs: [[1, 5], [2, 5], [4, 7]] },
  { show: 'roster', A: ['a', 'b', 'c'], B: [1, 2, 3], pairs: [['a', 2], ['c', 2], ['c', 3]] },
  { show: 'diagram', onA: true, A: [1, 2, 3, 4], B: [1, 2, 3, 4], rule: 'R = {(a, b) : b = a + 1}',
    pairs: pairsBy([1, 2, 3, 4], [1, 2, 3, 4], (a, b) => b === a + 1) },
  { show: 'rule', A: [2, 3, 4], B: [4, 6, 8, 9], rule: 'R = {(a, b) : b = 2a}',
    pairs: pairsBy([2, 3, 4], [4, 6, 8, 9], (a, b) => b === 2 * a) },
];
const N = ROUNDS.length;
/** Diagram svg sizes: landscape (left of the side panel) and phone (full board width). */
const BOARD = { side: { W: 600, H: 296, el: 28 }, phone: { W: 312, H: 290, el: 26 } };
/** Hit radius (design px): phone rows are about 53 apart (2.2 x 23 fits); side rows about 54 apart (mouse; 52 design is about 38 px at 1280). */
const HIT = { side: 26, phone: 23 };

const CSS = `
.gm.fc { gap: 0; padding: 10px 18px 10px 12px; }
.fc .fc-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: ${BOARD.side.W}px minmax(0, 1fr); gap: 22px; align-items: start; }
.fc .fc-board { display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 6px; }
.fc .fc-board svg { display: block; overflow: visible; }
.fc .fc-pic { position: relative; }
.fc .fc-hit { position: absolute; width: ${HIT.side * 2}px; height: ${HIT.side * 2}px; border-radius: 50%; padding: 0; margin: 0; cursor: pointer;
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
.fc .dr-line { display: flex; align-items: center; justify-content: center; gap: 14px; flex-wrap: wrap; max-width: ${BOARD.side.W}px;
               font: 700 26px/1.2 var(--sim-font); color: var(--sim-label); min-height: 30px; text-align: center; }
.fc .dr-line[hidden] { display: none; }
.fc .dr-chip { white-space: nowrap; padding: 4px 10px; border-radius: var(--sim-radius-sm); background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-surface)); }
.fc .dr-chip.dr-new { animation: dr-pop 0.35s ease-out both; }
@keyframes dr-pop { from { opacity: 0; scale: 0.6; } to { opacity: 1; scale: 1; } }
.fc .dr-found .dr-chip { color: var(--sim-label); box-shadow: inset 0 0 0 2px var(--sim-accent); }
.fc .dr-empty { color: var(--sim-label-muted); font-size: 26px; }

/* Phone: title, then dots and the button in one row, the status line, then the board at full width. */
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
.sim-dom-root--portrait .fc .fc-hit { width: ${HIT.phone * 2}px; height: ${HIT.phone * 2}px; }
.sim-dom-root--portrait .fc .dr-line { font-size: 20px; gap: 6px; min-height: 22px; max-width: ${BOARD.phone.W}px; }
.sim-dom-root--portrait .fc .dr-chip { padding: 2px 6px; }
.sim-dom-root--portrait .fc .dr-empty { font-size: 20px; }
.sim-dom-root--portrait .fc .gm-head .kicker { display: none; }
`;

export class DomainRangeGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Get all four rounds right: tap the domain and check, then tap the range and check.' } };
  static ARIA_LABEL = 'Domain and range. Four rounds, each a relation R from set A to set B. Round 1: an arrow diagram, A = {1, 2, 3, 4}, B = {5, 6, 7}. Round 2: R = {(a, 2), (c, 2), (c, 3)} in roster form, A = {a, b, c}, B = {1, 2, 3}. Round 3: an arrow diagram of a relation on A = {1, 2, 3, 4}, R = {(a, b) : b = a + 1}. Round 4: A = {2, 3, 4}, B = {4, 6, 8, 9}, R = {(a, b) : b = 2a}. In each round tap every element of A in the domain and press Check, then tap every element of B in the range and press Check. Two tries for each.';

  async setup() {
    await super.setup();
    mountGame(this, { css: SIM_SVG_CSS + REL_CAST_CSS + CSS, check: false, html: this._skeleton(), onResize: () => this._refit() });
    const gm = this.root.querySelector('.fc');
    this._onClickFn = (e) => {
      const b = e.target.closest?.('[data-act], [data-el]');
      if (!b || b.disabled) return;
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
    this._phase = 'dom';
    this._pick = new Set();
    this._ok = { dom: false, ran: false };
    this._miss = 0;
    this._warn = null;
    this._last = null;
    this._fresh = true;
    this._reveal = false;
  }

  _skeleton() {
    const dots = ROUNDS.map(() => '<span class="fc-dot"></span>').join('');
    return '<div class="gm fc"><div class="fc-main">'
      + '<div class="fc-board" data-narr="board">'
      + '<div class="fc-pic sv-stage"></div>'
      + '<div class="dr-line dr-rel" data-narr="rel"></div>'
      + '<div class="dr-line dr-found" data-narr="found" aria-live="polite"></div>'
      + '</div>'
      + '<div class="fc-side">'
      + '<div class="gm-head"><p class="kicker fc-kick"></p><h2 class="fc-title" aria-live="polite"></h2></div>'
      + '<div class="fc-row">'
      + `<div class="fc-dots" aria-hidden="true">${dots}</div>`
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
    if (v !== undefined) this.tap(side, v);
  }

  /** The side the current phase taps: 'a' (domain) or 'b' (range). */
  _side() { return this._phase === 'dom' ? 'a' : this._phase === 'ran' ? 'b' : null; }

  /** The right answer of a phase, computed from the pairs. */
  _answer(phase = this._phase) {
    const R = ROUNDS[this._round];
    return phase === 'dom' ? domainOf(R.pairs, R.A) : rangeOf(R.pairs, R.B);
  }

  /** Toggle element v of side 'a' / 'b' in or out of the current pick. */
  tap(side, v) {
    if (this._done || side !== this._side()) return this.testState();
    const k = String(v);
    if (this._pick.has(k)) this._pick.delete(k); else this._pick.add(k);
    this._warn = null;
    this._last = { kind: 'toggle' };
    this._paintAll();
    return this.testState();
  }

  check() {
    const i = this._round, R = ROUNDS[i], ph = this._phase;
    if (this._done || (ph !== 'dom' && ph !== 'ran')) return this.testState();
    if (!this._pick.size) { this._last = { kind: 'none' }; this._paintAll(); return this.testState(); }
    const right = this._answer(), set = ph === 'dom' ? R.A : R.B;
    const extra = set.filter((v) => this._pick.has(String(v)) && !right.some((r) => String(r) === String(v)));
    const missed = right.filter((v) => !this._pick.has(String(v)));
    if (!extra.length && !missed.length) {
      this._ok[ph] = true;
      this._last = { kind: 'right', ph };
      this._closePhase();
    } else {
      this._miss++;
      this._warn = extra.length ? extra[0] : null;
      this._last = extra.length ? { kind: 'extra', ph, v: extra[0] } : { kind: 'missed', ph, n: missed.length };
      if (this._miss >= 2) { this._warn = null; this._last = { kind: 'shown', ph }; this._closePhase(); }
    }
    this._paintAll();
    if (this._done && this._won.every(Boolean)) finishGame(this);
    return this.testState();
  }

  /** The phase is over (right or answer shown): domain moves on to range; range ends the round. */
  _closePhase() {
    const i = this._round;
    this._pick = new Set();
    this._miss = 0;
    if (this._phase === 'dom') { this._phase = 'ran'; return; }
    this._phase = 'end';
    this._won[i] = this._ok.dom && this._ok.ran;
    this._state[i] = this._won[i] ? 'right' : 'shown';
    if (ROUNDS[i].show !== 'diagram') this._reveal = true;
    if (this._won[i]) this.quill?.perform?.('hop');
    if (i === N - 1) this._done = true;
  }

  next() {
    if (this._phase !== 'end' || this._round >= N - 1) return this.testState();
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
    return { round: this._round + 1, phase: this._phase, state: this._state[this._round], pick: [...this._pick],
      answer: this._phase === 'end' ? null : this._answer().map(String), domain: this._answer('dom').map(String),
      range: this._answer('ran').map(String), misses: this._miss, last: this._last?.kind ?? null,
      won: this._won.slice(), done: this._done, solved: !!this.solved };
  }

  /* ---- paint ------------------------------------------------------------ */

  _q$(sel) { return this.root?.querySelector(sel); }

  _paintAll() {
    if (!this._q$('.fc')) return;
    const i = this._round, ph = this._phase, allWon = this._won.every(Boolean);
    this._q$('.fc-kick').textContent = `Round ${i + 1} of ${N}`;
    this._q$('.fc-title').textContent = this._done && allWon ? 'All four rounds are right'
      : ph === 'dom' ? 'Tap the domain of R' : ph === 'ran' ? 'Tap the range of R'
        : this._won[i] ? `Round ${i + 1} is right` : `Round ${i + 1}: the answer`;
    this.root.querySelectorAll('.fc-dot').forEach((el, k) => {
      el.dataset.s = this._won[k] ? 'won' : this._state[k] === 'shown' ? 'lost' : k === i && !this._done ? 'now' : '';
    });
    this._q$('.fc-check').hidden = ph === 'end';
    this._q$('.fc-next').hidden = ph !== 'end' || i >= N - 1;
    this._q$('.fc-again').hidden = !(this._done && !allWon);
    this._paintBoard();
    this._paintSay();
  }

  /**
   * The diagram: both ovals the same height; arrows drawn from a copy of the layout whose element widths
   * are widened so every arrow starts and ends outside an element's disc or ring (kit radius: max(w / 2 +
   * 0.38 size, 0.8 size) + 2, stroke 3.5); the elements are drawn on top from the true layout.
   */
  _map(PT, D, R, pairs, o) {
    const m = mapFor({ W: D.W, portrait: PT }, R.A, R.B, [], o), L = m.L;
    L.a.ry = L.b.ry = Math.max(L.a.ry, L.b.ry);
    const wide = (S) => ({ ...S, items: S.items.map((it) => {
      const ringR = Math.max(it.w / 2 + L.size * 0.38, L.size * 0.8) + 2 + 1.75 + 4;
      return { ...it, w: Math.max(it.w, 2 * (ringR - L.size * 0.31)) };
    }) });
    const a = wide(L.a), b = wide(L.b), all = new Map([...a.items, ...b.items].map((it) => [it.id, it]));
    const Lw = { ...L, a, b, el: (id) => all.get(id) };
    const ids = [...L.a.items, ...L.b.items].map((it) => it.id);
    const under = mapSvg(Lw, pairs, { ...o, hidden: ids });
    const over = mapSvg(L, [], o).replace(/<g data-narr="oval-[ab]"[^>]*>.*?<\/g>/g, '');
    return { L, svg: under + over };
  }

  _paintBoard() {
    const box = this._q$('.fc-pic'), rel = this._q$('.dr-rel'), found = this._q$('.dr-found');
    if (!box || !rel || !found) return;
    const PT = this._portrait(), D = PT ? BOARD.phone : BOARD.side, T = PT ? TEXT.phone : TEXT.side;
    const i = this._round, R = ROUNDS[i], ph = this._phase, side = this._side();
    const arrows = R.show === 'diagram' || this._reveal;
    const domDone = ph !== 'dom', ranDone = ph === 'end';
    const lit = [...(domDone ? domainOf(R.pairs, R.A).map((v) => elId('a', v)) : []),
      ...(ranDone ? rangeOf(R.pairs, R.B).map((v) => elId('b', v)) : [])];
    const ring = side ? [...this._pick].map((k) => elId(side, (side === 'a' ? R.A : R.B).find((x) => String(x) === k))) : [];
    let draw, each = 0.4;
    if (this._fresh && R.show === 'diagram') draw = 0.15;
    else if (this._reveal && this._last?.kind && ph === 'end' && !this._revealed) { draw = 0.1; each = 0.5; this._revealed = true; }
    if (ph !== 'end') this._revealed = false;
    const m = this._map(PT, D, R, arrows ? R.pairs : [], {
      box: { x: 0, y: 0, w: D.W, h: D.H }, size: D.el, ovalNarr: true, onA: !!R.onA,
      lit, ring: ring.filter((id) => this._warn == null || id !== elId(side, this._warn)),
      warn: this._warn != null ? [elId(side, this._warn)] : [], draw, each,
    });
    this._fresh = false;
    const hs = PT ? HIT.phone : HIT.side;
    const items = side === 'a' ? m.L.a.items : side === 'b' ? m.L.b.items : [];
    const hits = items.map((it) => `<button type="button" class="fc-hit" data-el="${side}:${String(it.v)}" aria-pressed="${this._pick.has(String(it.v))}" aria-label="${fmtEl(it.v)} in ${side === 'a' ? 'A' : (R.onA ? 'A, right' : 'B')}" style="left:${(it.x - hs).toFixed(1)}px;top:${(it.y - hs).toFixed(1)}px"></button>`).join('');
    box.innerHTML = `<svg viewBox="0 0 ${D.W} ${D.H}" width="${D.W}" height="${D.H}" role="img" aria-label="Arrow diagram of R from A to ${R.onA ? 'A' : 'B'}">${m.svg}</svg>${hits}`;
    // The R row: the roster (R2), the rule (R3, R4); after R4 ends, the computed roster.
    const relText = R.show === 'roster' || (R.show === 'rule' && this._reveal) ? rosterText(R.pairs) : R.rule ?? '';
    rel.hidden = !relText;
    rel.innerHTML = relText ? `<span class="dr-chip">${relText}</span>` : '';
    // The found row: domain, then range, as each phase closes.
    const chips = [];
    if (domDone) chips.push(`<span class="dr-chip${ph === 'ran' && this._last?.ph === 'dom' ? ' dr-new' : ''}">domain = ${setText(domainOf(R.pairs, R.A))}</span>`);
    if (ranDone) chips.push(`<span class="dr-chip${this._last?.ph === 'ran' ? ' dr-new' : ''}">range = ${setText(rangeOf(R.pairs, R.B))}</span>`);
    found.innerHTML = chips.length ? chips.join('') : '<span class="dr-empty">domain = { ? }</span>';
  }

  _paintSay() {
    const el = this._q$('.fc-say');
    if (!el) return;
    const i = this._round, R = ROUNDS[i], ph = this._phase, j = this._last;
    const diag = R.show === 'diagram';
    let tone = 'calm', say;
    const tail = i < N - 1 || this._won.every(Boolean) ? '' : ` ${this._won.filter(Boolean).length} of ${N} right: get all four to win.`;
    const word = (p) => (p === 'dom' ? 'domain' : 'range');
    const found = (p) => `${word(p)} ${setText(this._answer(p))}`;
    if (this._done && this._won.every(Boolean)) { tone = 'good'; say = 'All four right. The domain holds the first elements of R, the range the second elements.'; }
    else if (!j || j.kind === 'toggle') {
      say = ph === 'dom' ? 'Tap every element of A in the domain, then Check.' : 'Tap every element of B in the range, then Check.';
      if (j?.kind === 'toggle') say = `${this._pick.size} chosen. Check when the ${ph === 'dom' ? 'domain' : 'range'} is complete.`;
    } else if (j.kind === 'none') { tone = 'coach'; say = `Tap the elements of the ${ph === 'dom' ? 'domain' : 'range'} first.`; }
    else if (j.kind === 'extra') {
      tone = 'coach';
      const v = fmtEl(j.v);
      if (j.ph === 'dom') say = diag ? `${v} sends no arrow: it is not in the domain.` : `No pair in R starts with ${v}: it is not in the domain.`;
      else say = diag ? `${v} is in the codomain, but no arrow ends there.` : `${v} is in the codomain, but no pair in R ends with ${v}.`;
    } else if (j.kind === 'missed') { tone = 'coach'; say = j.n === 1 ? 'One more element belongs.' : `${j.n} more elements belong.`; }
    else if (j.kind === 'right') {
      tone = 'good';
      say = `Yes: ${found(j.ph)}.`;
      say += ph === 'ran' ? ' Now tap the range.' : tail;
    } else if (j.kind === 'shown') {
      tone = 'coach';
      say = `The answer: ${found(j.ph)}.`;
      say += ph === 'ran' ? ' Now tap the range.' : tail;
    }
    el.dataset.tone = tone;
    el.textContent = say;
  }
}
