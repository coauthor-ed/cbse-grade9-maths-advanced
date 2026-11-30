/**
 * ChainJoinGame - "reach the target step" (blk-l04-s06b, mini-game@1, no beats). GameFrame board.
 * (File name kept: the block names it.)
 *
 * A round shows a target (2048, 4096 / 64, 1, 512, 8192 / 32) with its step hidden. Each card multiplies by a
 * power of 2 and adds that many steps (x4 adds 2 ... x128 adds 7); a card is used at most once per round.
 * Tap a card to multiply by it, tap it again to take it off. Under the cards' hops the times-2 ruler shows
 * where the steps land, and the landing label is the PRODUCT (9 steps land on 512), never a sum.
 * The round is won when your steps equal the target's step. Target 1 sits at step 0: it is won after a move
 * that brings the steps back to 0 (a card on, then off; or Reset after a card), never at the deal.
 * After round 5, finishGame. No timers. Colours are tokens only. ASCII only.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS } from 'simulations/base/kit/SimSvg.js';
import { applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { powersRuler, hopSvg, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { logRuler } from '../shared/LogCast.js';

const TIMES = String.fromCharCode(215);
const DIVIDE = String.fromCharCode(247);

// The cards: multiply by m, add n steps.
const CARDS = [
  { m: 4, n: 2, tone: 1 },
  { m: 8, n: 3, tone: 2 },
  { m: 16, n: 4, tone: 3 },
  { m: 32, n: 5, tone: 4 },
  { m: 64, n: 6, tone: 5 },
  { m: 128, n: 7, tone: 6 },
];
// step is hidden until the round is won; value is what the target works out to (2^step).
const ROUNDS = [
  { target: '2048', step: 11, value: 2048 },
  { target: `4096 ${DIVIDE} 64`, step: 6, value: 64 },
  { target: '1', step: 0, value: 1 },
  { target: '512', step: 9, value: 512 },
  { target: `8192 ${DIVIDE} 32`, step: 8, value: 256 },
];
const K_MAX = 13;

const stepsWord = (n) => (n === 1 ? 'step' : 'steps');

/** A card's steps as dots on a mini ruler: a line from step 0 with a tick and a dot at every step. */
function miniRuler(n, tone) {
  const gap = 13, w = gap * n + 12, col = `var(--sim-series-${tone})`;
  let s = `<line x1="6" y1="12" x2="${6 + gap * n}" y2="12" style="stroke:var(--sim-label-muted);stroke-width:2;stroke-linecap:round"/>`;
  s += '<line x1="6" y1="6" x2="6" y2="18" style="stroke:var(--sim-label-muted);stroke-width:2;stroke-linecap:round"/>';
  for (let k = 1; k <= n; k++) s += `<circle cx="${6 + gap * k}" cy="12" r="5" style="fill:${col};stroke:var(--sim-bg-surface);stroke-width:1.5"/>`;
  return `<svg class="sj-mini" width="${w}" height="24" viewBox="0 0 ${w} 24" aria-hidden="true">${s}</svg>`;
}

const CHECK = '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.6 L6.4 12 L13 4.6" style="fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round"/></svg>';

