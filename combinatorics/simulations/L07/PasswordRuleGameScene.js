/**
 * PasswordRuleGameScene - blk-l07-s07, mini-game@1 on GameFrame (no beats, no mascot on the board).
 * Three rounds, fixed order. The board: a slot row of the current length, the number of kinds under each slot,
 * and the live line kinds^length = count (Indian grouping up to ten digits, words above that).
 *   rounds 1, 2  a length stepper (1-10, start 3); the kind is fixed.
 *   round 3      the length is 6; a kinds stepper over digits (10), small letters (26), small letters and digits (36),
 *                small, capital letters and digits (62).
 *   check        too few: "That gives X, less than the target."; enough but not the fewest: find the fewest;
 *                the fewest: the count lands as the hero after "=".
 * The objective is true after the third win. Every count and every winning answer is computed. Motion is the cast's.
 * Colours are tokens only. ASCII only.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS } from 'simulations/base/kit/SimSvg.js';
import { SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import * as C from '../shared/CountCast.js';

const MINUS = String.fromCharCode(0x2212);
// A power in running text: 26 and a raised 6 (superscript digits), never a caret.
const SUP = [0x2070, 0xb9, 0xb2, 0xb3, 0x2074, 0x2075, 0x2076, 0x2077, 0x2078, 0x2079].map((c) => String.fromCharCode(c));
const pow = (k, L) => `${k}${String(L).split('').map((d) => SUP[+d]).join('')}`;
const L_MIN = 1, L_MAX = 10, L_START = 3, LAKH = 1e5, CRORE = 1e7;
const KINDS = [
  { n: 10, name: 'digits' },
  { n: 26, name: 'small letters' },
  { n: 36, name: 'small letters and digits' },
  { n: 62, name: 'small, capital letters and digits' },
];

/** A count in Indian grouping up to ten digits; above that in crore or lakh crore words. */
function say(v) {
  if (v < 1e10) return C.fmtIN(v);
  const exact = (x) => (Number.isInteger(x) ? C.fmtIN(x) : `about ${C.fmtIN(Math.round(x))}`);
  if (v < 1e12) return `${exact(v / CRORE)} crore`;
  return `${exact(v / (LAKH * CRORE))} lakh crore`;
}
const targetWords = (t) => (t >= CRORE && t % CRORE === 0 ? `${C.fmtIN(t / CRORE)} crore` : C.fmtIN(t));

/** Each round: the kinds (fixed or picked), the length (fixed or set) and the target. The win is computed. */
const ROUNDS = [
  { kind: 0, target: 1e5 },
  { kind: 1, target: 1e9 },
  { len: 6, target: 1e9 },
].map((R) => {
  const pick = R.len != null;
  const win = pick
    ? KINDS.findIndex((k) => Math.pow(k.n, R.len) >= R.target)
    : Array.from({ length: L_MAX }, (_, i) => i + 1).find((L) => Math.pow(KINDS[R.kind].n, L) >= R.target);
  const rule = pick
    ? `${R.len} characters. At least ${targetWords(R.target)} passwords. Choose the fewest kinds.`
    : `${KINDS[R.kind].name[0].toUpperCase()}${KINDS[R.kind].name.slice(1)} only. At least ${targetWords(R.target)} passwords.`;
  return { ...R, pick, win, rule };
});

/** Stage geometry. side 600 x 262, phone 312 x 166. */
const SIDE = { W: 600, H: 262, kind: 26, slotTop: 46, slot: 64, line: 40, lineBase: 222, hero: 64, heroTop: 166 };
const PHONE = { W: 312, H: 160, kind: 17, slotTop: 22, slot: 34, line: 26, lineBase: 118, hero: 44, heroTop: 114, head: 22 };

