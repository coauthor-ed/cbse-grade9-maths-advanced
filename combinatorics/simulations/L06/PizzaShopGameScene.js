/**
 * PizzaShopGameScene - blk-l06-s07, mini-game@1 on GameFrame (no beats, no mascot on the board).
 * A little pizza shop takes three orders: r different toppings on each pizza and exactly `target` different pizzas.
 * The learner sets n, the toppings on the shelf (it opens at 4 on each order), then opens the shop: nCr pizzas come
 * out of the one on the counter. Only the exact count serves an order; the objective is true after the third.
 *   miss   too many / too few, and by how much
 *   slip   too few, n is not the starting shelf, and the count WITH order (nCr x r!) meets the order: the window
 *          shows two orders of the same r toppings as one pizza.
 *   won    that round's method line, and only then.
 * Every count is computed. Motion is the cast's (fly, pop, appear, countTo). Colours are tokens only. ASCII only.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS, tone } from 'simulations/base/kit/SimSvg.js';
import { SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import * as C from '../shared/CountCast.js';

/** The orders, in the lesson's order. No n is stored: it is the learner's to find. */
const ROUNDS = [{ r: 2, target: 21 }, { r: 3, target: 20 }, { r: 3, target: 56 }];
const START = 4, MIN = 2, MAX = 10;
const ALL = Array.from({ length: MAX }, (_, i) => String.fromCharCode(65 + i));
const SIZES = Array.from({ length: MAX - MIN + 1 }, (_, i) => MIN + i);
const MINUS = String.fromCharCode(0x2212), TIMES = String.fromCharCode(0xd7);
const NUM = { num: true, weight: 800 };
const pl = (n, word) => `${C.fmtIN(n)} ${word}${n === 1 ? '' : 's'}`;

/** The sizes a learner lands on by counting with order: the nearest ordered count, and the first to reach the order. */
function orderSlips({ r, target }) {
  const gap = (n) => Math.abs(C.nPr(n, r) - target);
  return [SIZES.reduce((a, b) => (gap(b) < gap(a) ? b : a)), SIZES.find((n) => C.nPr(n, r) >= target)];
}

/** The method of a round that is won: nCr written out. */
const methodLine = (n, r) => `<span class="ps-math"><sup>${n}</sup>C<sub>${r}</sub> = `
  + `(${C.fallingFrom(n, r).join(` ${TIMES} `)})/${C.fact(r)} = ${C.nCr(n, r)}</span>`;

const blend = (a, pct, b = 'var(--sim-bg-surface)') => `color-mix(in oklab, ${a} ${pct}%, ${b})`;
const f1 = (v) => (Math.round(v * 10) / 10).toString();
const circle = (x, y, r, style) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" style="${style}"/>`;
const box = (x, y, w, h, r, style) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${r}" style="${style}"/>`;
const poly = (k, R, turn = -90) => Array.from({ length: k }, (_, i) => {
  const a = ((turn + (360 * i) / k) * Math.PI) / 180;
  return [R * Math.cos(a), R * Math.sin(a)];
});

/** Ten topping outlines, one a letter, so colour is never the only sign. Unit radius. */
const SHAPES = [
  null,                                                               // A round slice
  poly(4, 1.18, -45),                                                 // B square
  poly(3, 1.34).map(([x, y]) => [x, y + 0.2]),                        // C triangle
  poly(4, 1.18),                                                      // D diamond
  poly(6, 1.06, 0),                                                   // E hexagon
  poly(5, 1.12),                                                      // F pentagon
  [[-1.12, -0.72], [1.12, -0.72], [0.72, 0.8], [-0.72, 0.8]],         // G tub
  poly(8, 1.06, 22.5),                                                // H octagon
  [[-0.88, -0.88], [0.88, -0.88], [0.88, 0.35], [0, 1.08], [-0.88, 0.35]], // I shield
  [[-1.12, 0.72], [-0.72, -0.82], [0.72, -0.82], [1.12, 0.72]],       // J mound
];
const TOPPING_TONES = [1, 3, 4];

