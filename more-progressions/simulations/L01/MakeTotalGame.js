// MakeTotalGame - blk-l01-s11, mini-game@1 on GameFrame. Four rounds; each shows a GP (its first terms as chips) and a
// target. The learner sets n (how many terms, 1 to 10, stepper starts at 1) and taps Check: the running total bar
// (ProgKit totalBar, series-3, one segment per term, to scale) builds up to n terms beside the target line, the terms
// added are written out, and a short line says "Hit" or why not ("Too far: 6 terms give 728."). Retries allowed, no clock.
// Rounds (lead-checked): 2 + 6 + 18 + ... target 80 (n = 4); 1 + 2 + 4 + ... 255 (n = 8); 4 + 12 + 36 + ... 484 (n = 5);
// 5 + 10 + 20 + ... 155 (n = 5). Win (checkObjective, real): all four rounds hit; finishGame -> the host's verdict.
// The start state never shows the answer (n = 1 never hits). mini-game@1 shows Quill: GameFrame's own Quill is removed.
// Control names: .mt-minus, .mt-plus, .mt-go, .mt-next. Colours are tokens only. ASCII only.
import { GameBoard, mountGame, finishGame, onTap } from 'simulations/base/kit/GameFrame.js';
import { PROG_KIT_CSS, mathHtml, mathText, totalBar } from '../shared/ProgKit.js';

const ROUNDS = [
  { a: 2, r: 3, target: 80 },
  { a: 1, r: 2, target: 255 },
  { a: 4, r: 3, target: 484 },
  { a: 5, r: 2, target: 155 },
];
const N_MAX = 10;
const termsOf = (R, n) => Array.from({ length: n }, (_, i) => R.a * R.r ** i);
const sumOf = (R, n) => termsOf(R, n).reduce((s, t) => s + t, 0);
const fmt = (v) => v.toLocaleString('en-IN');
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