const CSS = `
.gm.pw { padding: 8px 14px 8px 10px; gap: 0; }
.pw [hidden] { display: none !important; }
.pw .pw-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 600px minmax(0, 1fr); gap: 24px; align-items: center; }
.pw .pw-stage { position: relative; width: 600px; cursor: pointer; }
.pw .pw-stage svg { display: block; overflow: visible; pointer-events: none; }
.pw .pw-side { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.pw h2 { font-size: 29px; margin: 2px 0; }
.pw .pw-r { display: none; }
.pw .sub { font-size: 20px; font-weight: 700; line-height: 1.3; }
.pw .pw-say { margin: 0; font-size: 19px; font-weight: 700; line-height: 1.3; padding: 8px 12px; min-height: calc(2.6em + 16px);
              border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); border-left: 8px solid var(--sim-stroke); }
.pw .pw-say[data-tone="ask"] { border-left-color: var(--sim-accent); }
.pw .pw-say[data-tone="good"] { border-left-color: var(--sim-good); }
.pw .pw-say[data-tone="bad"] { border-left-color: var(--sim-bad); }
.pw .pw-act { display: flex; align-items: flex-end; gap: 12px; }
.pw .pw-st { flex: none; display: flex; flex-direction: column; align-items: center; gap: 3px; }
.pw .pw-cap { font: 700 16px/1.1 var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.pw .pw-row { display: flex; align-items: center; gap: 4px; }
.pw .pw-v { width: 40px; text-align: center; font: 800 24px/1 var(--sim-font-numeral, var(--sim-font)); color: var(--sim-label); }
.gm.pw .pw-step { flex: none; width: 52px; min-height: 52px; padding: 0 0 4px; font: 800 30px/1 var(--sim-font-numeral, var(--sim-font));
                  background: var(--sim-bg-surface); color: var(--sim-label); border: 2px solid var(--sim-accent); box-shadow: 0 3px 0 var(--sim-accent); }
.gm.pw .pw-step:disabled { opacity: 0.38; }
.gm.pw .pw-go { flex: none; min-width: 104px; min-height: 52px; margin-left: auto; border: 0; font-size: 20px; font-weight: 800; background: var(--sim-accent);
                color: var(--sim-ink-on-accent, var(--sim-bg-deep)); box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label)); }

/* Phone: round line, stage, the button row, then the one line. */
.sim-dom-root--portrait .gm.pw { padding: 0 4px 6px; }
.sim-dom-root--portrait .pw .pw-main { display: flex; flex-direction: column; align-items: stretch; gap: 4px; }
.sim-dom-root--portrait .pw .pw-side { display: contents; }
.sim-dom-root--portrait .pw .gm-head { order: 0; }
.sim-dom-root--portrait .pw .pw-stage { order: 1; width: 312px; align-self: center; }
.sim-dom-root--portrait .pw .pw-act { order: 2; gap: 8px; justify-content: center; }
.sim-dom-root--portrait .pw .pw-say { order: 3; font-size: 15px; line-height: 1.2; padding: 3px 8px; border-left-width: 6px; min-height: calc(2.44em + 8px); }
.sim-dom-root--portrait .pw h2 { font-size: 20px; margin: 0; display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.sim-dom-root--portrait .pw .pw-r { display: inline; flex: none; font: 800 18px/1 var(--sim-font-numeral, var(--sim-font)); color: var(--sim-annot); }
.sim-dom-root--portrait .pw .sub { font-size: 15px; line-height: 1.2; }
.sim-dom-root--portrait .pw .pw-st { flex-direction: row; gap: 6px; }
.sim-dom-root--portrait .pw .pw-cap { font-size: 15px; }
.sim-dom-root--portrait .pw .pw-row { gap: 2px; }
.sim-dom-root--portrait .pw .pw-v { width: 34px; font-size: 22px; }
.sim-dom-root--portrait .gm.pw .pw-step { width: 48px; min-height: 48px; font-size: 26px; }
.sim-dom-root--portrait .gm.pw .pw-go { min-width: 92px; min-height: 48px; margin-left: 8px; padding: 0 8px; font-size: 18px; }
`;

