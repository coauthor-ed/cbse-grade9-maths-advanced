/**
 * BuildStepGame - "build the step" (blk-l05-s06b, mini-game@1, no beats). GameFrame board, base 10 only.
 * Replaces CanteenOrderGame.js (same mechanic, no prices).
 *
 * log 2 = a, log 3 = b, log 10 = 1. Each round gives a step in letters; the learner builds a number from the
 * cards 2, 3 and 10: a card in the multiply row multiplies (adds its letter), a card in the divide row divides
 * (takes its letter away). Rows hold 8 and 4 cards. The round is won the moment the letter sum equals the
 * target term for term (a + a is 2a). The times-10 ruler shows where the built number lands (a marker at its
 * step); the target's own step is never drawn. After round 5, finishGame. No timers.
 *
 * Win path for a drive (tap these data-region targets; "next" between rounds):
 *   r1 a + b:     mul-2, mul-3            (6)
 *   r2 2a + b:    mul-2, mul-2, mul-3     (12)
 *   r3 b - a:     mul-3, div-2            (1.5)
 *   r4 1 - a:     mul-10, div-2           (5)
 *   r5 1 + a + b: mul-10, mul-2, mul-3    (60)
 * Other regions: off-mul-<i> / off-div-<i> take a placed card off, reset takes all off.
 * Colours are tokens only. ASCII only.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS } from 'simulations/base/kit/SimSvg.js';
import { applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { powersRuler, powerMarkerSvg, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { logRuler } from '../shared/LogCast.js';

const TIMES = String.fromCharCode(215);
const DIVIDE = String.fromCharCode(247);
const MINUS = String.fromCharCode(0x2212);

// The cards: the number, its letter (its step on the times-10 ruler), its tone.
const CARDS = [
  { n: 2, l: 'a', tone: 1 },
  { n: 3, l: 'b', tone: 2 },
  { n: 10, l: '1', tone: 3 },
];
const LETTER = Object.fromEntries(CARDS.map((c) => [c.n, c.l]));
const ROUNDS = [
  { terms: { a: 1, b: 1 } },
  { terms: { a: 2, b: 1 } },
  { terms: { b: 1, a: -1 } },
  { terms: { 1: 1, a: -1 } },
  { terms: { 1: 1, a: 1, b: 1 } },
];
const CAP = { mul: 8, div: 4 };
const ORDER = ['1', 'a', 'b'];

const gcd = (x, y) => (y ? gcd(y, x % y) : x);

/** Letter counts as the book writes them: positive terms first (1, a, b), then the ones taken away. */
function lettersOf(t) {
  const term = (k, c) => {
    const m = Math.abs(c);
    if (k === '1') return String(m);
    return m === 1 ? k : `${m}${k}`;
  };
  const pos = ORDER.filter((k) => (t[k] || 0) > 0), neg = ORDER.filter((k) => (t[k] || 0) < 0);
  if (!pos.length && !neg.length) return '0';
  let s = pos.map((k) => term(k, t[k])).join(' + ');
  for (const k of neg) s = s ? `${s} ${MINUS} ${term(k, t[k])}` : `${MINUS}${term(k, t[k])}`;
  return s;
}

/** p / q as a decimal when it ends within 3 places, else as p/q. */
function valueText(p, q) {
  if (q === 1) return String(p);
  let r = q;
  while (r % 2 === 0) r /= 2;
  while (r % 5 === 0) r /= 5;
  const d = p / q;
  if (r === 1 && Math.abs(Math.round(d * 1000) / 1000 - d) < 1e-12) return String(Math.round(d * 1000) / 1000);
  return `${p}/${q}`;
}

const CHECK = '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.6 L6.4 12 L13 4.6" style="fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round"/></svg>';