const F = 'var(--sim-font-display, var(--sim-font))';
const CSS = `
.mt { background: var(--sim-bg-deep); border-radius: var(--sim-radius-md, 12px); }
.mt .gm-head { display: flex; align-items: baseline; gap: 18px; max-width: none; }
.mt h2 { font-size: 28px; }
.mt .sub { font-size: 20px; }
.mt .mt-dots { display: flex; gap: 8px; margin-left: auto; align-self: center; }
.mt .mt-dot { width: 18px; height: 18px; border-radius: 50%; background: var(--sim-track); border: 2px solid var(--sim-stroke); }
.mt .mt-dot[data-on="1"] { background: var(--sim-good); border-color: var(--sim-good); }
.mt .mt-dot[data-now="1"] { border-color: var(--sim-label); }
.mt .mt-body { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 22px; align-items: start; }
.mt .mt-main { display: flex; flex-direction: column; gap: 10px; }
.mt .mt-series { display: flex; align-items: center; gap: 12px; font: 800 30px/1 ${F}; color: var(--sim-label); }
.mt .mt-chip { display: inline-flex; align-items: center; justify-content: center; min-width: 56px; padding: 6px 14px 13px; box-sizing: border-box;
  font: 800 30px/1 ${F}; color: var(--sim-label); border-radius: calc(10px * var(--look-radius, 1));
  border: 2.5px solid color-mix(in oklab, var(--c) 55%, var(--sim-label)); background: color-mix(in oklab, var(--c) 24%, var(--sim-bg-surface));
  box-shadow: inset 0 -7px 0 var(--c); }
.mt .mt-dots3 { color: var(--sim-label-muted); }
.mt .mt-target { margin-left: auto; display: flex; align-items: center; gap: 10px; font: 800 22px/1 var(--sim-font); color: var(--sim-label-muted); }
.mt .mt-target .mt-chip { font-size: 34px; }
.mt .mt-barbox { position: relative; pointer-events: none; }
.mt .mt-barbox svg { display: block; overflow: visible; }
.mt .mt-sum { margin: 0; min-height: 34px; font: 800 26px/1.2 ${F}; color: var(--sim-label); white-space: nowrap; }
.mt .mt-side { display: flex; flex-direction: column; gap: 12px; align-items: stretch; }
.mt .mt-ask { margin: 0; font: 800 21px/1.3 var(--sim-font); }
.mt .mt-step { display: flex; align-items: center; gap: 10px; }
.mt .mt-step .btn { width: 60px; min-height: 56px; font: 800 30px/1 var(--sim-font); padding: 0; }
.mt .mt-n { flex: 1; text-align: center; font: 800 26px/1 ${F}; }
.mt .mt-n b { font-size: 38px; color: var(--sim-label); }
.mt .mt-go { min-height: 56px; border: 0; background: var(--sim-accent); color: var(--sim-bg-deep); font-size: 22px; font-weight: 800;
  box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 65%, var(--sim-label)); }
.mt .mt-next { min-height: 56px; border: 0; background: var(--sim-good); color: var(--sim-bg-deep); font-size: 22px; font-weight: 800; display: none; }
.mt[data-hit="1"] .mt-go { display: none; }
.mt .btn[disabled] { opacity: 0.45; cursor: default; }
.mt .mt-say { margin: 0; min-height: 30px; font: 800 21px/1.3 var(--sim-font); }
.mt .mt-say[data-tone="good"] { color: var(--sim-good); }
.mt .mt-say[data-tone="bad"] { color: var(--sim-bad); }
.sim-dom-root--portrait .mt .gm-head { flex-wrap: wrap; gap: 4px 12px; }
.sim-dom-root--portrait .mt h2 { font-size: 22px; }
.sim-dom-root--portrait .mt .sub { font-size: 17px; }
.sim-dom-root--portrait .mt .mt-body { display: flex; flex-direction: column; gap: 10px; align-items: stretch; }
.sim-dom-root--portrait .mt .mt-series { flex-wrap: wrap; gap: 6px; font-size: 22px; }
.sim-dom-root--portrait .mt .mt-chip { font-size: 22px; min-width: 40px; padding: 4px 8px 11px; }
.sim-dom-root--portrait .mt .mt-target { margin-left: 0; width: 100%; font-size: 18px; }
.sim-dom-root--portrait .mt .mt-target .mt-chip { font-size: 26px; }
.sim-dom-root--portrait .mt .mt-sum { font-size: 18px; min-height: 22px; white-space: normal; }
.sim-dom-root--portrait .mt .mt-ask { font-size: 17px; }
.sim-dom-root--portrait .mt .mt-say { font-size: 17px; min-height: 22px; }
.sim-dom-root--portrait .mt .mt-go, .sim-dom-root--portrait .mt .mt-next { font-size: 19px; min-height: 52px; }
.sim-dom-root--portrait .mt.gm { gap: 8px; padding-top: 12px; padding-bottom: 10px; }
.sim-dom-root--portrait .mt .gm-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 10px; align-items: center; }
.sim-dom-root--portrait .mt .gm-head .sub { grid-column: 1 / -1; }
.sim-dom-root--portrait .mt .mt-dots { grid-row: 1; grid-column: 2; margin-left: 0; gap: 6px; }
.sim-dom-root--portrait .mt .mt-dot { width: 16px; height: 16px; }
.sim-dom-root--portrait .mt .mt-body, .sim-dom-root--portrait .mt .mt-main { gap: 6px; }
.sim-dom-root--portrait .mt .mt-ask { display: none; }
.sim-dom-root--portrait .mt .mt-side { display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-areas: "step go" "say say"; gap: 6px 10px; align-items: center; }
.sim-dom-root--portrait .mt .mt-step { grid-area: step; gap: 6px; }
.sim-dom-root--portrait .mt .mt-step .btn { width: 48px; min-height: 52px; }
.sim-dom-root--portrait .mt .mt-n { flex: 0 0 62px; font-size: 22px; }
.sim-dom-root--portrait .mt .mt-n b { font-size: 32px; }
.sim-dom-root--portrait .mt .mt-go, .sim-dom-root--portrait .mt .mt-next { grid-area: go; padding: 0 6px; }
.sim-dom-root--portrait .mt .mt-next { font-size: 17px; }
.sim-dom-root--portrait .mt .mt-say { grid-area: say; }
`;

