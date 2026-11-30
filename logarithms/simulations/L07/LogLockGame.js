/**
 * LogLockGame - five boxes, five log equations (blk-l07-s06b, mini-game@1, no beats). GameFrame board.
 * Pick a box, type a root on the pad, Enter checks it in the first line of that box's equation:
 *   every number inside above 0 and the equation holds  -> the root goes in the box (kept)
 *   a number inside is 0 or below, and x solves the working  -> an extraneous root, turned away
 *   a number inside is 0 or below, and x is not a root     -> not defined, turned away
 *   every number inside above 0, but the sides differ       -> not a root, turned away
 * The times-b ruler under the card shows the last entry's numbers inside: each lands on its step (above 0)
 * or falls into the "no place" box (0 or below). A box opens when all its roots are in; all five open = the win.
 * Roots per box: [7], [2], [4, -2], [3], [3]. Colours are tokens only. ASCII only.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_SVG_CSS, chip } from 'simulations/base/kit/SimSvg.js';
import { applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { powersRuler, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, logHtml, rootChip, insideCheck, logRuler } from '../shared/LogCast.js';

const MINUS = '\u2212';
/** parts: the first line split where a phone may wrap it; {{..}} marks each number inside. */
const BOXES = [
  { parts: ['log_2({{x + 1}}) = 3'], b: 2, kMax: 4,
    args: [{ n: 'x + 1', f: (x) => x + 1 }], root: (x) => x + 1 === 8, valid: [7] },
  { parts: ['2 log_4 {{x}} = ', 'log_4({{x + 2}})'], b: 4, kMax: 2,
    args: [{ n: 'x', f: (x) => x }, { n: 'x + 2', f: (x) => x + 2 }], root: (x) => x * x === x + 2, valid: [2] },
  { parts: ['log_2({{x^2 - 2x}}) = 3'], b: 2, kMax: 4,
    args: [{ n: 'x^2 - 2x', f: (x) => x * x - 2 * x }], root: (x) => x * x - 2 * x === 8, valid: [4, -2] },
  { parts: ['log_5({{x - 2}}) + ', 'log_5({{x + 2}}) = 1'], b: 5, kMax: 2,
    args: [{ n: 'x - 2', f: (x) => x - 2 }, { n: 'x + 2', f: (x) => x + 2 }], root: (x) => (x - 2) * (x + 2) === 5, valid: [3] },
  { parts: ['log_2({{2x - 1}}) = log_2 5'], b: 2, kMax: 4,
    args: [{ n: '2x - 1', f: (x) => 2 * x - 1 }], root: (x) => 2 * x - 1 === 5, valid: [3] },
];
const KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', 'minus', '0', 'del'];
const KEY_TEXT = { minus: MINUS, del: 'Del' };
const KEY_ARIA = { minus: 'minus sign', del: 'delete' };
const num = (v) => (v < 0 ? MINUS + Math.abs(v) : String(v));

/** A box: shut (lid down, a band) or open (lid up, a tick). Inline SVG, a picture only. */
function boxSvg(open) {
  const body = 'color-mix(in oklab, var(--sim-gold) 46%, var(--sim-bg-surface))';
  const lid = 'color-mix(in oklab, var(--sim-gold) 70%, var(--sim-bg-surface))';
  const rim = 'color-mix(in oklab, var(--sim-gold) 45%, var(--sim-label))';
  const lidPart = open
    ? `<g class="lg-lid"><path d="M5 13 L9 2 L33 6 L30 15 Z" style="fill:${lid};stroke:${rim};stroke-width:2.5;stroke-linejoin:round"/></g>`
    : `<rect x="3" y="9" width="32" height="8" rx="2.5" style="fill:${lid};stroke:${rim};stroke-width:2.5"/>`;
  const front = open
    ? '<path d="M12 25 l4.5 4.5 l9 -9" style="fill:none;stroke:var(--sim-good);stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round"/>'
    : `<rect x="16" y="17" width="6" height="16" style="fill:${rim};opacity:0.55"/>`;
  return `<svg class="lg-box" width="38" height="36" viewBox="0 0 38 36" aria-hidden="true">`
    + `<rect x="5" y="15" width="28" height="19" rx="3" style="fill:${body};stroke:${rim};stroke-width:2.5"/>${front}${lidPart}</svg>`;
}