const CSS = `
.gm.sj { gap: 8px; padding: 10px 18px 12px; }
.sj .sj-top { display: flex; align-items: center; gap: 14px; }
.sj .sj-top h2 { margin: 0; flex: 1 1 auto; }
.sj .sj-pips { display: flex; gap: 6px; align-items: center; }
.sj .sj-pip { width: 32px; height: 32px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
              font: 800 17px/1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label-muted);
              background: var(--sim-bg-surface); border: var(--sim-border); }
.sj .sj-pip[data-s="now"] { color: var(--sim-label); border-color: var(--sim-accent); outline: 3px solid color-mix(in oklab, var(--sim-accent) 45%, transparent); }
.sj .sj-pip[data-s="won"] { color: var(--sim-ink-on-good, var(--sim-bg-deep)); background: var(--sim-good); border-color: var(--sim-good); }

.sj .sj-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 250px minmax(0, 1fr); gap: 14px; }
.sj .sj-card { border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border);
               box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-stroke) 60%, var(--sim-bg-deep)); }
.sj .sj-kick { display: block; font: 800 17px/1.2 var(--sim-font); letter-spacing: 0.06em; text-transform: uppercase; color: var(--sim-label-muted); }
.sj .sj-target { display: flex; flex-direction: column; gap: 4px; padding: 8px 16px 10px; border-color: var(--sim-accent); }
.sj .sj-tval { font: 800 38px/1.1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap; }
.sj .sj-tstep { display: flex; align-items: baseline; gap: 8px; font: 700 19px/1.3 var(--sim-font); color: var(--sim-label-muted); }
.sj .sj-tstep b { font: 800 26px/1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.sj .sj-tstep[data-won="1"] b { color: var(--sim-good); }
.sj .sj-pow { font: 700 19px/1.3 var(--sim-font); color: var(--sim-good); min-height: 1.3em; }
.sj .sj-pow sup { font-size: max(17px, 0.72em); line-height: 0; vertical-align: 0.5em; }
.sj .sj-next { margin-top: auto; min-height: 48px; border: 0; font: 800 18px/1 var(--sim-font); background: var(--sim-accent); color: var(--sim-bg-deep);
               box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 60%, var(--sim-label)); }
.sj .sj-next[hidden] { display: none; }

.sj .sj-work { display: flex; flex-direction: column; min-width: 0; padding: 6px 14px 4px; }
.sj .sj-read { display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap; }
.sj .sj-yours { font: 700 19px/1.2 var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.sj .sj-yours b { font: 800 30px/1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.sj .sj-say { flex: 1 1 200px; margin: 0; font: 700 18px/1.3 var(--sim-font); color: var(--sim-label); }
.sj .sj-say[data-tone="good"] { color: color-mix(in oklab, var(--sim-good) 70%, var(--sim-label)); }
.sj .sj-say[data-tone="calm"] { color: var(--sim-label-muted); }
.sj .sj-reset { min-height: 40px; padding: 2px 12px; font-size: 17px; }
.sj .sj-reset[disabled] { opacity: 0.45; cursor: default; }
.sj .sj-ruler { flex: none; position: relative; }
.sj .sj-ruler .sv-chip--sm { font-size: 18px; }

.sj .sj-tray { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; }
.sj .sj-cardbtn { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; padding: 4px 6px;
                  min-height: 84px; border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); position: relative; }
.sj .sj-cardbtn .sj-m { font: 800 26px/1.2 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.sj .sj-cardbtn .sj-n { font: 700 17px/1.2 var(--sim-font); color: var(--sim-label-muted); }
.sj .sj-cardbtn .sj-mini { display: block; margin-top: 2px; max-width: 100%; height: auto; }
.sj .sj-cardbtn[aria-pressed="true"] { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
                                       outline: 3px solid var(--sim-accent); outline-offset: 0; }
.sj .sj-cardbtn .sj-on { display: none; position: absolute; top: 4px; right: 6px; width: 22px; height: 22px; border-radius: 50%;
                         align-items: center; justify-content: center; background: var(--sim-accent); color: var(--sim-ink-on-accent, var(--sim-bg-deep)); }
.sj .sj-cardbtn[aria-pressed="true"] .sj-on { display: inline-flex; }
.sj .sj-cardbtn[disabled] { cursor: default; }

.sim-dom-root--portrait .gm.sj { padding: 4px 4px 8px; gap: 8px; }
.sim-dom-root--portrait .sj .sj-top { flex-direction: column; align-items: stretch; gap: 6px; }
.sim-dom-root--portrait .sj .sj-pips { justify-content: center; }
.sim-dom-root--portrait .sj .sj-main { display: flex; flex-direction: column; gap: 8px; }
.sim-dom-root--portrait .sj .sj-target { flex-direction: row; flex-wrap: wrap; align-items: center; column-gap: 12px; row-gap: 2px; padding: 6px 12px 8px; }
.sim-dom-root--portrait .sj .sj-target .sj-kick { flex: 1 0 100%; }
.sim-dom-root--portrait .sj .sj-tval { font-size: 32px; }
.sim-dom-root--portrait .sj .sj-pow:empty { display: none; }
.sim-dom-root--portrait .sj .sj-next { order: 9; flex: 1 0 100%; margin-top: 4px; }
.sim-dom-root--portrait .sj .sj-work { padding: 6px 8px 2px; }
.sim-dom-root--portrait .sj .sj-yours b { font-size: 26px; }
.sim-dom-root--portrait .sj .sj-say { flex-basis: 100%; font-size: 17px; }
.sim-dom-root--portrait .sj .sj-tray { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.sim-dom-root--portrait .sj .sj-cardbtn { min-height: 80px; }
`;

