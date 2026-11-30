/**
 * BusListScene - the bus-pass list of courses/sets L03 (blk-l03-s01).
 *
 * A DOM panel: nine name rows each carrying a pass tag, and a tray of three absentee
 * chips to tap. A tap on a name that is on the list crosses it off (a pen line over the
 * row, never a removed row) and steps the count chip down; the absentee who holds no
 * pass only nudges. Beat 2 adds the recap row under the list.
 *
 * The count, the step flash and the recap row run on the frame clock (withClock):
 * countSvg, flashSvg, transformTermsSvg. No timers, no dwell chain; every pass ends
 * (<=1.7 s), so the loop parks by itself. Beats come from static BEAT_STEP_MAP and
 * onStep(step, beat) (docs/dom-scene-kit.md); rows and chips are real DOM built with
 * createElement so the headless check can see them.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withClock } from 'simulations/base/kit/SimClock.js';
import { iconSvg } from 'simulations/base/kit/SimIcons.js';
import { countSvg, MORPH_SVG_CSS } from 'simulations/base/kit/SimMorphSvg.js';
import { flashSvg, FLASH_S } from 'simulations/base/kit/SimFocusSvg.js';
import { SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

/** The nine names on the bus-pass list [slide/stub]. Aarav and Diya are two of them. */
const NAMES = ['Aarav', 'Bhavna', 'Chirag', 'Diya', 'Irfan', 'Kavya', 'Meera', 'Nikhil', 'Rohan'];

/** The three absentees; two hold a pass, Farah does not [stub]. */
const CHIPS = [
  { name: 'Aarav', onList: true },
  { name: 'Diya', onList: true },
  { name: 'Farah', onList: false },
];

/** The opening pass: the rows appear one at a time while the count runs up to 9 [derived]. */
const OPEN = 1.7;
const REVEAL = { dur: 1.4, t0: 0.10, step: 0.12, fade: 0.22 };
/** Beat 1: the count steps 9 -> 7 over 0.5 s, then the chip flashes [stub recipe]. */
const B1 = 1.1;
/** A learner's tap: the count lands, then the flash [derived]. */
const TAP = 0.8;
/** Farah's nudge is up for 1.25 s of the pass [derived]. */
const NUDGE = 1.5;
/** The recap row: the pen line crosses "9 names", then "7 names" pops in [derived from the stub]. */
const MORPH = 1.6;

/** Tone of a ring: on the list, or the one absentee who is not. */
function toneFor(name) {
  return NAMES.includes(name) ? 1 : 3;
}

