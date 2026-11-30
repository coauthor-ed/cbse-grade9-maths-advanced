/**
 * JoinCountGameScene - blk-l05-s06, mini-game@1 on GameFrame (no beats, no mascot on the board).
 * Friends in a row, some of whom must stand together. Three rounds, fixed order. Each round:
 *   step 1  tap the friends the rule names; once all are tapped they join into one block (cast block join).
 *           A wrong tap pulses that friend and says who the rule names.
 *   step 2  two steppers, units (1-8) and in the block (1-6); the live line units! x block! = value.
 *   check   right: the count lands as the hero after "=" and the units are numbered 1, 2, 3.
 *           wrong: one true, kind line (units = friends; block = 1; anything else).
 * The objective is true after the third win. Every count is computed (C.fact). Motion is the cast's.
 * Colours are tokens only. ASCII only.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS } from 'simulations/base/kit/SimSvg.js';
import { SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import * as C from '../shared/CountCast.js';

const U_MIN = 1, U_MAX = 8, B_MIN = 1, B_MAX = 6;
const TIMES = String.fromCharCode(0xd7), MINUS = String.fromCharCode(0x2212);
const fmt = (v) => C.fmtIN(v);
const letters = (n) => Array.from({ length: n }, (_, i) => String.fromCharCode(65 + i));
const names = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);

/** Each round: n friends, the ones who stand together. Units and block size are computed from these. */
const ROUNDS = [
  { n: 4, together: ['A', 'B'] },
  { n: 5, together: ['A', 'B', 'C'] },
  { n: 6, together: ['C', 'D', 'E', 'F'] },
].map((R) => ({ ...R, units: R.n - R.together.length + 1, block: R.together.length, rule: `${R.n} friends. ${names(R.together)} stand together.` }));

/** The row as block() units: the together friends as one array, in place. */
const unitsOf = (R) => {
  const all = letters(R.n), at = all.indexOf(R.together[0]);
  return [...all.slice(0, at), R.together.slice(), ...all.slice(at + R.together.length)];
};
const verdictOf = (R, u, b) => (u === R.units && b === R.block ? 'won' : u === R.n ? 'friends' : b === 1 ? 'one' : 'other');
const WRONG = {
  friends: 'The block moves as one unit, so count it once.',
  one: 'The friends in the block can still swap places.',
  other: 'Count the block as one unit, then the people inside it.',
};

/** Stage geometry. side 600 x 292, phone 312 x 158. rMax caps the token size; the row fits W. */
const SIDE = { W: 600, H: 292, rMax: 40, rowY: 16, base: 262, line: 48, hero: 84 };
const PHONE = { W: 312, H: 158, rMax: 24, rowY: 2, base: 144, line: 28, hero: 46 };
/** One r for the loose row and the joined block, so the join flies from where the friends stood. */
const rOf = (G, n) => Math.min(G.rMax, (G.W - 6) / (2.9 * n - 0.9));
const textW = (s, size) => s.length * size * 0.56;