const CSS = `
.gm.lg { gap: 10px; padding: 12px 18px; }
.lg .lg-top { display: flex; align-items: center; gap: 14px; }
.lg .lg-tabs { display: flex; gap: 8px; flex: 1 1 auto; }
.lg .lg-tab { flex: 1 1 0; min-width: 0; min-height: 48px; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 2px 10px;
              font: 800 19px/1 var(--sim-font-display, var(--sim-font)); }
.lg .lg-tab[aria-pressed="true"] { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
                                    outline: 3px solid var(--sim-accent); outline-offset: 0; }
.lg .lg-tab[data-open="1"] { border-color: var(--sim-good); }
.lg .lg-tab .lg-n { display: none; }
.lg .lg-box { display: block; flex: none; overflow: visible; }
.lg .lg-lid { transform-box: fill-box; transform-origin: 0% 100%; }
.lg .lg-tab[data-fresh="1"] .lg-lid { animation: lg-lid 0.6s var(--look-spring, cubic-bezier(0.34, 1.56, 0.64, 1)) both; }
@keyframes lg-lid { from { rotate: 22deg; translate: 0 6px; } to { rotate: 0deg; translate: 0 0; } }
.lg .lg-count { font: 800 18px/1.1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label-muted); white-space: nowrap; }
.lg .lg-count b { color: var(--sim-label); }

.lg .lg-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr) 232px; gap: 16px; }
.lg .lg-left { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.lg .lg-card { padding: 6px 16px 10px; border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); border: var(--sim-border);
               box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-stroke) 60%, var(--sim-bg-deep)); }
.lg .lg-kick { display: block; font: 800 17px/1.2 var(--sim-font); letter-spacing: 0.06em; text-transform: uppercase; color: var(--sim-label-muted); }
.lg .lg-eq { display: flex; flex-wrap: wrap; column-gap: 0.3em; row-gap: 2px; font: 600 25px/1.45 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.lg .lg-eq > span { white-space: pre; }
.lg .lg-math i { font-style: italic; }
.lg .lg-math sub { font-size: max(17px, 0.62em); line-height: 0; vertical-align: -0.32em; }
.lg .lg-math sup { font-size: max(17px, 0.66em); line-height: 0; vertical-align: 0.5em; }
.lg .lg-rows { display: flex; flex-direction: column; gap: 10px; --lc-size: 27px; }
.lg .lg-rows:empty { display: none; }
.lg .lg-row { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 14px; font: 700 21px/1.3 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.lg .lg-row .lc-root { flex: none; }
.lg .lg-v { white-space: nowrap; }
.lg .lg-v .lc-val { display: inline-block; font-size: 20px; }
.lg .lg-row .lc-root--out .lc-root__m { text-decoration-thickness: 2px; }
.lg .lg-say { margin: 0; font-size: 18px; font-weight: 700; line-height: 1.35; color: var(--sim-label); padding: 6px 12px; border-radius: var(--sim-radius-lg);
              background: var(--sim-bg-surface); border: var(--sim-border); border-left: 8px solid var(--sim-stroke); }
.lg .lg-say[data-tone="good"] { border-left-color: var(--sim-good); }
.lg .lg-say[data-tone="bad"] { border-left-color: var(--sim-bad); }
.lg .lg-say[data-tone="calm"] { color: var(--sim-label-muted); }
.lg .lg-say b { font-family: var(--sim-font-display, var(--sim-font)); }

.lg .lg-rwrap { display: flex; flex-direction: column; min-width: 0; justify-content: center; gap: 2px; }
.lg .lg-rcap { font: 800 18px/1.2 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.lg .lg-rcap span { font: 700 17px var(--sim-font); color: var(--sim-label-muted); }
.lg .lg-rcap .lg-math { white-space: nowrap; }
.lg .lg-ruler { flex: none; }

.lg .lg-pad { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; align-content: center;
              grid-template-areas: "disp disp disp" "k7 k8 k9" "k4 k5 k6" "k1 k2 k3" "kminus k0 kdel" "ent ent ent"; }
.lg .lg-key { min-height: 44px; padding: 0; font: 800 22px/1 var(--sim-font-display, var(--sim-font)); }
.lg .lg-key[data-k="del"] { font-size: 17px; }
.lg .lg-disp { grid-area: disp; display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 0 14px; border-radius: var(--sim-radius-md);
               background: var(--sim-bg-deep); border: var(--sim-border); font: 700 24px/1 var(--sim-font-display, var(--sim-font)); }
.lg .lg-disp i { font-style: italic; color: var(--sim-label-muted); }
.lg .lg-entry { min-width: 2.2em; color: var(--sim-label); font-variant-numeric: tabular-nums; }
.lg .lg-entry:empty::after { content: "?"; color: color-mix(in oklab, var(--sim-label-muted) 60%, transparent); }
.lg .lg-ent { grid-area: ent; min-height: 48px; border: 0; font: 800 20px/1 var(--sim-font); background: var(--sim-accent); color: var(--sim-bg-deep);
              box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 60%, var(--sim-label)); }

.sim-dom-root--portrait .gm.lg { padding: 4px 4px 8px; gap: 8px; }
.sim-dom-root--portrait .lg .lg-top { flex-direction: column; align-items: stretch; gap: 6px; }
.sim-dom-root--portrait .lg .lg-tabs { gap: 6px; }
.sim-dom-root--portrait .lg .lg-tab { padding: 2px 0; gap: 2px; font-size: 18px; }
.sim-dom-root--portrait .lg .lg-tab .lg-w { display: none; }
.sim-dom-root--portrait .lg .lg-tab .lg-n { display: inline; }
.sim-dom-root--portrait .lg .lg-tab .lg-box { width: 28px; height: 27px; }
.sim-dom-root--portrait .lg .lg-count { font-size: 17px; text-align: center; }
.sim-dom-root--portrait .lg .lg-main { display: flex; flex-direction: column; gap: 10px; }
.sim-dom-root--portrait .lg .lg-left { display: contents; }
.sim-dom-root--portrait .lg .lg-card { order: 1; padding: 4px 10px 8px; }
.sim-dom-root--portrait .lg .lg-eq { font-size: 21px; }
.sim-dom-root--portrait .lg .lg-pad { order: 2; scroll-margin-top: 84px; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 7px;
              grid-template-areas: "disp disp disp kminus kdel" "k1 k2 k3 k4 k5" "k6 k7 k8 k9 k0" "ent ent ent ent ent"; }
.sim-dom-root--portrait .lg .lg-key { min-height: 48px; }
.sim-dom-root--portrait .lg .lg-say { order: 3; font-size: 17px; padding: 6px 10px; border-left-width: 6px; }
.sim-dom-root--portrait .lg .lg-rows { order: 4; --lc-size: 24px; gap: 8px; }
.sim-dom-root--portrait .lg .lg-row { font-size: 18px; gap: 4px 10px; }
.sim-dom-root--portrait .lg .lg-v .lc-val { font-size: 18px; }
.sim-dom-root--portrait .lg .lg-rwrap { order: 5; }
.sim-dom-root--portrait .lg .lg-rcap { font-size: 17px; }
`;

