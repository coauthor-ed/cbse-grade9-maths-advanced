/**
 * RollNumberGuessGame - find the roll number (blk-l03-s09, mini-game@1, no beats). GameFrame board.
 * A classmate hides a roll number. The learner taps the number line to put a split marker in a gap
 * (- and + move it one gap), then asks "Is it more than k?"; the classmate answers truthfully and the
 * part the answer rules out is shaded. Three rounds: 1-16 with 4 questions, 1-64 with 6, 1-128 with 7.
 * The number of questions is log2 of the range, so only halving every time is sure to win.
 * The scene never hints: no marker until the learner taps, and it never narrows the range on its own.
 * Ticks mark the gaps between whole numbers (the line runs from 0.5 to N + 0.5), so every split is clean
 * and both answers are always true. After round 3, finishGame. No timers. Colours are tokens only. ASCII only.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS, chip } from 'simulations/base/kit/SimSvg.js';
import { applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { mulberry32 } from 'simulations/base/kit/SimLook.js';
import { numberLine, numberLineSvg, spanSvg, join, NUMBER_LINE_CSS } from 'simulations/base/kit/SimNumberLine.js';

const ROUNDS = [
  { lo: 1, hi: 16, budget: 4 },
  { lo: 1, hi: 64, budget: 6 },
  { lo: 1, hi: 128, budget: 7 },
];
const MINUS = String.fromCharCode(8722);
const yesText = (k) => `Yes: it is more than ${k}`;
const noText = (k) => `No: it is not more than ${k}`;

const CHECK = '<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.6 L6.4 12 L13 4.6" style="fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round"/></svg>';

/** The classmate: a smiling face (a picture only). */
const MATE = '<svg class="rn-mate" width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">'
  + '<circle cx="23" cy="25" r="19" style="fill:color-mix(in oklab, var(--sim-series-2) 70%, var(--sim-label));"/>'
  + '<circle cx="23" cy="22" r="19" style="fill:var(--sim-series-2)"/>'
  + '<path d="M7 17 Q12 3 23 4 Q35 3 39 17 Q31 10 23 11 Q14 10 7 17 Z" style="fill:color-mix(in oklab, var(--sim-label) 80%, var(--sim-series-2))"/>'
  + '<circle cx="16.5" cy="21" r="2.8" style="fill:var(--sim-label)"/><circle cx="29.5" cy="21" r="2.8" style="fill:var(--sim-label)"/>'
  + '<path d="M15.5 28 Q23 35 30.5 28" style="fill:none;stroke:var(--sim-label);stroke-width:2.6;stroke-linecap:round"/></svg>';

