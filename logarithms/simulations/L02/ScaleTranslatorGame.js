/**
 * ScaleTranslatorGame - L02 mini-game (blk-l02-s07), GameFrame board. Six rounds, each two readings of one scale
 * (earthquake magnitude, decibels, pH). The learner sets the marker on the how-many-times ruler (steps 0..6, x1 ..
 * x10,00,000, each step 10 times the one before) to how many times bigger one amount is, then taps the reading with
 * the bigger amount. A round is won only when both are right; pH runs the other way (smaller pH, more hydrogen ions).
 * Input: drag the marker, tap a stop, or arrow keys on the ruler; tap a reading card. Retries free, no timer.
 * Landscape: the kit powers ruler, horizontal. Phone (320 wide): the same ruler drawn upright, x1 at the bottom.
 * Win path for a drive, per round: tap [data-region="stop-<gap>"], tap [data-region="card-<side>"], then
 * [data-region="next"] (rounds 1-5): (2,b) (6,a) (3,b) (1,a) (3,a) (2,b). Or setStop(i), pick(side), next().
 * Colours are tokens only. ASCII only. No frame loop.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS, stroke } from 'simulations/base/kit/SimSvg.js';
import { applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { iconSvg } from 'simulations/base/kit/SimIcons.js';
import { powersRuler, powersRulerSvg, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { fmtNum } from 'simulations/base/kit/SimText.js';

const N = 6;   // top step
const TIMES = '\u00d7';
const stopText = (i) => TIMES + fmtNum(10 ** i, { indian: true });
const SCALE = {
  magnitude: { tone: 1, what: 'shaking' },
  dB: { tone: 2, what: 'sound intensity' },
  pH: { tone: 3, what: 'hydrogen ions' },
};
const ROUNDS = [
  { scale: 'magnitude', a: 'magnitude 5', b: 'magnitude 7', gap: 2, bigger: 'b', why: 'magnitude 7 is 2 steps above magnitude 5: 10 \u00d7 10 = \u00d7100 the shaking.' },
  { scale: 'magnitude', a: 'magnitude 7', b: 'magnitude 1', gap: 6, bigger: 'a', why: 'magnitude 7 is 6 steps above magnitude 1: \u00d710,00,000 the shaking.' },
  { scale: 'dB', a: '30 dB', b: '60 dB', gap: 3, bigger: 'b', why: '60 dB is 30 dB, or 3 bels, above 30 dB: \u00d71,000 the intensity.' },
  { scale: 'dB', a: '60 dB', b: '50 dB', gap: 1, bigger: 'a', why: '60 dB is 10 dB, or 1 bel, above 50 dB: \u00d710 the intensity.' },
  { scale: 'pH', a: 'pH 3', b: 'pH 6', gap: 3, bigger: 'a', why: 'pH 3 is 3 steps below pH 6: \u00d71,000 the hydrogen ions. Smaller pH, more ions.' },
  { scale: 'pH', a: 'pH 6', b: 'pH 4', gap: 2, bigger: 'b', why: 'pH 4 is 2 steps below pH 6: \u00d7100 the hydrogen ions. Smaller pH, more ions.' },
];

/** A seismograph trace: the magnitude card's picture (the kit icon set has no quake icon). */
function quakeSvg(tone) {
  const c = `var(--sim-series-${tone})`;
  return '<svg class="sim-icon" viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">'
    + `<rect x="3" y="7" width="42" height="34" rx="7" style="fill:color-mix(in oklab, ${c} 22%, var(--sim-bg-surface))"/>`
    + `<path d="M6 25h7l3 -9 4 18 4 -24 4 28 4 -18 3 7 3 -2h4" style="fill:none;stroke:${c};stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round"/></svg>`;
}
const iconFor = (scale) => (scale === 'magnitude' ? quakeSvg(SCALE.magnitude.tone) : iconSvg(scale === 'dB' ? 'speaker' : 'test-tube', SCALE[scale].tone));