/** One topping: its shape, its tone, its letter. `off` = not on the shelf (a dashed place). */
function topping(x, y, v, r, size, off = false) {
  const i = ALL.indexOf(v), col = tone(TOPPING_TONES[i % TOPPING_TONES.length]), pts = SHAPES[i];
  const style = off
    ? 'fill:none;stroke:var(--sim-label-muted);stroke-width:1.5;stroke-dasharray:4 4;stroke-linejoin:round;opacity:0.6'
    : `fill:${blend(col, 38)};stroke:${col};stroke-width:2.5;stroke-linejoin:round`;
  const shape = pts
    ? `<polygon points="${pts.map(([a, b]) => `${f1(x + a * r)},${f1(y + b * r)}`).join(' ')}" style="${style}"/>`
    : circle(x, y, r, style);
  return shape + (off ? '' : C.label(x, y + size * 0.36, v, { size, weight: 800 }));
}

/** Where r toppings sit on a pizza of radius R. */
const seats = (x, y, R, r) => (r === 2 ? poly(2, R * 0.43, 180) : poly(r, R * 0.51)).map(([a, b]) => ({ x: x + a, y: y + b }));

/** A flat pizza, seen from above. o: from(v) = where each topping flies from, m, d, size, t. */
function pizza(x, y, R, r, items, o = {}) {
  const crust = tone(C.TONE.filled);
  let svg = circle(x, y, R, `fill:${blend(crust, 50)};stroke:${crust};stroke-width:2.5`) + circle(x, y, R * 0.87, `fill:${blend(crust, 14)}`);
  for (const [a, b] of poly(6, R * 0.87, -60).slice(0, 3)) {
    svg += `<path d="M${f1(x - a)} ${f1(y - b)}L${f1(x + a)} ${f1(y + b)}" style="stroke:${blend(crust, 32)};stroke-width:1.5;fill:none"/>`;
  }
  const t = o.t ?? R * 0.35, size = o.size ?? 16;
  let top = '';
  seats(x, y, R, r).forEach((p, i) => {
    if (i < items.length) {
      const one = topping(p.x, p.y, items[i], t, size);
      top += o.from ? C.fly(one, o.from(items[i]), p, o.m, { d: (o.d ?? 0.15) + i * 0.28 }) : one;
    } else top += circle(p.x, p.y, t, 'fill:none;stroke:var(--sim-label-muted);stroke-width:2;stroke-dasharray:5 5');
  });
  return svg + top;
}

/** An empty plate in the window of the closed shop. */
const plate = (x, y, R) => [R, R * 0.74]
  .map((q) => circle(x, y, q, `fill:none;stroke:${blend('var(--sim-label-muted)', 60)};stroke-width:2`)).join('');

/** Stage geometry. side: 660 x 385, phone: 312 wide. */
const SIDE = {
  W: 660, H: 385, tray: [3, 3, 356, 184], head: [22, 35], size: 21, cell: [65, 62], at: [50, 82], t: 25, ts: 21,
  big: [516, 100, 96], bt: 30, bs: 25, shop: [3, 207, 654, 175], awn: 26, scallop: 12,
  count: [94, 312, 60], word: [94, 349], small: [228, 330, 432], sy: 313, sR: 49, st: 18, ss: 19, more: [568, 294], plates: [258, 392, 526],
};
const PHONE = {
  W: 312, H: 304, tray: [1, 1, 192, 130], head: [11, 25], size: 16, cell: [36.5, 46], at: [24, 59], t: 14.2, ts: 16,
  big: [253, 66, 57], bt: 19, bs: 18, shop: [1, 142, 310, 160], awn: 18, scallop: 9,
  count: [38, 207, 36], word: [78, 203], small: [34, 92, 150], sy: 260, sR: 28, st: 11, ss: 16, more: [242, 244], plates: [56, 156, 256],
};
const trayPt = (G, i) => ({ x: G.at[0] + (i % 5) * G.cell[0], y: G.at[1] + Math.floor(i / 5) * G.cell[1] });

