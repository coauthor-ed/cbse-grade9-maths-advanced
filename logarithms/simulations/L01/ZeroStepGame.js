/**
 * ZeroStepGame - L01 mini-game (blk-l01-s07), GameFrame board. The times-10 ruler runs from step -4 to step 10,
 * each tick labelled 10^k with its step number. Each round deals a number card (words + digits); drag it onto its
 * exact step: count the zeros, or count the steps left of 1. Five rounds: 1,000 (3), 1,00,000 (5), 1,00,00,000 (7),
 * 0.001 m (-3), 0.01 (-2). Then your class (40, step 1.602) and India (140 crore, step 9.146) land on the same ruler.
 * Input: drag the card (it snaps to the nearest step, which lights while you drag), tap a step, or arrow keys + Enter.
 * Landscape: the kit powers ruler, horizontal. Phone (320 wide): the same ruler drawn upright, so every step keeps
 * its number and a finger-sized gap (15 steps across 320 px would be 18 px apart).
 * Win path for a drive: tap [data-region="step-3"], then step-5, step-7, step-m3, step-m2 (or dropOn(k)).
 * Colours are tokens only. ASCII only. No frame loop: every motion is a one-shot CSS animation.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS, chip, cushionCircle, stroke } from 'simulations/base/kit/SimSvg.js';
import { applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { powersRuler, powerMarkerSvg, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { logRuler } from '../shared/LogCast.js';

const MIN = -4, MAX = 10;
const MINUS = '\u2212';
const ROUNDS = [
  { key: 3, name: 'one thousand', value: '1,000', why: '1,000 has 3 zeros: step 3.' },
  { key: 5, name: 'one lakh', value: '1,00,000', why: '1,00,000 has 5 zeros: step 5.' },
  { key: 7, name: 'one crore', value: '1,00,00,000', why: '1,00,00,000 has 7 zeros: step 7.' },
  { key: -3, name: 'a millimetre', value: '0.001 m', why: '0.001 is 3 steps left of 1: step \u22123.' },
  { key: -2, name: 'one-hundredth', value: '0.01', why: '0.01 is 2 steps left of 1: step \u22122.' },
];
const CLASS_K = Math.log10(40);        // 1.602
const INDIA_K = Math.log10(1.4e9);     // 9.146
const num = (k) => (k < 0 ? MINUS + -k : String(k));
const region = (k) => `step-${k < 0 ? 'm' + -k : k}`;

const CSS = `
.gm.zs { gap: 8px; padding: 12px 18px; }
.zs .zs-top { display: flex; align-items: center; gap: 16px; }
.zs .zs-top h2 { margin: 0; white-space: nowrap; }
.zs .zs-say { flex: 1 1 auto; margin: 0; min-height: 30px; display: flex; align-items: center; font-size: 17px; font-weight: 700; line-height: 1.3;
              color: var(--sim-label-muted); padding: 2px 12px; border-left: 6px solid var(--sim-stroke); }
.zs .zs-say[data-tone="good"] { color: var(--sim-label); border-left-color: var(--sim-good); }
.zs .zs-say[data-tone="bad"] { color: var(--sim-label); border-left-color: var(--sim-bad); }
.zs .zs-pips { display: flex; align-items: center; gap: 6px; flex: none; }
.zs .zs-pip { width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; font: 800 17px/1 var(--sim-font);
              background: var(--sim-bg-surface); color: var(--sim-label-muted); border: calc(2px * var(--look-rim, 1)) solid var(--sim-stroke); }
.zs .zs-pip[data-s="won"] { background: var(--sim-good); color: var(--sim-ink-on-good, var(--sim-bg-deep)); border-color: var(--sim-good); }
.zs .zs-pip[data-s="now"] { border-color: var(--sim-accent); color: var(--sim-accent); }
.zs .zs-count { font: 800 17px/1.1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label-muted); white-space: nowrap; margin-left: 4px; }

.zs .zs-stage { position: relative; flex: none; outline: none; }
.zs .zs-stage:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; border-radius: var(--sim-radius-md); }
.zs .zs-paint { position: absolute; inset: 0; }
.zs .zs-paint > svg { display: block; overflow: visible; }
.zs .zs-hit { cursor: pointer; }
.zs .zs-card { position: absolute; transform: translate(-50%, -50%); z-index: 2; touch-action: none; cursor: grab; user-select: none;
               display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; min-width: 168px; padding: 7px 18px 8px;
               border-radius: var(--sim-radius-lg); background: var(--sim-series-1); color: var(--sim-ink-on-1, var(--sim-bg-deep));
               box-shadow: 0 calc(5px * var(--look-lip, 1)) 0 color-mix(in oklab, var(--sim-series-1) 55%, var(--sim-label)); }
.zs .zs-card[data-drag="1"] { cursor: grabbing; box-shadow: 0 10px 18px color-mix(in oklab, var(--sim-label) 28%, transparent); }
.zs .zs-card[data-in="1"] { animation: zs-in 0.45s var(--look-spring, cubic-bezier(0.34, 1.56, 0.64, 1)) both; }
.zs .zs-card[hidden] { display: none; }
.zs .zs-card b { font: 800 18px/1.15 var(--sim-font); white-space: nowrap; }
.zs .zs-card span { font: 800 22px/1.1 var(--sim-font-display, var(--sim-font)); font-variant-numeric: tabular-nums; white-space: nowrap; }
@keyframes zs-in { from { opacity: 0; scale: 0.7; } to { opacity: 1; scale: 1; } }
.zs .zs-sup { font-size: 15px; }
@media (prefers-reduced-motion: reduce) { .zs .zs-card { animation: none !important; } }

.sim-dom-root--portrait .gm.zs { padding: 4px 4px 8px; gap: 6px; }
.sim-dom-root--portrait .zs .zs-top { flex-direction: column; align-items: stretch; gap: 6px; }
.sim-dom-root--portrait .zs .zs-top h2 { text-align: center; }
.sim-dom-root--portrait .zs .zs-pips { justify-content: center; }
.sim-dom-root--portrait .zs .zs-say { order: 3; min-height: 46px; font-size: 16px; }
.sim-dom-root--portrait .zs .zs-card { min-width: 150px; padding: 6px 12px 7px; }
.sim-dom-root--portrait .zs .zs-card b { font-size: 17px; }
.sim-dom-root--portrait .zs .zs-card span { font-size: 20px; }
`;

export class ZeroStepGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Drag each number onto its exact step of the times-10 ruler. Win all five rounds.' } };
  static ARIA_LABEL = 'A times-10 ruler from step minus 4 to step 10; each step multiplies by 10. Each round deals a number card: '
    + 'one thousand, one lakh, one crore, a millimetre (0.001 m) and one-hundredth (0.01). Drag the card onto its exact step, '
    + 'tap a step, or use the arrow keys and Enter. At the end your class (40) and India (140 crore) land on the same ruler.';

  async setup() {
    await super.setup();
    mountGame(this, {
      css: SIM_SVG_CSS + POWERS_RULER_CSS + CSS,
      check: false,
      html: this._skeleton(),
      onResize: () => this._fit(),
    });
    // One Quill only: mini-game@1 draws him in its footer, so the frame's corner Quill goes.
    this.quill?.destroy?.(); this.quill = null; this._scaleWrap?.classList.remove('gm-quill');
    const stage = this._q('.zs-stage'), card = this._q('.zs-card');
    this._down = (e) => this._grab(e);
    this._move = (e) => this._drag(e);
    this._up = (e) => this._drop(e);
    this._click = (e) => {
      if (performance.now() - (this._dropAt ?? -1e9) < 350) return;   // the click that ends a drag is not a tap
      const t = e.target.closest?.('[data-region]');
      if (t && t.dataset.region.startsWith('step-')) this.dropOn(Number(t.dataset.k));
    };
    this._keys = (e) => this._key(e);
    card?.addEventListener('pointerdown', this._down);
    card?.addEventListener('pointermove', this._move);
    card?.addEventListener('pointerup', this._up);
    card?.addEventListener('pointercancel', this._up);
    stage?.addEventListener('click', this._click);
    stage?.addEventListener('keydown', this._keys);
    this._resetGame();
    this._paintAll(true);
  }

  destroy() {
    const stage = this._q('.zs-stage');
    stage?.removeEventListener('keydown', this._keys);
    super.destroy();
  }

  resetChallenge() { super.resetChallenge?.(); this._resetGame(); this._paintAll(true); }

  _resetGame() {
    this._round = 0;
    this._won = [];
    this._wrong = null;
    this._say = null;
    this._done = false;
    this._hold = null;      // { k } while a drag or the keyboard holds the card over step k
  }

  _skeleton() {
    const pips = ROUNDS.map((_, i) => `<span class="zs-pip" aria-hidden="true">${i + 1}</span>`).join('');
    return '<div class="gm zs">'
      + '<div class="zs-top"><h2>The times-10 ruler</h2><p class="zs-say" aria-live="polite"></p>'
      + `<div class="zs-pips">${pips}<span class="zs-count" aria-live="polite"></span></div></div>`
      + '<div class="zs-stage sv-stage" tabindex="0" role="application" aria-label="The times-10 ruler. Left and right (or up and down) arrows move the card one step; Enter drops it.">'
      + '<div class="zs-paint"></div>'
      + '<div class="zs-card" role="img"><b></b><span></span></div></div>'
      + '</div>';
  }

  _q(sel) { return this.root?.querySelector(sel); }

  _portrait() { return !!this.root?.classList.contains('sim-dom-root--portrait'); }

  /* ---- geometry ----------------------------------------------------------- */

  /**
   * Landscape: the kit powers ruler across the stage. Phone: the same ruler's steps, drawn upright (10 at the top);
   * pr maps a step to a distance along the ruler, and pos(k) turns it into stage x, y.
   */
  _lay() {
    const P = this._portrait();
    const box = this._q('.zs-stage');
    const W = box?.clientWidth || (P ? 312 : 1064);
    if (!P) {
      const H = 290;
      const pr = powersRuler({ rect: { x: 0, y: 0, w: W, h: H }, at: 0.56, base: 10, kMin: MIN, kMax: MAX, labels: 'pow', zone: false, pad: 40, labelSize: 20 });
      // One world: steps 0 and 1 read 1 and 10 (as on the phone ruler), the rest 10^k.
      pr.ticks = pr.ticks.map((t) => (t.v === 0 ? { ...t, label: '1' } : t.v === 1 ? { ...t, label: '10' } : t));
      const gap = pr.x(1) - pr.x(0);
      return {
        P, W, H, pr, gap, lineY: pr.y,
        pos: (k) => ({ x: pr.x(k), y: pr.y }),
        stepAt: (x) => pr.snap(x),
        home: { x: pr.x(3.5), y: 54 },   // a straight drop snaps to step 4: no round's answer
        hover: (k) => ({ x: pr.x(k), y: pr.y - 72 }),
      };
    }
    const top = 128, gap = 32, H = top + (MAX - MIN) * gap + 66;
    const pr = powersRuler({ rect: { x: 0, y: 0, w: (MAX - MIN) * gap, h: 10 }, base: 10, kMin: MIN, kMax: MAX, zone: false, pad: 0 });
    const lineX = 104;
    const yOf = (k) => top + pr.x1 - pr.x(k);
    return {
      P, W, H, pr, gap, lineX,
      pos: (k) => ({ x: lineX, y: yOf(k) }),
      stepAt: (_x, y) => Math.max(MIN, Math.min(MAX, Math.round(MAX - (y - top) / gap))),
      home: { x: W / 2, y: 52 },
      hover: (k) => ({ x: 222, y: yOf(k) }),
    };
  }

  /** Pointer to design px: GameFrame scales the whole board, so client px are divided by the stage's scale. */
  _local(e) {
    const st = this._q('.zs-stage'), r = st.getBoundingClientRect();
    const s = r.width / (st.clientWidth || r.width);
    return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s };
  }

  /* ---- input ------------------------------------------------------------- */

  _grab(e) {
    if (this._done) return;
    e.preventDefault();
    this._q('.zs-card').setPointerCapture?.(e.pointerId);
    const L = this._lay(), p = this._local(e);
    const c = this._cardAt(L);
    this._hold = { k: null, dx: p.x - c.x, dy: p.y - c.y, x: c.x, y: c.y, moved: false, sx: p.x, sy: p.y };
    this._wrong = null;
    this._paintCard(L);
  }

  _drag(e) {
    const h = this._hold;
    if (!h || h.kb) return;
    const L = this._lay(), p = this._local(e);
    h.x = Math.max(20, Math.min(L.W - 20, p.x - h.dx));
    h.y = Math.max(20, Math.min(L.H - 10, p.y - h.dy));
    if (Math.hypot(p.x - h.sx, p.y - h.sy) > 8) h.moved = true;
    // Landscape: the card snaps once it is down near the ruler. Phone: the card's centre row picks the step.
    const near = L.P ? true : h.y > L.lineY - 130;
    const k = h.moved && near ? L.stepAt(h.x, h.y) : null;
    if (k !== h.k) { h.k = k; this._paintRuler(L); }
    this._paintCard(L);
  }

  _drop() {
    const h = this._hold;
    if (!h || h.kb) return;
    this._hold = null;
    this._dropAt = performance.now();
    if (h.k != null && h.moved) this.dropOn(h.k);
    else this._paintAll(false);
  }

  _key(e) {
    if (this._done) return;
    const L = this._lay();
    const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (dir) {
      const k0 = this._hold?.kb ? this._hold.k : (dir > 0 ? -1 : 3);
      const k = Math.max(MIN, Math.min(MAX, k0 + dir));
      this._hold = { kb: true, k };
      this._wrong = null;
      this._paintRuler(L); this._paintCard(L);
      e.preventDefault();
    } else if ((e.key === 'Enter' || e.key === ' ') && this._hold?.kb) {
      const k = this._hold.k;
      this._hold = null;
      this.dropOn(k);
      e.preventDefault();
    } else if (e.key === 'Escape' && this._hold) {
      this._hold = null; this._paintAll(false);
    }
  }

  /** Drop the round's card on step k: right wins the round, wrong sends it home with a cross on that step. */
  dropOn(k) {
    if (this._done || !Number.isInteger(k) || k < MIN || k > MAX) return this.testState();
    this._hold = null;
    const R = ROUNDS[this._round];
    if (k === R.key) {
      this._won.push(k);
      this._wrong = null;
      this._say = { tone: 'good', text: `Round won. ${R.why}` };
      this._round += 1;
      if (this._round >= ROUNDS.length) {
        this._done = true;
        this._say = { tone: 'good', text: 'All five placed. Your class (40) sits between step 1 and step 2; India (140 crore) between step 9 and step 10.' };
      }
    } else {
      this._wrong = k;
      this._say = { tone: 'bad', text: `Not that step: try again. ${R.value} is not at step ${num(k)}.` };
    }
    this._paintAll(k === R.key);
    if (this._done) finishGame(this);
    return this.testState();
  }

  checkObjective() { return this._done ? { ok: true } : null; }

  testState() {
    return { round: this._round, wonCount: this._won.length, won: this._won.slice(), keys: ROUNDS.map((r) => r.key),
      key: this._done ? null : ROUNDS[this._round].key, wrong: this._wrong, done: this._done, say: this._say?.text ?? null };
  }

  /* ---- paint -------------------------------------------------------------- */

  _fit() {
    const w = this._q('.zs-stage')?.clientWidth ?? 0;
    if (w && w !== this._fitW) { this._fitW = w; this._paintAll(false); }
  }

  _paintAll(fresh) {
    if (!this._q('.zs')) return;
    const L = this._lay();
    this._paintHead();
    this._paintRuler(L);
    this._paintCard(L, fresh);
  }

  _paintHead() {
    this.root.querySelectorAll('.zs-pip').forEach((el, i) => {
      el.dataset.s = i < this._won.length ? 'won' : (!this._done && i === this._round ? 'now' : '');
    });
    this._q('.zs-count').textContent = this._done ? 'all five' : `round ${this._round + 1} of 5`;
    const say = this._q('.zs-say');
    const s = this._say ?? { tone: 'calm', text: 'Count the zeros, or count the steps left of 1. Then drag the card onto its step.' };
    say.dataset.tone = s.tone;
    say.textContent = s.text;
  }

  _cardAt(L) {
    if (this._hold && !this._hold.kb && this._hold.x != null) return { x: this._hold.x, y: this._hold.y };
    if (this._hold?.kb) return L.hover(this._hold.k);
    return L.home;
  }

  _paintCard(L, fresh = false) {
    const el = this._q('.zs-card');
    if (!el) return;
    el.hidden = this._done;
    if (this._done) return;
    const R = ROUNDS[this._round], c = this._cardAt(L);
    el.style.left = `${c.x.toFixed(1)}px`;
    el.style.top = `${c.y.toFixed(1)}px`;
    el.dataset.drag = this._hold ? '1' : '0';
    if (fresh) { el.dataset.in = '0'; void el.offsetWidth; el.dataset.in = '1'; }
    el.querySelector('b').textContent = R.name;
    el.querySelector('span').textContent = R.value;
    el.setAttribute('aria-label', `Round ${this._round + 1}: ${R.name}, ${R.value}`);
  }

  _paintRuler(L) {
    const box = this._q('.zs-stage'), paint = this._q('.zs-paint');
    if (!box || !paint) return;
    box.style.height = `${L.H}px`;
    const target = this._hold?.k ?? null;
    const out = L.P ? this._upright(L, target) : this._flat(L, target);
    paint.innerHTML = `<svg viewBox="0 0 ${L.W} ${L.H}" width="${L.W}" height="${L.H}" aria-hidden="true">${out.svg}</svg><div class="sv-over">${out.over}</div>`;
    applyToneInks(this.root);
  }

  /** The cross over a missed step, the badge on a won one, the dashed guide to the step the card would land on. */
  _marks(L) {
    let svg = '';
    for (const k of this._won) {
      const { x, y } = L.pos(k);
      svg += cushionCircle(x, y, 14, 'var(--sim-good)')
        + `<path d="M${x - 6.5} ${y}l4.5 5 8.5 -10" ${stroke('var(--sim-ink-on-good, var(--sim-bg-deep))', 3.4)}/>`;
    }
    if (this._wrong != null) {
      const p = L.pos(this._wrong), s = 7;
      const x = L.P ? p.x + 34 : p.x, y = L.P ? p.y : p.y - 30;
      svg += `<path d="M${x - s} ${y - s}l${2 * s} ${2 * s}M${x + s} ${y - s}l${-2 * s} ${2 * s}" ${stroke('var(--sim-bad)', 3.6)}/>`;
    }
    return svg;
  }

  /** Hit areas, one per step: a tap drops the card there. */
  _hits(L) {
    let svg = '';
    for (let k = MIN; k <= MAX; k++) {
      const { x, y } = L.pos(k);
      const r = L.P ? `x="0" y="${(y - L.gap / 2).toFixed(1)}" width="${L.W}" height="${L.gap}"`
        : `x="${(x - L.gap / 2).toFixed(1)}" y="${(y - 46).toFixed(1)}" width="${L.gap.toFixed(1)}" height="126"`;
      svg += `<rect class="zs-hit" data-region="${region(k)}" data-k="${k}" ${r} style="fill:var(--sim-bg-deep);opacity:0.001"/>`;
    }
    return svg;
  }

  /** Won steps keep their number's digits beside them, so the finished ruler reads back the five rounds. */
  _wonChips(L) {
    let over = '';
    for (const k of this._won) {
      const R = ROUNDS.find((r) => r.key === k), { x, y } = L.pos(k);
      over += L.P ? chip(R.value, 222, y, { tone: 'good', size: 'sm', cls: 'nl-pchip' })
        : chip(R.value, x, y - (k === -2 ? 66 : 40), { tone: 'good', size: 'sm', cls: 'nl-pchip' });
    }
    return over;
  }

  _flat(L, target) {
    const lit = target != null ? [target] : [];
    const parts = [logRuler(L.pr, { lit, stepWord: null, arrows: false })];
    let svg = '', over = '';
    if (target != null) {
      const x = L.pr.x(target);
      svg += `<line x1="${x}" y1="${L.lineY - 40}" x2="${x}" y2="${L.lineY - 10}" ${stroke('var(--sim-accent)', 3, 'stroke-dasharray:5 5')}/>`;
    }
    svg += this._marks(L);
    over += this._wonChips(L);
    if (this._done) {
      parts.push(powerMarkerSvg(L.pr, 40, { text: 'your class: 40', tone: 4, lift: 92, pop: 0.2 }));
      parts.push(powerMarkerSvg(L.pr, 1.4e9, { text: 'India: 140 crore', tone: 4, lift: 92, pop: 0.5 }));
    }
    over += `<span class="sv-chip sv-chip--plain nl-pchip sv-chip--sm" style="left:${(L.W / 2).toFixed(1)}px;top:${(L.H - 14).toFixed(1)}px">each step right multiplies by 10; each step left divides by 10</span>`;
    const out = join(...parts);
    return { svg: out.svg + svg + this._hits(L), over: out.over + over };
  }

  /** The phone ruler: upright, 10 at the top; 10^k left of the line, the step number right of it. */
  _upright(L, target) {
    const x = L.lineX, y0 = L.pos(MAX).y, y1 = L.pos(MIN).y;
    let svg = `<line x1="${x}" y1="${y0 - 14}" x2="${x}" y2="${y1 + 14}" ${stroke('var(--sim-stroke)', 5)}/>`;
    let over = '';
    svg += `<text x="${x - 16}" y="${y0 - 26}" text-anchor="end" style="fill:var(--sim-label-muted);font-size:16px">number</text>`
      + `<text x="${x + 14}" y="${y0 - 26}" text-anchor="start" style="fill:var(--sim-label-muted);font-size:16px">step</text>`;
    for (let k = MIN; k <= MAX; k++) {
      const y = L.pos(k).y, on = k === target;
      if (on) svg += `<rect x="${x - 76}" y="${y - 15}" width="122" height="30" rx="10" style="fill:color-mix(in oklab, var(--sim-accent) 24%, transparent);stroke:var(--sim-accent);stroke-width:2.5"/>`;
      svg += `<line x1="${x - 9}" y1="${y}" x2="${x + 9}" y2="${y}" ${stroke('var(--sim-label)', 3)}/>`
        + `<text x="${x - 16}" y="${y + 6}" text-anchor="end" style="fill:var(--sim-label);font-size:19px">${k === 0 ? '1' : k === 1 ? '10' : `10<tspan class="zs-sup" dy="-8">${num(k)}</tspan>`}</text>`
        + `<text x="${x + 16}" y="${y + 6}" text-anchor="start" style="fill:${on ? 'var(--sim-accent)' : 'var(--sim-label-muted)'};font-size:17px">${num(k)}</text>`;
    }
    if (target != null) {
      const y = L.pos(target).y;
      svg += `<line x1="${x + 44}" y1="${y}" x2="${L.hover(target).x - 80}" y2="${y}" ${stroke('var(--sim-accent)', 3, 'stroke-dasharray:5 5')}/>`;
    }
    svg += this._marks(L);
    over += this._wonChips(L);
    if (this._done) {
      for (const [k, text] of [[CLASS_K, 'your class: 40'], [INDIA_K, 'India: 140 crore']]) {
        const y = L.pos(k).y;
        svg += `<line x1="${x}" y1="${y}" x2="${x + 92}" y2="${y}" ${stroke('var(--sim-series-4)', 3)}/>`
          + cushionCircle(x, y, 8, 'var(--sim-series-4)');
        over += chip(text, 228, y, { tone: 4, size: 'sm', cls: 'nl-pchip sv-pop' });
      }
    }
    over += `<span class="sv-chip sv-chip--plain nl-pchip sv-chip--sm" style="left:${(L.W / 2).toFixed(1)}px;top:${(y1 + 40).toFixed(1)}px">up a step: \u00d710; down a step: \u00f710</span>`;
    return { svg: svg + this._hits(L), over };
  }
}
