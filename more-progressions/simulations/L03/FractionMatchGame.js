// FractionMatchGame - blk-l03-s10b, mini-game@1 on GameFrame. Four rounds; each shows a recurring decimal. The learner taps
// Split: the decimal is written as a series (term chips, series-1) with a (series-1) and r (series-2). Then the learner
// picks the fraction it equals from 4 chips (shuffled with Math.random each round; locked until Split). A wrong pick
// shows a short reason ("5/10 is 0.5, not 0.555..."); a right pick shows S = a/(1 - r) = ... (series-3) and Next round.
// Rounds (lead-checked): 0.555... = 5/9; 0.181818... = 18/99 = 2/11; 0.030303... = 3/99 = 1/33;
// 0.142857142857... = 142857/999999 = 1/7 (a = 142857/1000000, r = 1/1000000).
// Win (checkObjective, real): all four rounds right; finishGame -> the host's verdict. Retries free, no clock.
// The start state never shows the answer. mini-game@1 shows Quill: GameFrame's own Quill is removed.
// Control names: .fm-split, .fm-choice, .fm-next. Colours are tokens only. ASCII only.
import { GameBoard, mountGame, finishGame, onTap } from 'simulations/base/kit/GameFrame.js';
import { PROG_KIT_CSS, mathHtml } from '../shared/ProgKit.js';

const ROUNDS = [
  { dec: '0.555', terms: ['0.5', '0.05', '0.005'], a: '5/10', r: '1/10', s: ['5/9'], ans: '5/9',
    choices: ['5/9', '5/10', '1/2', '5/99'], why: { '5/10': '0.5', '1/2': '0.5', '5/99': '0.0505...' } },
  { dec: '0.181818', terms: ['0.18', '0.0018', '0.000018'], a: '18/100', r: '1/100', s: ['18/99', '2/11'], ans: '2/11',
    choices: ['2/11', '18/100', '1/5', '9/50'], why: { '18/100': '0.18', '1/5': '0.2', '9/50': '0.18' } },
  { dec: '0.030303', terms: ['0.03', '0.0003', '0.000003'], a: '3/100', r: '1/100', s: ['3/99', '1/33'], ans: '1/33',
    choices: ['1/33', '3/100', '1/30', '3/10'], why: { '3/100': '0.03', '1/30': '0.0333...', '3/10': '0.3' } },
  { dec: '0.142857142857', terms: ['0.142857', '0.000000142857'], a: '142857/1000000', r: '1/1000000', s: ['142857/999999', '1/7'], ans: '1/7',
    choices: ['1/7', '1/8', '14/99', '7/50'], why: { '1/8': '0.125', '14/99': '0.141414...', '7/50': '0.14' } },
];
const shuffle = (list) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const big = (f) => { const [n, d] = f.split('/'); return `{${n}}/{${d}}`; };
const flat = (src) => mathHtml(src, { frac: false });