export class MakeTotalGame extends GameBoard {
  static CONTINUOUS = false;
  static OBJECTIVE = { prompt: { en: 'Choose how many terms to add so that the sum of the GP hits the target exactly.' } };
  static ARIA_LABEL = 'Make the total. Four rounds. Each round shows a geometric progression and a target. Choose n, the number of terms, and check: a running total bar adds the first n terms beside the target line. Hit the target exactly in all four rounds.';

  async setup() {
    this.reset();
    this.figP = null;
    await super.setup();
    mountGame(this, {
      css: PROG_KIT_CSS + CSS, check: false,
      onResize: () => { if (this.isPortrait() !== this.figP) this.draw(false); },
      html: `<div class="gm mt"><div class="gm-head"><h2>Make the total</h2><p class="sub">How many terms add up to the target?</p><div class="mt-dots" aria-hidden="true"></div></div>
        <div class="mt-body"><div class="mt-main"><div class="mt-series"></div><div class="mt-barbox"></div><p class="mt-sum" aria-live="polite"></p></div>
          <div class="mt-side"><p class="mt-ask">Number of terms</p>
            <div class="mt-step"><button type="button" class="tap btn mt-minus" aria-label="one term fewer">\u2212</button><span class="mt-n"></span><button type="button" class="tap btn mt-plus" aria-label="one term more">+</button></div>
            <button type="button" class="tap btn mt-go">Check</button>
            <p class="mt-say" aria-live="polite"></p>
            <button type="button" class="tap btn mt-next">Next round</button></div></div></div>`,
    });
    // One Quill only: mini-game@1 draws him in its verdict strip, so the frame's corner Quill goes (never on the board).
    this.quill?.destroy?.(); this.quill = null; this._scaleWrap?.classList.remove('gm-quill');
    // A host with no HTML parser (headless sanity) has no board: wire only what exists.
    const on = (s, fn) => { const el = this.root?.querySelector?.(s); if (el) onTap(el, fn); };
    on('.mt-minus', () => this.setN(this.n - 1));
    on('.mt-plus', () => this.setN(this.n + 1));
    on('.mt-go', () => this.check());
    on('.mt-next', () => this.next());
    this.draw(false);
  }

  reset() {
    this.round = 0;
    this.n = 1;
    this.checked = null;     // n of the last check, while unchanged
    this.hits = [false, false, false, false];
    this.won = false;
  }

  isPortrait() { return !!(this.root?.closest?.('.sim-dom-root--portrait') || this.root?.classList?.contains('sim-dom-root--portrait')); }

  get R() { return ROUNDS[this.round]; }

  setN(n) {
    if (this.hits[this.round]) return;
    this.n = Math.max(1, Math.min(N_MAX, n));
    this.checked = null;
    this.say('');
    this.draw(false);
  }

  check() {
    if (this.hits[this.round]) return;
    const R = this.R, S = sumOf(R, this.n);
    this.checked = this.n;
    const terms = this.n === 1 ? '1 term gives' : `${this.n} terms give`;
    if (S === R.target) {
      this.hits[this.round] = true;
      const last = this.hits.every(Boolean);
      this.say(last ? `Hit: ${terms} exactly ${fmt(S)}. All four targets hit.` : `Hit: ${terms} exactly ${fmt(S)}.`, 'good');
      this.draw(true);
      if (last) { this.won = true; finishGame(this); }
    } else {
      this.say(S > R.target ? `Too far: ${terms} ${fmt(S)}.` : `Too short: ${terms} ${fmt(S)}.`, 'bad');
      this.draw(true);
    }
  }

