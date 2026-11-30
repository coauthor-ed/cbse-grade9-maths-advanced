/**
 * SlotFillerGameScene - blk-l02-s07, mini-game@1 on GameFrame (no beats, no mascot on the board).
 * Three number locks. On each: tap the place to fill first, then give the number of options at each place.
 *   pick    all places alike; a place without the condition says what would go wrong and stays open to retry
 *   count   one row of option counts 1 to 7; a wrong one says what was forgotten and never gives the count
 *           (round 1 crosses out the barred digits before the answer, rounds 2 and 3 only after it)
 *   placed  an example digit flies in and the line calls it one; without repeats it leaves a ghost in the row
 *   won     the counts become the product, the lock lifts open and some of the numbers land
 * The objective is true after the third lock. Every count and list is computed from the digits and the condition.
 * Motion is the cast's. Colours are tokens only. ASCII only.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS, tone } from 'simulations/base/kit/SimSvg.js';
import { SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import * as C from '../shared/CountCast.js';

const NAMES = ['hundreds', 'tens', 'units'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/*
 * n places, the place with the condition, and the digit that flies into each place (an example, in place order:
 * never the number just tapped, and the line says "for example" unless it is the only option).
 * early: the barred digits are crossed out before the answer. Lines: at most two on a phone.
 */
const ROUNDS = [
  {
    title: '2-digit even numbers', rule: 'Digits 1, 2, 3, 5, 6. No repeats.',
    digits: [1, 2, 3, 5, 6], n: 2, at: 1, ok: (d) => d % 2 === 0, repeat: false, pick: [5, 6], early: true,
    notFirst: (p) => `${cap(p)} first could use up an even digit, so the units count would depend on it.`,
    wrongFirst: (v, k) => (v > k ? 'Only an even digit can end it. Crossed-out ones cannot.' : 'Every even digit in the row can end it. Count them all.'),
    wrongNext: (p, v, k) => (v > k ? 'No repeats: the digit in units is used up.' : 'Tens need not be even. Any digit still unused can go there.'),
    right: (d) => `An even digit, for example ${d}.`, won: (p) => `Lock open! Units first, then any unused digit, for example ${p[0]}.`,
  },
  {
    title: '3-digit numbers', rule: 'Digits 0, 2, 3, 5. No repeats.',
    digits: [0, 2, 3, 5], n: 3, at: 0, ok: (d) => d !== 0, repeat: false, pick: [5, 0, 3],
    notFirst: (p) => `${cap(p)} first may or may not use 0, so the hundreds count would depend on it.`,
    wrongFirst: (v, k) => (v > k ? '0 cannot lead: 035 is just 35, a 2-digit number.' : 'Only 0 is barred here. Any other digit may lead.'),
    wrongNext: (p, v, k) => (v > k ? 'No repeats: a used digit cannot come back.'
      : p === 'tens' ? '0 may stand here. It was barred only from the first place.' : 'Units has no condition. Count every digit still unused.'),
    right: (d) => `Any but 0, for example ${d}.`, won: (p) => `Lock open! ${p.join('')}, for example. Only the first place bars 0.`,
  },
  {
    title: '3-digit multiples of 5', rule: 'Digits 1 to 7. Repeats allowed.',
    digits: span(1, 7), n: 3, at: 2, ok: (d) => d % 5 === 0, repeat: true, pick: [5, 2, 5],
    notFirst: () => 'Repeats do not cancel a condition. Which place decides a multiple of 5?',
    wrongFirst: () => 'A multiple of 5 ends in 0 or 5. Which of those are in the row?',
    wrongNext: (p, v, k) => (v === k - 1 ? 'Repeats are allowed: the digit in units can be used again.'
      : 'Repeats are allowed, and only units has a condition.'),
    right: (d) => `Only a ${d} can end it.`, won: (p) => `All open! ${p.join('')}, for example. A condition still goes first.`,
  },
];
const KEYS = span(1, 7);
const OVER = 'That is more than the digits in the row.';   // a wrong count above the row's size, at any place

