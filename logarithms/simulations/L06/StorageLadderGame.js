/**
 * StorageLadderGame - "count the doublings" (blk-l06-s05b, mini-game@1, no beats). GameFrame board.
 * Rebuilt on GameFrame (the original is kept as M/scratch/orig-StorageLadderGame.js); same mechanic.
 *
 * Five sizes in order: 1 thousand, 1 lakh, 10 lakh, 1 crore, 100 crore bytes. The learner sets k, the number
 * of doublings from 1 byte, and taps Set. A round is won only by the smallest k with 2^k past the size
 * (2^9 = 512, 2^10 = 1024; 2^16 = 65,536, 2^17 = 1,31,072; 2^19 = 5,24,288, 2^20 = 10,48,576;
 * 2^23 = 83,88,608, 2^24 = 1,67,77,216; 2^29 = 53,68,70,912, 2^30 = 1,07,37,41,824).
 * The times-10 ruler shows the size as a dashed line and 2^k as a marker at step k x 0.301.
 * The scene never prints the winning k. k carries over from round to round. After round 5, finishGame.
 *
 * Win path for a drive (data-region targets; k starts at 5): the stepper is less5 / less / more / more5,
 * then set; next between rounds. Round answers: k = 10, 17, 20, 24, 30. For example
 *   r1: more5, set   r2: next, more5, more, more, set   r3: next, more, more, more, set
 *   r4: next, more, more, more, more, set   r5: next, more5, more, set
 * Colours are tokens only. ASCII only. No timers.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS, chip } from 'simulations/base/kit/SimSvg.js';
import { applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { powersRuler, powerMarkerSvg, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { fmtNum } from 'simulations/base/kit/SimText.js';
import { logRuler } from '../shared/LogCast.js';

const MINUS = String.fromCharCode(0x2212);
const ROUNDS = [
  { name: '1 thousand', value: 1e3 },
  { name: '1 lakh', value: 1e5 },
  { name: '10 lakh', value: 1e6 },
  { name: '1 crore', value: 1e7 },
  { name: '100 crore', value: 1e9 },
];
const K_MIN = 1, K_MAX = 40, K_START = 5;
const RULER_MAX = 13; // 40 x 0.301 = 12.04
// Value labels under the ruler: wide frame and phone (a phone step is about 21 px, so its labels sit 3-4 steps apart).
const LABELS_WIDE = { 0: '1', 3: '1000', 6: '10 lakh', 9: '100 crore' };
const LABELS_PHONE = { 0: '1', 3: '1000', 7: '1 crore' };

const pow2 = (k) => 2 ** k;
const groupIn = (n) => fmtNum(n, { indian: true });
const supK = (k) => `2<sup class="sim-sup">${k}</sup>`;

const CHECK = '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.6 L6.4 12 L13 4.6" style="fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round"/></svg>';

const CSS = `
.gm.sl { gap: 8px; padding: 10px 18px 12px; }
.sl .sl-top { display: flex; align-items: center; gap: 14px; }
.sl .sl-top h2 { margin: 0; white-space: nowrap; }
.sl .sl-say { flex: 1 1 auto; margin: 0; min-height: 30px; display: flex; align-items: center; font: 700 17px/1.3 var(--sim-font);
              color: var(--sim-label-muted); padding: 2px 12px; border-left: 6px solid var(--sim-stroke); }
.sl .sl-say[data-tone="good"] { color: var(--sim-label); border-left-color: var(--sim-good); }
.sl .sl-say[data-tone="bad"] { color: var(--sim-label); border-left-color: var(--sim-warning); }
.sl .sl-say .sim-sup, .sl .sl-read .sim-sup { font-size: max(17px, 0.68em); line-height: 0; vertical-align: 0.5em; }
.sl .sl-pips { display: flex; gap: 6px; align-items: center; flex: none; }
.sl .sl-pip { width: 32px; height: 32px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
              font: 800 17px/1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label-muted);
              background: var(--sim-bg-surface); border: var(--sim-border); }
.sl .sl-pip[data-s="now"] { color: var(--sim-label); border-color: var(--sim-accent); outline: 3px solid color-mix(in oklab, var(--sim-accent) 45%, transparent); }
.sl .sl-pip[data-s="won"] { color: var(--sim-ink-on-good, var(--sim-bg-deep)); background: var(--sim-good); border-color: var(--sim-good); }

.sl .sl-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 250px minmax(0, 1fr); gap: 12px; }
.sl .sl-card { border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border);
               box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-stroke) 60%, var(--sim-bg-deep)); }
.sl .sl-kick { display: block; font: 800 17px/1.2 var(--sim-font); letter-spacing: 0.06em; text-transform: uppercase; color: var(--sim-label-muted); }
.sl .sl-target { display: flex; flex-direction: column; gap: 4px; padding: 10px 14px 12px; border-color: var(--sim-accent); }
.sl .sl-tname { font: 800 28px/1.15 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.sl .sl-tdig { font: 700 19px/1.3 var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.sl .sl-hint { margin-top: 4px; padding: 6px 10px; border-radius: var(--sim-radius-md); background: var(--sim-bg-cell);
               font: 700 17px/1.3 var(--sim-font); color: var(--sim-label-muted); }
.sl .sl-next { margin-top: auto; min-height: 48px; border: 0; border-radius: var(--sim-radius-md); font: 800 18px/1 var(--sim-font);
               background: var(--sim-accent); color: var(--sim-ink-on-accent, var(--sim-bg-deep));
               box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 60%, var(--sim-label)); }
.sl .sl-next[hidden] { display: none; }

.sl .sl-work { display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 8px 14px 4px; }
.sl .sl-read { font: 800 28px/1.2 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap; }
.sl .sl-read small { font: 700 19px/1 var(--sim-font); color: var(--sim-label-muted); }
.sl .sl-read[data-past="1"] .sl-val { color: color-mix(in oklab, var(--sim-good) 70%, var(--sim-label)); }
.sl .sl-dial { display: flex; align-items: center; gap: 8px; }
.sl .sl-step { min-width: 56px; padding: 0 10px; border-radius: var(--sim-radius-md); border: var(--sim-border); background: var(--sim-bg-surface);
               font: 800 20px/1 var(--sim-font-display, var(--sim-font)); }
.sl .sl-k { min-width: 150px; text-align: center; font: 800 20px/1.1 var(--sim-font); color: var(--sim-label); }
.sl .sl-k b { font: 800 28px/1 var(--sim-font-display, var(--sim-font)); }
.sl .sl-set { margin-left: auto; min-width: 120px; border: 0; border-radius: var(--sim-radius-md); font: 800 18px/1 var(--sim-font);
              background: var(--sim-accent); color: var(--sim-ink-on-accent, var(--sim-bg-deep));
              box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 60%, var(--sim-label)); }
.sl .sl-step[disabled], .sl .sl-set[disabled] { opacity: 0.45; cursor: default; }
.sl .sl-ruler { flex: none; position: relative; }
.sl .sl-ruler .sv-chip { font-size: 18px; }

.sim-dom-root--portrait .gm.sl { padding: 4px 4px 8px; gap: 8px; }
.sim-dom-root--portrait .sl .sl-top { flex-direction: column; align-items: stretch; gap: 6px; }
.sim-dom-root--portrait .sl .sl-top h2 { text-align: center; }
.sim-dom-root--portrait .sl .sl-pips { justify-content: center; }
.sim-dom-root--portrait .sl .sl-say { order: 3; min-height: 46px; }
.sim-dom-root--portrait .sl .sl-main { display: flex; flex-direction: column; gap: 8px; }
.sim-dom-root--portrait .sl .sl-target { padding: 8px 12px; }
.sim-dom-root--portrait .sl .sl-tname { font-size: 30px; }
.sim-dom-root--portrait .sl .sl-work { padding: 8px 8px 2px; }
.sim-dom-root--portrait .sl .sl-read { font-size: 24px; white-space: normal; }
.sim-dom-root--portrait .sl .sl-dial { flex-wrap: wrap; gap: 6px; }
.sim-dom-root--portrait .sl .sl-step { min-width: 0; flex: 1 1 0; }
.sim-dom-root--portrait .sl .sl-k { order: -1; flex: 1 0 100%; min-width: 0; }
.sim-dom-root--portrait .sl .sl-set { order: 9; flex: 1 0 100%; margin-left: 0; }
`;

export class StorageLadderGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'For each size, set the smallest number of doublings from 1 byte that passes it. Win all five rounds.' } };
  static ARIA_LABEL = 'Count the doublings: five sizes, 1 thousand, 1 lakh, 10 lakh, 1 crore and 100 crore bytes. '
    + 'Set k, the number of doublings from 1 byte, and tap Set. The round is won by the smallest k with 2 to the k past the size. '
    + 'A times-10 ruler shows the size as a dashed line and 2 to the k as a marker.';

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
    this.root.querySelector('.sl')?.addEventListener('click', this._onClickFn);
    this._resetGame();
    this._paint();
  }

  resetChallenge() { super.resetChallenge?.(); this._resetGame(); this._paint(); }

  _resetGame() {
    this._round = 0;
    this._k = K_START;
    this._won = ROUNDS.map(() => false);
    this._solved = false;
    this._say = null;
  }

  _skeleton() {
    return '<div class="gm sl">'
      + '<div class="sl-top"><h2>Count the doublings</h2><p class="sl-say" aria-live="polite"></p><div class="sl-pips" role="img" aria-label="rounds"></div></div>'
      + '<div class="sl-main">'
      + '<div class="sl-card sl-target"><span class="sl-kick">Pass this size</span><span class="sl-tname"></span><span class="sl-tdig"></span>'
      + '<span class="sl-hint">doublings = times-10 step / 0.3, rounded up</span>'
      + '<button type="button" class="tap sl-next" data-region="next" hidden>Next round</button></div>'
      + '<div class="sl-card sl-work"><div class="sl-read" aria-live="polite"></div>'
      + '<div class="sl-dial">'
      + `<button type="button" class="tap sl-step" data-region="less5" aria-label="5 fewer doublings">${MINUS}5</button>`
      + `<button type="button" class="tap sl-step" data-region="less" aria-label="one fewer doubling">${MINUS}1</button>`
      + '<span class="sl-k"></span>'
      + '<button type="button" class="tap sl-step" data-region="more" aria-label="one more doubling">+1</button>'
      + '<button type="button" class="tap sl-step" data-region="more5" aria-label="5 more doublings">+5</button>'
      + '<button type="button" class="tap sl-set" data-region="set">Set</button></div>'
      + '<div class="sl-ruler sv-stage"></div></div>'
      + '</div></div>';
  }

  /* ---- moves ------------------------------------------------------------ */

  get round() { return ROUNDS[this._round]; }

  _hit(id) {
    if (id === 'next') { this._next(); return; }
    if (this._won[this._round]) return;
    const d = { less5: -5, less: -1, more: 1, more5: 5 }[id];
    if (d != null) {
      const k = Math.max(K_MIN, Math.min(K_MAX, this._k + d));
      if (k === this._k) return;
      this._k = k;
      this._say = null;
      this._paint();
      return;
    }
    if (id !== 'set') return;
    const t = this.round.value, k = this._k;
    const past = pow2(k) > t, smallest = past && pow2(k - 1) <= t;
    if (smallest) {
      this._won[this._round] = true;
      if (this._won.every(Boolean)) this._solved = true;
      const all = this._solved ? ' All five rounds won.' : ' Round won.';
      this._say = { tone: 'good', html: `${supK(k)} passes ${this.round.name}, and ${supK(k - 1)} = ${groupIn(pow2(k - 1))} does not.${all}` };
    } else if (!past) {
      this._say = { tone: 'bad', html: `${supK(k)} = ${groupIn(pow2(k))} bytes: not past ${this.round.name} yet.` };
    } else {
      this._say = { tone: 'bad', html: `${supK(k)} passes, but fewer doublings pass too.` };
    }
    this._paint();
    if (this._solved) finishGame(this);
  }

  _next() {
    if (!this._won[this._round] || this._round >= ROUNDS.length - 1) return;
    this._round += 1;
    this._say = null;
    this._paint();
  }

  /** Set k directly and tap Set, as the board would: for tests. */
  tryK(k) { this._k = Math.max(K_MIN, Math.min(K_MAX, k)); this._hit('set'); return this.testState(); }

  checkObjective() { return this._solved ? { ok: true } : null; }

  testState() {
    const r = this.round;
    return { round: this._round + 1, target: r.name, k: this._k, steps: Math.round(this._k * Math.log10(2) * 1000) / 1000,
      targetSteps: Math.log10(r.value), past: pow2(this._k) > r.value, roundWon: this._won[this._round],
      cleared: this._won.filter(Boolean).length, won: this._solved, solved: this._solved,
      say: this._sayNow().html.replace(/<[^>]+>/g, '') };
  }

  /* ---- paint ------------------------------------------------------------ */

  _q(sel) { return this.root?.querySelector(sel); }

  _sayNow() {
    if (this._say) return this._say;
    const r = this.round;
    return { tone: 'calm', html: this._round === 0 ? 'Set the number of doublings from 1 byte, then tap Set.' : `Now pass ${r.name}: ${groupIn(r.value)} bytes.` };
  }

  _paint() {
    if (!this._q('.sl')) return;
    const r = this.round, won = this._won[this._round], k = this._k;
    this._q('.sl-pips').innerHTML = ROUNDS.map((_, i) => {
      const s = this._won[i] ? 'won' : i === this._round ? 'now' : 'todo';
      return `<span class="sl-pip" data-s="${s}">${this._won[i] ? CHECK : i + 1}</span>`;
    }).join('');
    this._q('.sl-pips').setAttribute('aria-label', `round ${this._round + 1} of ${ROUNDS.length}, ${this._won.filter(Boolean).length} won`);
    this._q('.sl-tname').textContent = `${r.name} bytes`;
    this._q('.sl-tdig').textContent = `${groupIn(r.value)} bytes`;
    this._q('.sl-next').hidden = !(won && this._round < ROUNDS.length - 1);
    const read = this._q('.sl-read');
    read.dataset.past = pow2(k) > r.value ? '1' : '0';
    read.innerHTML = `${supK(k)} = <span class="sl-val">${groupIn(pow2(k))}</span> <small>bytes</small>`;
    this._q('.sl-k').innerHTML = `<b>${k}</b> ${k === 1 ? 'doubling' : 'doublings'}`;
    this.root.querySelectorAll('.sl-step').forEach((el) => {
      const d = { less5: -5, less: -1, more: 1, more5: 5 }[el.dataset.region];
      el.disabled = won || (d < 0 ? k <= K_MIN : k >= K_MAX);
    });
    this._q('.sl-set').disabled = won;
    const s = this._sayNow(), say = this._q('.sl-say');
    say.dataset.tone = s.tone;
    say.innerHTML = `<span>${s.html}</span>`;   // one flex item: a sup must not split the line
    this._paintRuler();
  }

  _fitRuler() {
    const w = this._q('.sl-ruler')?.clientWidth ?? 0;
    if (w && w !== this._rulerW) this._paintRuler();
  }

  /** The times-10 ruler, steps 0..13: the size as a dashed line (its name on top), 2^k as a marker. */
  _paintRuler() {
    const box = this._q('.sl-ruler');
    if (!box) return;
    const P = this.root.classList.contains('sim-dom-root--portrait');
    const W = box.clientWidth || (P ? 300 : 760);
    this._rulerW = box.clientWidth || 0;
    const r = this.round, k = this._k, won = this._won[this._round], past = pow2(k) > r.value;
    const y = 110, H = y + 80;
    const pr = powersRuler({ rect: { x: 0, y: 0, w: W, h: H }, at: y / H, base: 10, kMin: 0, kMax: RULER_MAX, zone: false, labelSize: 18, pad: P ? 22 : 34, steps: 'below' });
    const labels = P ? LABELS_PHONE : LABELS_WIDE;
    const show = { ...pr, ticks: pr.ticks.map((t) => ({ ...t, label: labels[t.v] ?? null })) };
    const parts = [logRuler(show, { stepWord: null, arrows: !P })];   // phone: no end arrows (they would pass the frame edge)
    // The size: a dashed line from its name down through the ruler.
    const tx = pr.x(Math.log10(r.value));
    const line = `<line x1="${tx.toFixed(1)}" y1="30" x2="${tx.toFixed(1)}" y2="${y + 16}" style="stroke:var(--sim-accent);stroke-width:3;stroke-dasharray:6 5"/>`;
    const cx = Math.max(60, Math.min(W - 60, tx));
    parts.push({ svg: line, over: chip(`${r.name}`, cx, 16, { tone: 'accent', cls: 'nl-pchip' }) });
    parts.push(powerMarkerSvg(pr, pow2(k), { text: supK(k), math: true, tone: won || past ? 'good' : 1, lift: 22 }));
    const out = join(...parts);
    box.style.height = `${H}px`;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${out.svg}</svg><div class="sv-over">${out.over}</div>`;
    applyToneInks(this.root);
  }
}
