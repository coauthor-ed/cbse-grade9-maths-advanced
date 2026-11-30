/**
 * ShuffleCalendarGameScene - the L03 mini-game (mini-game@1, tie level L2).
 * Three rounds at the class photo: the round card says how fast the line-up
 * order must change and how many orders that needs, the learner sizes the row
 * of friends with +/- and presses Check. The order count is hidden until then
 * ("? orders"), because reasoning with factorials is the whole game: n friends
 * give n! orders, and the row is right only when n! outlasts the target. A row
 * that is too small shakes and shows the receipt; a row that outlasts the
 * target turns the pip green. Nothing is timed, nothing is scolded, and the
 * smallest working row is the learner's own discovery.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { iconSvg } from 'simulations/base/kit/SimIcons.js';
import { burst, SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';

const MIN_N = 1;
const MAX_N = 15;
const DEFAULT_N = 4;

// The three rounds, from the stub: the pace the line-up must survive, the span
// it must survive it for, and the number of orders that pace needs.
//   round 1: a new order every day for a year  -> 365
//   round 2: a new order every minute for a day -> 1,440
//   round 3: a new order every second for a year -> 31,536,000
const ROUNDS = [
  { pace: 'a new line-up order every day', span: 'one whole year', target: 365, icon: 'calendar', estimate: '' },
  { pace: 'a new line-up order every minute', span: 'one whole day', target: 1440, icon: 'clock', estimate: '' },
  { pace: 'a new line-up order every second', span: 'one whole year', target: 31536000, icon: 'clock', estimate: 'about 3 crore orders' },
];

// n! for a small n, exactly.
function fact(n) {
  let f = 1;
  for (let i = 2; i <= n; i += 1) f *= i;
  return f;
}

// The stub's own grouping: 31,536,000 and 3,628,800.
function group(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

const CSS = `
.sc-wrap { display: flex; flex-direction: column; gap: var(--sim-space-3); padding-bottom: var(--sim-space-2); }
.sc-top { display: flex; align-items: center; justify-content: space-between; gap: var(--sim-space-3); flex-wrap: wrap; }
.sc-round { flex: 1 1 300px; padding: var(--sim-space-3); display: flex; align-items: center; gap: var(--sim-space-3); }
.sc-round-body { flex: 1 1 auto; min-width: 0; }
.sc-round-head { display: flex; align-items: center; gap: var(--sim-space-2); }
.sc-round-icon { flex: 0 0 auto; display: grid; place-items: center; width: 78px; height: 78px; border: var(--sim-border); border-radius: var(--sim-radius-md); background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-cell)); }
.sc-round-icon svg { width: 56px; height: 56px; }
.sc-pace { font-size: var(--sim-text-md); margin: var(--sim-space-1) 0 0; }
.sc-span { font-size: var(--sim-text-sm); color: var(--sim-label-muted); margin: var(--sim-space-1) 0 0; }
.sc-target { font-size: var(--sim-text-lg); font-weight: 700; margin: var(--sim-space-2) 0 0; }
.sc-estimate { font-size: var(--sim-text-sm); color: var(--sim-label-muted); margin: 0; }
.sc-pips { display: flex; align-items: center; justify-content: center; gap: var(--sim-space-2); padding: var(--sim-space-1) var(--sim-space-2); border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-cell); }
.sc-pip { position: relative; display: inline-flex; align-items: center; justify-content: center; min-width: 38px; height: 38px; padding: 0 var(--sim-space-1); border: var(--sim-border); border-radius: var(--sim-radius-pill); background: var(--sim-bg-cell); color: var(--sim-label-muted); font-size: var(--sim-text-sm); font-weight: 700; }
.sc-pip svg { width: 20px; height: 20px; }
.sc-pip-txt { position: absolute; left: 0; top: 0; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.sc-pip--on { border-color: var(--sim-good); background: color-mix(in oklab, var(--sim-good) 22%, var(--sim-bg-surface)); color: var(--sim-label); }
.sc-rowcard { padding: var(--sim-space-3); display: flex; flex-direction: column; gap: var(--sim-space-2); }
.sc-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--sim-space-1); min-height: 44px; }
.sc-chip { display: inline-flex; align-items: center; justify-content: center; width: 48px; height: 48px; border: var(--sim-border); border-radius: var(--sim-radius-sm); background: var(--sim-bg-cell); }
.sc-chip svg { width: 34px; height: 34px; }
.sc-step { display: flex; align-items: center; justify-content: center; gap: var(--sim-space-2); flex-wrap: wrap; }
.sc-label { font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.sc-n { font-size: var(--sim-text-lg); font-weight: 700; min-width: 30px; text-align: center; }
.sc-btn { font: inherit; font-size: var(--sim-text-md); font-weight: 700; min-width: 44px; height: 40px; padding: 0 var(--sim-space-3); border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-surface); color: var(--sim-label); cursor: pointer; }
.sc-btn--accent { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface)); }
.sc-btn:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.sc-btn[disabled] { opacity: 0.45; cursor: default; }
.sc-countcard { padding: var(--sim-space-3); display: flex; flex-direction: column; gap: var(--sim-space-2); }
.sc-count { position: relative; display: flex; align-items: center; min-height: 46px; padding: var(--sim-space-2); border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-cell); color: var(--sim-label); font-size: var(--sim-text-xl); font-weight: 700; }
.sc-count-text { position: relative; z-index: 8; }
.sc-count--shut { border-style: dashed; color: var(--sim-label-muted); }
.sc-actions { display: flex; align-items: center; gap: var(--sim-space-2); flex-wrap: wrap; }
.sc-msg { font-size: var(--sim-text-md); color: var(--sim-label); }
.sc-msg--good { display: inline-flex; align-items: center; gap: var(--sim-space-1); padding: var(--sim-space-1) var(--sim-space-3); border: 1px solid color-mix(in oklab, var(--sim-good) 55%, transparent); border-radius: var(--sim-radius-pill); background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface)); color: var(--sim-label); font-weight: 700; }
.sc-msg--good svg { width: 20px; height: 20px; flex: 0 0 auto; }
.sc-msg--win { font-size: var(--sim-text-lg); padding: var(--sim-space-1) var(--sim-space-3); }
.sc-msg--win svg { width: 26px; height: 26px; }
@keyframes sc-shake { 0% { transform: translateX(0); } 20% { transform: translateX(-7px); } 40% { transform: translateX(7px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } 100% { transform: translateX(0); } }
.sc-row.is-shake { animation: sc-shake 0.45s ease-in-out; }
@media (prefers-reduced-motion: reduce) { .sc-row.is-shake { animation: none; } }
.sim-dom-root--portrait .sc-top { flex-direction: column; align-items: stretch; }
`;

export class ShuffleCalendarGameScene extends withChallenge(DomSimulation) {
  static WIDTH = 640;
  static HEIGHT = 660;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 980;
  static FIT = true;
  static ARIA_LABEL = 'The class-photo game: a round card that says how fast the line-up order must change, a row of friend chips you size with plus and minus, a count panel that reads question mark orders until you press Check, and three round pips.';
  static CONTROLS = [];
  static OBJECTIVE = { prompt: { en: 'Size the row of friends so that n! line-up orders outlast the pace the round asks for.' } };
  static SCORING = { tolerance: 0.02, maxAttempts: Infinity };

  async setup() {
    this._round = 0;
    this._n = DEFAULT_N;
    this._won = [];
    this._receipt = null;
    this._msg = '';
    this._msgGood = false;
    this._shook = false;
    await super.setup();
    this.render({ css: SIM_LOOK_DOM_CSS + CSS, rootClass: 'sl-backdrop' });
    this._build();
    this._paint();
  }

  _build() {
    const wrap = document.createElement('div');
    wrap.className = 'sc-wrap';

    const top = document.createElement('div');
    top.className = 'sc-top';

    this._card = document.createElement('article');
    this._card.className = 'sim-card sc-round';
    const body = document.createElement('div');
    body.className = 'sc-round-body';
    const head = document.createElement('div');
    head.className = 'sc-round-head';
    this._title = document.createElement('h3');
    this._title.className = 'sim-title';
    this._title.id = 'sc-round-title';
    head.appendChild(this._title);
    this._pace = document.createElement('p');
    this._pace.className = 'sc-pace';
    this._pace.id = 'sc-pace';
    this._span = document.createElement('p');
    this._span.className = 'sc-span';
    this._span.id = 'sc-span';
    this._target = document.createElement('p');
    this._target.className = 'sc-target';
    this._target.id = 'sc-target';
    this._estimate = document.createElement('p');
    this._estimate.className = 'sc-estimate';
    this._estimate.id = 'sc-estimate';
    body.appendChild(head);
    body.appendChild(this._pace);
    body.appendChild(this._span);
    body.appendChild(this._target);
    body.appendChild(this._estimate);
    this._icon = document.createElement('div');
    this._icon.className = 'sc-round-icon';
    this._icon.id = 'sc-round-icon';
    this._card.appendChild(body);
    this._card.appendChild(this._icon);
    top.appendChild(this._card);

    const pips = document.createElement('div');
    pips.className = 'sc-pips';
    this._pips = [];
    for (let i = 0; i < ROUNDS.length; i += 1) {
      const pip = document.createElement('span');
      pip.className = 'sc-pip';
      pip.id = 'sc-pip-' + i;
      pip.textContent = String(i + 1);
      pip.setAttribute('aria-label', 'round ' + (i + 1));
      pips.appendChild(pip);
      this._pips.push(pip);
    }
    top.appendChild(pips);
    wrap.appendChild(top);

    const rowCard = document.createElement('article');
    rowCard.className = 'sim-card sc-rowcard';
    const rowTitle = document.createElement('h3');
    rowTitle.className = 'sim-title';
    rowTitle.textContent = 'Friends in the line-up';
    this._row = document.createElement('div');
    this._row.className = 'sc-row';
    this._row.id = 'sc-row';
    const step = document.createElement('div');
    step.className = 'sc-step';
    const stepLabel = document.createElement('span');
    stepLabel.className = 'sc-label';
    stepLabel.textContent = 'How many friends?';
    this._dec = this._button('-', 'sc-dec', 'one friend fewer', () => { this._setN(this._n - 1); });
    this._nEl = document.createElement('span');
    this._nEl.className = 'sc-n';
    this._nEl.id = 'sc-n';
    this._nEl.textContent = String(DEFAULT_N);
    this._inc = this._button('+', 'sc-inc', 'one friend more', () => { this._setN(this._n + 1); });
    step.appendChild(stepLabel);
    step.appendChild(this._dec);
    step.appendChild(this._nEl);
    step.appendChild(this._inc);
    rowCard.appendChild(rowTitle);
    rowCard.appendChild(this._row);
    rowCard.appendChild(step);
    wrap.appendChild(rowCard);

    const countCard = document.createElement('article');
    countCard.className = 'sim-card sc-countcard';
    const countTitle = document.createElement('h3');
    countTitle.className = 'sim-title';
    countTitle.textContent = 'Order count';
    this._count = document.createElement('div');
    this._count.className = 'sc-count sc-count--shut';
    this._count.id = 'sc-count';
    this._count.innerHTML = '<span class="sc-count-text">? orders</span>';
    const actions = document.createElement('div');
    actions.className = 'sc-actions';
    this._check = this._button('Check', 'sc-check', 'check this row', () => { this._checkRow(); });
    this._check.classList.add('sc-btn--accent');
    this._next = this._button('Next round', 'sc-next', 'go to the next round', () => { this._nextRound(); });
    this._next.hidden = true;
    this._msgEl = document.createElement('span');
    this._msgEl.className = 'sc-msg';
    this._msgEl.id = 'sc-msg';
    actions.appendChild(this._check);
    actions.appendChild(this._next);
    actions.appendChild(this._msgEl);
    countCard.appendChild(countTitle);
    countCard.appendChild(this._count);
    countCard.appendChild(actions);
    wrap.appendChild(countCard);

    const foot = document.createElement('p');
    foot.className = 'sim-meta';
    foot.id = 'sc-foot';
    foot.textContent = 'n friends give n! line-up orders. Count hidden until Check.';
    wrap.appendChild(foot);

    this.root.appendChild(wrap);
  }

  _button(label, id, aria, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sc-btn';
    b.id = id;
    b.textContent = label;
    b.setAttribute('aria-label', aria);
    b.addEventListener('click', onClick);
    return b;
  }

  _setN(n) {
    const next = Math.max(MIN_N, Math.min(MAX_N, n));
    if (next === this._n) return;
    const cleared = !!(this._receipt && this._receipt.won);
    this._n = next;
    this._receipt = null;      // the count for a new row is unknown again
    this._shook = false;
    if (!cleared) {
      this._msg = '';
      this._msgGood = false;
    }
    this._paint();
  }

  _checkRow() {
    const round = ROUNDS[this._round];
    const value = fact(this._n);
    const won = value >= round.target;
    const cleared = !!(this._receipt && this._receipt.won);
    this._receipt = { n: this._n, value, won };
    if (cleared) {
      // The round is already cleared: the receipt is refreshed, but nothing is
      // scored and a row that is too small is not scolded either.
      this._paint();
      return;
    }
    if (won) {
      this._won[this._round] = true;
      this._msgGood = true;
      this._msg = this._round === ROUNDS.length - 1 ? 'All three rounds cleared.' : 'Round cleared.';
      this._shook = false;
    } else {
      this._msgGood = false;
      this._msg = 'Short of the target.';
      this._shook = true;
      this._shake();
    }
    this._paint();
    // After the paint: the receipt text replaces the panel's children, so the
    // burst has to come after it.
    if (won) burst(this._count);
    if (won && this._round === ROUNDS.length - 1) this.requestCheck?.();
  }

  _nextRound() {
    if (this._round >= ROUNDS.length - 1) return;
    this._round += 1;
    this._receipt = null;
    this._shook = false;
    this._msg = '';
    this._msgGood = false;
    this._paint();
  }

  // A one-shot shake, restarted without a timer: drop the class, force a
  // reflow, put it back.
  _shake() {
    const row = this._row;
    if (!row) return;
    row.classList.remove('is-shake');
    void row.offsetWidth;
    row.classList.add('is-shake');
  }

  _paint() {
    if (!this._count) return;
    const round = ROUNDS[this._round];
    const closed = !!(this._receipt && this._receipt.won);

    this._icon.innerHTML = iconSvg(round.icon, 'var(--sim-accent)');
    this._title.textContent = 'Round ' + (this._round + 1) + ' of ' + ROUNDS.length;
    this._pace.textContent = 'The photo needs ' + round.pace + '.';
    this._span.textContent = 'The line-up must stay fresh for ' + round.span + '.';
    this._target.textContent = group(round.target) + ' orders needed';
    this._estimate.textContent = round.estimate;

    this._row.replaceChildren();
    for (let i = 0; i < this._n; i += 1) {
      const chip = document.createElement('span');
      chip.className = 'sc-chip';
      chip.setAttribute('aria-label', 'friend ' + (i + 1));
      chip.innerHTML = iconSvg('person', (i % 8) + 1);
      this._row.appendChild(chip);
    }
    this._nEl.textContent = String(this._n);
    this._dec.disabled = this._n <= MIN_N;
    this._inc.disabled = this._n >= MAX_N;

    if (this._receipt) {
      this._count.classList.remove('sc-count--shut');
      this._count.innerHTML = '<span class="sc-count-text">' + this._receipt.n + ' friends → ' + group(this._receipt.value) + ' orders</span>';
    } else {
      this._count.classList.add('sc-count--shut');
      this._count.innerHTML = '<span class="sc-count-text">? orders</span>';
    }

    this._next.hidden = !closed || this._round === ROUNDS.length - 1;
    const win = this._msgGood && this._round === ROUNDS.length - 1;
    this._msgEl.classList.toggle('sc-msg--good', this._msgGood);
    this._msgEl.classList.toggle('sc-msg--win', win);
    if (this._msgGood) {
      // A verdict chip: a green pill with the kit's check mark (or a crown for
      // the win), so the result reads in one glance.
      this._msgEl.innerHTML = iconSvg(win ? 'crown' : 'check', win ? 'var(--sim-warning)' : 'var(--sim-good)') + '<span>' + this._msg + '</span>';
    } else {
      this._msgEl.textContent = this._msg;
    }

    for (let i = 0; i < this._pips.length; i += 1) {
      const pip = this._pips[i];
      const won = !!this._won[i];
      if (won) pip.classList.add('sc-pip--on');
      else pip.classList.remove('sc-pip--on');
      if (won) {
        // The render font (Liberation Mono) has no U+2713, so a text tick would
        // draw as an empty box: the visible mark is the kit's check icon, and
        // the tick character stays in the DOM (hidden) for the text assertions.
        pip.innerHTML = iconSvg('check', 'var(--sim-good)') + '<span class="sc-pip-txt">✓</span>';
        pip.setAttribute('aria-label', 'round ' + (i + 1) + ' cleared');
      } else {
        pip.textContent = String(i + 1);
        pip.setAttribute('aria-label', 'round ' + (i + 1));
      }
    }

    this.refit?.();
  }

  checkObjective() {
    if (this._won.length < ROUNDS.length || !this._won.every(Boolean)) return null;
    return { ok: true, hint: 'All three rounds are right.' };
  }

  resetChallenge() {
    super.resetChallenge();
    this._round = 0;
    this._n = DEFAULT_N;
    this._won = [];
    this._receipt = null;
    this._msg = '';
    this._msgGood = false;
    this._shook = false;
    this._paint();
  }

  testState() {
    const round = ROUNDS[this._round];
    return {
      stage: this._round,
      picked: this._n,
      locked: this._won.filter(Boolean).length,
      count: this._receipt ? this._receipt.value : null,
      target: round.target,
      shook: this._shook,
      won: !!(this._receipt && this._receipt.won),
      pips: this._won.map((w) => (w ? 1 : 0)).join(''),
      text: [
        this._count ? this._count.textContent : '',
        this._msgEl ? this._msgEl.textContent : '',
      ].join(' '),
    };
  }
}