const F = 'var(--sim-font-display, var(--sim-font))';
const CSS = `
.fm { background: var(--sim-bg-deep); border-radius: var(--sim-radius-md, 12px); }
.fm .gm-head { display: flex; align-items: baseline; gap: 18px; max-width: none; }
.fm h2 { font-size: 28px; }
.fm .sub { font-size: 20px; }
.fm .fm-dots { display: flex; gap: 8px; margin-left: auto; align-self: center; }
.fm .fm-dot { width: 18px; height: 18px; border-radius: 50%; background: var(--sim-track); border: 2px solid var(--sim-stroke); }
.fm .fm-dot[data-on="1"] { background: var(--sim-good); border-color: var(--sim-good); }
.fm .fm-dot[data-now="1"] { border-color: var(--sim-label); }
.fm .fm-body { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 380px; gap: 26px; align-items: start; }
.fm .fm-main { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.fm .fm-top { display: flex; align-items: center; gap: 22px; }
.fm .fm-dec { font: 800 66px/1.1 ${F}; color: var(--sim-label); white-space: nowrap; }
.fm .fm-split { min-height: 56px; padding: 0 22px; border: 0; background: var(--sim-accent); color: var(--sim-bg-deep); font-size: 22px; font-weight: 800;
  box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 65%, var(--sim-label)); }
.fm[data-split="1"] .fm-split { display: none; }
.fm .fm-series { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; min-height: 64px; font: 800 32px/1 ${F}; color: var(--sim-label); }
.fm .fm-chip { display: inline-flex; align-items: center; justify-content: center; padding: 6px 12px 13px; box-sizing: border-box;
  font: 800 32px/1 ${F}; color: var(--sim-label); border-radius: calc(10px * var(--look-radius, 1));
  border: 2.5px solid color-mix(in oklab, var(--sim-series-1) 55%, var(--sim-label)); background: color-mix(in oklab, var(--sim-series-1) 24%, var(--sim-bg-surface));
  box-shadow: inset 0 -7px 0 var(--sim-series-1); }
.fm .fm-pop { animation: fm-pop 0.4s ease-out both; animation-delay: var(--d, 0s); }
@keyframes fm-pop { from { transform: scale(0.4); opacity: 0; } }
.fm .fm-ar { display: flex; gap: 44px; align-items: center; min-height: 72px; font: 800 36px/1 ${F}; }
.fm .fm-s { margin: 0; min-height: 72px; display: flex; align-items: center; font: 800 36px/1 ${F}; color: var(--sim-label); }
.fm .fm-side { display: flex; flex-direction: column; gap: 12px; align-items: stretch; }
.fm .fm-ask { margin: 0; font: 800 21px/1.3 var(--sim-font); }
.fm[data-done="1"] .fm-ask { display: none; }
.fm .fm-choices { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; }
.fm .fm-choice { min-height: 80px; font: 800 38px/1 ${F}; background: var(--sim-bg-surface); border: 2.5px solid var(--sim-stroke);
  border-radius: calc(12px * var(--look-radius, 1)); }
.fm .fm-choice[data-state="no"] { border-color: var(--sim-bad); color: var(--sim-label-muted); }
.fm .fm-choice[data-state="yes"] { border-color: var(--sim-good); background: color-mix(in oklab, var(--sim-good) 18%, var(--sim-bg-surface)); }
.fm .btn[disabled] { opacity: 0.45; cursor: default; }
.fm .fm-choice[data-state="yes"][disabled] { opacity: 1; }
.fm .fm-say { margin: 0; min-height: 30px; font: 800 21px/1.3 var(--sim-font); }
.fm .fm-say[data-tone="good"] { color: var(--sim-good); }
.fm .fm-say[data-tone="bad"] { color: var(--sim-bad); }
.fm .fm-next { min-height: 56px; border: 0; background: var(--sim-good); color: var(--sim-bg-deep); font-size: 22px; font-weight: 800; display: none; }
.sim-dom-root--portrait .fm.gm { gap: 8px; padding-top: 12px; padding-bottom: 10px; }
.sim-dom-root--portrait .fm .gm-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 10px; align-items: center; }
.sim-dom-root--portrait .fm .gm-head .sub { grid-column: 1 / -1; }
.sim-dom-root--portrait .fm h2 { font-size: 22px; }
.sim-dom-root--portrait .fm .sub { font-size: 17px; }
.sim-dom-root--portrait .fm .fm-dots { grid-row: 1; grid-column: 2; margin-left: 0; gap: 6px; }
.sim-dom-root--portrait .fm .fm-dot { width: 16px; height: 16px; }
.sim-dom-root--portrait .fm .fm-body { display: flex; flex-direction: column; gap: 8px; align-items: stretch; }
.sim-dom-root--portrait .fm .fm-main { gap: 6px; }
.sim-dom-root--portrait .fm .fm-top { gap: 12px; justify-content: space-between; }
.sim-dom-root--portrait .fm .fm-dec { font-size: 32px; }
.sim-dom-root--portrait .fm .fm-split { min-height: 52px; font-size: 19px; padding: 0 16px; }
.sim-dom-root--portrait .fm .fm-series { gap: 5px; min-height: 36px; font-size: 18px; }
.sim-dom-root--portrait .fm .fm-chip { font-size: 18px; padding: 4px 7px 10px; }
.sim-dom-root--portrait .fm .fm-ar { gap: 22px; min-height: 52px; font-size: 21px; }
.sim-dom-root--portrait .fm .fm-s { min-height: 0; font-size: 22px; }
.sim-dom-root--portrait .fm .fm-s:empty { display: none; }
.sim-dom-root--portrait .fm .fm-ask { display: none; }
.sim-dom-root--portrait .fm .fm-choices { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.sim-dom-root--portrait .fm .fm-choice { min-height: 62px; font-size: 26px; padding: 0; }
.sim-dom-root--portrait .fm .fm-say { font-size: 17px; min-height: 22px; }
.sim-dom-root--portrait .fm .fm-next { font-size: 19px; min-height: 52px; }
`;