const CSS = `
.gm.jc { padding: 8px 14px 8px 10px; gap: 0; }
.jc [hidden] { display: none !important; }
.jc .jc-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 600px minmax(0, 1fr); gap: 24px; align-items: center; }
.jc .jc-stage { position: relative; width: 600px; cursor: pointer; }
.jc .jc-stage svg { display: block; overflow: visible; pointer-events: none; }
.jc .jc-side { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.jc h2 { font-size: 29px; margin: 2px 0; }
.jc .jc-r { display: none; }
.jc .sub { font-size: 20px; font-weight: 700; line-height: 1.3; }
.jc .jc-say { margin: 0; font-size: 19px; font-weight: 700; line-height: 1.3; padding: 8px 12px; min-height: calc(2.6em + 16px);
              border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); border-left: 8px solid var(--sim-stroke); }
.jc .jc-say[data-tone="ask"] { border-left-color: var(--sim-accent); }
.jc .jc-say[data-tone="good"] { border-left-color: var(--sim-good); }
.jc .jc-say[data-tone="bad"] { border-left-color: var(--sim-bad); }
.jc .jc-act { display: flex; align-items: flex-end; gap: 12px; }
.jc .jc-st { flex: none; display: flex; flex-direction: column; align-items: center; gap: 3px; }
.jc .jc-cap { font: 700 16px/1.1 var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.jc .jc-row { display: flex; align-items: center; gap: 4px; }
.jc .jc-v { width: 30px; text-align: center; font: 800 24px/1 var(--sim-font-numeral, var(--sim-font)); color: var(--sim-label); }
.gm.jc .jc-step { flex: none; width: 52px; min-height: 52px; padding: 0 0 4px; font: 800 30px/1 var(--sim-font-numeral, var(--sim-font));
                  background: var(--sim-bg-surface); color: var(--sim-label); border: 2px solid var(--sim-accent); box-shadow: 0 3px 0 var(--sim-accent); }
.gm.jc .jc-step:disabled { opacity: 0.38; }
.gm.jc .jc-go { flex: none; min-width: 104px; min-height: 52px; margin-left: auto; border: 0; font-size: 20px; font-weight: 800; background: var(--sim-accent);
                color: var(--sim-ink-on-accent, var(--sim-bg-deep)); box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label)); }
.gm.jc .jc-go:disabled { opacity: 0.38; }

/* Phone: round line, stage, the button row, then the one line. */
.sim-dom-root--portrait .gm.jc { padding: 0 4px 6px; }
.sim-dom-root--portrait .jc .jc-main { display: flex; flex-direction: column; align-items: stretch; gap: 4px; }
.sim-dom-root--portrait .jc .jc-side { display: contents; }
.sim-dom-root--portrait .jc .gm-head { order: 0; }
.sim-dom-root--portrait .jc .jc-stage { order: 1; width: 312px; align-self: center; }
.sim-dom-root--portrait .jc .jc-act { order: 2; gap: 6px; justify-content: center; }
.sim-dom-root--portrait .jc .jc-say { order: 3; font-size: 16px; line-height: 1.22; padding: 3px 8px; border-left-width: 6px; min-height: calc(2.44em + 8px); }
.sim-dom-root--portrait .jc h2 { font-size: 20px; margin: 0; display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.sim-dom-root--portrait .jc .jc-r { display: inline; flex: none; font: 800 18px/1 var(--sim-font-numeral, var(--sim-font)); color: var(--sim-annot); }
.sim-dom-root--portrait .jc .sub { font-size: 16px; line-height: 1.2; }
.sim-dom-root--portrait .jc .jc-cap { font-size: 14px; }
.sim-dom-root--portrait .jc .jc-row { gap: 1px; }
.sim-dom-root--portrait .jc .jc-v { width: 20px; font-size: 20px; }
.sim-dom-root--portrait .gm.jc .jc-step { width: 44px; min-height: 44px; font-size: 26px; }
.sim-dom-root--portrait .gm.jc .jc-go { min-width: 68px; max-width: 76px; min-height: 44px; margin-left: 2px; padding: 0 6px; font-size: 17px; line-height: 1.05; white-space: normal; }
`;