const CSS = SIM_LOOK_DOM_CSS + MORPH_SVG_CSS + `
.bl { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: var(--sim-space-3);
  height: 100%; box-sizing: border-box; }
.bl-list, .bl-side { min-height: 0; }
.bl-list { display: flex; flex-direction: column; gap: var(--sim-space-2); }
.bl-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--sim-space-2); }
.bl-head .sim-title { margin: 0; }
.bl-count { font-size: var(--sim-text-md); }
.bl-slot { display: inline-block; width: 2.1ch; height: 1em; margin-right: 6px; }
.bl-rows { display: flex; flex-direction: column; gap: var(--sim-space-1); }
.bl-row { position: relative; display: flex; align-items: center; gap: var(--sim-space-2); height: 34px;
  padding: 0 var(--sim-space-2); border-radius: var(--sim-radius-sm); background: var(--sim-bg-cell);
  border: 2px solid var(--sim-stroke); transform-origin: left center; }
.bl-ring { flex: 0 0 auto; width: 26px; height: 26px; border-radius: var(--sim-radius-pill);
  display: grid; place-items: center; border: 2px solid var(--c);
  background: color-mix(in oklab, var(--c) 18%, var(--sim-bg-surface)); }
.bl-ring svg { width: 18px; height: 18px; }
.bl-name { flex: 1 1 auto; font-size: var(--sim-text-md); color: var(--sim-label); }
.bl-row--struck .bl-name { color: var(--sim-label-muted); }
.bl-pass { flex: 0 0 auto; font-size: var(--sim-text-sm); padding: 1px 8px; border-radius: var(--sim-radius-pill);
  border: 2px solid var(--sim-stroke); background: var(--sim-bg-surface); color: var(--sim-label-muted); }
.bl-row--struck .bl-pass { opacity: 0.45; }
.bl-strike { position: absolute; inset: 0; display: flex; align-items: center; padding: 0 10%; pointer-events: none; }
.bl-strike::after { content: ''; flex: 1 1 auto; height: 3px; border-radius: 2px; background: var(--sim-series-5);
  transform: scaleX(0) rotate(-1.4deg); transform-origin: left center; transition: transform 0.35s ease; }
.bl-row--struck .bl-strike::after { transform: scaleX(1) rotate(-1.4deg); }
.bl-morph { display: flex; align-items: center; gap: var(--sim-space-3); height: 46px; }
.bl-was { position: relative; display: inline-block; font: 800 var(--sim-text-xl)/1 var(--sim-font);
  color: var(--sim-label-muted); }
.bl-pen { position: absolute; left: -5px; right: -5px; top: 55%; height: 3px; border-radius: 2px;
  background: var(--sim-series-5); transform: scaleX(0) rotate(-1.4deg); transform-origin: left center; }
.bl-now { display: inline-block; font: 800 var(--sim-text-xl)/1 var(--sim-font); color: var(--sim-label); }
.bl-side { display: flex; flex-direction: column; gap: var(--sim-space-2); }
.bl-tray { display: flex; flex-direction: column; gap: var(--sim-space-2); flex: 1 1 auto; }
.bl-tray .sim-title { margin: 0; }
.bl-chips { display: flex; flex-direction: column; gap: var(--sim-space-2); }
.bl-nudge-slot { min-height: 20px; display: flex; align-items: center; justify-content: center; }
.bl-chip { display: flex; align-items: center; gap: var(--sim-space-2); min-height: 44px; padding: 6px 10px; cursor: pointer;
  border-radius: var(--sim-radius-md); border: 2px solid var(--sim-stroke); background: var(--sim-bg-cell);
  color: var(--sim-label); font: 700 var(--sim-text-md)/1.2 var(--sim-font); text-align: left; }
.bl-chip .bl-name { flex: 0 1 auto; }
.bl-chip:hover { border-color: var(--sim-accent); }
.bl-chip--struck { border-color: var(--sim-series-5);
  background: color-mix(in oklab, var(--sim-series-5) 14%, var(--sim-bg-surface)); }
.bl-chip--struck .bl-name { color: var(--sim-label-muted); }
.bl-chip--no { border-color: var(--sim-error); }
.bl-chip--other { border-color: var(--sim-series-3-ink); border-width: 4px; }
.bl-nudge { margin: 0; text-align: center; font: 800 var(--sim-text-sm)/1.3 var(--sim-font); color: var(--sim-error); }
.bl-reset { margin-top: auto; align-self: flex-start; min-height: 44px; padding: 6px 14px; border-radius: var(--sim-radius-pill); cursor: pointer;
  border: 2px solid var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
  color: var(--sim-label); font: 800 var(--sim-text-sm)/1 var(--sim-font); }
.bl-hint { margin: 0; font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.bl-hint--live { color: var(--sim-label); font-weight: 800; }
.bl-other { display: inline-block; font: 800 var(--sim-text-md)/1.1 var(--sim-font); color: var(--sim-label); }
@media (prefers-reduced-motion: reduce) { .bl-strike::after { transition: none; } }
.sim-dom-root--portrait .bl { grid-template-columns: minmax(0, 1fr); height: auto; gap: var(--sim-space-2); }
.sim-dom-root--portrait .bl-rows { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sim-space-1); }
.sim-dom-root--portrait .bl-chips { flex-direction: row; flex-wrap: wrap; }
.sim-dom-root--portrait .bl-pass { display: none; }
.sim-dom-root--portrait .bl-morph { height: auto; flex-wrap: wrap; gap: 8px var(--sim-space-3); }
.sim-dom-root--portrait .bl-other { flex-basis: 100%; }
.sim-dom-root--portrait .bl-reset { margin-top: 0; }
`;