export class LogLockGame extends GameBoard {
  static CONTINUOUS = false;
  static PAPER = 'graph';
  static OBJECTIVE = { prompt: { en: 'Open all five boxes: solve each equation, then enter exactly the roots that pass the check in the first line.' } };
  static ARIA_LABEL = 'Five boxes, each shut with a log equation. Choose a box, type a root on the number pad and press Enter. The root is checked in the first line: each number inside the logs must be above 0 and the two sides must be equal. A root that passes goes in the box. A root that makes a number inside 0 or below is turned away, because that log is not defined; if it came from the working, it is an extraneous root. A times-b ruler shows each number inside landing on its step, or falling into the no place box. A box opens when all its roots are in.';

  async setup() {
    await super.setup();
    mountGame(this, {
      css: SIM_SVG_CSS + POWERS_RULER_CSS + LOG_CAST_CSS + CSS,
      check: false,
      html: this._skeleton(),
      onResize: () => this._fitRuler(),
    });
    // One Quill only: mini-game@1 already draws him in its footer, so the frame's corner Quill goes.
    this.quill?.destroy?.(); this.quill = null; this._scaleWrap?.classList.remove('gm-quill');
    const gm = this.root.querySelector('.lg');
    this._onClickFn = (e) => {
      const t = e.target.closest?.('[data-region]');
      if (t) this._hit(t.dataset.region);
    };
    this._onKeyFn = (e) => {
      // Enter always checks the root (on a focused digit key the browser would press that key again);
      // on a box tab, Enter and Space are the tab's own click, and Space is every button's own click.
      if (e.key === 'Enter' && e.target.closest?.('.lg-tab')) return;
      if (e.key === ' ' && e.target.closest?.('button')) return;
      if (this._key(e.key)) e.preventDefault();
    };
    gm?.addEventListener('click', this._onClickFn);
    this.root.addEventListener('keydown', this._onKeyFn);
    this._resetGame();
    this._paintAll(false);
  }

