// NextTermGame - blk-l04-s09, mini-game@1 on GameFrame. Four rounds; each shows five terms. The learner builds the difference
// table one cell at a time (the ringed cell; pick its value from 3 choices) until a row of equal numbers appears (ringed);
// that row gets one more equal cell (dashed), then the learner adds back up: each new dashed cell from 3 choices (the cell
// to its left + the new cell below), and the next term from 4 chips. A wrong pick is greyed out and shows a short reason
// (never the answer). Retries free, no clock.
// Rounds (lead-checked): 2, 6, 12, 20, 30 -> 42; 5, 6, 9, 14, 21 -> 30; 5, 8, 13, 20, 29 -> 40; 1, 3, 8, 20, 43 -> 81 (third
// differences). Win (checkObjective, real): all four next terms found; finishGame -> the host's verdict.
// Cells are filled left to right, row by row (no cell tapping: the ringed cell is always the next one) - lighter on a phone.
// mini-game@1 shows Quill: GameFrame's own Quill is removed. Choices are shuffled with Math.random. Colours are tokens only.
// Control names: .nt-ch (choices), .nt-next. ASCII only.
import { GameBoard, mountGame, finishGame, onTap } from 'simulations/base/kit/GameFrame.js';
import { PROG_KIT_CSS } from '../shared/ProgKit.js';
import { diffTable, DIFF_KIT_CSS } from '../shared/DiffKit.js';

const ROUNDS = [
  [2, 6, 12, 20, 30],
  [5, 6, 9, 14, 21],
  [5, 8, 13, 20, 29],
  [1, 3, 8, 20, 43],
];
const MINUS = '\u2212';
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const equal = (row) => row.length >= 2 && row.every((v) => v === row[0]);

/** The full table of a round: rows down to the first row of equal numbers; ext[r] the new cell of row r. */
function solve(terms) {
  const T = [terms.slice()];
  while (!equal(T[T.length - 1]) && T[T.length - 1].length > 1) {
    const up = T[T.length - 1];
    T.push(up.slice(1).map((v, i) => v - up[i]));
  }
  const K = T.length - 1, ext = [];
  ext[K] = T[K][0];
  for (let r = K - 1; r >= 0; r--) ext[r] = T[r][T[r].length - 1] + ext[r + 1];
  return { T, K, ext };
}

const F = 'var(--sim-font-display, var(--sim-font))';
const CSS = `
.nt { background: var(--sim-bg-deep); border-radius: var(--sim-radius-md, 12px); }
.nt .gm-head { display: flex; align-items: baseline; gap: 18px; max-width: none; }
.nt h2 { font-size: 28px; }
.nt .sub { font-size: 20px; }
.nt .nt-dots { display: flex; gap: 8px; margin-left: auto; align-self: center; }
.nt .nt-dot { width: 18px; height: 18px; border-radius: 50%; background: var(--sim-track); border: 2px solid var(--sim-stroke); }
.nt .nt-dot[data-on="1"] { background: var(--sim-good); border-color: var(--sim-good); }
.nt .nt-dot[data-now="1"] { border-color: var(--sim-label); }
.nt .nt-body { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 22px; align-items: start; }
.nt .nt-tab { position: relative; pointer-events: none; }
.nt .nt-tab svg { position: absolute; left: 0; top: 0; overflow: visible; }
.nt .nt-side { display: flex; flex-direction: column; gap: 12px; align-items: stretch; padding-top: 8px; }
.nt .nt-ask { margin: 0; min-height: 56px; font: 800 22px/1.3 var(--sim-font); }
.nt .nt-chs { display: flex; gap: 10px; }
.nt .nt-ch { flex: 1 1 0; min-width: 0; min-height: 60px; padding: 0 4px; font: 800 30px/1 ${F}; }
.nt .nt-ch[data-bad="1"] { opacity: 0.4; border-style: dashed; box-shadow: none; text-decoration: line-through; }
.nt .nt-next { min-height: 56px; border: 0; background: var(--sim-good); color: var(--sim-bg-deep); font-size: 22px; font-weight: 800; display: none; }
.nt .nt-say { margin: 0; min-height: 30px; font: 800 21px/1.3 var(--sim-font); }
.nt .nt-say[data-tone="good"] { color: var(--sim-good); }
.nt .nt-say[data-tone="bad"] { color: var(--sim-bad); }
.sim-dom-root--portrait .nt.gm { gap: 8px; padding-top: 12px; padding-bottom: 10px; }
.sim-dom-root--portrait .nt .gm-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 10px; align-items: center; }
.sim-dom-root--portrait .nt h2 { font-size: 22px; }
.sim-dom-root--portrait .nt .sub { display: none; }
.sim-dom-root--portrait .nt .nt-dots { grid-row: 1; grid-column: 2; margin-left: 0; gap: 6px; }
.sim-dom-root--portrait .nt .nt-dot { width: 16px; height: 16px; }
.sim-dom-root--portrait .nt .nt-body { display: flex; flex-direction: column; gap: 8px; align-items: stretch; }
.sim-dom-root--portrait .nt .nt-side { gap: 8px; padding-top: 0; }
.sim-dom-root--portrait .nt .nt-ask { font-size: 17px; min-height: 0; }
.sim-dom-root--portrait .nt .nt-ch { min-height: 52px; font-size: 26px; }
.sim-dom-root--portrait .nt .nt-say { font-size: 17px; min-height: 22px; }
.sim-dom-root--portrait .nt .nt-next { font-size: 19px; min-height: 52px; }
`;