const CSS = NUMBER_LINE_CSS + `
.gm.rn { gap: 8px; padding: 10px 18px 12px; }
.rn .rn-top { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.rn .rn-top h2 { margin: 0; flex: 1 1 auto; }
.rn .rn-pips { display: flex; gap: 6px; }
.rn .rn-pip { width: 32px; height: 32px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
              font: 800 17px/1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label-muted); background: var(--sim-bg-surface); border: var(--sim-border); }
.rn .rn-pip[data-s="now"] { color: var(--sim-label); border-color: var(--sim-accent); outline: 3px solid color-mix(in oklab, var(--sim-accent) 45%, transparent); }
.rn .rn-pip[data-s="won"] { color: var(--sim-ink-on-good, var(--sim-bg-deep)); background: var(--sim-good); border-color: var(--sim-good); }
.rn .rn-round { font: 800 19px/1.2 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap; }
.rn .rn-left { display: inline-flex; align-items: center; gap: 8px; font: 700 18px/1.2 var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.rn .rn-left b { font: 800 24px/1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.rn .rn-left[data-out="1"] b { color: var(--sim-bad); }
.rn .rn-dots { display: inline-flex; gap: 4px; }
.rn .rn-dot { width: 12px; height: 12px; border-radius: 50%; background: var(--sim-accent); }
.rn .rn-dot[data-used="1"] { background: transparent; box-shadow: inset 0 0 0 2px color-mix(in oklab, var(--sim-label-muted) 70%, transparent); }

.rn .rn-card { border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border);
               box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-stroke) 60%, var(--sim-bg-deep)); }
.rn .rn-linecard { padding: 2px 10px; }
.rn .rn-stage { position: relative; cursor: pointer; touch-action: manipulation; border-radius: var(--sim-radius-md); }
.rn .rn-stage:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.rn .rn-stage[data-on="0"] { cursor: default; }
.rn .rn-stage .sv-chip { font-size: 18px; }
.rn .rn-stage .sv-chip--big { font-size: 24px; }

.rn .rn-low { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 330px minmax(0, 1fr); gap: 14px; align-items: stretch; }
.rn .rn-pad { display: grid; grid-template-columns: 64px minmax(0, 1fr) 64px; gap: 8px; align-content: center; }
.rn .rn-nudge { min-height: 56px; padding: 0; font: 800 28px/1 var(--sim-font-display, var(--sim-font)); }
.rn .rn-ask { min-height: 56px; border: 0; padding: 4px 10px; font: 800 19px/1.2 var(--sim-font); background: var(--sim-accent); color: var(--sim-bg-deep);
              box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 60%, var(--sim-label)); }
.rn .rn-pad button[disabled] { opacity: 0.45; cursor: default; box-shadow: none; }
.rn .rn-go { grid-column: 1 / -1; min-height: 56px; border: 0; font: 800 19px/1 var(--sim-font); background: var(--sim-accent); color: var(--sim-bg-deep);
             box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 60%, var(--sim-label)); }
.rn .rn-go[hidden], .rn .rn-pad [hidden] { display: none; }

.rn .rn-talk { display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 6px 12px; }
.rn .rn-said { display: flex; align-items: center; gap: 10px; min-height: 48px; }
.rn .rn-mate { flex: none; }
.rn .rn-bubble { position: relative; padding: 6px 12px; border-radius: var(--sim-radius-md); font: 800 19px/1.25 var(--sim-font-display, var(--sim-font));
                 background: color-mix(in oklab, var(--sim-series-2) 18%, var(--sim-bg-surface)); border: 2px solid var(--sim-series-2); color: var(--sim-label); }
.rn .rn-bubble::before { content: ""; position: absolute; left: -9px; top: 50%; margin-top: -7px; border: 7px solid transparent; border-right-color: var(--sim-series-2); border-left: 0; }
.rn .rn-bubble[data-tone="calm"] { font-weight: 700; color: var(--sim-label-muted); background: var(--sim-bg-surface); border-color: var(--sim-stroke); }
.rn .rn-bubble[data-tone="calm"]::before { border-right-color: var(--sim-stroke); }
.rn .rn-say { margin: 0; font: 700 18px/1.3 var(--sim-font); color: var(--sim-label); }
.rn .rn-say[data-tone="good"] { color: color-mix(in oklab, var(--sim-good) 70%, var(--sim-label)); }
.rn .rn-say[data-tone="bad"] { color: color-mix(in oklab, var(--sim-bad) 75%, var(--sim-label)); }
.rn .rn-log { display: flex; flex-wrap: wrap; gap: 6px; }
.rn .rn-log:empty { display: none; }
.rn .rn-q { padding: 2px 9px; border-radius: var(--sim-radius-sm); font: 700 17px/1.3 var(--sim-font); color: var(--sim-label);
            background: var(--sim-bg-deep); border: 1.5px solid var(--sim-stroke); white-space: nowrap; }

.sim-dom-root--portrait .gm.rn { padding: 4px 4px 8px; gap: 8px; }
.sim-dom-root--portrait .rn .rn-top { gap: 6px 10px; }
.sim-dom-root--portrait .rn .rn-top h2 { flex: 1 0 100%; }
.sim-dom-root--portrait .rn .rn-linecard { padding: 2px 4px; }
.sim-dom-root--portrait .rn .rn-low { display: flex; flex-direction: column; gap: 8px; }
.sim-dom-root--portrait .rn .rn-pad { grid-template-columns: 56px minmax(0, 1fr) 56px; }
.sim-dom-root--portrait .rn .rn-ask { font-size: 18px; }
.sim-dom-root--portrait .rn .rn-talk { padding: 6px 8px; }
.sim-dom-root--portrait .rn .rn-bubble { font-size: 18px; }
.sim-dom-root--portrait .rn .rn-say { font-size: 17px; }
`;