const CSS = `
.gm.bs { gap: 8px; padding: 10px 18px 12px; }
.bs .bs-top { display: flex; align-items: center; gap: 14px; }
.bs .bs-top h2 { margin: 0; white-space: nowrap; }
.bs .bs-say { flex: 1 1 auto; margin: 0; min-height: 30px; display: flex; align-items: center; font: 700 17px/1.3 var(--sim-font);
              color: var(--sim-label-muted); padding: 2px 12px; border-left: 6px solid var(--sim-stroke); }
.bs .bs-say[data-tone="good"] { color: var(--sim-label); border-left-color: var(--sim-good); }
.bs .bs-say[data-tone="bad"] { color: var(--sim-label); border-left-color: var(--sim-warning); }
.bs .bs-pips { display: flex; gap: 6px; align-items: center; flex: none; }
.bs .bs-pip { width: 32px; height: 32px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
              font: 800 17px/1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label-muted);
              background: var(--sim-bg-surface); border: var(--sim-border); }
.bs .bs-pip[data-s="now"] { color: var(--sim-label); border-color: var(--sim-accent); outline: 3px solid color-mix(in oklab, var(--sim-accent) 45%, transparent); }
.bs .bs-pip[data-s="won"] { color: var(--sim-ink-on-good, var(--sim-bg-deep)); background: var(--sim-good); border-color: var(--sim-good); }

.bs .bs-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 228px minmax(0, 1fr) 236px; gap: 12px; }
.bs .bs-card { border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border);
               box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-stroke) 60%, var(--sim-bg-deep)); }
.bs .bs-kick { display: block; font: 800 17px/1.2 var(--sim-font); letter-spacing: 0.06em; text-transform: uppercase; color: var(--sim-label-muted); }
.bs .bs-target { display: flex; flex-direction: column; gap: 6px; padding: 10px 14px 12px; border-color: var(--sim-accent); }
.bs .bs-tval { font: 800 34px/1.15 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap; }
.bs .bs-tval small { font: 700 19px/1 var(--sim-font); color: var(--sim-label-muted); margin-right: 6px; }
.bs .bs-key { display: flex; flex-direction: column; gap: 2px; font: 700 17px/1.3 var(--sim-font); color: var(--sim-label-muted); }
.bs .bs-key b { color: var(--sim-label); }
.bs .bs-got { font: 800 19px/1.3 var(--sim-font); color: color-mix(in oklab, var(--sim-good) 70%, var(--sim-label)); min-height: 1.3em; }
.bs .bs-next { margin-top: auto; min-height: 48px; border: 0; border-radius: var(--sim-radius-md); font: 800 18px/1 var(--sim-font);
               background: var(--sim-accent); color: var(--sim-ink-on-accent, var(--sim-bg-deep));
               box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 60%, var(--sim-label)); }
.bs .bs-next[hidden] { display: none; }

.bs .bs-work { display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 8px 12px 4px; }
.bs .bs-read { font: 700 18px/1.25 var(--sim-font); color: var(--sim-label-muted); min-height: 1.25em; }
.bs .bs-read b { font: 800 22px/1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.bs .bs-read[data-won="1"] b { color: color-mix(in oklab, var(--sim-good) 70%, var(--sim-label)); }
.bs .bs-row { display: grid; grid-template-columns: 96px minmax(0, 1fr); align-items: center; gap: 8px; }
.bs .bs-rlab { font: 800 17px/1.3 var(--sim-font); color: var(--sim-label); }
.bs .bs-rlab span { display: block; }
.bs .bs-rlab .bs-rsub { margin-top: 3px; font-weight: 700; color: var(--sim-label-muted); }
.bs .bs-well { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; min-height: 52px; padding: 4px 6px;
               border-radius: var(--sim-radius-md); background: var(--sim-bg-cell); border: var(--sim-border); }
.bs .bs-row--div .bs-well { border-style: dashed; }
.bs .bs-empty { font: 700 17px/1.2 var(--sim-font); color: var(--sim-label-muted); padding: 0 6px; }
.bs .bs-chip { min-width: 44px; min-height: 42px; padding: 0 8px; display: inline-flex; align-items: center; justify-content: center; gap: 4px;
               border-radius: var(--sim-radius-sm); border: var(--sim-border); font: 800 20px/1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.bs .bs-chip i { font: 700 17px/1 var(--sim-font); font-style: italic; color: var(--sim-label-muted); }
.bs [data-tone="1"] { background: color-mix(in oklab, var(--sim-series-1) 24%, var(--sim-bg-surface)); border-color: var(--sim-series-1); }
.bs [data-tone="2"] { background: color-mix(in oklab, var(--sim-series-2) 24%, var(--sim-bg-surface)); border-color: var(--sim-series-2); }
.bs [data-tone="3"] { background: color-mix(in oklab, var(--sim-series-3) 24%, var(--sim-bg-surface)); border-color: var(--sim-series-3); }
.bs .bs-chip[disabled] { cursor: default; }
.bs .bs-ruler { flex: none; position: relative; }
.bs .bs-ruler .sv-chip { font-size: 18px; }

.bs .bs-tray { display: flex; flex-direction: column; gap: 8px; padding: 8px 10px; }
.bs .bs-trow { display: grid; grid-template-columns: minmax(0, 1fr) 56px 56px; gap: 8px; align-items: center; }
.bs .bs-tile { min-height: 56px; display: flex; align-items: baseline; justify-content: center; gap: 8px; padding: 6px 8px;
               border-radius: var(--sim-radius-md); border: var(--sim-border); }
.bs .bs-tile b { font: 800 28px/1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.bs .bs-tile span { font: 700 17px/1 var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.bs .bs-op { min-height: 56px; padding: 0; border-radius: var(--sim-radius-md); border: var(--sim-border); background: var(--sim-bg-surface);
             font: 800 26px/1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.bs .bs-op[disabled], .bs .bs-reset[disabled] { opacity: 0.45; cursor: default; }
.bs .bs-reset { min-height: 44px; margin-top: auto; border-radius: var(--sim-radius-md); border: var(--sim-border); background: var(--sim-bg-surface);
                font: 700 17px/1 var(--sim-font); }
.bs .bs-ophint { display: grid; grid-template-columns: minmax(0, 1fr) 56px 56px; gap: 8px; font: 700 17px/1.1 var(--sim-font); color: var(--sim-label-muted); text-align: center; }

.sim-dom-root--portrait .gm.bs { padding: 4px 4px 8px; gap: 8px; }
.sim-dom-root--portrait .bs .bs-top { flex-direction: column; align-items: stretch; gap: 6px; }
.sim-dom-root--portrait .bs .bs-top h2 { text-align: center; }
.sim-dom-root--portrait .bs .bs-pips { justify-content: center; }
.sim-dom-root--portrait .bs .bs-say { order: 3; min-height: 46px; font-size: 17px; }
.sim-dom-root--portrait .bs .bs-main { display: flex; flex-direction: column; gap: 8px; }
.sim-dom-root--portrait .bs .bs-target { flex-direction: row; flex-wrap: wrap; align-items: center; column-gap: 12px; row-gap: 4px; padding: 8px 12px; }
.sim-dom-root--portrait .bs .bs-target .bs-kick, .sim-dom-root--portrait .bs .bs-key, .sim-dom-root--portrait .bs .bs-got { flex: 1 0 100%; }
.sim-dom-root--portrait .bs .bs-key { flex-direction: row; flex-wrap: wrap; column-gap: 12px; }
.sim-dom-root--portrait .bs .bs-got:empty { display: none; }
.sim-dom-root--portrait .bs .bs-next { flex: 1 0 100%; }
/* Phone: the rows sit right above the cards, so a tapped card is seen landing; the ruler goes last. */
.sim-dom-root--portrait .bs .bs-work { display: contents; }
.sim-dom-root--portrait .bs .bs-read { order: 2; padding: 0 4px; }
.sim-dom-root--portrait .bs .bs-row--mul { order: 3; }
.sim-dom-root--portrait .bs .bs-row--div { order: 4; }
.sim-dom-root--portrait .bs .bs-tray { order: 5; }
.sim-dom-root--portrait .bs .bs-ruler { order: 6; }
.sim-dom-root--portrait .bs .bs-row { grid-template-columns: 74px minmax(0, 1fr); }
.sim-dom-root--portrait .bs .bs-chip { min-width: 40px; }
.sim-dom-root--portrait .bs .bs-trow, .sim-dom-root--portrait .bs .bs-ophint { grid-template-columns: minmax(0, 1fr) 64px 64px; }
`;