export class PasswordRuleGameScene extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Three rounds. Find the shortest password, or in the last round the fewest kinds of character, that gives at least the number of passwords asked for.' } };
  static ARIA_LABEL = 'Three rounds of password rules. Each slot of the password shows how many kinds of character it can hold. Set the length, or in the last round the kinds of character, with the minus and plus buttons, and tap Check. The count is the number of kinds to the power of the length.';

  async setup() {
    await super.setup();
    mountGame(this, { css: SIM_LOOK_DOM_CSS + SIM_SVG_CSS + C.COUNT_CAST_CSS + CSS, check: false, html: this._skeleton(), onResize: () => this._refit() });
    // The board is the password and nothing else: the game's chrome keeps the mascot.
    this.quill?.destroy();
    this.quill = null;
    this._scaleWrap?.classList.remove('gm-quill');
    this._onClickFn = (e) => {
      const b = e.target.closest?.('button[data-act]');
      if (b) {
        this._act(b.dataset.act);
        if (e.detail === 0) this._keepFocus(b.dataset.act);
      } else if (e.target.closest?.('.pw-stage')) this._paintStage(this._play(this._won[this._round] ? 'won' : 'land'));
    };
    this.root.querySelector('.pw')?.addEventListener('click', this._onClickFn);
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
    this._len = ROUNDS[i].pick ? ROUNDS[i].len : L_START;
    this._kind = ROUNDS[i].pick ? 0 : ROUNDS[i].kind;
    this._checked = null;    // the verdict of the last Check, while the stepper still stands
    this._last = 'land';
  }

  _skeleton() {
    return '<div class="gm pw sl-backdrop"><div class="pw-main">'
      + '<div class="pw-stage sv-stage"></div>'
      + '<div class="pw-side">'
      + '<div class="gm-head"><p class="kicker pw-k"></p><h2><span>Strong enough</span><span class="pw-r"></span></h2><p class="sub pw-sub"></p></div>'
      + '<p class="pw-say" aria-live="polite"></p>'
      + '<div class="pw-act">'
      + '<div class="pw-st"><span class="pw-cap"></span><div class="pw-row">'
      + `<button type="button" class="tap btn pw-step" data-act="-">${MINUS}</button>`
      + '<span class="pw-v"></span>'
      + '<button type="button" class="tap btn pw-step" data-act="+">+</button></div></div>'
      + '<button type="button" class="tap btn pw-go" data-act="go"></button>'
      + '</div></div></div></div>';
  }

  /* ---- state ------------------------------------------------------------ */

  _portrait() { return !!this.root?.classList.contains('sim-dom-root--portrait'); }

  _refit() {
    if (this._portrait() === this._wasPortrait) return;
    this._wasPortrait = this._portrait();
    this._paintStage();
  }

  _keepFocus(act) {
    const el = this.root?.querySelector(act === 'go' ? '.pw-go' : `[data-act="${act}"]`);
    (el && !el.disabled ? el : this.root?.querySelector('.pw-go'))?.focus?.();
  }

  _act(act) {
    const R = ROUNDS[this._round], dir = act === '+' ? 1 : -1;
    if (act === '+' || act === '-') {
      if (R.pick) this.setKinds(KINDS[this._kind + dir]?.n);
      else this.setLength(this._len + dir);
    } else if (!this._won[this._round]) this.check();
    else if (this._round < ROUNDS.length - 1) { this._open(this._round + 1); this._paint(); } else this.resetChallenge();
  }

  _value() { return Math.pow(KINDS[this._kind].n, this._len); }

  setLength(L) {
    if (ROUNDS[this._round].pick || this._won[this._round] || !(L >= L_MIN && L <= L_MAX) || L === this._len) return this.testState();
    this._len = L;
    this._checked = null;
    this._last = 'step';
    this._paint();
    return this.testState();
  }

  /** Pick the kinds by their count: 10, 26, 36 or 62. */
  setKinds(n) {
    const i = KINDS.findIndex((k) => k.n === n);
    if (!ROUNDS[this._round].pick || this._won[this._round] || i < 0 || i === this._kind) return this.testState();
    this._kind = i;
    this._checked = null;
    this._last = 'step';
    this._paint();
    return this.testState();
  }

  check() {
    if (this._won[this._round]) return this.testState();
    const R = ROUNDS[this._round], v = this._value();
    const at = R.pick ? this._kind : this._len;
    this._checked = v < R.target ? 'few' : at === R.win ? 'won' : 'more';
    this._last = this._checked === 'won' ? 'won' : 'check';
    if (this._checked === 'won') this._won[this._round] = true;
    this._paint();
    if (this._won.every(Boolean)) finishGame(this);
    return this.testState();
  }

  /** Only the whole game is a win. */
  checkObjective() { return this._won?.every(Boolean) ? { ok: true } : null; }

  testState() {
    const R = ROUNDS[this._round];
    return {
      round: this._round + 1, rule: R.rule, length: this._len, kinds: KINDS[this._kind].n, value: this._value(), words: say(this._value()),
      target: R.target, win: R.pick ? KINDS[R.win].n : R.win, verdict: this._checked, won: this._won.slice(), done: this._won.every(Boolean),
    };
  }

  /* ---- paint ------------------------------------------------------------ */

  _play(kind) { return reducedMotion() ? null : { kind, m: { t: 0 } }; }

  _paint() {
    const $ = (s) => this.root?.querySelector(s);
    if (!$('.pw')) return;
    const R = ROUNDS[this._round], won = this._won[this._round], last = this._round === ROUNDS.length - 1;
    $('.pw-k').textContent = `Round ${this._round + 1} of ${ROUNDS.length}`;
    $('.pw-r').textContent = `${this._round + 1}/${ROUNDS.length}`;
    $('.pw-sub').textContent = R.rule;
    $('.pw-cap').textContent = R.pick ? 'kinds' : 'length';
    $('.pw-v').textContent = String(R.pick ? KINDS[this._kind].n : this._len);
    const less = $('[data-act="-"]'), more = $('[data-act="+"]');
    less.setAttribute('aria-label', R.pick ? 'Fewer kinds of character' : 'One character fewer');
    more.setAttribute('aria-label', R.pick ? 'More kinds of character' : 'One character more');
    less.disabled = won || (R.pick ? this._kind <= 0 : this._len <= L_MIN);
    more.disabled = won || (R.pick ? this._kind >= KINDS.length - 1 : this._len >= L_MAX);
    $('.pw-go').textContent = !won ? 'Check' : last ? 'Play again' : 'Next';
    const [t, line] = this._line();
    $('.pw-say').dataset.tone = t;
    $('.pw-say').textContent = line;
    this._paintStage(this._play(this._last));
  }

  _line() {
    const R = ROUNDS[this._round], k = KINDS[this._kind].n, L = this._len;
    if (this._won[this._round]) {
      const end = this._round === ROUNDS.length - 1 ? ' All three rounds done.' : '';
      if (R.pick) {
        const k0 = KINDS[R.win - 1].n;
        return ['good', `Fewest: ${k} kinds. ${pow(k0, L)} is too few.${end}`];
      }
      return ['good', `Fewest: ${L} places. ${pow(k, L - 1)} is too few.${end}`];
    }
    if (this._checked === 'few') return ['bad', `That gives ${say(this._value())}, less than the target.`];
    if (this._checked === 'more') {
      return ['bad', R.pick ? 'That is enough, but fewer kinds are enough too. Find the fewest.' : 'That is enough, but one place fewer is enough too. Find the fewest.'];
    }
    return ['ask', R.pick ? 'Pick the kinds of character, then Check.' : 'Set the length, then Check.'];
  }

  _paintStage(play) {
    const host = this.root?.querySelector('.pw-stage');
    if (!host) return;
    const phone = this._portrait(), G = phone ? PHONE : SIDE;
    const F = C.frame({ W: G.W, portrait: phone }), m = play?.m ?? null, kind = play?.kind;
    const won = this._won[this._round], k = KINDS[this._kind], L = this._len, value = this._value();
    let svg = C.label(G.W / 2, G.kind * 0.9, k.name, { size: G.kind, tone: 'muted' });

    // The password: one slot a character, the number of kinds under each.
    const sl = C.slots(G.W / 2, G.slotTop, Array.from({ length: L }, () => ({ count: k.n })), { f: F, size: G.slot, gap: phone ? 6 : 10, w: G.W - 8 });
    svg += C.pop(sl.svg, kind === 'step' ? m : null, { d: 0.02, dur: 0.3 });

    if (won) {
      // The count lands as the hero, after "=".
      // Formula and hero on one line (phone too: the phone hero shrinks to fit, the formula at the small head size).
      const head = `${k.n}^${L} =`, hs = C.fmtIN(value), fs = phone ? G.head : G.line, gap = phone ? 12 : 18;
      const fh = C.formula(0, 0, head, { size: fs });
      const hw = Math.min(G.W - fh.w - gap - (phone ? 8 : 40), textWidth(hs, G.hero)), x0 = G.W / 2 - (fh.w + gap + hw) / 2;
      const hsize = Math.min(G.hero, (hw / textWidth(hs, G.hero)) * G.hero), htop = phone ? G.heroTop - 10 : G.heroTop;
      svg += C.formula(x0, htop + hsize * 0.84, head, { size: fs, anchor: 'start' }).svg;
      svg += C.pop(C.hero(x0 + fh.w + gap + hw / 2, htop, value, { f: F, size: G.hero, w: hw, narr: 'answer' }).svg, kind === 'won' ? m : null, { d: 0.1 });
    } else {
      const line = C.formula(G.W / 2, G.lineBase, `${k.n}^${L} = ${say(value)}`, { size: G.line, w: G.W - 8 });
      svg += C.pop(line.svg, kind === 'step' || kind === 'check' ? m : null, { d: 0.02 });
    }

    host.innerHTML = `<svg viewBox="0 0 ${G.W} ${G.H}" width="${G.W}" height="${G.H}" role="img"`
      + ` aria-label="${L} slots of ${k.name}, ${k.n} kinds each. ${k.n} to the power ${L} is ${say(value)}.${won ? ' Round won.' : ''}">${svg}</svg>`;
  }
}
