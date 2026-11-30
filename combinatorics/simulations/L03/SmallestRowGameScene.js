/**
 * SmallestRowGameScene - blk-l03-s06, mini-game@1 on GameFrame (no beats, no mascot on the board).
 * A class takes one photo a day (a minute, a second), the friends in a new line-up each time, no line-up twice.
 * Three rounds, fixed order. Each round: a row of lettered friends, - and + (1 to 12, start at 3), Check.
 *   check   n! = value beside the target
 *     short   n! < target: one true line, the line-ups run out first
 *     extra   n! and (n - 1)! both enough: one friend fewer also gives enough, find the fewest
 *     won     the strip n x (n - 1) x ... x 1 assembles
 * The objective is true after the third win. Every count is computed (C.fact). Motion is the cast's.
 * Colours are tokens only. ASCII only.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS } from 'simulations/base/kit/SimSvg.js';
import { SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import * as C from '../shared/CountCast.js';

const MIN = 1, MAX = 12, START = 3;
const LETTERS = Array.from({ length: MAX }, (_, i) => String.fromCharCode(65 + i));
const GE = String.fromCharCode(0x2265), MINUS = String.fromCharCode(0x2212);
const fmt = (v) => C.fmtIN(v);
const plural = (v, w) => `${fmt(v)} ${w}${v === 1 ? '' : 's'}`;

/** The targets are computed from the units, never typed as totals. */
const ROUNDS = [
  { unit: 'day', target: 365, line: (t) => `One photo a day for a year of ${fmt(t)} days.` },
  { unit: 'minute', target: 24 * 60, line: (t) => `One photo a minute for a whole day: ${fmt(t)} minutes.` },
  { unit: 'second', target: 365 * 24 * 60 * 60, line: (t) => `One photo a second for a year: ${fmt(t)} seconds.` },
];
/** The fewest friends whose line-ups last: n! >= target and (n - 1)! < target. */
const fewestFor = (t) => { let n = 1; while (C.fact(n) < t) n++; return n; };
const verdictOf = (n, t) => (C.fact(n) < t ? 'short' : n > 1 && C.fact(n - 1) >= t ? 'extra' : 'won');

/** Stage geometry. side: 600 x 320, phone: 312 x 160. The count of friends is in the button row, not here. */
const SIDE = { W: 600, H: 320, r: 21, pitch: 50, rMax: 32, pitchMax: 76, per: MAX, rowY: 52, rows: 0, line: 164, big: 52, sub: 208, subSize: 26, stripY: 246, stripH: 54 };
const PHONE = { W: 312, H: 160, r: 19, pitch: 47, per: 6, rowY: 22, rows: 44, line: 122, big: 32, sub: 150, subSize: 19, stripY: 20, stripH: 50 };

/** Token size and pitch for a row of n: big while few friends stand there, down to r / pitch at 12 (side only). */
const lay = (G, n) => (G.rMax ? { pitch: Math.min(G.pitchMax, (G.W - 8) / n), r: Math.min(G.rMax, Math.max(G.r, ((G.W - 8) / n) * 0.42)) } : { pitch: G.pitch, r: G.r });

/** Font size that keeps a string inside w (digits and commas are narrow). */
const fit = (s, size, w) => Math.max(17, Math.min(size, w / (s.length * 0.56)));

