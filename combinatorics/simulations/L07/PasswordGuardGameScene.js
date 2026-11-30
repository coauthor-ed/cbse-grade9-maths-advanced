/**
 * PasswordGuardGameScene - the L07 mini-game (blk-l07-s11).
 *
 * The learner writes a site's password rule - a length and a set of character
 * kinds - and presses "Write the rule". The bench shows the rule's count
 * (base^length) and the time a million-a-second guesser would need, and the
 * year target beside them, so the comparison is the learner's to make.
 *
 * Three rounds. Each round fixes one dimension and asks for the other:
 *   1 - lowercase only (base 26): find the shortest length that clears a year
 *   2 - digits only (base 10): the same, for a PIN
 *   3 - length fixed at 8: find the fewest kinds that still clear a year
 *
 * The scene owns the rounds (withChallenge has none); checkObjective() reports
 * the game won once every round has been won.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { fmtNum } from 'simulations/base/kit/SimText.js';
import { noteLineHtml, burst, SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';

const YEAR_SECONDS = 365 * 24 * 3600;
const RATE = 1000000;                       // guesses a second (the L07 assumption)
const YEAR_TARGET = YEAR_SECONDS * RATE;    // passwords needed to hold a year

const KINDS = [
  { id: 'lower', label: 'lowercase', count: 26 },
  { id: 'upper', label: 'capitals', count: 26 },
  { id: 'digit', label: 'digits', count: 10 },
  { id: 'symbol', label: 'symbols', count: 8 },
];

const ROUNDS = [
  { no: 1, rule: 'lowercase letters only', kinds: ['lower'], length: null, ask: 'shortest length', short: 'shortest length' },
  { no: 2, rule: 'digits only (a PIN)', kinds: ['digit'], length: null, ask: 'shortest length', short: 'shortest length' },
  { no: 3, rule: 'length fixed at 8', kinds: null, length: 8, ask: 'fewest kinds of character', short: 'fewest kinds' },
];

const NOTE = 'The count is n^L and the clock is that count at a million guesses a second; the year target is fixed.';

// The password guard: a face, a cap and a hand on a big key. Flat fills, so the
// character reads the same in the dark and the light theme.
const GUARD_SVG = [
  '<svg class="pg-guard" viewBox="0 0 64 64" role="img" aria-label="the password guard holding a big key">',
  '<circle cx="32" cy="32" r="31" fill="var(--sim-bg-cell)" stroke="var(--sim-stroke)" stroke-width="1.4"/>',
  '<path d="M13 62C13 47 21 42 32 42s19 5 19 20z" fill="var(--sim-series-8)"/>',
  '<rect x="27" y="30" width="10" height="13" rx="3" fill="var(--pg-skin)"/>',
  '<circle cx="32" cy="24" r="11" fill="var(--pg-skin)"/>',
  '<path d="M21 24a11 11 0 0 1 22 0c-1-6-5-8-11-8s-10 2-11 8z" fill="var(--sim-series-5)"/>',
  '<circle cx="27.5" cy="25.5" r="1.7" fill="var(--sim-label)"/>',
  '<circle cx="36.5" cy="25.5" r="1.7" fill="var(--sim-label)"/>',
  '<path d="M28 29.5q4 3.5 8 0" stroke="var(--sim-label)" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
  '<circle cx="47" cy="45" r="5" fill="none" stroke="var(--sim-series-3)" stroke-width="3"/>',
  '<path d="M43.5 48.5 36 56" stroke="var(--sim-series-3)" stroke-width="3" stroke-linecap="round"/>',
  '<path d="M38 54l-3.5 3.5M41 51l-3.5 3.5" stroke="var(--sim-series-3)" stroke-width="2.4" stroke-linecap="round"/>',
  '<circle cx="42" cy="50" r="3.6" fill="var(--pg-skin)"/>',
  '</svg>',
].join('');

const CSS = `
.pg-wrap { display: flex; flex-direction: column; gap: var(--sim-space-2); flex: 1 1 auto; min-height: 0; --pg-skin: color-mix(in oklab, var(--sim-series-8) 55%, var(--sim-bg-surface)); }
.pg-cols { display: flex; gap: var(--sim-space-3); align-items: stretch; flex: 1 1 auto; min-height: 0; }
.pg-card { flex: 1 1 340px; min-width: 0; padding: var(--sim-space-3); display: flex; flex-direction: column; justify-content: space-between; gap: var(--sim-space-2); }
.pg-side { flex: 0 0 252px; padding: var(--sim-space-3); display: flex; flex-direction: column; align-items: stretch; justify-content: space-between; gap: var(--sim-space-2); }
.pg-block { display: flex; flex-direction: column; align-items: flex-start; gap: var(--sim-space-1); }
.pg-guard-wrap { flex: 1 1 auto; display: flex; align-items: center; justify-content: center; align-self: stretch; min-height: 0; }
.pg-guard { width: 190px; height: 190px; }
.pg-guard--cheer { animation: pg-cheer 0.7s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
@keyframes pg-cheer { 0% { transform: none; } 40% { transform: translateY(-9px) rotate(-3deg); } 100% { transform: none; } }
@media (prefers-reduced-motion: reduce) { .pg-guard--cheer { animation: none; } }
.pg-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--sim-space-2); }
.pg-round { margin: 0; }
.pg-ask { margin: 0; padding: 1px var(--sim-space-2); border: 2px solid var(--sim-accent); border-radius: var(--sim-radius-pill); background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-surface)); color: var(--sim-label); font-size: var(--sim-text-sm); font-weight: 700; white-space: nowrap; }
.pg-pips { display: flex; gap: var(--sim-space-1); }
.pg-pip { display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border: var(--sim-border); border-radius: var(--sim-radius-pill); background: var(--sim-bg-cell); color: var(--sim-label-muted); font-size: var(--sim-text-sm); font-weight: 700; }
.pg-pip--on { border-color: var(--sim-good); background: color-mix(in oklab, var(--sim-good) 18%, var(--sim-bg-surface)); color: var(--sim-label); }
.pg-pip--on::before { content: ''; width: 10px; height: 5px; border-left: 2.5px solid var(--sim-good); border-bottom: 2.5px solid var(--sim-good); transform: rotate(-45deg); margin-top: -3px; }
.pg-pip--now { border-color: var(--sim-accent); color: var(--sim-label); }
.pg-target { align-self: stretch; font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label); padding: var(--sim-space-2); border: 2px solid var(--sim-stroke); border-radius: var(--sim-radius-sm); background: var(--sim-bg-cell); }
.pg-eyebrow { margin: 0; padding: 1px var(--sim-space-2); border: var(--sim-border); border-radius: var(--sim-radius-pill); background: var(--sim-bg-cell); color: var(--sim-label); font-size: var(--sim-text-sm); font-weight: 700; }
.pg-dials { display: flex; flex-wrap: wrap; gap: var(--sim-space-3); align-items: flex-end; }
.pg-field { display: flex; flex-direction: column; gap: var(--sim-space-1); }
.pg-label { font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.pg-len { font: inherit; font-size: var(--sim-text-xl); font-weight: 700; width: 6ch; padding: var(--sim-space-1) var(--sim-space-2); color: var(--sim-label); background: var(--sim-bg-surface); border: var(--sim-border); border-radius: var(--sim-radius-sm); }
.pg-len:disabled { opacity: 1; color: var(--sim-label-muted); background: var(--sim-bg-cell); border-style: dashed; }
.pg-kinds { display: flex; flex-wrap: wrap; gap: var(--sim-space-1); }
.pg-kind { font-size: var(--sim-text-sm); font-weight: 600; padding: var(--sim-space-1) var(--sim-space-2); border: 2px solid var(--sim-stroke); border-radius: var(--sim-radius-pill); background: var(--sim-bg-cell); color: var(--sim-label); cursor: pointer; opacity: 1; }
.pg-kind--on { background: color-mix(in oklab, var(--sim-accent) 26%, var(--sim-bg-surface)); color: var(--sim-label); border-color: var(--sim-accent); font-weight: 700; box-shadow: 0 var(--sim-lift) 0 var(--sim-accent); }
.pg-kind--on::before { content: ''; display: inline-block; width: 9px; height: 9px; border-radius: 50%; background: var(--sim-accent); margin-right: var(--sim-space-1); vertical-align: -1px; }
.pg-kind:disabled { opacity: 1; color: var(--sim-label-muted); background: var(--sim-bg-surface); border-style: dashed; border-color: var(--sim-stroke); cursor: default; box-shadow: none; }
.pg-kind--on:disabled { opacity: 1; color: var(--sim-label); background: color-mix(in oklab, var(--sim-accent) 26%, var(--sim-bg-surface)); border-color: var(--sim-accent); border-style: solid; font-weight: 700; }
.pg-readings { flex: 1 1 auto; display: flex; flex-direction: column; justify-content: center; gap: var(--sim-space-2); }
.pg-count { margin: 0; font-size: var(--sim-text-lg); font-weight: 800; padding: var(--sim-space-2); border: 2px solid var(--sim-stroke); border-radius: var(--sim-radius-sm); background: var(--sim-bg-cell); overflow-wrap: anywhere; }
.pg-clock { margin: 0; font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label); padding: var(--sim-space-2); border: 2px solid var(--sim-stroke); border-radius: var(--sim-radius-sm); background: var(--sim-bg-cell); }
.pg-verdict { margin: 0; font-size: var(--sim-text-md); font-weight: 700; min-height: 2.6em; padding: var(--sim-space-2); border: 2px solid transparent; border-radius: var(--sim-radius-sm); }
.pg-verdict--idle { color: var(--sim-label-muted); font-weight: 600; border-color: var(--sim-stroke); border-style: dashed; }
.pg-verdict--good { color: var(--sim-good); font-weight: 800; background: color-mix(in oklab, var(--sim-good) 12%, var(--sim-bg-surface)); border-color: color-mix(in oklab, var(--sim-good) 45%, transparent); }
.pg-verdict--pop { animation: pg-pop 0.42s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
@keyframes pg-pop { from { transform: scale(0.9); opacity: 0.3; } to { transform: none; opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .pg-verdict--pop { animation: none; } }
.pg-verdict--bad { color: var(--sim-error); background: color-mix(in oklab, var(--sim-error) 10%, var(--sim-bg-surface)); border-color: color-mix(in oklab, var(--sim-error) 40%, transparent); }
.pg-write { align-self: flex-start; font-size: var(--sim-text-md); font-weight: 700; padding: var(--sim-space-2) var(--sim-space-3); border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-surface); color: var(--sim-label); cursor: pointer; }
.pg-write:hover { background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface)); }
.pg-write:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.pg-write:disabled { opacity: 1; color: var(--sim-label-muted); background: var(--sim-bg-cell); cursor: default; }
.sim-dom-root--portrait .pg-cols { flex-direction: column; }
.sim-dom-root--portrait .pg-side { flex: 0 0 auto; flex-direction: row; align-items: center; flex-wrap: wrap; }
.sim-dom-root--portrait .pg-guard { width: 72px; height: 72px; }
.sim-dom-root--portrait .pg-guard-wrap { flex: 0 0 auto; align-self: flex-start; }
.sim-dom-root--portrait .pg-head { flex-direction: column; align-items: flex-start; }
`;

export class PasswordGuardGameScene extends withChallenge(DomSimulation) {
  static WIDTH = 680;
  static HEIGHT = 600;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 960;
  static ARIA_LABEL = 'A sign-up bench for a password rule: a length stepper, four character-kind toggles, the number of passwords the rule allows, the time a million-a-second guesser would need, and a button to write the rule.';
  static CONTROLS = [];
  static OBJECTIVE = { prompt: { en: 'Write a password rule - a length and a set of character kinds - that a one-million-a-second guesser cannot break in a year, using the shortest safe rule of the round.' } };
  static SCORING = { mode: 'accuracy', tolerance: 0 };

  async setup() {
    this._round = 0;
    this._won = [];
    this._length = 8;
    this._kinds = new Set(['lower']);
    this._verdict = '';
    this._tone = '';
    this._pop = false;
    await super.setup();
    this.render({ css: SIM_LOOK_DOM_CSS + CSS, rootClass: 'sl-backdrop' });
    this._build();
    this._load(0);
  }

  // ---- the bench

  _build() {
    const wrap = document.createElement('div');
    wrap.className = 'pg-wrap';

    const cols = document.createElement('div');
    cols.className = 'pg-cols';

    const card = document.createElement('article');
    card.className = 'sim-card pg-card';
    this._card = card;

    const head = document.createElement('div');
    head.className = 'pg-head';
    this._roundEl = document.createElement('h3');
    this._roundEl.className = 'sim-title pg-round';
    this._roundEl.id = 'pg-round';
    this._askEl = document.createElement('span');
    this._askEl.className = 'pg-ask';
    this._askEl.id = 'pg-ask';
    this._pipsEl = document.createElement('div');
    this._pipsEl.className = 'pg-pips';
    head.append(this._roundEl, this._askEl, this._pipsEl);

    const dials = document.createElement('div');
    dials.className = 'pg-dials';

    const lenField = document.createElement('div');
    lenField.className = 'pg-field';
    const lenLabel = document.createElement('label');
    lenLabel.className = 'pg-label';
    lenLabel.htmlFor = 'pg-len';
    lenLabel.textContent = 'characters';
    this._lenEl = document.createElement('input');
    this._lenEl.className = 'pg-len';
    this._lenEl.id = 'pg-len';
    this._lenEl.type = 'number';
    this._lenEl.min = '4';
    this._lenEl.max = '20';
    this._lenEl.step = '1';
    this._lenEl.addEventListener('input', () => { this._length = this._readLength(); this._paint(); });
    lenField.append(lenLabel, this._lenEl);

    const kindField = document.createElement('div');
    kindField.className = 'pg-field';
    const kindLabel = document.createElement('span');
    kindLabel.className = 'pg-label';
    kindLabel.textContent = 'kinds of character';
    this._kindsEl = document.createElement('div');
    this._kindsEl.className = 'pg-kinds';
    kindField.append(kindLabel, this._kindsEl);

    dials.append(lenField, kindField);

    this._countEl = document.createElement('p');
    this._countEl.className = 'pg-count';
    this._countEl.id = 'pg-count';
    this._clockEl = document.createElement('p');
    this._clockEl.className = 'pg-clock';
    this._clockEl.id = 'pg-clock';
    this._verdictEl = document.createElement('p');
    this._verdictEl.className = 'pg-verdict';
    this._verdictEl.id = 'pg-verdict';

    this._writeEl = document.createElement('button');
    this._writeEl.type = 'button';
    this._writeEl.className = 'pg-write';
    this._writeEl.id = 'pg-write';
    this._writeEl.textContent = 'Write the rule';
    this._writeEl.addEventListener('click', () => { this._submit(); });

    const readings = document.createElement('div');
    readings.className = 'pg-readings';
    readings.append(this._countEl, this._verdictEl);
    card.append(head, dials, readings, this._writeEl);

    // The side card: the guard with his key, the crack clock, the year target.
    const side = document.createElement('aside');
    side.className = 'sim-card pg-side';
    const guard = document.createElement('div');
    guard.className = 'pg-guard-wrap';
    guard.innerHTML = GUARD_SVG;
    this._guardEl = guard.querySelector('.pg-guard');
    const clockBlock = document.createElement('div');
    clockBlock.className = 'pg-block';
    const eyebrow = document.createElement('p');
    eyebrow.className = 'pg-eyebrow';
    eyebrow.textContent = 'the crack clock';
    clockBlock.append(eyebrow, this._clockEl);
    const targetBlock = document.createElement('div');
    targetBlock.className = 'pg-block';
    const targetEyebrow = document.createElement('p');
    targetEyebrow.className = 'pg-eyebrow';
    targetEyebrow.textContent = 'the year target';
    this._targetEl = document.createElement('div');
    this._targetEl.className = 'pg-target';
    targetBlock.append(targetEyebrow, this._targetEl);
    side.append(guard, clockBlock, targetBlock);

    cols.append(card, side);
    wrap.appendChild(cols);

    const note = document.createElement('div');
    note.innerHTML = noteLineHtml([{ text: NOTE }]);
    wrap.appendChild(note);

    this.root.appendChild(wrap);
  }

  /** Load a round: its constraint, its dials, and a clean verdict. */
  _load(i) {
    const r = ROUNDS[i];
    this._round = i;
    this._verdict = '';
    this._tone = '';
    if (r.kinds) {
      this._kinds = new Set(r.kinds);
      this._length = 8;
    } else {
      this._kinds = new Set(['lower']);
      this._length = r.length;
    }
    this._paint();
  }

  _readLength() {
    const v = Math.trunc(Number(this._lenEl.value));
    if (!Number.isFinite(v)) return 4;
    return Math.max(4, Math.min(20, v));
  }

  _base() {
    let base = 0;
    for (const k of KINDS) if (this._kinds.has(k.id)) base += k.count;
    return base;
  }

  _count() {
    const base = this._base();
    return BigInt(base) ** BigInt(this._length);
  }

  // ---- the submission

  /** The round is won: confetti over the bench, and the guard hops for it. */
  _cheer() {
    burst(this._card || this.root, 24);
    if (!this._guardEl) return;
    this._guardEl.classList.remove('pg-guard--cheer');
    void this._guardEl.getBoundingClientRect();
    this._guardEl.classList.add('pg-guard--cheer');
  }

  _submit() {
    const r = ROUNDS[this._round];
    const base = this._base();
    const count = this._count();
    const clock = sweepTime(Number(count));
    const safe = count >= YEAR_TARGET;
    const own = base + '^' + this._length + ' = ' + countText(count) + ' passwords, ' + clock + ' of guessing.';

    let won = false;
    if (r.kinds) {
      // The kinds are fixed this round; the learner is finding the shortest safe length.
      const shortest = shortestLength(base);
      if (!safe) {
        this._verdict = 'Under a year: ' + own;
        this._tone = 'bad';
      } else if (this._length === shortest) {
        won = true;
        this._verdict = 'Safe, and the shortest such rule: ' + own;
        this._tone = 'good';
      } else {
        this._verdict = 'Safe, but a shorter rule would do: ' + own;
        this._tone = 'bad';
      }
    } else {
      // The length is fixed this round; the learner is finding the fewest kinds that clear a year.
      const fewest = fewestKinds(this._length);
      const mine = Array.from(this._kinds).sort().join(',');
      if (!safe) {
        this._verdict = 'Under a year: ' + own;
        this._tone = 'bad';
      } else if (fewest && mine === fewest.join(',')) {
        won = true;
        this._verdict = 'Safe, and the fewest kinds that do: ' + own;
        this._tone = 'good';
      } else {
        this._verdict = 'Safe, but fewer kinds would do: ' + own;
        this._tone = 'bad';
      }
    }

    if (won) {
      this._won[this._round] = true;
      const done = ROUNDS[this._round].no;
      this._cheer();
      if (this._round < ROUNDS.length - 1) {
        const next = ROUNDS[this._round + 1];
        this._load(this._round + 1);
        this._verdict = 'Round ' + done + ' won! Now for round ' + next.no + '.';
        this._tone = 'good';
      } else {
        this._verdict = 'Every round won: the rule you wrote holds a year against a million-a-second guesser.';
        this._tone = 'good';
      }
      this._pop = true;
    }
    this._paint();
  }

  // ---- what is on screen

  _paint() {
    if (!this._lenEl) return;
    const r = ROUNDS[this._round];
    this._roundEl.textContent = 'Round ' + r.no + ' of ' + ROUNDS.length + ' - ' + r.rule;
    this._askEl.textContent = 'find the ' + r.short;
    this._targetEl.textContent = 'a year = ' + fmtCount(YEAR_TARGET) + ' passwords';

    this._pipsEl.replaceChildren();
    for (let i = 0; i < ROUNDS.length; i++) {
      const pip = document.createElement('span');
      const won = Boolean(this._won[i]);
      pip.className = 'pg-pip' + (won ? ' pg-pip--on' : '') + (i === this._round ? ' pg-pip--now' : '');
      pip.textContent = won ? '' : String(ROUNDS[i].no);
      pip.setAttribute('aria-label', 'round ' + ROUNDS[i].no + (won ? ' won' : ' not won yet'));
      this._pipsEl.appendChild(pip);
    }

    this._lenEl.value = String(this._length);
    this._lenEl.disabled = r.length != null;

    this._kindsEl.replaceChildren();
    for (const k of KINDS) {
      const on = this._kinds.has(k.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pg-kind' + (on ? ' pg-kind--on' : '');
      btn.id = 'pg-kind-' + k.id;
      btn.textContent = k.label + ' +' + k.count;
      btn.setAttribute('aria-pressed', String(on));
      if (r.kinds) btn.disabled = true;      // this round fixes the kinds
      btn.addEventListener('click', () => {
        if (r.kinds) return;
        if (this._kinds.has(k.id)) this._kinds.delete(k.id);
        else this._kinds.add(k.id);
        this._paint();
      });
      this._kindsEl.appendChild(btn);
    }

    const base = this._base();
    const count = this._count();
    this._countEl.textContent = base + '^' + this._length + ' = ' + countText(count) + ' passwords';
    this._clockEl.textContent = 'at 1,000,000 a second: ' + sweepTime(Number(count)) + ' of guessing';

    this._verdictEl.textContent = this._verdict || 'Write the rule to see if it holds a year.';
    this._verdictEl.className = 'pg-verdict' + (this._tone ? ' pg-verdict--' + this._tone : ' pg-verdict--idle')
      + (this._pop ? ' pg-verdict--pop' : '');
    this._pop = false;
    this._writeEl.disabled = this._won.length === ROUNDS.length;
  }

  // ---- the host's verdict

  checkObjective() {
    if (this._won.length < ROUNDS.length) return null;
    return { ok: this._won.every(Boolean) };
  }

  resetChallenge() {
    super.resetChallenge();
    this._won = [];
    this._load(0);
  }

  testState() {
    return {
      stage: this._round,
      picked: Array.from(this._kinds).join('+'),
      locked: this._won.length === ROUNDS.length,
      round: ROUNDS[this._round].no,
      length: this._length,
      base: this._base(),
      count: Number(this._count()),
      verdict: this._verdict,
      won: this._won.slice(),
    };
  }
}