export class BuildStepGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Build a number whose step matches each round. log 2 = a, log 3 = b, log 10 = 1.' } };
  static ARIA_LABEL = 'Build the step: log 2 = a and log 3 = b on the times-10 ruler. Each round gives a step in letters, such as 2a + b. '
    + 'Put the cards 2, 3 and 10 in the multiply row or the divide row until the step of your number equals the round\'s step; five rounds.';

  async setup() {
    await super.setup();
    mountGame(this, {
      css: SIM_SVG_CSS + POWERS_RULER_CSS + CSS,
      check: false,
      html: this._skeleton(),
      onResize: () => this._fitRuler(),
    });
    // One Quill only: mini-game@1 draws him in its footer, so the frame's corner Quill goes.
    this.quill?.destroy?.(); this.quill = null; this._scaleWrap?.classList.remove('gm-quill');
    this._onClickFn = (e) => {
      const t = e.target.closest?.('[data-region]');
      if (t && !t.disabled) this._hit(t.dataset.region);
    };
    this.root.querySelector('.bs')?.addEventListener('click', this._onClickFn);
    this._resetGame();
    this._paint();
  }

  resetChallenge() { super.resetChallenge?.(); this._resetGame(); this._paint(); }

  _resetGame() {
    this._round = 0;
    this._rows = { mul: [], div: [] };
    this._won = ROUNDS.map(() => false);
    this._solved = false;
    this._say = null;
  }

  _skeleton() {
    const tray = CARDS.map((c) => `<div class="bs-trow"><div class="bs-tile" data-tone="${c.tone}"><b>${c.n}</b><span>step ${c.l}</span></div>`
      + `<button type="button" class="tap bs-op" data-region="mul-${c.n}" aria-label="put ${c.n} in the multiply row">${TIMES}</button>`
      + `<button type="button" class="tap bs-op" data-region="div-${c.n}" aria-label="put ${c.n} in the divide row">${DIVIDE}</button></div>`).join('');
    const row = (z, name, sub) => `<div class="bs-row bs-row--${z}"><span class="bs-rlab"><span>${name}</span><span class="bs-rsub">${sub}</span></span>`
      + `<div class="bs-well" data-row="${z}" role="group" aria-label="${name} row"></div></div>`;
    return '<div class="gm bs">'
      + '<div class="bs-top"><h2>Build the step</h2><p class="bs-say" aria-live="polite"></p><div class="bs-pips" role="img" aria-label="rounds"></div></div>'
      + '<div class="bs-main">'
      + '<div class="bs-card bs-target"><span class="bs-kick">Round step</span><span class="bs-tval"></span>'
      + '<div class="bs-key"><span><b>log 2 = a</b></span><span><b>log 3 = b</b></span><span><b>log 10 = 1</b></span></div>'
      + '<span class="bs-got"></span>'
      + '<button type="button" class="tap bs-next" data-region="next" hidden>Next round</button></div>'
      + '<div class="bs-card bs-work"><div class="bs-read" aria-live="polite"></div>'
      + row('mul', 'multiply', `row ${TIMES}`) + row('div', 'divide', `row ${DIVIDE}`)
      + '<div class="bs-ruler sv-stage"></div></div>'
      + `<div class="bs-card bs-tray" role="group" aria-label="Cards"><div class="bs-ophint"><span>card</span><span>${TIMES} row</span><span>${DIVIDE} row</span></div>`
      + tray + '<button type="button" class="tap bs-reset" data-region="reset">Take all off</button></div>'
      + '</div></div>';
  }

  /* ---- model ------------------------------------------------------------ */

  get round() { return ROUNDS[this._round]; }

  terms() {
    const t = {};
    for (const n of this._rows.mul) t[LETTER[n]] = (t[LETTER[n]] || 0) + 1;
    for (const n of this._rows.div) t[LETTER[n]] = (t[LETTER[n]] || 0) - 1;
    return t;
  }

  _same(a, b) { return ORDER.every((k) => (a[k] || 0) === (b[k] || 0)); }

  /** The built number: { expr, value, p, q }. */
  built() {
    const { mul, div } = this._rows;
    const top = mul.reduce((m, n) => m * n, 1), bot = div.reduce((m, n) => m * n, 1), g = gcd(top, bot);
    const p = top / g, q = bot / g, value = valueText(p, q);
    let expr = mul.length ? mul.join(` ${TIMES} `) : '1';
    if (div.length) expr += div.map((n) => ` ${DIVIDE} ${n}`).join('');
    return { expr, value, p, q, num: top / bot };
  }

  _hit(id) {
    if (id === 'next') { this._next(); return; }
    if (this._won[this._round]) return;
    const R = this._rows;
    let m;
    if (id === 'reset') {
      if (!R.mul.length && !R.div.length) return;
      R.mul = []; R.div = [];
      this._say = null;
    } else if ((m = /^(mul|div)-(\d+)$/.exec(id))) {
      const z = m[1], n = Number(m[2]);
      if (!LETTER[n]) return;
      if (R[z].length >= CAP[z]) {
        this._say = { tone: 'bad', text: `The ${z === 'mul' ? 'multiply' : 'divide'} row holds ${CAP[z]} cards. Take one off first.` };
        this._paint();
        return;
      }
      R[z].push(n);
      this._say = null;
    } else if ((m = /^off-(mul|div)-(\d+)$/.exec(id))) {
      const z = m[1], i = Number(m[2]);
      if (i >= R[z].length) return;
      R[z].splice(i, 1);
      this._say = null;
    } else return;
    if ((R.mul.length || R.div.length) && this._same(this.terms(), this.round.terms)) {
      this._won[this._round] = true;
      if (this._won.every(Boolean)) this._solved = true;
    }
    this._paint();
    if (this._solved) finishGame(this);
  }

  _next() {
    if (!this._won[this._round] || this._round >= ROUNDS.length - 1) return;
    this._round += 1;
    this._rows = { mul: [], div: [] };
    this._say = null;
    this._paint();
  }

  /** Put card n (2, 3, 10) in a row ('mul' or 'div'), as a tap would: for tests. */
  place(row, n) { this._hit(`${row}-${n}`); return this.testState(); }

  checkObjective() { return this._solved ? { ok: true } : null; }

  testState() {
    const b = this.built();
    return { round: this._round + 1, target: lettersOf(this.round.terms), mul: [...this._rows.mul], div: [...this._rows.div],
      value: b.value, letters: lettersOf(this.terms()), roundWon: this._won[this._round],
      cleared: this._won.filter(Boolean).length, won: this._solved, solved: this._solved, say: this._sayNow().text };
  }

  /* ---- paint ------------------------------------------------------------ */

  _q(sel) { return this.root?.querySelector(sel); }

  _sayNow() {
    const won = this._won[this._round], target = lettersOf(this.round.terms), b = this.built();
    const empty = !this._rows.mul.length && !this._rows.div.length;
    if (this._solved) return { tone: 'good', text: `${b.expr} = ${b.value} has step ${target}. All five rounds won.` };
    if (won) return { tone: 'good', text: `${b.expr} = ${b.value} has step ${target}. Round won.` };
    if (this._say) return this._say;
    if (empty) return { tone: 'calm', text: this._round === 0 ? `Tap ${TIMES} to put a card in the multiply row, ${DIVIDE} for the divide row.` : `Build a number with step ${target}.` };
    return { tone: 'calm', text: `Step ${lettersOf(this.terms())} is not ${target} yet. Tap a placed card to take it off.` };
  }

  _paint() {
    if (!this._q('.bs')) return;
    const won = this._won[this._round], b = this.built(), R = this._rows;
    const empty = !R.mul.length && !R.div.length;
    this._q('.bs-pips').innerHTML = ROUNDS.map((_, i) => {
      const s = this._won[i] ? 'won' : i === this._round ? 'now' : 'todo';
      return `<span class="bs-pip" data-s="${s}">${this._won[i] ? CHECK : i + 1}</span>`;
    }).join('');
    this._q('.bs-pips').setAttribute('aria-label', `round ${this._round + 1} of ${ROUNDS.length}, ${this._won.filter(Boolean).length} won`);
    this._q('.bs-tval').innerHTML = `<small>step</small>${lettersOf(this.round.terms)}`;
    this._q('.bs-got').textContent = won ? `log ${b.value} = ${lettersOf(this.round.terms)}` : '';
    this._q('.bs-next').hidden = !(won && this._round < ROUNDS.length - 1);
    const read = this._q('.bs-read');
    read.dataset.won = won ? '1' : '0';
    read.innerHTML = empty ? 'no cards yet: the number is <b>1</b>, step <b>0</b>'
      : `<b>${b.expr === b.value ? b.value : `${b.expr} = ${b.value}`}</b>, step <b>${lettersOf(this.terms())}</b>`;
    for (const z of ['mul', 'div']) {
      const well = this._q(`.bs-well[data-row="${z}"]`);
      well.innerHTML = R[z].length ? R[z].map((n, i) => {
        const c = CARDS.find((x) => x.n === n);
        return `<button type="button" class="tap bs-chip" data-tone="${c.tone}" data-region="off-${z}-${i}"${won ? ' disabled' : ''} `
          + `aria-label="take ${n} off the ${z === 'mul' ? 'multiply' : 'divide'} row">${n}<i>${c.l}</i></button>`;
      }).join('') : `<span class="bs-empty">${z === 'mul' ? 'multiplies' : 'divides'}</span>`;
    }
    this.root.querySelectorAll('.bs-op').forEach((el) => {
      const z = el.dataset.region.slice(0, 3);
      el.disabled = won || R[z].length >= CAP[z];
    });
    this._q('.bs-reset').disabled = won || empty;
    const s = this._sayNow(), say = this._q('.bs-say');
    say.dataset.tone = s.tone;
    say.textContent = s.text;
    this._paintRuler();
  }

  _fitRuler() {
    const w = this._q('.bs-ruler')?.clientWidth ?? 0;
    if (w && w !== this._rulerW) this._paintRuler();
  }

  /** The times-10 ruler, steps -1..2 (wider when the number goes past): one marker where the built number lands. */
  _paintRuler() {
    const box = this._q('.bs-ruler');
    if (!box) return;
    const P = this.root.classList.contains('sim-dom-root--portrait');
    const W = box.clientWidth || (P ? 300 : 560);
    this._rulerW = box.clientWidth || 0;
    const b = this.built(), k = Math.log10(b.num), won = this._won[this._round];
    const kMin = Math.min(-1, Math.floor(k + 1e-9)), kMax = Math.max(2, Math.ceil(k - 1e-9));
    const y = 82, H = y + 46;
    const pr = powersRuler({ rect: { x: 0, y: 0, w: W, h: H }, at: y / H, base: 10, kMin, kMax, zone: false, labelSize: 18, pad: P ? 22 : 30, steps: false });
    const parts = [logRuler(pr, { stepWord: null, arrows: !P })];   // phone: no end arrows (they would pass the frame edge)
    parts.push(powerMarkerSvg(pr, b.num, { text: b.value, tone: won ? 'good' : 'accent', lift: 26 }));
    const out = join(...parts);
    box.style.height = `${H}px`;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${out.svg}</svg><div class="sv-over">${out.over}</div>`;
    applyToneInks(this.root);
  }
}