const namesOf = (R) => NAMES.slice(NAMES.length - R.n);
/** The places in the order they are filled: the condition, then left to right. */
const orderOf = (R) => [R.at, ...span(0, R.n - 1).filter((i) => i !== R.at)];
/** The digits that may stand at the k-th place filled. */
function openAt(R, k) {
  const used = orderOf(R).slice(0, k).map((i) => R.pick[i]);
  return R.digits.filter((d) => (k ? true : R.ok(d)) && (R.repeat || !used.includes(d)));
}
const countsOf = (R) => span(0, R.n - 1).map((i) => openAt(R, orderOf(R).indexOf(i)).length);
const totalOf = (R) => countsOf(R).reduce((a, b) => a * b, 1);
/** All the numbers of a round, as strings. */
const numbersOf = (R) => C.arrangements(R.digits, R.n, { repeat: R.repeat })
  .filter((a) => R.ok(Number(a[R.at]))).map((a) => a.join(''));

const TIMES = String.fromCharCode(0xd7);
const NUM = { num: true, weight: 800 };
const blend = (a, pct, b = 'var(--sim-bg-surface)') => `color-mix(in oklab, ${a} ${pct}%, ${b})`;
const path = (d, style) => `<path d="${d}" style="${style}"/>`;
const box = (x, y, w, h, r, style) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" style="${style}"/>`;

/** Stage geometry. side: 636 x 386, phone: 312 x 163. xs and eq are keyed by the number of places. */
const SIDE = {
  W: 636, H: 386, xs: { 2: [136, 310], 3: [90, 238, 386] }, eq: { 2: 422, 3: 462 }, lab: [40, 24], slot: [56, 96],
  count: [209, 46], lock: { x: 560, y: 134, w: 128, h: 100, leg: 30, rise: 24, w0: 13, hero: 62, key: 14, lift: 18 },
  tray: { y: 298, r: 27, pitch: 72, pad: 9 }, cards: { y: 361, r: 19, xs: [142, 238, 334], more: [470, 340] },
};
const PHONE = {
  W: 312, H: 163, xs: { 2: [62, 158], 3: [40, 118, 196] }, eq: { 2: 218, 3: 241 }, lab: [16, 16], slot: [27, 50],
  count: [103, 27], lock: { x: 282, y: 60, w: 56, h: 54, leg: 15, rise: 15, w0: 7, hero: 34, key: 7, lift: 9 },
  tray: { y: 139, r: 16, pitch: 44, pad: 3 }, cards: { y: 138, r: 14, xs: [28, 86, 144], more: [244, 119] },
};
const trayPts = (G, R) => R.digits.map((_, i) => ({ x: G.W / 2 + (i - (R.digits.length - 1) / 2) * G.tray.pitch, y: G.tray.y }));

/** The padlock: the place of the answer. Shut it has a keyhole, open it shows the count. */
function padlock(L, total, m) {
  const open = total != null, col = open ? 'var(--sim-good)' : tone(C.TONE.filled);
  const arch = (lift, end) => {
    const top = L.y - lift, a = top - L.rise;
    return path(`M${L.x - L.leg} ${end}V${a}A${L.leg} ${L.leg} 0 0 1 ${L.x + L.leg} ${a}V${L.y + 2}`,
      `fill:none;stroke:var(--sim-label-muted);stroke-width:${L.w0};stroke-linecap:round;stroke-linejoin:round`);
  };
  let svg;
  if (open) {
    const raised = arch(L.lift, L.y - L.lift - 2);
    svg = C.appear(C.fly(raised, { x: L.x, y: L.y + L.lift }, { x: L.x, y: L.y }, m, { d: 1.15, dur: 0.4, arc: 0 }), m, { d: 1.15, dur: 0.1 })
      + (m ? C.vanish(arch(0, L.y + 2), m, { d: 1.15, dur: 0.1 }) : '');
  } else svg = arch(0, L.y + 2);
  svg += box(L.x - L.w / 2, L.y, L.w, L.h, Math.round(L.w / 6), `fill:${blend(col, open ? 18 : 30)};stroke:${col};stroke-width:3`);
  const k = L.key, cy = L.y + L.h * 0.4;
  const hole = `<circle cx="${L.x}" cy="${cy}" r="${k}" style="fill:var(--sim-label)"/>`
    + path(`M${L.x - k * 0.5} ${cy}H${L.x + k * 0.5}L${L.x + k * 0.85} ${cy + k * 2.2}H${L.x - k * 0.85}Z`, 'fill:var(--sim-label)');
  return open ? svg + (m ? C.vanish(hole, m, { d: 1.05, dur: 0.2 }) : '') : svg + hole;
}

/** A small lock for each round, in the head. */
const MINI = '<svg class="sf-mini" viewBox="0 0 20 24" width="20" height="24" aria-hidden="true">'
  + '<path class="sf-shut" d="M6 11V7A4 4 0 0 1 14 7V11"/><path class="sf-open" d="M6 6V5A4 4 0 0 1 14 5V11"/>'
  + '<rect x="2.5" y="10.5" width="15" height="12" rx="3"/></svg>';