const CSS = `
.gm.st { gap: 8px; padding: 12px 18px; }
.st .st-top { display: flex; align-items: center; gap: 16px; }
.st .st-top h2 { margin: 0; white-space: nowrap; }
.st .st-pips { display: flex; align-items: center; gap: 6px; margin-left: auto; flex: none; }
.st .st-pip { width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; font: 800 17px/1 var(--sim-font);
              background: var(--sim-bg-surface); color: var(--sim-label-muted); border: calc(2px * var(--look-rim, 1)) solid var(--sim-stroke); }
.st .st-pip[data-s="won"] { background: var(--sim-good); color: var(--sim-ink-on-good, var(--sim-bg-deep)); border-color: var(--sim-good); }
.st .st-pip[data-s="now"] { border-color: var(--sim-accent); color: var(--sim-accent); }
.st .st-count { font: 800 17px/1.1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label-muted); white-space: nowrap; margin-left: 4px; }

.st .st-row { display: flex; align-items: center; gap: 14px; }
.st .st-cards { display: flex; gap: 12px; flex: none; }
.st .st-card { position: relative; display: flex; align-items: center; gap: 10px; min-width: 196px; min-height: 58px; padding: 6px 16px;
               border: calc(3px * var(--look-rim, 1)) solid var(--c); border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface);
               font: 800 21px/1.1 var(--sim-font-display, var(--sim-font)); white-space: nowrap; }
.st .st-card .sim-icon { width: 36px; height: 36px; flex: none; }
.st .st-card:disabled { cursor: default; }
.st .st-card[data-win="1"] { border-color: var(--sim-good); background: color-mix(in oklab, var(--sim-good) 18%, var(--sim-bg-surface)); animation: st-win 0.5s ease both; }
.st .st-card[data-shake="1"] { animation: st-shake 0.45s ease both; }
.st .st-card[data-in="1"] { animation: st-in 0.45s var(--look-spring, cubic-bezier(0.34, 1.56, 0.64, 1)) both; }
.st .st-tick { position: absolute; top: -12px; right: -8px; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center;
               background: var(--sim-good); color: var(--sim-ink-on-good, var(--sim-bg-deep)); font: 800 17px/1 var(--sim-font); }
@keyframes st-win { 40% { transform: scale(1.06); } }
@keyframes st-shake { 0%, 100% { transform: none; } 20% { transform: translateX(-6px); } 50% { transform: translateX(6px); } 80% { transform: translateX(-3px); } }
@keyframes st-in { from { opacity: 0; scale: 0.75; } to { opacity: 1; scale: 1; } }

.st .st-say { flex: 1 1 auto; margin: 0; min-height: 52px; display: flex; align-items: center; font-size: 17px; font-weight: 700; line-height: 1.3;
              color: var(--sim-label-muted); padding: 2px 12px; border-left: 6px solid var(--sim-stroke); }
.st .st-say[data-tone="good"] { color: var(--sim-label); border-left-color: var(--sim-good); }
.st .st-say[data-tone="bad"] { color: var(--sim-label); border-left-color: var(--sim-bad); }
.st .st-next { flex: none; min-width: 150px; border: 0; font: 800 17px/1 var(--sim-font); background: var(--sim-accent); color: var(--sim-bg-deep);
               border-radius: var(--sim-radius-md); box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 60%, var(--sim-label)); }
.st .st-next[hidden] { display: none; }

.st .st-stage { position: relative; flex: none; outline: none; }
.st .st-stage:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; border-radius: var(--sim-radius-md); }
.st .st-paint { position: absolute; inset: 0; }
.st .st-paint > svg { display: block; overflow: visible; }
.st .st-hit { cursor: pointer; }
.st .st-mark { position: absolute; transform: translate(-50%, -50%); z-index: 2; touch-action: none; cursor: grab; user-select: none;
               padding: 5px 14px; border-radius: var(--look-pill, 999px); background: var(--sim-accent); color: var(--sim-ink-on-accent, var(--sim-bg-deep));
               font: 800 20px/1.1 var(--sim-font-display, var(--sim-font)); white-space: nowrap;
               box-shadow: 0 calc(4px * var(--look-lip, 1)) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-label)); transition: left 160ms, top 160ms; }
.st .st-mark[data-won="1"] { background: var(--sim-good); color: var(--sim-ink-on-good, var(--sim-bg-deep)); cursor: default;
                             box-shadow: 0 calc(4px * var(--look-lip, 1)) 0 color-mix(in oklab, var(--sim-good) 55%, var(--sim-label)); }
.st .st-mark[data-drag="1"] { cursor: grabbing; transition: none; }
@media (prefers-reduced-motion: reduce) { .st .st-card, .st .st-mark { animation: none !important; transition: none !important; } }

.sim-dom-root--portrait .gm.st { padding: 4px 4px 8px; gap: 8px; }
.sim-dom-root--portrait .st .st-top { flex-direction: column; align-items: stretch; gap: 6px; }
.sim-dom-root--portrait .st .st-top h2 { text-align: center; }
.sim-dom-root--portrait .st .st-pips { margin: 0; justify-content: center; }
.sim-dom-root--portrait .st .st-row { flex-direction: column; align-items: stretch; gap: 8px; }
.sim-dom-root--portrait .st .st-cards { gap: 8px; }
.sim-dom-root--portrait .st .st-card { flex: 1 1 0; min-width: 0; justify-content: center; gap: 6px; padding: 6px 6px; font-size: 18px; }
.sim-dom-root--portrait .st .st-card .sim-icon { width: 28px; height: 28px; }
.sim-dom-root--portrait .st .st-say { font-size: 16px; min-height: 66px; }
.sim-dom-root--portrait .st .st-next { min-height: 50px; }
.sim-dom-root--portrait .st .st-mark { font-size: 19px; }
`;