export class NextTermGame extends GameBoard {
  static CONTINUOUS = false;
  static OBJECTIVE = { prompt: { en: 'Build the difference table and find the next term of each list.' } };
  static ARIA_LABEL = 'Next term. Four rounds. Each round shows five terms. Fill the difference rows one cell at a time until a row of equal numbers appears, then add back up the table and pick the next term.';

  async setup() {
    this.reset();
    this.figP = null;
    await super.setup();
    mountGame(this, {
      css: PROG_KIT_CSS + DIFF_KIT_CSS + CSS, check: false,
      onResize: () => { if (this.isPortrait() !== this.figP) this.draw(); },
      html: `<div class="gm nt"><div class="gm-head"><h2>Next term</h2><p class="sub">Fill the differences, then add back up.</p><div class="nt-dots" aria-hidden="true"></div></div>
        <div class="nt-body"><div class="nt-tab" role="img"></div>
          <div class="nt-side"><p class="nt-ask" aria-live="polite"></p><div class="nt-chs"></div>
            <p class="nt-say" aria-live="polite"></p>
            <button type="button" class="tap btn nt-next">Next round</button></div></div></div>`,
    });
    // One Quill only: mini-game@1 draws him in its verdict strip, so the frame's corner Quill goes (never on the board).
    this.quill?.destroy?.(); this.quill = null; this._scaleWrap?.classList.remove('gm-quill');
    const chs = this.root?.querySelector?.('.nt-chs');
    if (chs) chs.addEventListener('click', (e) => { const b = e.target?.closest?.('.nt-ch'); if (b && !b.disabled) this.pick(Number(b.dataset.v)); });
    const nx = this.root?.querySelector?.('.nt-next');
    if (nx) onTap(nx, () => this.next());
    this.draw();
  }

  reset() {
    this.round = 0;
    this.hits = [false, false, false, false];
    this.won = false;
    this.startRound();
  }

  startRound() {
    this.S = solve(ROUNDS[this.round]);
    this.fill = this.S.T.map((row, r) => (r === 0 ? row.length : 0)); // cells filled per row
    this.ext = [];                                                     // added-back cells known
    this.at = { r: 1, i: 0, add: false };                              // the ringed cell
    this.fresh = null;                                                 // 'r,i' of the cell just filled (pops)
    this.makeChoices();
  }

  isPortrait() { return !!(this.root?.closest?.('.sim-dom-root--portrait') || this.root?.classList?.contains('sim-dom-root--portrait')); }

  /** Choices for the ringed cell: [{ v, why }], the right one has why null. Shuffled once per cell. */
  makeChoices() {
    const { T } = this.S, a = this.at;
    this.bad = new Set();
    if (!a) { this.choices = []; return; }
    const out = [];
    const put = (v, why) => { if (v > 0 && !out.some((c) => c.v === v)) out.push({ v, why }); };
    if (!a.add) {
      const L = T[a.r - 1][a.i], R = T[a.r - 1][a.i + 1], c = R - L;
      put(c, null);
      put(L + R, 'That is the sum. A difference is the right number minus the left one.');
      const off = Math.random() < 0.5 ? -1 : 1;
      [c + off, c - off, c + 2].forEach((v) => { if (out.length < 3) put(v, `Check the subtraction: ${R} ${MINUS} ${L}.`); });
    } else {
      const row = T[a.r], left = row[row.length - 1], below = this.S.ext[a.r + 1], c = left + below;
      const oldBelow = T[a.r + 1][T[a.r + 1].length - 1], want = a.r === 0 ? 4 : 3;
      const say = `${left} + ${below}`;
      put(c, null);
      put(left - below, `Going up the table you add, not take away: ${say}.`);
      put(left + oldBelow, `Use the new dashed cell below, not the old one: ${say}.`);
      put(c + below, `Add the new cell below only once: ${say}.`);
      [c + 1, c - 1, c + 2].forEach((v) => { if (out.length < want) put(v, `Check the sum: ${say}.`); });
      out.length = Math.min(out.length, want);
    }
    this.choices = shuffle(out);
  }