const CSS = `
.gm.sf { padding: 8px 14px 8px 10px; gap: 0; }
.sf [hidden] { display: none !important; }
.sf .sf-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 636px minmax(0, 1fr); gap: 22px; align-items: center; }
.sf .sf-stage { position: relative; width: 636px; }
.sf .sf-stage svg { display: block; overflow: visible; pointer-events: none; }  /* a fallen digit never covers a button */
.sf .sf-side { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.sf .sf-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.sf h2 { font-size: 29px; margin: 2px 0; }
.sf .sub { font-size: 19px; font-weight: 700; }
.sf .sf-locks { display: flex; gap: 4px; flex: none; }
.sf .sf-mini { width: 25px; height: 30px; }
.sf .sf-mini path { fill: none; stroke: var(--sim-label-muted); stroke-width: 2.6; stroke-linecap: round; }
.sf .sf-mini rect { fill: var(--sim-bg-surface); stroke: var(--sim-label-muted); stroke-width: 2.2; }
.sf .sf-mini[data-s="now"] rect { fill: var(--sim-accent); stroke: var(--sim-accent); }
.sf .sf-mini[data-s="won"] rect { fill: var(--sim-good); stroke: var(--sim-good); }
.sf .sf-mini .sf-open, .sf .sf-mini[data-s="won"] .sf-shut { display: none; }
.sf .sf-mini[data-s="won"] .sf-open { display: inline; stroke: var(--sim-good); }
.gm.sf .sf-place { position: absolute; padding: 0; min-height: 44px; background: transparent; box-shadow: none;
                   border: 2.5px dashed var(--sim-accent); border-radius: 14px; }
.gm.sf .sf-place:active { transform: none; box-shadow: none; }
.gm.sf .sf-place[data-tried] { border: 2.5px solid var(--sim-bad); }
.sf .sf-say { margin: 0; font-size: 19px; font-weight: 700; line-height: 1.3; padding: 8px 12px; min-height: calc(3.9em + 20px);
              border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); border-left: 8px solid var(--sim-stroke); }
.sf .sf-say[data-tone="ask"] { border-left-color: var(--sim-accent); }
.sf .sf-say[data-tone="good"] { border-left-color: var(--sim-good); }
.sf .sf-say[data-tone="bad"] { border-left-color: var(--sim-bad); }
.sf .sf-act { min-height: 60px; }
.sf .sf-keys { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
.gm.sf .sf-key { min-width: 44px; min-height: 58px; padding: 2px 3px 5px; display: grid; background: transparent; border: 0; box-shadow: none; }
.gm.sf .sf-key:active { box-shadow: none; }
.sf .sf-face { display: grid; place-items: center; border-radius: var(--sim-radius-md); background: var(--sim-bg-surface);
               border: 2px solid var(--sim-accent); box-shadow: 0 3px 0 var(--sim-accent); color: var(--sim-label);
               font: 800 26px/1 var(--sim-font-numeral, var(--sim-font)); }
.sf .sf-key[data-wrong] .sf-face { border: 3px solid var(--sim-bad); box-shadow: 0 1px 0 var(--sim-bad); }
.gm.sf .sf-next { width: 100%; min-height: 54px; border: 0; font-size: 20px; font-weight: 800; background: var(--sim-accent); color: var(--sim-ink-on-accent, var(--sim-bg-deep));
                  box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label)); }

/* Phone: rule, lock, buttons, then the one line. */
.sim-dom-root--portrait .gm.sf { padding: 0 4px 6px; }
.sim-dom-root--portrait .sf .sf-main { display: flex; flex-direction: column; align-items: stretch; gap: 3px; }
.sim-dom-root--portrait .sf .sf-side { display: contents; }
.sim-dom-root--portrait .sf .gm-head { order: 0; }
.sim-dom-root--portrait .sf .sf-stage { order: 1; width: 312px; align-self: center; }
.sim-dom-root--portrait .sf .sf-act { order: 2; min-height: 0; }
.sim-dom-root--portrait .sf .sf-say { order: 3; font-size: 16px; line-height: 1.22; padding: 3px 8px; border-left-width: 6px; min-height: calc(2.44em + 8px); }
.sim-dom-root--portrait .sf h2 { font-size: 20px; margin: 0; }
.sim-dom-root--portrait .sf .sub { font-size: 16px; line-height: 1.2; }
.sim-dom-root--portrait .sf .sf-mini { width: 17px; height: 20px; }
.sim-dom-root--portrait .gm.sf .sf-key { min-height: 48px; padding: 1px 2px 4px; }
.sim-dom-root--portrait .sf .sf-face { font-size: 23px; }
.sim-dom-root--portrait .gm.sf .sf-next { min-height: 48px; font-size: 18px; }
`;