/** The shop front: a striped awning over the window. */
function shopFront(G, good) {
  const [x, y, w, h] = G.shop, n = 12, sw = w / n, c = tone(C.TONE.joined);
  let svg = box(x, y, w, h, 12, `fill:var(--sim-bg-surface);stroke:${good ? 'var(--sim-good)' : 'var(--sim-stroke)'};stroke-width:${good ? 4 : 2}`);
  for (let i = 0; i < n; i++) {
    const a = x + i * sw, b = a + sw, d = y + G.awn;
    svg += `<path d="M${f1(a)} ${f1(y)}H${f1(b)}V${f1(d)}Q${f1(a + sw / 2)} ${f1(d + G.scallop * 1.6)} ${f1(a)} ${f1(d)}Z"`
      + ` style="fill:${i % 2 ? 'var(--sim-bg-surface)' : blend(c, 55)};stroke:${c};stroke-width:1.5;stroke-linejoin:round"/>`;
  }
  return svg;
}

const CSS = `
.gm.ps { padding: 10px 16px 10px 10px; gap: 0; }
.ps .ps-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 660px minmax(0, 1fr); gap: 22px; align-items: start; }
.ps .ps-stage svg { display: block; overflow: visible; }
.ps .ps-side { display: flex; flex-direction: column; gap: 18px; padding-top: 6px; min-width: 0; }
.ps .kicker { display: flex; align-items: center; gap: 8px; }
.ps h2 { font-size: 30px; margin-top: 4px; }
.ps h2 b { white-space: nowrap; }
.ps .sub { font-size: 19px; font-weight: 700; }
.ps .ps-dot { width: 17px; height: 17px; border-radius: 50%; border: 2.5px solid var(--sim-stroke); background: var(--sim-bg-surface); }
.ps .ps-dot[data-s="now"] { border-color: var(--sim-accent); }
.ps .ps-dot[data-s="won"] { border-color: var(--sim-good); background: var(--sim-good); }
.ps .ps-act { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.ps .ps-set { width: 100%; display: flex; align-items: center; gap: 10px; }
.ps .ps-step { width: 60px; font-size: 28px; font-weight: 800; padding: 0; }
.ps .ps-step:disabled { opacity: 0.38; cursor: default; }
.ps .ps-n { min-width: 46px; text-align: center; font: 800 36px/1 var(--sim-font-display, var(--sim-font)); }
.ps .ps-word { font-size: 17px; font-weight: 700; color: var(--sim-label-muted); }
.gm.ps .ps-go { width: 100%; min-height: 52px; border: 0; font-size: 19px; font-weight: 800; background: var(--sim-accent); color: var(--sim-ink-on-accent, var(--sim-bg-deep));
                box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label)); }
.ps .ps-say { margin: 0; font-size: 18px; font-weight: 700; line-height: 1.34; padding: 7px 12px;
              min-height: calc(5.36em + 20px);   /* four lines: no message moves the board */
              border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border); border-left: 8px solid var(--sim-stroke); }
.ps .ps-say[data-tone="good"] { border-left-color: var(--sim-good); }
.ps .ps-say[data-tone="bad"] { border-left-color: var(--sim-bad); }
.gm.ps .ps-math { display: block; font-size: 21px; font-weight: 800; white-space: nowrap; }
.gm.ps .ps-math sup, .gm.ps .ps-math sub { font-size: 16px; }

/* Phone: the order, then the buttons and the verdict (in view under the thumb), then the shop. */
.sim-dom-root--portrait .gm.ps { padding: 2px 4px 6px; }
.sim-dom-root--portrait .ps .ps-main { display: flex; flex-direction: column; align-items: stretch; gap: 6px; }
.sim-dom-root--portrait .ps .ps-side { order: 0; gap: 6px; padding-top: 0; }
.sim-dom-root--portrait .ps .ps-stage { order: 1; align-self: center; }
.sim-dom-root--portrait .ps .kicker { display: flex; font-size: 15px; }
.sim-dom-root--portrait .ps .ps-dot { width: 14px; height: 14px; }
.sim-dom-root--portrait .ps h2 { font-size: 21px; margin: 0; }
.sim-dom-root--portrait .ps .sub { font-size: 16px; }
.sim-dom-root--portrait .ps .ps-act { flex-wrap: nowrap; gap: 6px; }
.sim-dom-root--portrait .ps .ps-set { width: auto; flex: none; gap: 4px; }
.sim-dom-root--portrait .ps .ps-step { width: 48px; }
.sim-dom-root--portrait .ps .ps-n { min-width: 34px; font-size: 28px; }
.sim-dom-root--portrait .ps .ps-word { display: none; }
.sim-dom-root--portrait .gm.ps .ps-go { flex: 1 1 auto; width: auto; min-width: 0; padding: 6px 4px; font-size: 17px; }
.sim-dom-root--portrait .ps .ps-say { font-size: 16px; line-height: 1.25; padding: 5px 9px; border-left-width: 6px; min-height: calc(5em + 16px); }
.sim-dom-root--portrait .gm.ps .ps-math { font-size: 18px; }
.sim-dom-root--portrait .gm.ps .ps-math sup, .sim-dom-root--portrait .gm.ps .ps-math sub { font-size: 15px; }
`;