  destroy() {
    this.root?.removeEventListener('keydown', this._onKeyFn);
    super.destroy();
  }

  resetChallenge() { super.resetChallenge?.(); this._resetGame(); this._paintAll(false); }

  _resetGame() {
    this._sel = 0;
    this._entry = '';
    this._kept = BOXES.map(() => []);
    this._open = BOXES.map(() => false);
    this._last = BOXES.map(() => null);   // per box: the last entry's verdict
    this._won = false;
  }

  _skeleton() {
    const tabs = BOXES.map((_, i) => `<button type="button" class="tap btn lg-tab" data-region="box-${i + 1}" aria-pressed="false">`
      + `<span class="lg-ic"></span><span class="lg-w">Box ${i + 1}</span><span class="lg-n">${i + 1}</span></button>`).join('');
    const keys = KEYS.map((k) => `<button type="button" class="tap btn lg-key" data-region="key-${k}" data-k="${k}" style="grid-area:k${k}" aria-label="${KEY_ARIA[k] ?? k}">${KEY_TEXT[k] ?? k}</button>`).join('');
    return '<div class="gm lg">'
      + `<div class="lg-top"><div class="lg-tabs" role="group" aria-label="Boxes">${tabs}</div><div class="lg-count" aria-live="polite"></div></div>`
      + '<div class="lg-main">'
      + '<div class="lg-left"><div class="lg-card"></div><div class="lg-rows"></div><p class="lg-say" aria-live="polite"></p></div>'
      + '<div class="lg-rwrap"><div class="lg-rcap"></div><div class="lg-ruler sv-stage"></div></div>'
      + `<div class="lg-pad"><div class="lg-disp" aria-live="polite"><i>x</i> =<span class="lg-entry"></span></div>${keys}`
      + '<button type="button" class="tap lg-ent" data-region="key-enter" aria-label="Enter: check this root">Enter</button></div>'
      + '</div></div>';
  }

  /* ---- input ------------------------------------------------------------ */

  _hit(id) {
    if (id.startsWith('box-')) {
      const i = Number(id.slice(4)) - 1;
      if (i === this._sel) return;
      this._sel = i; this._entry = '';
      this._paintAll(false);
      return;
    }
    if (id === 'key-enter') { this._enter(); return; }
    if (id === 'key-del') this._entry = this._entry.slice(0, -1);
    else if (id === 'key-minus') this._entry = this._entry.startsWith('-') ? this._entry.slice(1) : '-' + this._entry;
    else if (id.startsWith('key-')) { if (this._entry.replace('-', '').length < 3) this._entry += id.slice(4); }
    this._paintEntry();
  }

  _key(k) {
    if (/^[0-9]$/.test(k)) this._hit(`key-${k}`);
    else if (k === '-') this._hit('key-minus');
    else if (k === 'Backspace') this._hit('key-del');
    else if (k === 'Enter') this._hit('key-enter');
    else return false;
    return true;
  }

  /** Check the pad's number in the selected box's first line. */
  _check() {
    if (!/^-?\d+$/.test(this._entry)) return false;
    const x = Number(this._entry), i = this._sel, B = BOXES[i];
    this._entry = '';
    if (this._open[i]) { this._last[i] = { kind: 'open', x }; return true; }
    const vals = B.args.map((a) => a.f(x));
    const bad = vals.findIndex((v) => v <= 0);
    const solves = B.root(x);
    if (bad >= 0) { this._last[i] = { kind: solves ? 'extraneous' : 'undefined', x, vals, bad }; return true; }
    if (!solves) { this._last[i] = { kind: 'notroot', x, vals }; return true; }
    if (this._kept[i].includes(x)) { this._last[i] = { kind: 'again', x, vals }; return true; }
    this._kept[i].push(x);
    this._last[i] = { kind: 'root', x, vals };
    if (B.valid.every((v) => this._kept[i].includes(v))) {
      this._open[i] = true;
      this._last[i].opened = true;
      if (this._open.every(Boolean)) this._won = true;
    }
    return true;
  }