export class FractionMatchGame extends GameBoard {
  static CONTINUOUS = false;
  static OBJECTIVE = { prompt: { en: 'Write each recurring decimal as a GP, then pick the fraction it equals.' } };
  static ARIA_LABEL = 'Which fraction? Four rounds. Each round shows a recurring decimal. Tap Split to write it as a geometric progression with first term a and common ratio r, then pick the fraction it equals from four choices. A wrong pick says why. Get all four rounds right.';

  async setup() {
    this.reset();
    this.figP = null;
    await super.setup();
    mountGame(this, {
      css: PROG_KIT_CSS + CSS, check: false,
      onResize: () => { if (this.isPortrait() !== this.figP) this.draw(false); },
      html: `<div class="gm fm"><div class="gm-head"><h2>Which fraction?</h2><p class="sub">Split the decimal into a GP, then pick its fraction.</p><div class="fm-dots" aria-hidden="true"></div></div>
        <div class="fm-body"><div class="fm-main"><div class="fm-top"><span class="fm-dec"></span><button type="button" class="tap btn fm-split">Split</button></div>
          <div class="fm-series" aria-live="polite"></div><div class="fm-ar"></div><p class="fm-s" aria-live="polite"></p></div>
          <div class="fm-side"><p class="fm-ask">Pick the fraction</p><div class="fm-choices"></div>
            <p class="fm-say" aria-live="polite"></p>
            <button type="button" class="tap btn fm-next">Next round</button></div></div></div>`,
    });
    // One Quill only: mini-game@1 draws him in its verdict strip, so the frame's corner Quill goes (never on the board).
    this.quill?.destroy?.(); this.quill = null; this._scaleWrap?.classList.remove('gm-quill');
    const q = (s) => this.root?.querySelector?.(s);
    if (q('.fm-split')) onTap(q('.fm-split'), () => this.split());
    if (q('.fm-next')) onTap(q('.fm-next'), () => this.next());
    if (q('.fm-choices')) {
      q('.fm-choices').addEventListener('click', (e) => {
        const b = e.target?.closest?.('.fm-choice');
        if (b && !b.disabled) this.pick(b.dataset.val);
      });
    }
    this.draw(false);
  }

  reset() {
    this.round = 0;
    this.isSplit = false;
    this.wrong = [];
    this.right = [false, false, false, false];
    this.order = shuffle(ROUNDS[0].choices);
    this.won = false;
  }

  isPortrait() { return !!(this.root?.closest?.('.sim-dom-root--portrait') || this.root?.classList?.contains('sim-dom-root--portrait')); }

  get R() { return ROUNDS[this.round]; }

  split() {
    if (this.isSplit) return;
    this.isSplit = true;
    this.say('');
    this.draw(true);
  }