export class ChainJoinGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Multiply by cards until your total steps equal the target\'s step.' } };
  static ARIA_LABEL = 'Reach the target step: a target such as 2048 is shown with its step hidden. Tap a card to multiply by it and add its steps; tap a placed card to take it off. The round is won when your steps equal the target\'s step; five rounds.';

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
    this.root.querySelector('.sj')?.addEventListener('click', this._onClickFn);
    this._resetGame();
    this._paint(false);
  }

  resetChallenge() { super.resetChallenge?.(); this._resetGame(); this._paint(false); }

  _resetGame() {
    this._round = 0;
    this._placed = [];        // card indexes, in the order they went on
    this._moved = false;      // a move this round (target 1 is never won at the deal)
    this._won = ROUNDS.map(() => false);
    this._solved = false;     // all five won: latched for checkObjective
    this._last = null;
  }

  _skeleton() {
    const cards = CARDS.map((c, i) => `<button type="button" class="tap sj-cardbtn" data-region="card-${c.m}" data-i="${i}" aria-pressed="false">`
      + `<span class="sj-on">${CHECK}</span><span class="sj-m">${TIMES}${c.m}</span><span class="sj-n">${c.n} steps</span>${miniRuler(c.n, c.tone)}</button>`).join('');
    return '<div class="gm sj">'
      + `<div class="sj-top"><h2>Reach the target step</h2><div class="sj-pips" role="img" aria-label="rounds"></div></div>`
      + '<div class="sj-main">'
      + '<div class="sj-card sj-target"><span class="sj-kick">Target</span><span class="sj-tval"></span>'
      + '<span class="sj-tstep"></span><span class="sj-pow"></span>'
      + '<button type="button" class="tap sj-next" data-region="next" hidden>Next round</button></div>'
      + '<div class="sj-card sj-work"><div class="sj-read"><span class="sj-yours"></span>'
      + '<p class="sj-say" aria-live="polite"></p>'
      + '<button type="button" class="tap btn sj-reset" data-region="reset">Take all off</button></div>'
      + '<div class="sj-ruler sv-stage"></div></div>'
      + '</div>'
      + `<div class="sj-tray" role="group" aria-label="Cards">${cards}</div>`
      + '</div>';
  }

  /* ---- moves ------------------------------------------------------------ */

  get round() { return ROUNDS[this._round]; }

  steps() { return this._placed.reduce((s, i) => s + CARDS[i].n, 0); }

  _hit(id) {
    if (id === 'next') { this._next(); return; }
    if (this._won[this._round]) return;
    if (id === 'reset') {
      if (!this._placed.length) return;
      this._placed = [];
    } else if (id.startsWith('card-')) {
      const i = CARDS.findIndex((c) => `card-${c.m}` === id);
      if (i < 0) return;
      const at = this._placed.indexOf(i);
      if (at >= 0) this._placed.splice(at, 1); else this._placed.push(i);
      this._last = { i, on: at < 0 };
    } else return;
    this._moved = true;
    // The win test runs after every move, a take-off included: steps back to 0 wins the target-1 round.
    if (this.steps() === this.round.step) {
      this._won[this._round] = true;
      if (this._won.every(Boolean)) this._solved = true;
    }
    this._paint(true);
    if (this._solved) finishGame(this);
  }

  _next() {
    if (!this._won[this._round] || this._round >= ROUNDS.length - 1) return;
    this._round += 1;
    this._placed = [];
    this._moved = false;
    this._last = null;
    this._paint(false);
  }

  /** Tap a card by its multiplier (4..128), as the board would: for tests. */
  tapCard(m) { this._hit(`card-${m}`); return this.testState(); }

  checkObjective() { return this._solved ? { ok: true } : null; }

  testState() {
    return { round: this._round + 1, steps: this.steps(), placed: this._placed.map((i) => CARDS[i].m),
      won: this._solved, roundWon: this._won[this._round], cleared: this._won.filter(Boolean).length, solved: this._solved };
  }

  /* ---- paint ------------------------------------------------------------ */

  _q(sel) { return this.root?.querySelector(sel); }

  _paint(fresh) {
    if (!this._q('.sj')) return;
    const r = this.round, won = this._won[this._round], n = this.steps();
    this._q('.sj-pips').innerHTML = ROUNDS.map((_, i) => {
      const s = this._won[i] ? 'won' : i === this._round ? 'now' : 'todo';
      return `<span class="sj-pip" data-s="${s}" aria-label="round ${i + 1}${this._won[i] ? ', won' : ''}">${this._won[i] ? CHECK : i + 1}</span>`;
    }).join('');
    this._q('.sj-pips').setAttribute('aria-label', `round ${this._round + 1} of ${ROUNDS.length}, ${this._won.filter(Boolean).length} won`);
    this._q('.sj-tval').textContent = r.target;
    const ts = this._q('.sj-tstep');
    ts.dataset.won = won ? '1' : '0';
    ts.innerHTML = `its step: <b>${won ? r.step : '?'}</b>`;
    this._q('.sj-pow').innerHTML = won ? `2<sup>${r.step}</sup> = ${r.value}` : '';
    const next = this._q('.sj-next');
    const more = won && this._round < ROUNDS.length - 1;
    next.hidden = !more;
    this._q('.sj-yours').innerHTML = `your steps: <b>${n}</b>`;
    this._q('.sj-reset').disabled = won || !this._placed.length;
    this.root.querySelectorAll('.sj-cardbtn').forEach((el) => {
      const i = Number(el.dataset.i), c = CARDS[i], on = this._placed.includes(i);
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
      el.disabled = won;
      el.setAttribute('aria-label', `${on ? 'take off' : 'multiply by'} ${c.m}, ${c.n} steps`);
    });
    this._paintSay();
    this._paintRuler();
  }

  _paintSay() {
    const el = this._q('.sj-say'), r = this.round, n = this.steps(), won = this._won[this._round];
    let tone = 'calm', say;
    if (this._solved) { tone = 'good'; say = n ? `${n} ${stepsWord(n)} land on ${r.value}, the target. All five rounds won.` : '0 steps: you are back at 1, the target. All five rounds won.'; }
    else if (won) { tone = 'good'; say = n ? `${n} ${stepsWord(n)} land on ${r.value}, the target. Round won.` : '0 steps: you are back at 1, the target. Round won.'; }
    else if (!this._moved) say = r.step === 0 ? 'Target 1: put a card on, then take it off again.' : this._round === 0 ? 'Tap a card to multiply by it.' : 'Work out the target\'s step first.';
    else say = n ? `${n} ${stepsWord(n)} land on ${2 ** n}.` : '0 steps: you are at 1.';
    el.dataset.tone = tone;
    el.textContent = say;
  }

  _fitRuler() {
    const w = this._q('.sj-ruler')?.clientWidth ?? 0;
    if (w && w !== this._rulerW) this._paintRuler(false);
  }

  /** The times-2 ruler: hops for the cards on (in the order placed), the landing label = the product. */
  _paintRuler() {
    const box = this._q('.sj-ruler');
    if (!box) return;
    const P = this.root.classList.contains('sim-dom-root--portrait');
    const W = box.clientWidth || (P ? 300 : 790);
    this._rulerW = box.clientWidth || 0;
    const n = this.steps(), won = this._won[this._round];
    const y = P ? 40 : 66, H = y + 74;
    const kMax = Math.max(K_MAX, n);
    const pr = powersRuler({ rect: { x: 0, y: 0, w: W, h: H }, at: y / H, base: 2, kMin: 0, kMax, zone: false, labelSize: 18, pad: P ? 30 : 46, steps: 'below' });
    // Only 1 (step 0) and the landing are labelled: the ruler never shows where the target sits.
    const landing = n <= 16 ? String(2 ** n) : ['pow', 2, n];
    const show = { ...pr, ticks: pr.ticks.map((t) => ({ ...t, label: t.v === 0 ? '1' : t.v === n ? landing : null, step: t.step })) };
    const parts = [logRuler(show, { lit: [n], stepWord: null, tone: won ? 'good' : undefined })];
    let a = 0;
    this._placed.forEach((i) => {
      const c = CARDS[i], b = a + c.n;
      // Every hop dotted (one dot per step), the newest one too: a drawn hop would read as a different kind of line.
      parts.push(hopSvg(pr, a, b, { tone: c.tone, lift: P ? 26 : 30, text: P ? undefined : `${TIMES}${c.m}` }));
      a = b;
    });
    const out = join(...parts);
    box.style.height = `${H}px`;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${out.svg}</svg><div class="sv-over">${out.over}</div>`;
    applyToneInks(this.root);
  }
}