const CSS = `
.gm.sr { padding: 8px 14px 8px 10px; gap: 0; }
.sr [hidden] { display: none !important; }
.sr .sr-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 600px minmax(0, 1fr); gap: 26px; align-items: center; }
.sr .sr-stage { position: relative; width: 600px; cursor: pointer; }
.sr .sr-stage svg { display: block; overflow: visible; pointer-events: none; }
.sr .sr-side { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.sr h2 { font-size: 29px; margin: 2px 0; }
.sr .sr-r { display: none; }
.sr .sub { font-size: 20px; font-weight: 700; line-height: 1.3; }
.sr .sr-say { margin: 0; font-size: 19px; font-weight: 700; line-height: 1.3; padding: 8px 12px; min-height: calc(3.9em + 20px);
              border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); border-left: 8px solid var(--sim-stroke); }
.sr .sr-say[data-tone="ask"] { border-left-color: var(--sim-accent); }
.sr .sr-say[data-tone="good"] { border-left-color: var(--sim-good); }
.sr .sr-say[data-tone="bad"] { border-left-color: var(--sim-bad); }
.sr .sr-act { display: flex; align-items: center; gap: 10px; min-height: 60px; }
.sr .sr-n { flex: 1 1 auto; min-width: 0; text-align: center; white-space: nowrap; font: 800 21px/1.1 var(--sim-font); color: var(--sim-label); }
.gm.sr .sr-step { flex: none; width: 58px; min-height: 56px; padding: 0 0 4px; font: 800 32px/1 var(--sim-font-numeral, var(--sim-font));
                  background: var(--sim-bg-surface); color: var(--sim-label); border: 2px solid var(--sim-accent); box-shadow: 0 3px 0 var(--sim-accent); }
.gm.sr .sr-step:disabled { opacity: 0.38; }
.gm.sr .sr-go { flex: none; min-width: 120px; min-height: 56px; border: 0; font-size: 20px; font-weight: 800; background: var(--sim-accent);
                color: var(--sim-ink-on-accent, var(--sim-bg-deep)); box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label)); }

/* Phone: round line, stage, buttons, then the one line. */
.sim-dom-root--portrait .gm.sr { padding: 0 4px 6px; }
.sim-dom-root--portrait .sr .sr-main { display: flex; flex-direction: column; align-items: stretch; gap: 4px; }
.sim-dom-root--portrait .sr .sr-side { display: contents; }
.sim-dom-root--portrait .sr .gm-head { order: 0; }
.sim-dom-root--portrait .sr .sr-stage { order: 1; width: 312px; align-self: center; }
.sim-dom-root--portrait .sr .sr-act { order: 2; min-height: 0; gap: 6px; }
.sim-dom-root--portrait .sr .sr-say { order: 3; font-size: 16px; line-height: 1.22; padding: 3px 8px; border-left-width: 6px; min-height: calc(2.44em + 8px); }
.sim-dom-root--portrait .sr h2 { font-size: 20px; margin: 0; display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.sim-dom-root--portrait .sr .sr-r { display: inline; flex: none; font: 800 18px/1 var(--sim-font-numeral, var(--sim-font)); color: var(--sim-annot); }
.sim-dom-root--portrait .sr .sub { font-size: 16px; line-height: 1.2; }
.sim-dom-root--portrait .sr .sr-n { font-size: 16px; }
.sim-dom-root--portrait .gm.sr .sr-step { width: 48px; min-height: 48px; font-size: 28px; }
.sim-dom-root--portrait .gm.sr .sr-go { min-width: 100px; min-height: 48px; font-size: 18px; }
`;