export class RollNumberGuessGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Find each hidden roll number before you run out of questions. Win all three rounds.' } };
  static ARIA_LABEL = 'Find the roll number. A classmate hides a roll number on a number line. Tap the line to choose where to split, move the split with minus and plus, and press Ask to ask whether the number is more than that. The classmate answers yes or no, and the part of the line the answer rules out is shaded. Three rounds: 1 to 16 with 4 questions, 1 to 64 with 6, 1 to 128 with 7.';

  async setup() {
    await super.setup();
    mountGame(this, { css: SIM_SVG_CSS + CSS, check: false, html: this._skeleton(), onResize: () => this._fitLine() });
    // One Quill only: mini-game@1 already draws him in its footer, so the frame's corner Quill goes.
    this.quill?.destroy?.(); this.quill = null; this._scaleWrap?.classList.remove('gm-quill');
    const gm = this.root.querySelector('.rn');
    this._onClickFn = (e) => {
      const t = e.target.closest?.('[data-region]');
      if (!t || t.disabled) return;
      if (t.dataset.region === 'line') this._tapLine(e);
      else this._hit(t.dataset.region);
    };
    this._onKeyFn = (e) => {
      if (!e.target.closest?.('.rn-stage')) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { this._hit('less'); e.preventDefault(); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { this._hit('more'); e.preventDefault(); }
      else if (e.key === 'Enter' || e.key === ' ') { if (this._cur == null) this.setCursor(this._lo); else this._hit('ask'); e.preventDefault(); }
    };
    gm?.addEventListener('click', this._onClickFn);
    this.root.addEventListener('keydown', this._onKeyFn);
    this._resetGame();
    this._paint(false);
  }

  destroy() {
    this.root?.removeEventListener('keydown', this._onKeyFn);
    super.destroy();
  }

  resetChallenge() { super.resetChallenge?.(); this._resetGame(); this._paint(false); }

  _skeleton() {
    return '<div class="gm rn">'
      + '<div class="rn-top"><h2>Find the roll number</h2><span class="rn-round"></span>'
      + '<span class="rn-left" aria-live="polite"></span><span class="rn-pips" role="img"></span></div>'
      + '<div class="rn-card rn-linecard"><div class="rn-stage sv-stage" data-region="line" tabindex="0" role="slider" aria-label="Number line: tap to choose where to split"></div></div>'
      + '<div class="rn-low">'
      + '<div class="rn-pad">'
      + `<button type="button" class="tap btn rn-nudge" data-region="less" aria-label="split one less">${MINUS}</button>`
      + '<button type="button" class="tap rn-ask" data-region="ask"></button>'
      + '<button type="button" class="tap btn rn-nudge" data-region="more" aria-label="split one more">+</button>'
      + '<button type="button" class="tap rn-go" data-region="next" hidden>Next round</button>'
      + '<button type="button" class="tap rn-go" data-region="again" hidden>Try this round again</button>'
      + '</div>'
      + `<div class="rn-card rn-talk"><div class="rn-said">${MATE}<span class="rn-bubble" aria-live="polite"></span></div>`
      + '<p class="rn-say" aria-live="polite"></p><div class="rn-log" aria-label="questions asked"></div></div>'
      + '</div></div>';
  }

  /* ---- rounds ----------------------------------------------------------- */

  _resetGame() {
    this._won = ROUNDS.map(() => false);
    this._retry = ROUNDS.map(() => 0);
    this._solved = false;
    this._load(0);
  }

  _load(i) {
    const R = ROUNDS[i];
    this._round = i;
    this._lo = R.lo;
    this._hi = R.hi;
    this._left = R.budget;
    this._secret = R.lo + Math.floor(mulberry32(3100 + 37 * i + 101 * this._retry[i])() * (R.hi - R.lo + 1));
    this._status = 'play';
    this._asked = [];          // [{ k, yes }]
    this._cur = null;          // the split marker: "more than cur?" (no marker until the learner taps)
  }

  /** Put the split marker after k (clamped to the gaps still in play). */
  setCursor(k) {
    if (this._status !== 'play') return;
    this._cur = Math.max(this._lo, Math.min(this._hi - 1, Math.round(k)));
    this._paint(false);
  }

  /** Ask "is it more than k?" (k defaults to the marker). Returns true when a question was asked. */
  ask(k = this._cur) {
    if (this._status !== 'play' || k == null) return false;
    k = Math.round(Number(k));
    if (!(k >= this._lo && k < this._hi)) return false;
    const yes = this._secret > k;
    if (yes) this._lo = k + 1; else this._hi = k;
    this._left -= 1;
    this._asked.push({ k, yes });
    this._cur = null;
    if (this._lo === this._hi) {
      this._status = 'won';
      this._won[this._round] = true;
      if (this._won.every(Boolean)) this._solved = true;
    } else if (this._left <= 0) this._status = 'lost';
    this._paint(true);
    if (this._solved) finishGame(this);
    return true;
  }

  _hit(id) {
    if (id === 'ask') this.ask();
    else if (id === 'less' || id === 'more') {
      if (this._status !== 'play') return;
      if (this._cur == null) { this.setCursor(this._lo); return; }
      this.setCursor(this._cur + (id === 'less' ? -1 : 1));
    } else if (id === 'next') {
      if (this._status !== 'won' || this._round >= ROUNDS.length - 1) return;
      this._load(this._round + 1); this._paint(false);
    } else if (id === 'again') {
      if (this._status !== 'lost') return;
      this._retry[this._round] += 1; this._load(this._round); this._paint(false);
    }
  }

  /** A tap on the line: the nearest gap to the tap (the frame is scaled, so convert by the stage's box). */
  _tapLine(e) {
    if (this._status !== 'play' || !this._nl) return;
    const box = this._q('.rn-stage'), r = box.getBoundingClientRect();
    if (!r.width) return;
    const px = (e.clientX - r.left) * (box.clientWidth / r.width);
    this.setCursor(Math.round(this._nl.v(px) - 0.5));
  }

  checkObjective() { return this._solved ? { ok: true } : null; }

  testState() {
    return { round: this._round + 1, lo: this._lo, hi: this._hi, left: this._left, status: this._status, cur: this._cur,
      mid: Math.floor((this._lo + this._hi) / 2), secret: this._secret, won: this._solved, rounds: this._won.slice(),
      answer: this._asked.length ? (this._asked.at(-1).yes ? yesText(this._asked.at(-1).k) : noText(this._asked.at(-1).k)) : null };
  }

  /* ---- paint ------------------------------------------------------------ */

  _q(sel) { return this.root?.querySelector(sel); }

  _paint(fresh) {
    if (!this._q('.rn')) return;
    const R = ROUNDS[this._round], st = this._status, play = st === 'play';
    this._q('.rn-round').textContent = `Round ${this._round + 1}: 1 to ${R.hi}`;
    const left = this._q('.rn-left');
    left.dataset.out = this._left === 0 && st !== 'won' ? '1' : '0';
    left.innerHTML = `questions left: <b>${this._left}</b><span class="rn-dots" aria-hidden="true">`
      + Array.from({ length: R.budget }, (_, i) => `<span class="rn-dot" data-used="${i < R.budget - this._left ? 1 : 0}"></span>`).join('') + '</span>';
    const pips = this._q('.rn-pips');
    pips.setAttribute('aria-label', `round ${this._round + 1} of 3, ${this._won.filter(Boolean).length} won`);
    pips.innerHTML = ROUNDS.map((_, i) => `<span class="rn-pip" data-s="${this._won[i] ? 'won' : i === this._round ? 'now' : 'todo'}">${this._won[i] ? CHECK : i + 1}</span>`).join('');

    const ask = this._q('.rn-ask');
    ask.hidden = !play;
    ask.disabled = this._cur == null;
    ask.textContent = this._cur == null ? 'Tap the line first' : `Ask: is it more than ${this._cur}?`;
    this.root.querySelectorAll('.rn-nudge').forEach((b) => { b.hidden = !play; });
    this._q('[data-region="less"]').disabled = this._cur != null && this._cur <= this._lo;
    this._q('[data-region="more"]').disabled = this._cur != null && this._cur >= this._hi - 1;
    this._q('[data-region="next"]').hidden = !(st === 'won' && this._round < ROUNDS.length - 1);
    this._q('[data-region="again"]').hidden = st !== 'lost';
    this._q('.rn-stage').dataset.on = play ? '1' : '0';
    this._q('.rn-stage').setAttribute('aria-valuetext', this._cur == null ? 'no split chosen' : `split after ${this._cur}`);

    const last = this._asked.at(-1);
    const bub = this._q('.rn-bubble');
    bub.dataset.tone = last ? 'say' : 'calm';
    bub.textContent = last ? (last.yes ? yesText(last.k) : noText(last.k)) : 'Ask me: is it more than ...?';
    const say = this._q('.rn-say');
    const used = R.budget - this._left;
    if (st === 'won') { say.dataset.tone = 'good'; say.textContent = this._solved ? `It is ${this._lo}: found in ${used} questions. All three rounds won.` : `It is ${this._lo}: found in ${used} question${used === 1 ? '' : 's'}.`; }
    else if (st === 'lost') { say.dataset.tone = 'bad'; say.textContent = `Out of questions: it was ${this._secret}. Try this round again.`; }
    else { say.dataset.tone = 'calm'; say.textContent = last ? `It could be ${this._lo} to ${this._hi}.` : 'Tap the line where you want to split.'; }
    this._q('.rn-log').innerHTML = this._asked.map((a) => `<span class="rn-q">more than ${a.k}? ${a.yes ? 'Yes' : 'No'}</span>`).join('');
    this._paintLine(fresh);
  }

  _fitLine() {
    const w = this._q('.rn-stage')?.clientWidth ?? 0;
    if (w && w !== this._lineW) this._paintLine(false);
  }

  /** The number line: gaps ticked, whole numbers labelled (thinned), ruled-out parts shaded, the marker, the span. */
  _paintLine() {
    const box = this._q('.rn-stage');
    if (!box) return;
    const P = this.root.classList.contains('sim-dom-root--portrait');
    const W = box.clientWidth || (P ? 304 : 1040);
    this._lineW = box.clientWidth || 0;
    const N = ROUNDS[this._round].hi, lo = this._lo, hi = this._hi, st = this._status;
    const y = 58, H = 148;
    const step = N <= 16 ? 1 : N <= 64 ? 2 : 4;
    const pad = P ? 22 : 24;
    const per = (W - 2 * pad) / N;
    const minor = step > 1 && per >= 6 ? step : 0;
    const nl = numberLine({ rect: { x: 0, y: 0, w: W, h: H }, at: y / H, min: 0.5, max: N + 0.5, step, minor, snap: 1, labels: 'none', pad });
    this._nl = nl;
    const parts = [numberLineSvg(nl, { arrows: false })];
    // labels: 1, then every m (spaced at least 34 px: 128 is labelled every 8 at 1280, every 16 on a phone)
    const m = [1, 2, 4, 8, 16, 32].find((s) => s * per >= (P ? 30 : 34)) ?? 32;
    const lpx = P ? 17 : 18;
    // a phone's 128 line: two 3-digit labels 16 apart would touch, so 112 goes (1, 16, 32 ... 96, 128)
    const skip = (v) => P && v > 99 && v < N && (N - v) * per < 40;
    let lab = '';
    for (let v = 1; v <= N; v++) {
      if (!(v === 1 || (v % m === 0 && (v - 1) * per >= 28)) || skip(v)) continue;
      lab += `<text x="${nl.x(v).toFixed(1)}" y="${y + 36}" text-anchor="middle" style="fill:var(--sim-label);font:700 ${lpx}px var(--sim-font)">${v}</text>`;
    }
    // ruled out: a muted band over the line (it also hides the ruled-out ticks)
    const band = (xa, xb) => `<rect x="${xa.toFixed(1)}" y="${y - 15}" width="${Math.max(0, xb - xa).toFixed(1)}" height="30" rx="7" style="fill:color-mix(in oklab, var(--sim-label-muted) 22%, var(--sim-bg-surface))"/>`;
    let svg = '';
    if (lo > 1) svg += band(nl.x0 - 22, nl.x(lo - 0.5));
    if (hi < N) svg += band(nl.x(hi + 0.5), nl.x1 + 22);
    parts.push({ svg: svg + lab, over: '' });
    // the split marker (only once tapped)
    if (st === 'play' && this._cur != null) {
      const cx = nl.x(this._cur + 0.5);
      parts.push({ svg: `<line x1="${cx.toFixed(1)}" y1="${y - 22}" x2="${cx.toFixed(1)}" y2="${y + 16}" style="stroke:var(--sim-accent);stroke-width:4;stroke-linecap:round"/>`
        + `<path d="M${(cx - 9).toFixed(1)} ${y - 30} L${(cx + 9).toFixed(1)} ${y - 30} L${cx.toFixed(1)} ${y - 19} Z" style="fill:var(--sim-accent)"/>`, over: '' });
      const text = `${this._cur} | ${this._cur + 1}`;
      const half = text.length * 5.6 + 14;
      parts.push({ svg: '', over: chip(text, Math.max(half, Math.min(W - half, cx)), y - 44, { tone: 'accent' }) });
    }
    // the range still in play, under the labels
    const spanText = st === 'won' ? `it is ${lo}` : st === 'lost' ? `it was ${this._secret}` : `could be ${lo} to ${hi}`;
    const sp = spanSvg(nl, lo - 0.5, hi + 0.5, { tone: st === 'won' ? 'good' : st === 'lost' ? 'bad' : 3, drop: 52 });
    parts.push({ svg: sp.svg, over: '' });
    const sx = (nl.x(lo - 0.5) + nl.x(hi + 0.5)) / 2, shalf = spanText.length * 5.4 + 14;
    parts.push({ svg: '', over: chip(spanText, Math.max(shalf, Math.min(W - shalf, sx)), y + 72, { tone: st === 'won' ? 'good' : st === 'lost' ? 'bad' : 3 }) });
    // the number, once found (or shown when the questions run out): on its own tick
    if (st !== 'play') {
      const v = st === 'won' ? lo : this._secret;
      parts.push({ svg: '', over: chip(String(v), nl.x(v), y - 40, { tone: st === 'won' ? 'good' : 'bad', size: 'big' }) });
    }
    const out = join(...parts);
    box.style.height = `${H}px`;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${out.svg}</svg><div class="sv-over">${out.over}</div>`;
    applyToneInks(this.root);
  }
}