export class PizzaShopGameScene extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Three orders: one for pizzas with 2 different toppings, then two for pizzas with 3 different toppings. Set the number of toppings on the shelf so that exactly that many different pizzas can be made. The order of the toppings does not matter.' } };
  static ARIA_LABEL = 'Pizza shop with three orders. Each order gives how many different toppings go on a pizza and how many different pizzas are needed. Set the number of toppings on the shelf with the minus and plus buttons, from 2 to 10, then press Open shop. The shop shows how many pizzas can be made and says whether that is too many, too few, or exact.';

  async setup() {
    await super.setup();
    mountGame(this, { css: SIM_LOOK_DOM_CSS + SIM_SVG_CSS + C.COUNT_CAST_CSS + CSS, check: false, html: this._skeleton(), onResize: () => this._refit() });
    // The board is the shop and nothing else: the game's chrome keeps the mascot.
    this.quill?.destroy();
    this.quill = null;
    this._scaleWrap?.classList.remove('gm-quill');
    this._onClickFn = (e) => {
      const b = e.target.closest?.('button[data-act]');
      if (b && !b.disabled) this._act(b.dataset.act);
      else if (e.target.closest?.('.ps-stage')) this._paintStage(this._play(this._shown ? 'open' : 'land'));
    };
    this.root.querySelector('.ps')?.addEventListener('click', this._onClickFn);
    this._resetGame();
    this._wasPortrait = this._portrait();
    this._paint(this._play('land'));
  }

  resetChallenge() { super.resetChallenge?.(); this._resetGame(); this._paint(this._play('land')); }

  _resetGame() {
    this._round = 0;
    this._won = ROUNDS.map(() => false);
    this._n = START;
    this._shown = null;
  }

  _skeleton() {
    const btn = (act, text, aria, cls) => `<button type="button" class="tap btn ${cls}" data-act="${act}"${aria ? ` aria-label="${aria}"` : ''}>${text}</button>`;
    return '<div class="gm ps sl-backdrop"><div class="ps-main">'
      + '<div class="ps-stage sv-stage"></div>'
      + '<div class="ps-side">'
      + `<div class="gm-head"><p class="kicker"><span class="ps-k"></span>${ROUNDS.map(() => '<span class="ps-dot" aria-hidden="true"></span>').join('')}</p>`
      + '<h2 class="ps-title" aria-live="polite"></h2><p class="sub ps-sub"></p></div>'
      + '<div class="ps-act"><div class="ps-set">'
      + btn('less', MINUS, 'One topping fewer on the shelf', 'ps-step')
      + '<span class="ps-n" aria-live="polite"></span>'
      + btn('more', '+', 'One topping more on the shelf', 'ps-step')
      + '<span class="ps-word">on the shelf</span></div>'
      + btn('go', 'Open shop', '', 'ps-go')
      + '</div><p class="ps-say" aria-live="polite"></p>'
      + '</div></div></div>';
  }

  /* ---- state ------------------------------------------------------------ */

  _portrait() { return !!this.root?.classList.contains('sim-dom-root--portrait'); }

  _refit() {
    if (this._portrait() === this._wasPortrait) return;
    this._wasPortrait = this._portrait();
    this._paintStage();
  }

  _act(a) {
    if (a === 'less') this.setN(this._n - 1);
    else if (a === 'more') this.setN(this._n + 1);
    else if (!this._won[this._round]) this.open();
    else if (this._round < ROUNDS.length - 1) this._next();
    else this.resetChallenge();
  }

  setN(v) {
    if (this._won[this._round]) return this.testState();
    const n = Math.max(MIN, Math.min(MAX, v));
    if (n !== this._n) {
      const before = this._n;
      this._n = n;
      this._shown = null;
      this._paint(this._play('shelf', { before }));
    }
    return this.testState();
  }

  _judge() {
    const R = ROUNDS[this._round], n = this._n, count = C.nCr(n, R.r);
    const made = n < R.r ? 0 : count;
    if (made === R.target) return { kind: 'right', count: made };
    if (made > R.target) return { kind: 'many', count: made };
    const slip = made > 0 && n !== START && orderSlips(R).includes(n);
    return { kind: slip ? 'order' : 'few', count: made };
  }

  open() {
    if (this._won[this._round]) return this.testState();
    this._shown = this._judge();
    if (this._shown.kind === 'right') this._won[this._round] = true;
    this._paint(this._play('open'));
    if (this._won.every(Boolean)) finishGame(this);
    return this.testState();
  }

  _next() {
    this._round++;
    this._n = START;
    this._shown = null;
    this._paint(this._play('land'));
  }

  /** Only the whole game is a win. */
  checkObjective() { return this._won?.every(Boolean) ? { ok: true } : null; }

  testState() {
    const R = ROUNDS[this._round];
    return { round: this._round + 1, r: R.r, target: R.target, n: this._n, shown: this._shown?.count ?? null, last: this._shown?.kind ?? null,
      won: this._won.slice(), done: this._won.every(Boolean) };
  }

  /* ---- paint ------------------------------------------------------------ */

  _play(kind, o = {}) { return reducedMotion() ? null : { kind, ...o, m: { t: 0 } }; }

  _paint(play) {
    const $ = (s) => this.root?.querySelector(s);
    if (!$('.ps')) return;
    const R = ROUNDS[this._round], won = this._won[this._round], done = this._won.every(Boolean), last = this._round === ROUNDS.length - 1;
    $('.ps-k').textContent = `Order ${this._round + 1} of ${ROUNDS.length}`;
    this.root.querySelectorAll('.ps-dot').forEach((el, i) => { el.dataset.s = this._won[i] ? 'won' : i === this._round ? 'now' : ''; });
    $('.ps-title').innerHTML = done ? 'All three orders served' : `Make exactly <b>${R.target} pizzas</b>`;
    $('.ps-sub').textContent = `${R.r} different toppings on each`;
    $('.ps-n').textContent = this._n;
    $('[data-act="less"]').disabled = won || this._n <= MIN;
    $('[data-act="more"]').disabled = won || this._n >= MAX;
    $('.ps-go').textContent = !won ? 'Open shop' : last ? 'Play again' : 'Next order';
    this._paintSay();
    this._paintStage(play);
  }

  _paintSay() {
    const el = this.root.querySelector('.ps-say'), S = this._shown, R = ROUNDS[this._round];
    let t = '', say = 'Set the shelf, then open the shop.';
    if (S?.kind === 'right') {
      t = 'good';
      say = `Exactly ${pl(S.count, 'pizza')} from ${this._n} toppings.${this._won.every(Boolean) ? ' Each group of toppings was counted once.' : ''}`
        + methodLine(this._n, R.r);
    } else if (S?.kind === 'order') {
      t = 'bad';
      const abc = ALL.slice(0, R.r), bac = [abc[1], abc[0], ...abc.slice(2)];
      say = `Too few: ${pl(S.count, 'pizza')}. If you counted with order, you would get ${C.nPr(this._n, R.r)}. `
        + `But ${abc.join('')} and ${bac.join('')} are one pizza.`;
    } else if (S) {
      t = 'bad';
      const by = Math.abs(R.target - S.count);
      say = S.kind === 'many' ? `Too many: ${pl(S.count, 'pizza')}, ${by} more than the order.`
        : `Too few: ${pl(S.count, 'pizza')}, ${by} fewer than the order.`;
      if (!S.count) say += ` A pizza needs ${R.r} different toppings.`;
    }
    el.dataset.tone = t;
    el.innerHTML = say;   // only this scene's own words and computed numbers
  }

  _paintStage(play) {
    const host = this.root?.querySelector('.ps-stage');
    if (!host) return;
    const phone = this._portrait(), G = phone ? PHONE : SIDE, R = ROUNDS[this._round], n = this._n, S = this._shown;
    const F = C.frame({ W: phone ? 312 : 528, portrait: phone }), m = play?.m ?? null, kind = play?.kind;
    const onShelf = ALL.slice(0, n), first = onShelf.slice(0, R.r);

    let svg = box(...G.tray, 16, `fill:${blend(tone(C.TONE.option), 10)};stroke:${blend(tone(C.TONE.option), 50)};stroke-width:2`);
    svg += C.label(G.head[0], G.head[1], `shelf: ${pl(n, 'topping')}`, { size: G.size, anchor: 'start', weight: 800 });
    ALL.forEach((v, i) => {
      const p = trayPt(G, i), one = topping(p.x, p.y, v, G.t, G.ts, i >= n);
      svg += kind === 'shelf' && i < n && i >= play.before ? C.pop(one, m) : one;
    });

    // The pizza on the counter: one choice of r toppings from this shelf.
    const [bx, by, bR] = G.big;
    const lands = kind === 'land' || (kind === 'shelf' && (Math.min(play.before, R.r) !== Math.min(n, R.r)));
    const good = S?.kind === 'right';
    svg += shopFront(G, good);

    if (!S) {
      svg += G.plates.map((x) => plate(x, G.sy, G.sR)).join('');
      svg += C.label(G.count[0], G.count[1], '?', { size: G.count[2], ...NUM, tone: 'muted' });
      svg += phone
        ? C.label(G.word[0], G.word[1], 'different pizzas', { size: 17, anchor: 'start', tone: 'muted', weight: 700 })
        : C.label(G.word[0], G.word[1], 'pizzas', { size: G.size, tone: 'muted', weight: 700 });
    } else {
      const open = kind === 'open' ? m : null;
      const [cx, cy, cs] = G.count;
      svg += C.countTo(cx, cy, S.count, open, { size: cs, ...NUM, tone: good ? 'good' : null, d: 0.1, dur: 0.6 });
      // A number on the way is no claim: its word arrives with the final value.
      svg += C.appear(phone
        ? C.label(G.word[0], G.word[1], `different pizza${S.count === 1 ? '' : 's'}`, { size: 17, anchor: 'start', weight: 700 })
        : C.label(G.word[0], G.word[1], `pizza${S.count === 1 ? '' : 's'}`, { size: G.size, weight: 700 }), open, { d: 0.7, dur: 0.3 });
      const from = { x: bx, y: by };
      const small = (x, items, i) => C.fly(pizza(x, G.sy, G.sR, R.r, items, { t: G.st, size: G.ss }), from, { x, y: G.sy }, open, { d: 0.15 + i * 0.3 });
      if (S.kind === 'order') {
        const [a, , c] = G.small, swapped = [first[1], first[0], ...first.slice(2)];
        svg += small(a, first, 0) + small(c, swapped, 1);
        svg += C.pop(C.label((a + c) / 2, G.sy + 13, '=', { size: phone ? 32 : 42, weight: 800 }), open, { d: 1 });
        svg += C.pop(C.label(G.more[0], G.sy + 6, 'one pizza', { size: phone ? 18 : 24, weight: 800 }), open, { d: 1.15 });
      } else if (S.count) {
        const show = C.selections(onShelf, R.r).slice(0, G.small.length);
        svg += show.map((items, i) => small(G.small[i], items, i)).join('');
        if (S.count > show.length) svg += C.appear(C.more(G.more[0], G.more[1], S.count - show.length, { f: phone ? { ...F, small: 16 } : F }).svg, open, { d: 1.2 });
      }
    }
    // Last, so the toppings and the new pizzas pass over the shop and not under it.
    svg += pizza(bx, by, bR, R.r, first, { t: G.bt, size: G.bs, from: lands ? (v) => trayPt(G, ALL.indexOf(v)) : null, m });

    host.innerHTML = `<svg viewBox="0 0 ${G.W} ${G.H}" width="${G.W}" height="${G.H}" role="img"`
      + ` aria-label="${n} toppings on the shelf, ${R.r} on the pizza. ${S ? `${S.count} different pizzas can be made.` : 'The shop is closed.'}">${svg}</svg>`;
  }
}