/**
 * The time a million-a-second guesser needs, in the words the L07 clock slide
 * uses for the same rule: 2.4 days, 18 years, then bigger named steps.
 */
function sweepTime(count) {
  const seconds = count / RATE;
  if (seconds < 0.1) return 'under a second';
  if (seconds < 1) return trim1(seconds.toFixed(2)) + ' seconds';
  if (seconds < 60) return 'about ' + trim1(seconds.toFixed(1)) + ' seconds';
  const minutes = seconds / 60;
  if (minutes < 60) return 'about ' + trim1(minutes.toFixed(1)) + ' minutes';
  const hours = seconds / 3600;
  if (hours < 24) return 'about ' + trim1(hours.toFixed(1)) + ' hours';
  const days = seconds / 86400;
  if (days < 365) return 'about ' + trim1(days.toFixed(1)) + ' days';
  const years = days / 365;
  if (years < 10) return 'about ' + trim1(years.toFixed(1)) + ' years';
  if (years < 1e6) return 'about ' + fmtNum(Math.round(years)) + ' years';
  if (years < 1e9) return 'about ' + trim1((years / 1e6).toFixed(1)) + ' million years';
  if (years < 1e12) return 'about ' + trim1((years / 1e9).toFixed(1)) + ' billion years';
  const e = Math.floor(Math.log10(years));
  return 'about ' + sci2(years / 10 ** e) + ' x 10^' + e + ' years';
}