export class SmallestRowGameScene extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Three rounds. In each, find the fewest friends whose photo line-ups last the whole time given, with no line-up used twice.' } };
  static ARIA_LABEL = 'Three rounds of photo line-ups. Set the number of friends with the minus and plus buttons, then tap Check to compare the number of line-ups, n factorial, with the photos needed. A round is won by the fewest friends that give enough line-ups.';

  async setup() {
    await super.setup();
    mountGame(this, { css: SIM_LOOK_DOM_CSS + SIM_SVG_CSS + C.COUNT_CAST_CSS + CSS, check: false, html: this._skeleton(), onResize: () => this._refit() });
    // The board is the line-up and nothing else: the game's chrome keeps the mascot.
    this.quill?.destroy();
    this.quill = null;
    this._scaleWrap?.classList.remove('gm-quill');
    this._onClickFn = (e) => {
      const b = e.target.closest?.('button[data-act]');
      if (b) {
        this._act(b.dataset.act);
        if (e.detail === 0) this._keepFocus();
      } else if (e.target.closest?.('.sr-stage')) this._paintStage(this._play(this._last));
    };
    this.root.querySelector('.sr')?.addEventListener('click', this._onClickFn);
    this._wasPortrait = this._portrait();
    this._resetGame();
    this._paint();
  }

  resetChallenge() { super.resetChallenge?.(); this._resetGame(); this._paint(); }

  _resetGame() {
    this._won = ROUNDS.map(() => false);
    this._open(0);
  }

  _open(i) {
    this._round = i;
    this._n = START;
    this._checked = null;   // the n of the last Check, while it still stands
    this._last = 'land';
  }

  _skeleton() {
    return '<div class="gm sr sl-backdrop"><div class="sr-main">'
      + '<div class="sr-stage sv-stage"></div>'
      + '<div class="sr-side">'
      + '<div class="gm-head"><p class="kicker sr-k"></p><h2><span>A new line-up for every photo</span><span class="sr-r"></span></h2><p class="sub sr-sub"></p></div>'
      + '<p class="sr-say" aria-live="polite"></p>'
      + '<div class="sr-act">'
      + '<button type="button" class="tap btn sr-step" data-act="less" aria-label="One friend fewer">' + MINUS + '</button>'
      + '<span class="sr-n"></span>'
      + '<button type="button" class="tap btn sr-step" data-act="more" aria-label="One friend more">+</button>'
      + '<button type="button" class="tap btn sr-go" data-act="go"></button>'
      + '</div></div></div></div>';
  }

  /* ---- state ------------------------------------------------------------ */

  _portrait() { return !!this.root?.classList.contains('sim-dom-root--portrait'); }

  _refit() {
    if (this._portrait() === this._wasPortrait) return;
    this._wasPortrait = this._portrait();
    this._paintStage();
  }

  _keepFocus() {
    const won = this._won[this._round];
    this.root?.querySelector(won ? '.sr-go' : this._n >= MAX ? '[data-act="less"]' : '[data-act="more"]')?.focus?.();
  }

  _act(act) {
    if (act === 'less') this.setFriends(this._n - 1);
    else if (act === 'more') this.setFriends(this._n + 1);
    else if (!this._won[this._round]) this.check();
    else if (this._round < ROUNDS.length - 1) { this._open(this._round + 1); this._paint(); } else this.resetChallenge();
  }

  setFriends(n) {
    if (this._won[this._round] || n < MIN || n > MAX || n === this._n) return this.testState();
    this._last = n > this._n ? 'add' : 'drop';
    this._was = this._n;
    this._n = n;
    this._checked = null;
    this._paint();
    return this.testState();
  }

  check() {
    if (this._won[this._round]) return this.testState();
    const R = ROUNDS[this._round];
    this._checked = this._n;
    const v = verdictOf(this._n, R.target);
    this._last = v === 'won' ? 'won' : 'check';
    if (v === 'won') this._won[this._round] = true;
    this._paint();
    if (this._won.every(Boolean)) finishGame(this);
    return this.testState();
  }

  /** Only the whole game is a win. */
  checkObjective() { return this._won?.every(Boolean) ? { ok: true } : null; }

  testState() {
    const R = ROUNDS[this._round];
    return {
      round: this._round + 1, n: this._n, checked: this._checked, value: C.fact(this._n), target: R.target,
      verdict: this._checked == null ? null : verdictOf(this._checked, R.target), fewest: fewestFor(R.target),
      won: this._won.slice(), done: this._won.every(Boolean),
    };
  }

  /* ---- paint ------------------------------------------------------------ */

  _play(kind) { return reducedMotion() ? null : { kind, m: { t: 0 } }; }

  _paint() {
    const $ = (s) => this.root?.querySelector(s);
    if (!$('.sr')) return;
    const R = ROUNDS[this._round], won = this._won[this._round], last = this._round === ROUNDS.length - 1;
    $('.sr-k').textContent = `Round ${this._round + 1} of ${ROUNDS.length}`;
    $('.sr-r').textContent = `${this._round + 1}/${ROUNDS.length}`;
    $('.sr-sub').textContent = R.line(R.target);
    $('.sr-n').textContent = plural(this._n, 'friend');
    $('[data-act="less"]').disabled = won || this._n <= MIN;
    $('[data-act="more"]').disabled = won || this._n >= MAX;
    $('.sr-go').textContent = !won ? 'Check' : last ? 'Play again' : 'Next round';
    const [t, say] = this._line();
    $('.sr-say').dataset.tone = t;
    $('.sr-say').textContent = say;
    this._paintStage(this._play(this._last));
  }

  _line() {
    const R = ROUNDS[this._round], n = this._checked, T = R.target;
    if (n == null) return ['ask', `How few friends give at least ${fmt(T)} line-ups? Set the row, then Check.`];
    const v = C.fact(n), verdict = verdictOf(n, T);
    if (verdict === 'short') return ['bad', `Only ${plural(v, 'line-up')}: they run out after ${plural(v, R.unit)}, before the ${fmt(T)} are up.`];
    if (verdict === 'extra') return ['ask', `Enough. But ${n - 1} friends give ${n - 1}! = ${fmt(C.fact(n - 1))}, also enough. Find the fewest.`];
    const end = this._round === ROUNDS.length - 1 ? ' All three rounds done.' : '';
    return ['good', `${n} friends it is: ${n}! = ${fmt(v)} lasts, ${n - 1}! = ${fmt(C.fact(n - 1))} runs out.${end}`];
  }

  _paintStage(play) {
    const host = this.root?.querySelector('.sr-stage');
    if (!host) return;
    const phone = this._portrait(), G = phone ? PHONE : SIDE, R = ROUNDS[this._round], T = R.target;
    const F = C.frame({ W: phone ? 312 : 528, portrait: phone }), m = play?.m ?? null, kind = play?.kind;
    const now = (on) => (on ? m : null);
    const n = this._n, won = this._won[this._round], checked = this._checked === n;

    // The friends: one row on the side, rows of 6 on a phone (centred when one row is enough).
    const rows = Math.ceil(n / G.per), at = (i) => {
      const row = Math.floor(i / G.per), inRow = Math.min(G.per, n - row * G.per), col = i - row * G.per;
      const y = G.rowY + (phone && rows === 1 ? G.rows / 2 : row * G.rows);
      return { x: G.W / 2 + (col - (inRow - 1) / 2) * lay(G, n).pitch, y };
    };
    let friends = '';
    for (let i = 0; i < n; i++) {
      const p = at(i), tk = C.token(p.x, p.y, LETTERS[i], { r: lay(G, n).r, tone: C.TONE.option }).svg;
      friends += i === n - 1 ? C.pop(tk, now(kind === 'add'), { d: 0.05 }) : tk;
    }
    if (kind === 'drop' && m) {
      // The friend who leaves falls away from where the row ended.
      const was = this._was, row = Math.floor((was - 1) / G.per), inRow = Math.min(G.per, was - row * G.per);
      const y = G.rowY + (phone && Math.ceil(was / G.per) === 1 ? G.rows / 2 : row * G.rows);
      const p = { x: G.W / 2 + (was - 1 - row * G.per - (inRow - 1) / 2) * lay(G, was).pitch, y };
      friends += C.vanish(C.token(p.x, p.y, LETTERS[was - 1], { r: lay(G, was).r, tone: C.TONE.option }).svg, m, { d: 0.05, dy: 24, dur: 0.45 });
    }

    let svg = '';
    const landing = now(won && kind === 'won');
    if (!(phone && won)) svg += friends;
    else if (landing) svg += C.vanish(friends, landing, { d: 0.05, dur: 0.3 });

    // The check line: n! = value, and under it the target it is set against.
    const v = C.fact(n), line = `${n}! = ${checked ? fmt(v) : '?'}`, enough = v >= T;
    const big = C.label(G.W / 2, G.line, line, { size: fit(line, G.big, G.W - 16), weight: 800, num: true, tone: checked ? null : 'muted' });
    const sub = checked ? `${enough ? GE : '<'} ${plural(T, R.unit)}` : `need ${plural(T, R.unit)}`;
    const subSvg = C.label(G.W / 2, G.sub, sub, { size: fit(sub, G.subSize, G.W - 16), weight: 800, num: true, col: checked ? `var(--sim-${enough ? 'good' : 'bad'})` : null, tone: checked ? null : 'muted' });
    const fresh = now(kind === 'check' || kind === 'won');
    svg += C.pop(big, fresh, { d: 0.05 }) + C.appear(subSvg, fresh, { d: 0.3 });

    // Won: the strip n x (n - 1) x ... x 1 assembles (folded on a phone from 7 factors).
    if (won) {
      const all = C.factors(n), cells = phone && n >= 7 ? [all[0], all[1], '...', all[n - 1]] : all;
      const strip = C.strip(G.W / 2, G.stripY, cells, { f: F, w: G.W - 12, h: G.stripH, cell: phone && n >= 7 ? 58 : undefined, grow: true, d: phone ? 0.35 : 0.5, lag: 0.12, m: landing, narr: 'strip-top' });
      svg += strip.svg;
    }

    const who = LETTERS.slice(0, n).join(', ');
    host.innerHTML = `<svg viewBox="0 0 ${G.W} ${G.H}" width="${G.W}" height="${G.H}" role="img"`
      + ` aria-label="${n} friends: ${who}. ${checked ? `${n} factorial is ${fmt(v)}, ${enough ? 'at least' : 'less than'} ${fmt(T)}.` : `Need ${fmt(T)} line-ups.`}${won ? ' Round won.' : ''}">${svg}</svg>`;
  }
}