  _enter() {
    if (!this._check()) { this._paintEntry(); return; }
    const last = this._last[this._sel];
    this._paintAll(true);
    if (this.root?.classList.contains('sim-dom-root--portrait')) {
      const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      this.root.querySelector('.lg-pad')?.scrollIntoView?.({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
    }
    if (last?.opened && this._won) finishGame(this);
  }

  /** Select box l (1-5) and enter v, as the pad would: for tests and the keyboard path alike. */
  tryRoot(l, v) { this._sel = l - 1; this._entry = String(v); this._enter(); return this.testState(); }

  checkObjective() { return this._won ? { ok: true } : null; }

  testState() {
    return { sel: this._sel + 1, entry: this._entry, open: this._open.slice(), fed: this._kept.map((f) => f.slice()),
      last: this._last[this._sel]?.kind ?? null, won: this._won };
  }

  /* ---- paint ------------------------------------------------------------ */

  _q(sel) { return this.root?.querySelector(sel); }

  _paintAll(fresh) {
    if (!this._q('.lg')) return;
    this._paintTabs(fresh);
    this._paintCard();
    this._paintRows(fresh);
    this._paintSay();
    this._paintEntry();
    this._paintRuler(fresh);
  }

  _paintTabs(fresh) {
    const opened = fresh && this._last[this._sel]?.opened;
    this.root.querySelectorAll('.lg-tab').forEach((el, i) => {
      el.setAttribute('aria-pressed', i === this._sel ? 'true' : 'false');
      el.dataset.open = this._open[i] ? '1' : '0';
      el.dataset.fresh = opened && i === this._sel ? '1' : '0';
      el.setAttribute('aria-label', `Box ${i + 1}, ${this._open[i] ? 'open' : 'shut'}`);
      const ic = el.querySelector('.lg-ic');
      const want = this._open[i] ? 'open' : 'shut';
      if (ic.dataset.s !== want || (opened && i === this._sel)) { ic.innerHTML = boxSvg(this._open[i]); ic.dataset.s = want; }
    });
    const n = this._open.filter(Boolean).length;
    this._q('.lg-count').innerHTML = this._won ? '<b>All five boxes are open</b>' : `<b>${n}</b> of 5 boxes open`;
  }

  _paintCard() {
    const B = BOXES[this._sel];
    const eq = B.parts.map((p) => `<span>${logHtml(p, { args: true })}</span>`).join('');
    this._q('.lg-card').innerHTML = `<span class="lg-kick">Box ${this._sel + 1}: the first line</span><div class="lg-eq lg-math">${eq}</div>`;
  }

  /** One row per root in this box, plus the last root turned away: its chip, then each number inside with its mark. */
  _rowHtml(x, state, fresh) {
    const B = BOXES[this._sel];
    const vals = B.args.map((a) => `<span class="lg-v lg-math">${logHtml(`{{${a.n}}}`, { args: true })} = `
      + `<span class="lc-val lc-val--${a.f(x) > 0 ? 'ok' : 'bad'}">${num(a.f(x))}</span></span>`).join('');
    return `<div class="lg-row">${rootChip(`x = ${x}`, { state, fresh })}${vals}</div>`;
  }

  _paintRows(fresh) {
    const i = this._sel, last = this._last[i];
    let html = this._kept[i].map((x) => this._rowHtml(x, 'kept', fresh && last?.kind === 'root' && last.x === x)).join('');
    if (last && ['extraneous', 'undefined', 'notroot'].includes(last.kind)) html += this._rowHtml(last.x, 'out', fresh);
    this._q('.lg-rows').innerHTML = html;
  }

  _paintSay() {
    const i = this._sel, B = BOXES[i], last = this._last[i], el = this._q('.lg-say');
    const lg = (s) => `<span class="lg-math">${logHtml(s)}</span>`;
    let tone = 'calm', say;
    if (!last) say = this._open[i] ? `Box ${i + 1} is open.` : 'Solve the equation on paper, then enter a root and check it in the first line.';
    else {
      const X = lg(`x = ${last.x}`);
      const badLog = last.bad != null ? lg(`log_${B.b}(${num(last.vals[last.bad]).replace(MINUS, '-')})`) : '';
      if (last.kind === 'open') say = `Box ${i + 1} is already open.`;
      else if (last.kind === 'again') say = `${X} is already in the box.`;
      else if (last.kind === 'extraneous') { tone = 'bad'; say = `${X} comes out of the working, but in the first line it gives ${badLog}, which is not defined. It is an <b>extraneous root</b>: turned away.`; }
      else if (last.kind === 'undefined') { tone = 'bad'; say = `${X} gives ${badLog} in the first line. That is not defined: turned away.`; }
      else if (last.kind === 'notroot') { tone = 'bad'; say = `${X} keeps every number inside above 0, but the two sides of the first line are not equal. It is not a root: turned away.`; }
      else if (last.opened) { tone = 'good'; say = this._won ? `${X} passes. Box ${i + 1} is open, and so are all five.` : `${X} passes the check in the first line. Box ${i + 1} is open.`; }
      else { tone = 'good'; say = `${X} passes the check in the first line. It goes in the box.`; }
    }
    el.dataset.tone = tone;
    el.innerHTML = say;
  }

  _paintEntry() {
    const e = this._q('.lg-entry');
    if (e) e.textContent = this._entry.replace('-', MINUS);
  }

  /** Repaint the ruler when its width changed (orientation flip, first layout). */
  _fitRuler() {
    const w = this._q('.lg-ruler')?.clientWidth ?? 0;
    if (w && w !== this._rulerW) this._paintRuler(false);
  }

  /**
   * The times-b ruler for the selected box, with the last entry's numbers inside: above 0 they land on their step
   * (a tick when the root passes; plain series-5, no tick, when it is not a root), 0 or below they fall into the
   * "no place" box. fresh: the paint that starts the move (pop and fall play once).
   */
  _paintRuler(fresh) {
    const box = this._q('.lg-ruler');
    if (!box) return;
    const P = this.root.classList.contains('sim-dom-root--portrait');
    const W = box.clientWidth || (P ? 312 : 330);
    this._rulerW = box.clientWidth || 0;
    const i = this._sel, B = BOXES[i], last = this._last[i];
    const vals = last?.vals ?? [];
    const pos = vals.filter((v) => v > 0);
    // Stretch the ruler a little for a big number inside; past that the chip says it lands further right.
    let kMax = B.kMax;
    const need = pos.length ? Math.ceil(Math.log(Math.max(...pos)) / Math.log(B.b) - 1e-9) : 0;
    if (need > kMax && need <= kMax + 2) kMax = need;
    const xsOf = (r) => vals.map((v) => (v > 0 ? r.xOf(v) : null));
    const nBad = vals.filter((v) => v <= 0).length;
    const zoneW = nBad > 1 ? (P ? 96 : 124) : (P ? 66 : 84);
    const mk = (y0) => powersRuler({ rect: { x: 0, y: 0, w: W, h: y0 + 100 }, at: y0 / (y0 + 100), base: B.b, kMin: 0, kMax, pad: 46,
      labelSize: P ? 18 : 22, zoneW, zoneGap: P ? 36 : 52 });
    let pr = mk(104);
    const xs0 = xsOf(pr);
    const close = xs0[0] != null && xs0[1] != null && Math.abs(xs0[0] - xs0[1]) < 92;
    if (close) pr = mk(140);
    const H = pr.rect.h;
    const kept = last && (last.kind === 'root' || last.kind === 'again' || last.kind === 'open');
    const lit = [];
    const parts = [logRuler(pr, { lit, stepWord: null })];
    if (last?.vals) {
      const anim = !!fresh;
      let slot = 0, off = 0;
      vals.forEach((v, j) => {
        const o = { pop: anim ? 0.25 + 0.3 * j : undefined, lift: close && j === 1 ? 82 : 40 };
        if (v <= 0) Object.assign(o, { fall: anim, slot: slot++, of: nBad });
        else if (!kept && last.kind === 'notroot') Object.assign(o, { tick: false, tone: 5 });
        const r = insideCheck(pr, v, o);
        if (r.place === 'off') {
          parts.push({ svg: '', over: chip(`${num(v)} is further right`, pr.x1 - 70, pr.y - 40 - off * 38, { tone: 5, size: 'sm', cls: 'nl-pchip' }) });
          off++;
        } else {
          if (r.place === 'step') lit.push(Math.round(r.k));
          parts.push(r);
        }
      });
    }
    parts[0] = logRuler(pr, { lit, stepWord: null });
    const out = join(...parts);
    box.style.height = `${H}px`;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${out.svg}</svg><div class="sv-over">${out.over}</div>`;
    const what = last?.vals ? (B.args.length > 1 ? 'the numbers inside' : 'the number inside') : null;
    this._q('.lg-rcap').innerHTML = `The times-${B.b} ruler${what ? ` <span>${what}, at ${this._mathPlain(`x = ${last.x}`)}</span>` : ' <span>steps from 1</span>'}`;
    applyToneInks(this.root);
  }

  _mathPlain(s) { return `<span class="lg-math">${logHtml(s)}</span>`; }
}