  pick(v) {
    const a = this.at, ch = this.choices.find((c) => c.v === v);
    if (!a || !ch || this.bad.has(v)) return;
    if (ch.why) { this.bad.add(v); this.say(ch.why, 'bad'); this.draw(); return; }
    const { T, K } = this.S;
    if (!a.add) {
      this.fill[a.r] += 1;
      this.fresh = `${a.r},${a.i}`;
      if (this.fill[a.r] < T[a.r].length) this.at = { r: a.r, i: a.i + 1, add: false };
      else if (a.r < K) this.at = { r: a.r + 1, i: 0, add: false };
      else {
        // The row of equal numbers: it gets one more equal cell, then add back up.
        this.ext[K] = this.S.ext[K];
        this.at = { r: K - 1, add: true };
        this.say('All equal. Now add back up the table.', 'good');
        this.makeChoices(); this.draw(); return;
      }
      this.say('');
    } else {
      this.ext[a.r] = v;
      this.fresh = `${a.r},${T[a.r].length}`;
      if (a.r > 0) { this.at = { r: a.r - 1, add: true }; this.say(''); } else {
        this.at = null;
        this.hits[this.round] = true;
        const last = this.hits.every(Boolean);
        this.say(last ? `The next term is ${v}. All four found.` : `The next term is ${v}.`, 'good');
        this.makeChoices(); this.draw();
        if (last) { this.won = true; finishGame(this); }
        return;
      }
    }
    this.makeChoices();
    this.draw();
  }

  next() {
    if (!this.hits[this.round] || this.round >= ROUNDS.length - 1) return;
    this.round += 1;
    this.startRound();
    this.say('');
    this.draw();
  }

  say(text, tone) {
    const el = this.root?.querySelector?.('.nt-say');
    if (!el) return;
    el.textContent = text ?? '';
    if (tone) el.dataset.tone = tone; else delete el.dataset.tone;
  }

  ask() {
    const a = this.at;
    if (!a) return this.round < ROUNDS.length - 1 ? 'Round done.' : '';
    if (!a.add) return a.i === 0 && a.r > 1 ? 'Not all equal yet: the next row of differences.' : 'Ringed cell: the difference of the two numbers above it.';
    return a.r === 0 ? 'Pick the next term.' : 'Ringed cell: the cell to its left + the new cell below.';
  }

  /** The table as it stands, from DiffKit. */
  table(P) {
    const { T, K } = this.S, a = this.at;
    const shown = a && !a.add ? a.r : K;
    const rows = [], hidden = [], extra = [], adds = [];
    for (let r = 0; r <= shown; r++) {
      const row = T[r].map((v, i) => (i < this.fill[r] ? v : (hidden.push([r, i]), '?')));
      const extOn = (a && a.add) || !a;
      if (extOn) {
        const known = this.ext[r] != null;
        row.push(known ? this.ext[r] : '?');
        extra.push([r, row.length - 1]);
        if (!known) hidden.push([r, row.length - 1]);
        else if (r < K) adds.push([r, row.length - 1]);
      }
      rows.push(row);
    }
    const hero = a ? (a.add ? [[a.r, T[a.r].length]] : [[a.r, a.i]]) : [[0, T[0].length]];
    const g = P ? { x: 30, y: 24, size: 22, colW: 52, cellW: 44, dy: 48, labelSize: 21 }
      : { x: 124, y: 34, size: 32, colW: 84, dy: 66, labelSize: 22, labels: ['terms', '1st', '2nd', '3rd'] };
    const [fr, fi] = (this.fresh ?? '').split(',').map(Number);
    const t = diffTable(rows, {
      ...g, hidden, extra, hero, adds, ring: (!a || a.add) ? [K] : [],
      links: (r, i) => r > 0 && i < this.fill[r] && i < T[r].length,
      delay: (r, i) => (r === fr && i === fi ? 0 : null),
    });
    this.fresh = null;
    const W = P ? 316 : 640, H = Math.ceil(t.bottom + 12);
    return `<div style="position:relative;width:${W}px;height:${H}px"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${t.svg}</svg>${t.over}</div>`;
  }

  draw() {
    const q = (s) => this.root?.querySelector?.(s);
    if (!q('.nt-tab')) return;
    this.figP = this.isPortrait();
    const P = this.figP, done = this.hits[this.round];
    q('.nt-dots').innerHTML = ROUNDS.map((_, i) => `<span class="nt-dot" data-on="${this.hits[i] ? 1 : 0}" data-now="${i === this.round ? 1 : 0}"></span>`).join('');
    q('.nt-tab').innerHTML = this.table(P);
    q('.nt-tab').setAttribute('aria-label', `Terms ${ROUNDS[this.round].join(', ')}: difference table`);
    q('.nt-ask').textContent = this.ask();
    q('.nt-chs').innerHTML = this.choices.map((c) => `<button type="button" class="tap btn nt-ch" data-v="${c.v}"${this.bad.has(c.v) ? ' data-bad="1" disabled' : ''}>${c.v}</button>`).join('');
    q('.nt-chs').style.display = done ? 'none' : 'flex';
    q('.nt-next').style.display = done && this.round < ROUNDS.length - 1 ? 'block' : 'none';
    this.relayout?.();
  }

  checkObjective() { return this.won ? { ok: true } : null; }

  resetChallenge() {
    super.resetChallenge?.();
    this.reset();
    this.say('');
    this.draw();
  }

  testState() { return { round: this.round, at: this.at, choices: this.choices.map((c) => c.v), hits: this.hits.slice(), won: this.won }; }
}