export class SlotFillerGameScene extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Count three kinds of numbers. Each time, fill the restricted place first and give the number of options at each place.' } };
  static ARIA_LABEL = 'Three number locks. For each kind of number, tap the place to fill first, then choose how many digits can go in each place with the buttons 1 to 7. A lock opens when the count of every place is right.';

  async setup() {
    await super.setup();
    mountGame(this, { css: SIM_LOOK_DOM_CSS + SIM_SVG_CSS + C.COUNT_CAST_CSS + CSS, check: false, html: this._skeleton(), onResize: () => this._refit() });
    // The board is the lock and nothing else: the game's chrome keeps the mascot.
    this.quill?.destroy();
    this.quill = null;
    this._scaleWrap?.classList.remove('gm-quill');
    this._onClickFn = (e) => {
      const b = e.target.closest?.('button[data-act]');
      if (b) {
        this._act(b.dataset.act, Number(b.dataset.v));
        if (e.detail === 0) this._keepFocus();
      } else if (e.target.closest?.('.sf-stage')) this._paintStage(this._play(this._last));
    };
    this.root.querySelector('.sf')?.addEventListener('click', this._onClickFn);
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
    this._picked = false;   // the first place has been found
    this._filled = 0;       // places answered, in fill order
    this._miss = null;
    this._last = 'land';
  }

  _skeleton() {
    const keys = KEYS.map((v) => `<button type="button" class="tap btn sf-key" data-act="count" data-v="${v}" aria-label="${v} option${v > 1 ? 's' : ''}"><span class="sf-face">${v}</span></button>`).join('');
    return '<div class="gm sf sl-backdrop"><div class="sf-main">'
      + '<div class="sf-stage sv-stage"></div>'
      + '<div class="sf-side">'
      + `<div class="gm-head"><p class="kicker sf-k"></p><div class="sf-top"><h2 class="sf-title"></h2><span class="sf-locks">${ROUNDS.map(() => MINI).join('')}</span></div><p class="sub sf-sub"></p></div>`
      + '<p class="sf-say" aria-live="polite"></p>'
      + `<div class="sf-act"><div class="sf-keys">${keys}</div><button type="button" class="tap btn sf-next" data-act="next"></button></div>`
      + '</div></div></div>';
  }

  /* ---- state ------------------------------------------------------------ */

  _portrait() { return !!this.root?.classList.contains('sim-dom-root--portrait'); }

  _refit() {
    if (this._portrait() === this._wasPortrait) return;
    this._wasPortrait = this._portrait();
    this._paintStage();
  }

  _keepFocus() {
    this.root?.querySelector(this._won[this._round] ? '.sf-next' : this._picked ? '.sf-key' : '.sf-place')?.focus?.();
  }

  _act(act, v) {
    if (act === 'place') this.pickPlace(v);
    else if (act === 'count') this.answer(v);
    else if (this._won[this._round]) {
      if (this._round < ROUNDS.length - 1) { this._open(this._round + 1); this._paint(); } else this.resetChallenge();
    }
  }

  pickPlace(i) {
    const R = ROUNDS[this._round];
    if (this._picked) return this.testState();
    if (i === R.at) {
      this._picked = true;
      this._miss = null;
      this._last = 'pick';
    } else {
      this._miss = { place: i };
      this._last = 'missed';
    }
    this._paint();
    return this.testState();
  }

  answer(v) {
    const R = ROUNDS[this._round], k = this._filled;
    if (!this._picked || this._won[this._round]) return this.testState();
    if (v !== openAt(R, k).length) {
      this._miss = { value: v };
      this._last = 'missed';
    } else {
      this._miss = null;
      this._filled++;
      this._last = 'placed';
      if (this._filled === R.n) this._won[this._round] = true;
    }
    this._paint();
    if (this._won.every(Boolean)) finishGame(this);
    return this.testState();
  }

  /** Only the whole game is a win. */
  checkObjective() { return this._won?.every(Boolean) ? { ok: true } : null; }

  testState() {
    const R = ROUNDS[this._round];
    return {
      round: this._round + 1, picked: this._picked, filled: this._filled, miss: this._miss,
      won: this._won.slice(), done: this._won.every(Boolean),
      order: orderOf(R), counts: countsOf(R), total: totalOf(R), listed: numbersOf(R).length,
    };
  }

  /* ---- paint ------------------------------------------------------------ */

  _play(kind) { return reducedMotion() ? null : { kind, m: { t: 0 } }; }

  _paint() {
    const $ = (s) => this.root?.querySelector(s);
    if (!$('.sf')) return;
    const R = ROUNDS[this._round], won = this._won[this._round], last = this._round === ROUNDS.length - 1;
    $('.sf-k').textContent = `Lock ${this._round + 1} of ${ROUNDS.length}`;
    $('.sf-title').textContent = R.title;
    $('.sf-sub').textContent = R.rule;
    this.root.querySelectorAll('.sf-mini').forEach((el, i) => { el.dataset.s = this._won[i] ? 'won' : i === this._round ? 'now' : ''; });
    $('.sf-keys').hidden = !this._picked || won;
    $('.sf-next').hidden = !won;
    $('.sf-next').textContent = last ? 'Play again' : 'Next lock';
    $('.sf-act').hidden = this._portrait() && !this._picked;
    this.root.querySelectorAll('.sf-key').forEach((el) => el.toggleAttribute('data-wrong', this._miss?.value === Number(el.dataset.v)));
    const [t, say] = this._line();
    $('.sf-say').dataset.tone = t;
    $('.sf-say').textContent = say;
    this._paintStage(this._play(this._last));
  }

  _line() {
    const R = ROUNDS[this._round], names = namesOf(R), k = this._filled, miss = this._miss;
    if (!this._picked) return miss ? ['bad', R.notFirst(names[miss.place])] : ['ask', 'Tap the place to fill first.'];
    if (k === R.n) return ['good', R.won(R.pick)];
    const p = names[orderOf(R)[k]];
    if (miss && miss.value > R.digits.length) return ['bad', OVER];
    if (miss) return ['bad', k ? R.wrongNext(p, miss.value, openAt(R, k).length) : R.wrongFirst(miss.value, openAt(R, 0).length)];
    if (!k) return ['good', `Yes, ${p} first. How many options there?`];
    const was = orderOf(R)[k - 1], d = R.pick[was];   // the digit that has just flown in
    return ['good', `${k === 1 ? R.right(d) : `${cap(names[was])} can be ${d}, for example.`} Now ${p}: how many options?`];
  }

  _paintStage(play) {
    const host = this.root?.querySelector('.sf-stage');
    if (!host) return;
    const phone = this._portrait(), G = phone ? PHONE : SIDE, R = ROUNDS[this._round];
    const F = C.frame({ W: phone ? 312 : 528, portrait: phone }), m = play?.m ?? null, kind = play?.kind;
    const names = namesOf(R), order = orderOf(R), counts = countsOf(R), k = this._filled;
    const won = this._won[this._round], asked = this._picked && !won ? order[k] : -1;
    const fresh = kind === 'placed' && k ? order[k - 1] : -1;   // the place just answered
    const now = (on) => (on ? m : null);
    const xs = G.xs[R.n], pts = trayPts(G, R), [top, size] = G.slot, [base, num] = G.count, T = G.tray;
    const at = (d) => pts[R.digits.indexOf(d)];
    const back = kind === 'placed' && k === 1 ? m : null;     // the barred digits come back for the next place

    // The digit row.
    let row = box(pts[0].x - T.pitch / 2, T.y - T.r - T.pad, T.pitch * pts.length, 2 * (T.r + T.pad), phone ? 13 : 18,
      `fill:${blend(tone(C.TONE.option), 10)};stroke:${blend(tone(C.TONE.option), 42)};stroke-width:2`);
    let falling = '';
    R.digits.forEach((d, i) => {
      const { x, y } = pts[i], used = !R.repeat && order.slice(0, k).some((j) => R.pick[j] === d);
      const v = String(d), tile = C.token(x, y, v, { r: T.r }).svg, ghost = C.token(x, y, v, { r: T.r, ghost: 'named' }).svg;
      if (used) { row += ghost; return; }
      const e = T.r * 0.7, cut = `M${x - e} ${y + e}L${x + e} ${y - e}`;
      const drop = (mo, delay) => C.vanish(C.fallAway(tile, mo, { d: delay }), mo, { d: delay + 0.15, dur: 0.45 });
      const barred = !R.ok(d);
      if (barred && R.early && this._picked && !k) {
        const mo = now(kind === 'pick');
        row += ghost + C.drawn(cut, 'var(--sim-bad)', 3.5, mo, { d: 0.3 + i * 0.06 });
        if (mo) falling += drop(mo, 0.1 + i * 0.06);
      } else if (barred && back) {
        const out = ghost + C.drawn(cut, 'var(--sim-bad)', 3.5, back, { d: 0.1, dur: 0.3 });
        row += C.vanish(out, back, { d: 1.3, dur: 0.2 }) + C.pop(tile, back, { d: 1.45 });
        if (!R.early) falling += drop(back, 0.05);
      } else row += tile;
    });

    let svg = '';
    const landing = now(won && kind === 'placed');
    if (!won || !phone) svg += row;
    else if (landing) svg += C.vanish(row, landing, { d: 0.75, dur: 0.3 });
    svg += falling + padlock(G.lock, won ? totalOf(R) : null, landing);

    xs.forEach((x, i) => {
      const done = order.indexOf(i) < k, mo = now(fresh === i);
      svg += C.label(x, G.lab[0], names[i], { size: G.lab[1], weight: 800, tone: asked >= 0 && asked !== i && !done ? 'muted' : null });
      if (done) svg += C.pop(C.label(x, base, counts[i], { size: num, tone: C.TONE.option, ...NUM }), mo, { d: 0.8 });
      else if (i === asked) svg += C.pop(C.label(x, base, '?', { size: num, ...NUM }), now(kind === 'pick' || kind === 'placed'), { d: kind === 'placed' ? 1.5 : 0.2 });
      if (won && i) svg += C.appear(C.label((xs[i - 1] + x) / 2, base, TIMES, { size: num * 0.85, tone: 'muted', weight: 800 }), landing, { d: 0.9 });
    });

    if (won) {
      const L = G.lock, P = G.cards;
      svg += C.appear(C.label(G.eq[R.n], base, '=', { size: num * 0.9, tone: 'muted', weight: 800 }), landing, { d: 1.05 });
      svg += C.pop(C.label(L.x, base, totalOf(R), { size: L.hero, ...NUM }), landing, { d: 1.2 });
      const all = numbersOf(R), own = R.pick.join(''), rest = all.filter((s) => s !== own);
      [own, rest[0], rest[rest.length - 1]].forEach((s, i) => {
        const to = { x: P.xs[i], y: P.y }, d = 1.35 + i * 0.16;
        const one = C.fly(C.card(to.x, to.y, [s], { r: P.r, plain: true }).svg, { x: to.x, y: to.y - 14 }, to, landing, { d, dur: 0.4, arc: 0 });
        svg += C.appear(one, landing, { d, dur: 0.3 });
      });
      svg += C.appear(C.more(P.more[0], P.more[1], all.length - P.xs.length, { f: phone ? { ...F, small: 16 } : F }).svg, landing, { d: 1.9, dur: 0.3 });
    }

    // Last, so a digit in flight passes over the row.
    xs.forEach((x, i) => {
      const done = order.indexOf(i) < k, mo = now(fresh === i);
      svg += C.slots(x, top, [{ v: done ? String(R.pick[i]) : null, restricted: i === asked }],
        { f: F, size, ids: `place${i}`, m: mo, d: 0.2, from: mo ? [at(R.pick[i])] : undefined }).svg;
    });

    const w = Math.min(xs[1] - xs[0] - 4, size + 64), pad = phone ? 6 : 12;
    const targets = this._picked ? '' : names.map((name, i) => `<button type="button" class="tap btn sf-place" data-act="place" data-v="${i}"`
      + ` aria-label="Fill ${name} first"${this._miss?.place === i ? ' data-tried' : ''}`
      + ` style="left:${xs[i] - w / 2}px;top:0;width:${w}px;height:${top + size + pad}px"></button>`).join('');
    const state = names.map((name, i) => (order.indexOf(i) < k ? `${name} ${R.pick[i]}, options ${counts[i]}` : `${name} empty`)).join('; ');
    host.innerHTML = `<svg viewBox="0 0 ${G.W} ${G.H}" width="${G.W}" height="${G.H}" role="img"`
      + ` aria-label="Digits ${R.digits.join(', ')}. Places: ${state}.${won ? ` The lock is open: ${totalOf(R)} numbers.` : ''}">${svg}</svg>${targets}`;
  }
}
