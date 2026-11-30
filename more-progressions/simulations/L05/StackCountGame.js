// StackCountGame - blk-l05-s09, mini-game@1 on GameFrame. Four rounds; each names a laddoo stack (square or triangle
// layers, n layers): its top 3 layers are drawn as plates (LaddooBase, apart so they can be counted) with "n layers", and
// its small staggered table (DiffKit, 3 terms) carries the tags b, a, d. The learner picks the total from 4 choice buttons
// (shuffled with Math.random each round). A right pick shows the three parts of the sum formula; a wrong pick shows a short
// reason (only the bottom layer / leaves out b x C(n, 1) / a stack of n + 1 layers / work out the formula) and never the
// answer. Retries free, no clock. Rounds (lead-checked): square 5 = 55; triangle 6 = 56; square 8 = 204; triangle 8 = 120.
// Win (checkObjective, real): all four right; finishGame -> the host's verdict. GameFrame's own Quill is removed.
// Control names: .sc-pick (data-v), .sc-next. Colours are tokens only. ASCII only.
import { GameBoard, mountGame, finishGame, onTap } from 'simulations/base/kit/GameFrame.js';
import { PROG_KIT_CSS, mathHtml } from '../shared/ProgKit.js';
import { DIFF_KIT_CSS, diffTable } from '../shared/DiffKit.js';
import { LADDOO_CSS, stackSvg, plateRow, moreDots, plain } from './LaddooBase.js';

const SHAPES = {
  sq: { b: 1, a: 3, d: 2, rows: [[1, 4, 9], [3, 5], [2]], word: 'square' },
  tri: { b: 1, a: 2, d: 1, rows: [[1, 3, 6], [2, 3], [1]], word: 'triangle' },
};
const ROUNDS = [
  { shape: 'sq', n: 5, ans: 55, why: { 25: 'bottom', 50: 'missB', 65: 'work' } },
  { shape: 'tri', n: 6, ans: 56, why: { 21: 'bottom', 42: 'work', 84: 'next' } },
  { shape: 'sq', n: 8, ans: 204, why: { 64: 'bottom', 196: 'missB', 240: 'work' } },
  { shape: 'tri', n: 8, ans: 120, why: { 36: 'bottom', 112: 'missB', 165: 'next' } },
];
const C = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1); return r; };
const shuffled = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

const F = 'var(--sim-font-display, var(--sim-font))';
const CSS = `
.sc { background: var(--sim-bg-deep); border-radius: var(--sim-radius-md, 12px); }
.sc .gm-head { display: flex; align-items: baseline; gap: 18px; max-width: none; }
.sc h2 { font-size: 28px; }
.sc .sub { font-size: 20px; }
.sc .sc-dots { display: flex; gap: 8px; margin-left: auto; align-self: center; }
.sc .sc-dot { width: 18px; height: 18px; border-radius: 50%; background: var(--sim-track); border: 2px solid var(--sim-stroke); }
.sc .sc-dot[data-on="1"] { background: var(--sim-good); border-color: var(--sim-good); }
.sc .sc-dot[data-now="1"] { border-color: var(--sim-label); }
.sc .sc-body { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 380px; gap: 22px; align-items: start; }
.sc .sc-fig { position: relative; pointer-events: none; }
.sc .sc-fig svg { display: block; overflow: visible; position: absolute; left: 0; top: 0; }
.sc .sc-side { display: flex; flex-direction: column; gap: 12px; align-items: stretch; }
.sc .sc-ask { margin: 0; font: 800 22px/1.3 var(--sim-font); color: var(--sim-label); }
.sc .sc-choices { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 10px; }
.sc .sc-pick { min-height: 58px; font: 800 30px/1 ${F}; }
.sc .sc-pick[data-st="bad"] { opacity: 0.45; text-decoration: line-through; text-decoration-color: var(--sim-bad); }
.sc .sc-pick[data-st="good"] { background: var(--sim-good); color: var(--sim-bg-deep); border-color: var(--sim-good); }
.sc .btn[disabled] { cursor: default; }
.sc .sc-say { margin: 0; min-height: 30px; font: 800 20px/1.3 var(--sim-font); }
.sc .sc-say[data-tone="good"] { color: var(--sim-good); }
.sc .sc-say[data-tone="bad"] { color: var(--sim-bad); }
.sc .sc-next { min-height: 56px; border: 0; background: var(--sim-good); color: var(--sim-bg-deep); font-size: 22px; font-weight: 800; display: none; }
.sim-dom-root--portrait .sc.gm { gap: 8px; padding-top: 12px; padding-bottom: 10px; }
.sim-dom-root--portrait .sc .gm-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 10px; align-items: center; }
.sim-dom-root--portrait .sc h2 { font-size: 22px; }
.sim-dom-root--portrait .sc .sub { font-size: 17px; grid-column: 1 / -1; }
.sim-dom-root--portrait .sc .sc-dots { grid-row: 1; grid-column: 2; margin-left: 0; gap: 6px; }
.sim-dom-root--portrait .sc .sc-dot { width: 16px; height: 16px; }
.sim-dom-root--portrait .sc .sc-body { display: flex; flex-direction: column; gap: 8px; align-items: stretch; }
.sim-dom-root--portrait .sc .sc-side { gap: 8px; }
.sim-dom-root--portrait .sc .sc-ask { display: none; }
.sim-dom-root--portrait .sc .sc-choices { gap: 8px; }
.sim-dom-root--portrait .sc .sc-pick { min-height: 52px; font-size: 26px; }
.sim-dom-root--portrait .sc .sc-say { font-size: 17px; min-height: 22px; }
.sim-dom-root--portrait .sc .sc-next { font-size: 19px; min-height: 52px; }
`;