const mk = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
};

export class BusListScene extends withClock(DomSimulation) {
  static WIDTH = 720;
  static HEIGHT = 560;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 640;
  static FIT = true;  // the recap row makes beat 2 the tallest beat: size the frame to what is showing
  static BEAT_STEP_MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'A bus-pass list of nine names, and a tray of three absent students to cross off.';
  static CONTROLS = [];

  async setup() {
    this._struck = new Set();   // ids of the rows already crossed off
    this._seen = new Set();     // the beats this mount has entered (the tests read it)
    this._nudge = false;        // the off-list absentee has just been tapped
    this._nudges = 0;           // how many off-list taps this beat has taken (the tests read it)
    this._mode = 'beat';        // beat | step | nudge: which pass is running
    this._els = {};
    await super.setup();
    this.render({ css: PHONE_TARGETS + CSS });
    this._build();
    this.onStep(this.stepIndex ?? 0);
  }

  /* ------------------------------------------------------------------ the board */

  _build() {
    const wrap = mk('div', 'bl');

    const list = mk('div', 'sim-card bl-list');
    list.setAttribute('data-narr', 'list');
    const head = mk('div', 'bl-head');
    head.appendChild(mk('h2', 'sim-title', 'Bus pass list'));
    const chip = mk('span', 'sim-tag bl-count');
    const slot = mk('b', 'bl-slot');
    const sr = mk('span', 'sv-sr');
    chip.append(slot, mk('span', 'bl-countword', 'names'), sr);
    head.appendChild(chip);
    const rows = mk('div', 'bl-rows');
    NAMES.forEach((name, i) => rows.appendChild(this._row(name, i)));
    const morph = mk('div', 'bl-morph');
    morph.hidden = true;
    const was = mk('span', 'bl-was');
    was.appendChild(mk('b', null, '9 names'));
    const pen = mk('i', 'bl-pen');
    was.appendChild(pen);
    const now = mk('span', 'bl-now', '7 names');
    const other = mk('span', 'bl-other', 'Absent, no pass: Farah');
    other.setAttribute('data-narr', 'other-list');
    morph.append(was, now, other);
    list.append(head, rows, morph);

    const side = mk('div', 'bl-side');
    const tray = mk('div', 'sim-card bl-tray');
    tray.appendChild(mk('h2', 'sim-title', 'Absent today'));
    const chips = mk('div', 'bl-chips');
    const chipEls = {};
    CHIPS.forEach((c, i) => {
      const el = this._chip(c, i);
      chipEls[c.name.toLowerCase()] = el;
      chips.appendChild(el);
    });
    const nudge = mk('p', 'bl-nudge', 'not on this list');
    nudge.hidden = true;
    const nudgeSlot = mk('div', 'bl-nudge-slot');   // the slot keeps its height: the message never shifts the panel
    nudgeSlot.appendChild(nudge);
    const hint = mk('p', 'bl-hint', 'Tap a name to cross it off');
    const reset = mk('button', 'bl-reset', 'Reset names');
    reset.type = 'button';
    reset.addEventListener('click', () => this._reset());
    tray.append(chips, nudgeSlot, hint, reset);
    side.appendChild(tray);

    wrap.append(list, side);
    this.root.append(wrap);

    Object.assign(this._els, { rows, slot, sr, chip, chipEls, morph, pen, now, nudge, hint, wrap });
  }