  pick(val) {
    const R = this.R;
    if (!this.isSplit || this.right[this.round]) return;
    if (val === R.ans) {
      this.right[this.round] = true;
      const last = this.right.every(Boolean);
      this.say(last ? 'Right. All four decimals matched.' : 'Right.', 'good');
      this.draw(true);
      if (last) { this.won = true; finishGame(this); }
    } else {
      if (!this.wrong.includes(val)) this.wrong.push(val);
      this.say(`${flat(val)} is ${flat(R.why[val])}, not ${flat(R.dec + '...')}`, 'bad', true);
      this.draw(false);
    }
  }

  next() {
    if (!this.right[this.round] || this.round >= ROUNDS.length - 1) return;
    this.round += 1;
    this.isSplit = false;
    this.wrong = [];
    this.order = shuffle(this.R.choices);
    this.say('');
    this.draw(false);
  }

  say(text, tone, html) {
    const el = this.root?.querySelector('.fm-say');
    if (!el) return;
    if (html) el.innerHTML = text; else el.textContent = text;
    if (tone) el.dataset.tone = tone; else delete el.dataset.tone;
  }

  draw(anim) {
    const q = (s) => this.root?.querySelector(s);
    if (!q('.fm-series')) return;
    this.figP = this.isPortrait();
    const R = this.R, done = this.right[this.round];
    q('.fm').dataset.split = this.isSplit ? '1' : '0';
    q('.fm').dataset.done = done ? '1' : '0';
    q('.fm-dots').innerHTML = ROUNDS.map((_, i) => `<span class="fm-dot" data-on="${this.right[i] ? 1 : 0}" data-now="${i === this.round ? 1 : 0}"></span>`).join('');
    q('.fm-dec').innerHTML = flat(R.dec + '...');
    const pop = (i) => (anim && !done ? ` fm-pop" style="--d:${(i * 0.15).toFixed(2)}s` : '');
    if (this.isSplit) {
      const chips = R.terms.map((t, i) => `<span class="fm-chip${pop(i)}">${t}</span>`);
      q('.fm-series').innerHTML = chips.join('<span>+</span>') + `<span>+</span><span class="fm-chip-dots">${flat('...')}</span>`;
      const d = (R.terms.length * 0.15).toFixed(2);
      const ar = anim && !done ? ` class="fm-pop" style="--d:${d}s"` : '';
      q('.fm-ar').innerHTML = `<span${ar}>${mathHtml(`{a:a = ${big(R.a)}}`)}</span><span${ar}>${mathHtml(`{r:r = ${big(R.r)}}`)}</span>`;
    } else {
      q('.fm-series').innerHTML = '';
      q('.fm-ar').innerHTML = '';
    }
    // On a right pick: S = a/(1 - r) = ... (the steps from the round).
    q('.fm-s').innerHTML = done ? mathHtml(`{total:S} = {a}/{1 - r} = ${R.s.slice(0, -1).map((f) => big(f) + ' = ').join('')}{total:${big(R.ans)}}`, { parts: true }) : '';
    q('.fm-choices').innerHTML = this.order.map((f) => {
      const st = done && f === R.ans ? 'yes' : this.wrong.includes(f) ? 'no' : '';
      return `<button type="button" class="tap btn fm-choice" data-val="${f}"${st ? ` data-state="${st}"` : ''}${!this.isSplit || done ? ' disabled' : ''} aria-label="${f.replace('/', ' over ')}">${mathHtml(big(f))}</button>`;
    }).join('');
    q('.fm-next').style.display = done && this.round < ROUNDS.length - 1 ? 'block' : 'none';
    this.relayout?.();
  }

  checkObjective() { return this.won ? { ok: true } : null; }

  resetChallenge() {
    super.resetChallenge?.();
    this.reset();
    this.say('');
    this.draw(false);
  }

  testState() { return { round: this.round, split: this.isSplit, wrong: this.wrong.slice(), right: this.right.slice(), won: this.won }; }
}