  next() {
    if (!this.hits[this.round] || this.round >= ROUNDS.length - 1) return;
    this.round += 1;
    this.n = 1;
    this.checked = null;
    this.say('');
    this.draw(false);
  }

  say(text, tone) {
    const el = this.root?.querySelector('.mt-say');
    if (!el) return;
    el.textContent = text;
    if (tone) el.dataset.tone = tone; else delete el.dataset.tone;
  }

  /** The running total bar (to scale) with the target line; empty until Check. */
  bar(P, grow) {
    const R = this.R, BW = P ? 290 : 700, BH = P ? 82 : 136;
    const tx = 8, tw = P ? 214 : 540, ty = P ? 36 : 58, th = P ? 32 : 48;
    const n = this.checked, S = n ? sumOf(R, n) : 0;
    const max = Math.max(R.target / 0.8, S);
    const b = totalBar(S, {
      x: tx, y: ty, w: tw, h: th, max, ticks: [], segments: n ? termsOf(R, n) : [],
      label: n ? fmt(S) : '', labelSize: P ? 26 : 34, grow: grow && !reduced(),
    });
    const xT = b.xOf(R.target);
    let svg = b.svg + `<path d="M${n1(xT)} ${ty - 14}V${ty + th + 14}" style="fill:none;stroke:var(--sim-label);stroke-width:3.5;stroke-linecap:round"/>`;
    const near = xT > tx + tw - 40, edge = xT < tx + (P ? 50 : 70);
    let over = b.over + mathText(edge ? tx : xT, ty - (P ? 26 : 36), `target ${fmt(R.target)}`, { size: P ? 20 : 28, anchor: edge ? 'start' : near ? 'end' : 'middle', color: 'var(--sim-label)' }).over;
    svg = `<svg width="${BW}" height="${BH}" viewBox="0 0 ${BW} ${BH}" role="img" aria-label="running total bar">${svg}</svg>`;
    return `<div style="position:relative;width:${BW}px;height:${BH}px">${svg}${over}</div>`;
  }

  draw(grow) {
    const q = (s) => this.root?.querySelector(s);
    if (!q('.mt-series')) return;
    this.figP = this.isPortrait();
    const P = this.figP, R = this.R, hit = this.hits[this.round];
    q('.mt').dataset.hit = hit ? '1' : '0';
    q('.mt-dots').innerHTML = ROUNDS.map((_, i) => `<span class="mt-dot" data-on="${this.hits[i] ? 1 : 0}" data-now="${i === this.round ? 1 : 0}"></span>`).join('');
    const chip = (v, c) => `<span class="mt-chip" style="--c:var(--sim-series-${c})">${fmt(v)}</span>`;
    q('.mt-series').innerHTML = termsOf(R, 3).map((t) => chip(t, 1)).join('<span>+</span>') + '<span>+</span><span class="mt-dots3">\u2026</span>';
    q('.mt-barbox').innerHTML = this.bar(P, grow);
    // The terms added, written out (long lists: first two, dots, last).
    let sum = '';
    if (this.checked) {
      const t = termsOf(R, this.checked).map(fmt);
      const shown = t.length <= 5 ? t : [t[0], t[1], '...', t[t.length - 1]];
      sum = mathHtml(`${shown.join(' + ')} = {total:${fmt(sumOf(R, this.checked))}}`);
    }
    q('.mt-sum').innerHTML = sum;
    q('.mt-n').innerHTML = `<i>n</i> = <b>${this.n}</b>`;
    q('.mt-minus').disabled = hit || this.n <= 1;
    q('.mt-plus').disabled = hit || this.n >= N_MAX;
    q('.mt-next').style.display = hit && this.round < ROUNDS.length - 1 ? 'block' : 'none';
    this.relayout?.();
  }

  checkObjective() { return this.won ? { ok: true } : null; }

  resetChallenge() {
    super.resetChallenge?.();
    this.reset();
    this.say('');
    this.draw(false);
  }

  testState() { return { round: this.round, n: this.n, checked: this.checked, hits: this.hits.slice(), won: this.won }; }
}