  _row(name, i) {
    const row = mk('div', 'bl-row');
    row.dataset.name = name.toLowerCase();
    const ring = mk('span', 'bl-ring');
    ring.style.setProperty('--c', `var(--sim-series-${toneFor(name)})`);
    ring.innerHTML = iconSvg('person', toneFor(name));
    row.append(ring, mk('b', 'bl-name', name), mk('span', 'sim-tag bl-pass', 'pass'), mk('span', 'bl-strike'));
    return row;
  }

  _chip(c, i) {
    const id = c.name.toLowerCase();
    const el = mk('button', 'bl-chip');
    el.type = 'button';
    el.dataset.chip = id;
    const ring = mk('span', 'bl-ring');
    ring.style.setProperty('--c', `var(--sim-series-${toneFor(c.name)})`);
    ring.innerHTML = iconSvg('person', toneFor(c.name));
    el.append(ring, mk('b', 'bl-name', c.name));
    el.addEventListener('click', () => this._tap(id, i));
    return el;
  }

  /* ------------------------------------------------------------------ state */

  _count() { return NAMES.length - this._struck.size; }

  /** Everything the DOM shows outside the live layer: struck rows, struck chips, the nudge, the hint. */
  _paint() {
    for (const row of this._els.rows.children) {
      row.classList.toggle('bl-row--struck', this._struck.has(row.dataset.name));
    }
    const n = this._count();
    this._els.sr.textContent = String(n);
    this._els.nudge.hidden = !this._nudge;
    this._els.hint.classList.toggle('bl-hint--live', this._struck.size === 0);
    this._els.hint.hidden = (this.stepIndex ?? 0) >= 2;
    this._els.chipEls.farah?.classList.toggle('bl-chip--other', (this.stepIndex ?? 0) >= 2);
    for (const id of Object.keys(this._els.chipEls)) {
      const el = this._els.chipEls[id];
      el.classList.toggle('bl-chip--struck', this._struck.has(id));
      el.classList.toggle('bl-chip--no', this._nudge && this._offList(id));
    }
    this._els.morph.hidden = !((this.stepIndex ?? 0) >= 2 && n === NAMES.length - 2);
    if (this._els.morph.hidden) {
      // A hidden recap must not keep a half-drawn pen line or a faded "7 names".
      this._els.morph.style.opacity = '';
      this._els.morph.style.transform = '';
      this._els.pen.style.transform = '';
      this._els.now.style.opacity = '';
      this._els.now.style.transform = '';
    } else {
      // The recap starts blank; the pass drives the pen line and the "7 names" in.
      this._els.morph.style.opacity = '0';
      this._els.morph.style.transform = 'translateY(8px)';
      this._els.pen.style.transform = 'scaleX(0) rotate(-1.4deg)';
      this._els.now.style.opacity = '0';
      this._els.now.style.transform = 'scale(0)';
    }
  }

  _offList(id) { return !NAMES.some((name) => name.toLowerCase() === id); }

  _tap(id) {
    if (this._offList(id)) {
      this._nudge = true;
      this._nudges += 1;
      this._mode = 'nudge';
      this._paint();
      this.play(NUDGE);
      return;
    }
    if (this._struck.has(id)) return;
    this._struck.add(id);
    this._nudge = false;
    this._mode = 'step';
    this._paint();
    this.play(TAP);
  }

  _reset() {
    this._struck.clear();
    this._nudge = false;
    this._mode = 'step';
    this._paint();
    this.play(TAP);
  }

  /* ------------------------------------------------------------------ beats */

  onStep(step) {
    const s = step ?? 0;
    this._seen.add(s);
    this._nudge = false;
    this._nudges = 0;          // a beat starts a fresh tally of off-list taps
    if (s === 0) {
      this._struck.clear();   // beat 0 owns "no row struck"
    } else {
      for (const c of CHIPS) if (c.onList) this._struck.add(c.name.toLowerCase());
    }
    this._mode = 'beat';
    this.clockReset();
    this._paint();
    this.play(s === 0 ? OPEN : s === 1 ? B1 : MORPH + 0.1);
  }