export class ScaleTranslatorGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Win all six rounds: for each pair of readings, set how many times bigger one amount is, then tap the reading with the bigger amount.' } };
  static ARIA_LABEL = 'A six-round game on the how-many-times ruler: seven steps from times 1 to times 10,00,000, each step 10 times the one before. '
    + 'Each round shows two readings from one scale: earthquake magnitude, decibels or pH. Move the marker to how many times bigger one amount is, '
    + 'then tap the reading with the bigger amount. On pH the smaller number has more hydrogen ions.';

  async setup() {
    await super.setup();
    mountGame(this, {
      css: SIM_SVG_CSS + POWERS_RULER_CSS + CSS,
      check: false,
      html: this._skeleton(),
      onResize: () => this._fit(),
    });
    this.quill?.destroy?.(); this.quill = null; this._scaleWrap?.classList.remove('gm-quill');
    const gm = this._q('.st'), mark = this._q('.st-mark'), stage = this._q('.st-stage');
    this._click = (e) => {
      if (performance.now() - (this._dropAt ?? -1e9) < 350) return;
      const t = e.target.closest?.('[data-region]');
      if (!t) return;
      const id = t.dataset.region;
      if (id.startsWith('stop-')) this.setStop(Number(id.slice(5)));
      else if (id.startsWith('card-')) this.pick(id.slice(5));
      else if (id === 'next') this.next();
    };
    this._down = (e) => {
      if (this._won[this._round]) return;
      e.preventDefault();
      mark.setPointerCapture?.(e.pointerId);
      this._grab = true;
      mark.dataset.drag = '1';
    };
    this._move = (e) => {
      if (!this._grab) return;
      const L = this._lay(), p = this._local(e);
      this.setStop(L.stopAt(p.x, p.y));
    };
    this._up = () => {
      if (!this._grab) return;
      this._grab = false; this._dropAt = performance.now();
      mark.dataset.drag = '0';
    };
    this._keys = (e) => {
      const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!dir) return;
      this.setStop(this._marker + dir);
      e.preventDefault();
    };
    gm?.addEventListener('click', this._click);
    mark?.addEventListener('pointerdown', this._down);
    mark?.addEventListener('pointermove', this._move);
    mark?.addEventListener('pointerup', this._up);
    mark?.addEventListener('pointercancel', this._up);
    stage?.addEventListener('keydown', this._keys);
    this._resetGame();
    this._paintAll(true);
  }

  destroy() {
    this._q('.st-stage')?.removeEventListener('keydown', this._keys);
    super.destroy();
  }

  resetChallenge() { super.resetChallenge?.(); this._resetGame(); this._paintAll(true); }

  _resetGame() {
    this._won = ROUNDS.map(() => false);
    this._round = 0;
    this._marker = 0;
    this._side = null;
    this._say = null;
    this._shake = false;
    this._grab = false;
  }

  _skeleton() {
    const pips = ROUNDS.map((_, i) => `<span class="st-pip" aria-hidden="true">${i + 1}</span>`).join('');
    const card = (s) => `<button type="button" class="tap st-card" data-region="card-${s}"><span class="st-ic"></span><span class="st-lab"></span></button>`;
    return '<div class="gm st">'
      + `<div class="st-top"><h2>Read three scales</h2><div class="st-pips">${pips}<span class="st-count" aria-live="polite"></span></div></div>`
      + `<div class="st-row"><div class="st-cards">${card('a')}${card('b')}</div>`
      + '<p class="st-say" aria-live="polite"></p>'
      + '<button type="button" class="tap st-next" data-region="next" hidden>Next round</button></div>'
      + '<div class="st-stage sv-stage" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="6" aria-label="The how-many-times ruler. Arrow keys move the marker one step.">'
      + '<div class="st-paint"></div><div class="st-mark"></div></div>'
      + '</div>';
  }

  _q(sel) { return this.root?.querySelector(sel); }

  _portrait() { return !!this.root?.classList.contains('sim-dom-root--portrait'); }

  /* ---- geometry ----------------------------------------------------------- */

  _lay() {
    const P = this._portrait();
    const W = this._q('.st-stage')?.clientWidth || (P ? 312 : 1064);
    if (!P) {
      const H = 250;
      const pr = powersRuler({ rect: { x: 0, y: 0, w: W, h: H }, at: 0.48, base: 10, kMin: 0, kMax: N, zone: false, pad: 70, labelSize: 21 });
      pr.ticks = pr.ticks.map((t) => ({ ...t, label: stopText(t.v), step: true }));
      return { P, W, H, pr, gap: pr.x(1) - pr.x(0), pos: (i) => ({ x: pr.x(i), y: pr.y }), mark: (i) => ({ x: pr.x(i), y: pr.y - 38 }),
        stopAt: (x) => pr.snap(x) };
    }
    const top = 40, gap = 50, H = top + N * gap + 106, lineX = 150;
    const yOf = (i) => top + (N - i) * gap;
    return { P, W, H, gap, lineX, pos: (i) => ({ x: lineX, y: yOf(i) }), mark: (i) => ({ x: lineX + 92, y: yOf(i) }),
      stopAt: (_x, y) => Math.max(0, Math.min(N, Math.round(N - (y - top) / gap))) };
  }

  _local(e) {
    const st = this._q('.st-stage'), r = st.getBoundingClientRect();
    const s = r.width / (st.clientWidth || r.width);
    return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s };
  }

  /* ---- game ---------------------------------------------------------------- */

  /** Move the marker to step i (0..6). False when nothing changed or the round is won. */
  setStop(i) {
    if (this._won[this._round]) return false;
    const k = Math.max(0, Math.min(N, Math.round(Number(i))));
    if (!(k >= 0) || k === this._marker) return false;
    this._marker = k;
    this._shake = false;
    this._paintRuler();
    return true;
  }

  /** Tap a reading: the round is won only when the marker's step AND the bigger amount are both right. */
  pick(side) {
    if (this._won[this._round] || (side !== 'a' && side !== 'b')) return false;
    const R = ROUNDS[this._round];
    this._side = side;
    if (this._marker !== R.gap || side !== R.bigger) {
      this._shake = true;
      this._say = { tone: 'bad', text: this._marker !== R.gap ? 'Not yet: count the steps again.'
        : (R.scale === 'pH' ? 'Not yet: on pH, the smaller number has more hydrogen ions.' : 'Not yet: which reading is the bigger amount?') };
      this._paintAll(false);
      return false;
    }
    this._won[this._round] = true;
    this._shake = false;
    const all = this._won.every(Boolean);
    this._say = { tone: 'good', text: all ? `Round won: ${R.why} All six won. Magnitude and dB: the bigger reading is the bigger amount; pH runs the other way.` : `Round won: ${R.why}` };
    this._paintAll(false);
    if (all) finishGame(this);
    return true;
  }

  next() {
    if (!this._won[this._round] || this._round >= ROUNDS.length - 1) return false;
    this._round += 1;
    this._marker = 0;
    this._side = null;
    this._shake = false;
    this._say = null;
    this._paintAll(true);
    this._q('.st-cards')?.scrollIntoView?.({ block: 'nearest' });
    return true;
  }

  checkObjective() { return this._won.every(Boolean) ? { ok: true } : null; }

  testState() {
    const R = ROUNDS[this._round];
    return { round: this._round, marker: this._marker, won: this._won.slice(), wonCount: this._won.filter(Boolean).length,
      gap: R.gap, bigger: R.bigger, cards: [R.a, R.b], side: this._side, say: this._say?.text ?? null, solved: !!this.solved };
  }

  /* ---- paint --------------------------------------------------------------- */

  _fit() {
    const w = this._q('.st-stage')?.clientWidth ?? 0;
    if (w && w !== this._fitW) { this._fitW = w; this._paintRuler(); }
  }

  _paintAll(fresh) {
    if (!this._q('.st')) return;
    const R = ROUNDS[this._round], won = this._won[this._round];
    this.root.querySelectorAll('.st-pip').forEach((el, i) => { el.dataset.s = this._won[i] ? 'won' : (i === this._round ? 'now' : ''); });
    const all = this._won.every(Boolean);
    this._q('.st-count').textContent = all ? 'all six' : `round ${this._round + 1} of ${ROUNDS.length}`;
    for (const s of ['a', 'b']) {
      const el = this._q(`.st-card[data-region="card-${s}"]`), label = s === 'a' ? R.a : R.b;
      const lit = won && this._side === s;
      el.style.setProperty('--c', `var(--sim-series-${SCALE[R.scale].tone})`);
      el.querySelector('.st-ic').innerHTML = iconFor(R.scale);
      el.querySelector('.st-lab').innerHTML = label + (lit ? '<span class="st-tick" aria-hidden="true">\u2713</span>' : '');
      el.disabled = won;
      el.dataset.win = lit ? '1' : '0';
      el.setAttribute('aria-label', `Pick ${label} as the bigger amount`);
      el.dataset.shake = '0'; el.dataset.in = '0';
      if (this._shake || fresh) { void el.offsetWidth; el.dataset[this._shake ? 'shake' : 'in'] = '1'; }
    }
    const say = this._q('.st-say');
    const s = this._say ?? { tone: 'calm', text: 'Count the steps between the readings. Move the marker that many steps, then tap the bigger amount.' };
    say.dataset.tone = s.tone; say.textContent = s.text;
    this._q('.st-next').hidden = !(won && this._round < ROUNDS.length - 1);
    this._paintRuler();
  }

  _paintRuler() {
    const L = this._lay(), box = this._q('.st-stage'), paint = this._q('.st-paint'), mark = this._q('.st-mark');
    if (!box || !paint) return;
    box.style.height = `${L.H}px`;
    box.setAttribute('aria-valuenow', String(this._marker));
    box.setAttribute('aria-valuetext', stopText(this._marker));
    const out = L.P ? this._upright(L) : this._flat(L);
    paint.innerHTML = `<svg viewBox="0 0 ${L.W} ${L.H}" width="${L.W}" height="${L.H}" aria-hidden="true">${out.svg}</svg><div class="sv-over">${out.over}</div>`;
    const m = L.mark(this._marker);
    mark.style.left = `${m.x.toFixed(1)}px`; mark.style.top = `${m.y.toFixed(1)}px`;
    mark.textContent = stopText(this._marker);
    mark.dataset.won = this._won[this._round] ? '1' : '0';
    applyToneInks(this.root);
  }

  _hits(L) {
    let svg = '';
    for (let i = 0; i <= N; i++) {
      const { x, y } = L.pos(i);
      const r = L.P ? `x="0" y="${(y - L.gap / 2).toFixed(1)}" width="${L.W}" height="${L.gap}"`
        : `x="${(x - L.gap / 2).toFixed(1)}" y="${(y - 64).toFixed(1)}" width="${L.gap.toFixed(1)}" height="130"`;
      svg += `<rect class="st-hit" data-region="stop-${i}" ${r} style="fill:var(--sim-bg-deep);opacity:0.001"/>`;
    }
    return svg;
  }

  _flat(L) {
    const out = join(powersRulerSvg(L.pr, { lit: [this._marker], arrows: false }));
    const x = L.pr.x(this._marker);
    let svg = `<line x1="${x}" y1="${L.pr.y - 18}" x2="${x}" y2="${L.pr.y}" ${stroke('var(--sim-accent)', 4)}/>`;
    if (this._marker > 0) svg += `<path d="M${L.pr.x(0)} ${L.pr.y}H${x}" ${stroke('var(--sim-accent)', 7, 'opacity:0.55')}/>`;
    const over = `<span class="sv-chip sv-chip--plain nl-pchip sv-chip--sm" style="left:${(L.W / 2).toFixed(1)}px;top:${(L.H - 16).toFixed(1)}px">the how-many-times ruler: each step is 10 times the one before</span>`;
    return { svg: out.svg + svg + this._hits(L), over: out.over + over };
  }

  _upright(L) {
    const x = L.lineX, y0 = L.pos(N).y, y1 = L.pos(0).y;
    let svg = `<line x1="${x}" y1="${y0 - 12}" x2="${x}" y2="${y1 + 12}" ${stroke('var(--sim-stroke)', 5)}/>`;
    if (this._marker > 0) svg += `<line x1="${x}" y1="${y1}" x2="${x}" y2="${L.pos(this._marker).y}" ${stroke('var(--sim-accent)', 7, 'opacity:0.55')}/>`;
    for (let i = 0; i <= N; i++) {
      const y = L.pos(i).y, on = i === this._marker;
      if (on) svg += `<rect x="${x - 128}" y="${y - 16}" width="116" height="32" rx="10" style="fill:color-mix(in oklab, var(--sim-accent) 24%, transparent);stroke:var(--sim-accent);stroke-width:2.5"/>`;
      svg += `<line x1="${x - 9}" y1="${y}" x2="${x + 9}" y2="${y}" ${stroke('var(--sim-label)', 3)}/>`
        + `<text x="${x - 18}" y="${y + 7}" text-anchor="end" style="fill:var(--sim-label);font-size:19px">${stopText(i)}</text>`
        + `<text x="${x + 18}" y="${y + 6}" text-anchor="start" style="fill:var(--sim-label-muted);font-size:17px">${i}</text>`;
    }
    svg += `<text x="${x + 18}" y="${y0 - 22}" text-anchor="start" style="fill:var(--sim-label-muted);font-size:16px">step</text>`;
    const note = (t, y) => `<span class="sv-chip sv-chip--plain nl-pchip sv-chip--sm" style="left:${(L.W / 2).toFixed(1)}px;top:${y.toFixed(1)}px">${t}</span>`;
    const over = note('the how-many-times ruler', y1 + 44) + note('each step is 10 times the one before', y1 + 80);
    return { svg: svg + this._hits(L), over };
  }
}