export class StackCountGame extends GameBoard {
  static CONTINUOUS = false;
  static OBJECTIVE = { prompt: { en: 'Find how many laddoos each stack holds, using the sum formula.' } };
  static ARIA_LABEL = 'Count the stack. Four rounds. Each round shows a laddoo stack with square or triangle layers, its top three layers, the number of layers, and its table with b, a and d. Pick the number of laddoos in the whole stack from four choices.';

  async setup() {
    this.reset();
    this.figP = null;
    await super.setup();
    mountGame(this, {
      css: PROG_KIT_CSS + DIFF_KIT_CSS + LADDOO_CSS + CSS, check: false,
      onResize: () => { if (this.isPortrait() !== this.figP) this.draw(); },
      html: `<div class="gm sc"><div class="gm-head"><h2>Count the stack</h2><p class="sub">Use b, a, d and the sum formula.</p><div class="sc-dots" aria-hidden="true"></div></div>
        <div class="sc-body"><div class="sc-fig"></div>
          <div class="sc-side"><p class="sc-ask">How many laddoos in the whole stack?</p>
            <div class="sc-choices" role="group" aria-label="choices"></div>
            <p class="sc-say" aria-live="polite"></p>
            <button type="button" class="tap btn sc-next">Next round</button></div></div></div>`,
    });
    // One Quill only: mini-game@1 draws him in its verdict strip, so the frame's corner Quill goes (never on the board).
    this.quill?.destroy?.(); this.quill = null; this._scaleWrap?.classList.remove('gm-quill');
    const nx = this.root?.querySelector?.('.sc-next');
    if (nx) onTap(nx, () => this.next());
    this.root?.addEventListener?.('click', (e) => {
      const b = e.target?.closest?.('.sc-pick');
      if (b && !b.disabled) this.pick(Number(b.dataset.v));
    });
    this.draw();
  }

  reset() {
    this.round = 0;
    this.hits = [false, false, false, false];
    this.wrong = [];
    this.order = this.shuffleRound(0);
    this.won = false;
  }

  shuffleRound(i) { const R = ROUNDS[i]; return shuffled([R.ans, ...Object.keys(R.why).map(Number)]); }

  isPortrait() { return !!(this.root?.closest?.('.sim-dom-root--portrait') || this.root?.classList?.contains('sim-dom-root--portrait')); }

  get R() { return ROUNDS[this.round]; }