export class JoinCountGameScene extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Three rounds. Join the friends who must stand together, then set how many units there are and how many people are in the block.' } };
  static ARIA_LABEL = 'Three rounds of friends in a row, some of whom must stand together. Tap the friends the rule names to join them into one block. Then set the number of units and the number of people in the block with the minus and plus buttons, and tap Check. The count is units factorial times block factorial.';

  async setup() {
    await super.setup();
    mountGame(this, { css: SIM_LOOK_DOM_CSS + SIM_SVG_CSS + C.COUNT_CAST_CSS + CSS, check: false, html: this._skeleton(), onResize: () => this._refit() });
    // The board is the row and nothing else: the game's chrome keeps the mascot.
    this.quill?.destroy();
    this.quill = null;
    this._scaleWrap?.classList.remove('gm-quill');
    this._onClickFn = (e) => {
      const b = e.target.closest?.('button[data-act]');
      if (b) {
        this._act(b.dataset.act);
        if (e.detail === 0) this._keepFocus(b.dataset.act);
      } else if (e.target.closest?.('.jc-stage')) this._tapStage(e);
    };
    this.root.querySelector('.jc')?.addEventListener('click', this._onClickFn);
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
    this._picked = [];       // the together friends tapped so far
    this._u = U_MIN;
    this._b = B_MIN;
    this._checked = null;    // the verdict of the last Check, while the steppers still stand
    this._wrongTap = null;   // the friend tapped by mistake (pulses once)
    this._last = 'land';
  }

  _skeleton() {
    const stepper = (k, cap, less, more) => `<div class="jc-st"><span class="jc-cap">${cap}</span><div class="jc-row">`
      + `<button type="button" class="tap btn jc-step" data-act="${k}-" aria-label="${less}">${MINUS}</button>`
      + `<span class="jc-v jc-${k}"></span>`
      + `<button type="button" class="tap btn jc-step" data-act="${k}+" aria-label="${more}">+</button></div></div>`;
    return '<div class="gm jc sl-backdrop"><div class="jc-main">'
      + '<div class="jc-stage sv-stage"></div>'
      + '<div class="jc-side">'
      + '<div class="gm-head"><p class="kicker jc-k"></p><h2><span>Keep them together</span><span class="jc-r"></span></h2><p class="sub jc-sub"></p></div>'
      + '<p class="jc-say" aria-live="polite"></p>'
      + '<div class="jc-act">'
      + stepper('u', 'units', 'One unit fewer', 'One unit more')
      + stepper('b', 'in the block', 'One person fewer in the block', 'One person more in the block')
      + '<button type="button" class="tap btn jc-go" data-act="go"></button>'
      + '</div></div></div></div>';
  }

  /* ---- state ------------------------------------------------------------ */

  _portrait() { return !!this.root?.classList.contains('sim-dom-root--portrait'); }

  _refit() {
    if (this._portrait() === this._wasPortrait) return;
    this._wasPortrait = this._portrait();
    this._paintStage();
  }

  _joined() { return this._picked.length === ROUNDS[this._round].together.length; }

  _keepFocus(act) {
    const sel = act === 'go' ? '.jc-go' : `[data-act="${act}"]`;
    const el = this.root?.querySelector(sel);
    (el && !el.disabled ? el : this.root?.querySelector('.jc-go'))?.focus?.();
  }

  _act(act) {
    if (act === 'u-') this.setUnits(this._u - 1);
    else if (act === 'u+') this.setUnits(this._u + 1);
    else if (act === 'b-') this.setBlock(this._b - 1);
    else if (act === 'b+') this.setBlock(this._b + 1);
    else if (!this._won[this._round]) this.check();
    else if (this._round < ROUNDS.length - 1) { this._open(this._round + 1); this._paint(); } else this.resetChallenge();
  }

  /** Tap a friend by letter. A friend the rule names is picked; anyone else pulses. */
  tapFriend(v) {
    const R = ROUNDS[this._round];
    if (this._won[this._round] || this._joined() || !letters(R.n).includes(v)) return this.testState();
    if (R.together.includes(v)) {
      if (!this._picked.includes(v)) this._picked.push(v);
      this._wrongTap = null;
      this._last = this._joined() ? 'join' : 'pick';
    } else {
      this._wrongTap = v;
      this._last = 'wrong';
    }
    this._paint();
    return this.testState();
  }

  setUnits(u) {
    if (!this._joined() || this._won[this._round] || u < U_MIN || u > U_MAX || u === this._u) return this.testState();
    this._u = u;
    this._checked = null;
    this._last = 'step';
    this._paint();
    return this.testState();
  }

  setBlock(b) {
    if (!this._joined() || this._won[this._round] || b < B_MIN || b > B_MAX || b === this._b) return this.testState();
    this._b = b;
    this._checked = null;
    this._last = 'step';
    this._paint();
    return this.testState();
  }

  check() {
    if (!this._joined() || this._won[this._round]) return this.testState();
    const v = verdictOf(ROUNDS[this._round], this._u, this._b);
    this._checked = v;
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
      round: this._round + 1, rule: R.rule, picked: this._picked.slice(), joined: this._joined(), units: this._u, block: this._b,
      value: C.fact(this._u) * C.fact(this._b), target: C.fact(R.units) * C.fact(R.block), verdict: this._checked,
      won: this._won.slice(), done: this._won.every(Boolean),
    };
  }

  /* ---- input ------------------------------------------------------------ */

  _tapStage(e) {
    const svg = this.root?.querySelector('.jc-stage svg'), hit = this._hit;
    if (!svg || !hit) return;
    const b = svg.getBoundingClientRect(), k = hit.W / Math.max(1, b.width);
    const p = { x: (e.clientX - b.left) * k, y: (e.clientY - b.top) * k };
    const i = !this._joined() ? C.hitAt(hit.boxes, p, hit.tap) : -1;
    if (i >= 0) this.tapFriend(hit.letters[i]);
    else this._paintStage(this._play(this._won[this._round] ? 'won' : this._joined() ? 'join' : 'land'));
  }

  /* ---- paint ------------------------------------------------------------ */

  _play(kind) { return reducedMotion() ? null : { kind, m: { t: 0 } }; }

  _paint() {
    const $ = (s) => this.root?.querySelector(s);
    if (!$('.jc')) return;
    const R = ROUNDS[this._round], won = this._won[this._round], last = this._round === ROUNDS.length - 1, on = this._joined() && !won;
    $('.jc-k').textContent = `Round ${this._round + 1} of ${ROUNDS.length}`;
    $('.jc-r').textContent = `${this._round + 1}/${ROUNDS.length}`;
    $('.jc-sub').textContent = R.rule;
    $('.jc-u').textContent = String(this._u);
    $('.jc-b').textContent = String(this._b);
    $('[data-act="u-"]').disabled = !on || this._u <= U_MIN;
    $('[data-act="u+"]').disabled = !on || this._u >= U_MAX;
    $('[data-act="b-"]').disabled = !on || this._b <= B_MIN;
    $('[data-act="b+"]').disabled = !on || this._b >= B_MAX;
    $('.jc-go').disabled = !this._joined();
    $('.jc-go').textContent = !won ? 'Check' : last ? 'Play again' : 'Next';
    const [t, say] = this._line();
    $('.jc-say').dataset.tone = t;
    $('.jc-say').textContent = say;
    this._paintStage(this._play(this._last));
  }

  _line() {
    const R = ROUNDS[this._round];
    if (this._won[this._round]) {
      const end = this._round === ROUNDS.length - 1 ? ' All three rounds done.' : '';
      return ['good', `${R.units}! = ${C.fact(R.units)} orders of the units, ${R.block}! = ${C.fact(R.block)} inside the block.${end}`];
    }
    if (!this._joined()) {
      if (this._wrongTap) return ['bad', `The rule names ${names(R.together)}.`];
      return ['ask', 'Tap the friends who must stand together.'];
    }
    if (this._checked) return ['bad', WRONG[this._checked]];
    return ['ask', 'Set the units and the people in the block, then Check.'];
  }

  _paintStage(play) {
    const host = this.root?.querySelector('.jc-stage');
    if (!host) return;
    const phone = this._portrait(), G = phone ? PHONE : SIDE, R = ROUNDS[this._round];
    const F = C.frame({ W: phone ? 312 : 528, portrait: phone }), m = play?.m ?? null, kind = play?.kind;
    const now = (on) => (on ? m : null);
    const won = this._won[this._round], joined = this._joined(), r = rOf(G, R.n), all = letters(R.n);
    let svg = '';

    // The row: loose friends until all the named ones are tapped, then the joined block.
    const xs = C.rowXs(G.W / 2, R.n, 2 * r, r * 0.9), cy = G.rowY + r * 1.4;
    if (!joined) {
      all.forEach((v, i) => {
        const picked = this._picked.includes(v);
        let tk = C.token(xs[i], cy, v, { r, tone: picked ? C.TONE.joined : C.TONE.option, lit: picked }).svg;
        if ((kind === 'wrong' && v === this._wrongTap) || (kind === 'pick' && v === this._picked[this._picked.length - 1])) tk = C.pop(tk, m, { d: 0.02 });
        svg += tk;
      });
      this._hit = { W: G.W, tap: phone ? 44 : 50, letters: all, boxes: xs.map((x) => ({ x: x - r, y: cy - r, w: 2 * r, h: 2 * r })) };
    } else {
      const blk = C.block(G.W / 2, G.rowY, unitsOf(R), { f: F, r, w: G.W - 6, join: kind === 'join', numbers: won, m: now(kind === 'join') });
      svg += blk.svg;
      this._hit = { W: G.W };
    }

    // The live line units! x block! = value; on the win the value lands as the hero after "=".
    const u = won ? R.units : this._u, b = won ? R.block : this._b, value = C.fact(u) * C.fact(b);
    if (won) {
      const head = `${u}! ${TIMES} ${b}! =`, hs = String(fmt(value));
      const wl = textW(head, G.line), wh = Math.max(textW(hs, G.hero), G.hero * 0.9), gap = G.line * 0.4;
      const x0 = G.W / 2 - (wl + gap + wh) / 2;
      svg += C.label(x0 + wl, G.base, head, { size: G.line, weight: 800, num: true, anchor: 'end' });
      svg += C.pop(C.hero(x0 + wl + gap + wh / 2, G.base - G.hero * 0.84, value, { f: F, size: G.hero, w: wh + 20, narr: 'answer' }).svg, now(kind === 'won'), { d: 0.1 });
    } else {
      const s = `${u}! ${TIMES} ${b}! = ${fmt(value)}`;
      const line = C.label(G.W / 2, G.base - (G.hero - G.line) * 0.3, s, { size: G.line, weight: 800, num: true, tone: joined ? null : 'muted' });
      svg += `<g style="opacity:${joined ? 1 : 0.38}">${C.pop(line, now(kind === 'step' || kind === 'check'), { d: 0.02 })}</g>`;
    }

    const rowSay = joined ? `${R.units} units, the block ${R.together.join('')} joined` : `${R.n} friends: ${all.join(', ')}`;
    host.innerHTML = `<svg viewBox="0 0 ${G.W} ${G.H}" width="${G.W}" height="${G.H}" role="img"`
      + ` aria-label="${rowSay}. ${u} factorial times ${b} factorial is ${fmt(value)}.${won ? ' Round won.' : ''}">${svg}</svg>`;
  }
}