/** '18.0' reads worse than '18'. */
function trim1(s) {
  return s.endsWith('.0') ? s.slice(0, -2) : s;
}

/** A count as a grouped string, exact even for the biggest powers (26^20). */
function fmtCount(v) {
  return v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * The count as the learner reads it: exact and grouped while the digits still
 * compare with the year target chip - every count a round turns on, and the
 * one-step overshoots, are under 18 digits and so read the same way. Only the
 * far-out counts (26^20 and up) take the stub's own "3.15 x 10^13" form, so
 * they stay short instead of wrapping.
 */
function countText(v) {
  const s = v.toString();
  if (s.length <= 15) return fmtCount(v);
  return sci2(Number(s.slice(0, 3)) / 100) + ' x 10^' + (s.length - 1);
}

/** A mantissa in the stub's own notation: 3.15, 1, 6.31. */
function sci2(m) {
  const s = m.toFixed(2);
  return s.endsWith('.00') ? s.slice(0, -3) : s;
}

/** The shortest length at which this base clears a year. */
function shortestLength(base) {
  const b = BigInt(base);
  for (let len = 4; len <= 20; len += 1) {
    if (b ** BigInt(len) >= BigInt(YEAR_TARGET)) return len;
  }
  return 20;
}

/** The fewest kinds whose base at this length clears a year. */
function fewestKinds(length) {
  let best = null;
  for (let mask = 1; mask < 16; mask += 1) {
    const chosen = KINDS.filter((_, i) => (mask >> i) & 1);
    const base = chosen.reduce((s, k) => s + k.count, 0);
    if (BigInt(base) ** BigInt(length) >= BigInt(YEAR_TARGET)) {
      if (!best || chosen.length < best.length) best = chosen;
    }
  }
  return best ? best.map((k) => k.id).sort() : null;
}