  pick(v) {
    if (this.hits[this.round]) return;
    const R = this.R, S = SHAPES[R.shape], n = R.n;
    if (v === R.ans) {
      this.hits[this.round] = true;
      const last = this.hits.every(Boolean);
      const sum = `${S.b * n} + ${S.a * C(n, 2)} + ${S.d * C(n, 3)} = ${R.ans}`;
      this.say(['Right: ', [sum], last ? '. All four stacks counted.' : '.'], 'good');
      this.draw();
      if (last) { this.won = true; finishGame(this); }
      return;
    }
    if (!this.wrong.includes(v)) this.wrong.push(v);
    const kind = R.why[v];
    const why = kind === 'bottom' ? [`${v} is only the bottom layer. Add all ${n} layers.`]
      : kind === 'missB' ? [`${v} leaves out `, [`b x C(${n}, 1)`], '.']
        : kind === 'next' ? [`${v} is a stack of ${n + 1} layers.`]
          : [`Not ${v}. Work out `, [`${S.b} x C(${n}, 1) + ${S.a} x C(${n}, 2) + ${S.d} x C(${n}, 3)`], '.'];
    this.say(why, 'bad');
    this.draw();
  }

  next() {
    if (!this.hits[this.round] || this.round >= ROUNDS.length - 1) return;
    this.round += 1;
    this.wrong = [];
    this.order = this.shuffleRound(this.round);
    this.say('');
    this.draw();
  }

  /** parts: strings (plain words, upright) and [maths source] (ProgKit mathHtml). */
  say(parts, tone) {
    const el = this.root?.querySelector('.sc-say');
    if (!el) return;
    const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
    el.innerHTML = (Array.isArray(parts) ? parts : parts ? [parts] : []).map((p) => (Array.isArray(p) ? mathHtml(p[0]) : esc(p))).join('');
    if (tone) el.dataset.tone = tone; else delete el.dataset.tone;
  }

  /** The stack (top 3 layers apart, dots, "n layers") and its table with b, a, d. */
  fig(P) {
    const R = this.R, S = SHAPES[R.shape];
    const W = P ? 300 : 640, H = P ? 150 : 268;
    let svg = '', over = '';
    const add = (r) => { svg += r.svg ?? ''; over += r.over ?? ''; };
    const base = P ? 108 : 196;
    const row = plateRow(R.shape, [[1, 2, 3]], P ? { x0: 0, x1: 104, base, h: 104 } : { x0: 10, x1: 220, base, h: 180, kmax: 34 });
    const st = stackSvg(R.shape, [1, 2, 3], { k: row.k, cx: row.items[0].cx, base });
    add(st);
    const cx = row.items[0].cx;
    add({ svg: moreDots(cx, st.g.bottom + (P ? 9 : 14), P ? 7 : 11, P ? 2.6 : 3.4) });
    add(plain(cx, P ? 140 : 256, `${R.n} layers`, { size: P ? 20 : 28 }));
    add(diffTable(S.rows, P
      ? { x: 172, y: 26, size: 22, colW: 52, dy: 48, tags: true, tagSize: 20 }
      : { x: 330, y: 52, size: 32, colW: 92, dy: 80, tags: true }));
    if (!P) add(plain(330 + 92, 4, `${S.word} layers`, { size: 24, color: 'var(--sim-label-muted)' }));
    return `<div style="position:relative;width:${W}px;height:${H}px"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${R.n} ${S.word} layers; table with b, a, d">${svg}</svg>${over}</div>`;
  }

  draw() {
    const q = (s) => this.root?.querySelector(s);
    if (!q('.sc-fig')) return;
    this.figP = this.isPortrait();
    const R = this.R, hit = this.hits[this.round];
    q('.sc-dots').innerHTML = ROUNDS.map((_, i) => `<span class="sc-dot" data-on="${this.hits[i] ? 1 : 0}" data-now="${i === this.round ? 1 : 0}"></span>`).join('');
    q('.sc-fig').innerHTML = this.fig(this.figP);
    q('.sc-choices').innerHTML = this.order.map((v) => {
      const st = hit && v === R.ans ? 'good' : this.wrong.includes(v) ? 'bad' : '';
      return `<button type="button" class="tap btn sc-pick" data-v="${v}" data-st="${st}"${hit || st === 'bad' ? ' disabled' : ''} aria-label="${v} laddoos">${v}</button>`;
    }).join('');
    q('.sc-next').style.display = hit && this.round < ROUNDS.length - 1 ? 'block' : 'none';
    this.relayout?.();
  }

  checkObjective() { return this.won ? { ok: true } : null; }

  resetChallenge() {
    super.resetChallenge?.();
    this.reset();
    this.say('');
    this.draw();
  }

  testState() { return { round: this.round, hits: this.hits.slice(), wrong: this.wrong.slice(), order: this.order.slice(), won: this.won }; }
}