  animate(st, t) {
    const step = this.stepIndex ?? 0;
    const beatPass = this._mode === 'beat';
    const opening = beatPass && step === 0;

    // The rows appear one at a time in the opening pass [stub recipe: countSvg counts them up].
    // They keep their space in the flow while they fade in, so the frame is never
    // re-measured mid-reveal (a hidden row would change the height under the fit).
    const rows = this._els.rows.children;
    for (let k = 0; k < rows.length; k++) {
      const row = rows[k];
      const o = opening ? Math.min(1, Math.max(0, (t - (REVEAL.t0 + REVEAL.step * k)) / REVEAL.fade)) : 1;
      row.style.opacity = o.toFixed(2);
      row.style.transform = o < 1 ? `scale(${(0.97 + 0.03 * o).toFixed(3)})` : '';
      row.setAttribute('aria-hidden', o < 1 ? 'true' : 'false');
    }

    const a = st.anchor(this._els.slot);
    const cy = a.y + 12;
    const o = { size: 32, align: 'center', col: 'var(--sim-label)' };
    const n = this._count();
    if (opening) {
      countSvg(this.live, 'cnt', 0, NAMES.length, t, REVEAL.dur, a.x, cy, o);
    } else if (beatPass && step === 1) {
      countSvg(this.live, 'cnt', NAMES.length, n, Math.min(t, 0.5), 0.5, a.x, cy, o);
      if (t > 0.5) flashSvg(this.live, 'cf', a.x, cy, (t - 0.5) / FLASH_S, { r: 24 });
    } else {
      countSvg(this.live, 'cnt', n, n, 1, 1, a.x, cy, o);
    }
    if (this._mode === 'step' && t > 0.12) flashSvg(this.live, 'cf', a.x, cy, (t - 0.12) / FLASH_S, { r: 24 });

    if (this._mode === 'nudge') {
      const on = t < 1.25;
      this._nudge = on;
      this._els.nudge.hidden = !on;
      for (const id of Object.keys(this._els.chipEls)) {
        this._els.chipEls[id].classList.toggle('bl-chip--no', on && this._offList(id));
      }
    }

    // The recap row under the list: "9 names" with the pen line across it, then "7 names".
    if (!this._els.morph.hidden) {
      const u = beatPass && step === 2 ? Math.min(1, t / MORPH) : 1;
      const rise = Math.min(1, u / 0.25);
      this._els.morph.style.opacity = rise.toFixed(2);
      this._els.morph.style.transform = u < 1 ? `translateY(${((1 - rise) * 8).toFixed(1)}px)` : '';
      const pen = Math.min(1, Math.max(0, (u - 0.2) / 0.35));
      this._els.pen.style.transform = `scaleX(${pen.toFixed(3)}) rotate(-1.4deg)`;
      const pop = Math.min(1, Math.max(0, (u - 0.5) / 0.4));
      const back = 1 + 2.70158 * Math.pow(pop - 1, 3) + 1.70158 * Math.pow(pop - 1, 2);
      this._els.now.style.opacity = pop.toFixed(2);
      this._els.now.style.transform = `scale(${back.toFixed(3)})`;
    }
  }

  /* ------------------------------------------------------------------ for a test */

  testState() {
    const text = this.root ? this.root.textContent : '';
    return {
      stage: this.stepIndex ?? 0,
      seen: [...this._seen].sort().join(','),
      rows: this._els.rows ? this._els.rows.children.length : 0,
      chips: this._els.chipEls ? Object.keys(this._els.chipEls).length : 0,
      matches: CHIPS.filter((c) => c.onList).length,
      mismatch: CHIPS.filter((c) => !c.onList).length,
      count: this._count(),
      struck: this._struck ? this._struck.size : 0,
      nudge: !!this._nudge,
      nudges: this._nudges ?? 0,
      forbidden: (text.match(/difference|complement|universal set|A ?[-\u2212] ?B|A'/gi) || []).length,
    };
  }

  destroy() {
    this._els = {};
    super.destroy();
  }
}
