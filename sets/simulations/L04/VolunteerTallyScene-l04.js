/**
 * VolunteerTallyScene-l04 - blk-l04-s01, the setup mount for the predict "how many teach both?"
 * (courses/sets, L04).
 *
 * Two paper sign-up sheets side by side ("Teach a language", "Teach a maths") under a
 * "Volunteers: 120" chip. Each sheet has a Count button and a tally slot: a tap counts that
 * sheet up to its number over 1.5 s, in fives, the way a sign-up tally is written. Beat 1 tallies
 * any sheet the learner has not tallied yet, so both numbers are on the board by then.
 *
 * This mount never adds the sheets: 92 + 46 = 138 would hand over the predict's answer
 * (138 - 120 = 18), so there is no "Add the sheets" button, no result strip and no third control.
 *
 * Subclass of the shared VolunteerTallyBase (as L01's two mounts): it overrides only the hooks,
 * never onBeatChange, and mutates this._s only through Object.assign.
 * Base chain: extends DomSimulation, via ../L01/VolunteerTallyBase.js
 * (that file wraps it as withClock(DomSimulation)).
 */
import { VolunteerTallyBase, VOLUNTEERS, LANG_COUNT, MATHS_COUNT } from '../L01/VolunteerTallyBase.js';
import { countSvg } from 'simulations/base/kit/SimMorphSvg.js';

const COUNT_DUR = 1.5;  // one tally, 0 to its number

const SHEETS = [['lang', 'Teach a language', LANG_COUNT, 1], ['maths', 'Teach maths', MATHS_COUNT, 4]];
const ROW_W = [72, 54, 84, 46];   // name-stroke widths, as a % of the list column

/** One volunteer: head and shoulders with a neck gap, in the sheet's own colour.
 *  The same bust language as the L03 field mount, so a mark reads as a person here too. */
function bustSvg(cls = '') {
  return `<svg class="vt-bust ${cls}" viewBox="0 0 20 20" aria-hidden="true" focusable="false">` +
    `<circle class="vt-bust-head" cx="10" cy="5.8" r="4.2"/>` +
    `<path class="vt-bust-body" d="M 1.8 20 A 8.2 8.2 0 0 1 18.2 20 Z"/></svg>`;
}

/** A tally is written in fives: show the last multiple of five, and the exact number at the end. */
function tallyStep(v, n) {
  const r = Math.round(v);
  return r >= n ? n : Math.floor(r / 5) * 5;
}

const EXTRA_CSS = `
.vt-sheets { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--sim-space-3); }
.vt-sheet { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-2); text-align: center;
  border-color: color-mix(in oklab, var(--c) 55%, var(--sim-stroke)); }
.vt-sheethead { display: flex; align-items: center; justify-content: center; gap: 8px; }
.vt-sheethead::before { content: ''; width: 22px; flex: none; }  /* spacer the size of the badge: the title stays centred when the badge lands */
.vt-sheet h3 { margin: 0; font: 800 var(--sim-text-md)/1.2 var(--sim-font); color: var(--sim-label); }
.vt-tick { width: 22px; height: 22px; flex: none; visibility: hidden; opacity: 0;
  color: var(--sim-bg-deep); background: var(--c); border-radius: 50%; }
.vt-sheet[data-done="1"] .vt-tick { visibility: visible; opacity: 1; animation: vt-pop .45s cubic-bezier(.2, 1.4, .4, 1); }
.vt-chip { display: inline-flex; align-items: center; gap: 8px; font-size: var(--sim-text-lg); }
.vt-chip b { font-size: var(--sim-text-xl); }
.vt-bust { width: 14px; height: 14px; flex: none; display: block; }
.vt-bust-head { fill: var(--c); }
.vt-bust-body { fill: color-mix(in oklab, var(--c) 68%, var(--sim-bg-deep)); }
.vt-bust--chip { width: 16px; height: 16px; }
.vt-bust--chip .vt-bust-head { fill: var(--sim-label-muted); }
.vt-bust--chip .vt-bust-body { fill: color-mix(in oklab, var(--sim-label-muted) 62%, var(--sim-bg-deep)); }
.vt-rows { display: flex; flex-direction: column; gap: 3px; width: 84%; }
.vt-row { display: flex; align-items: center; gap: 8px; }
.vt-bar { display: block; flex: none; height: 8px; border-radius: var(--sim-radius-pill);
  background: color-mix(in oklab, var(--sim-label) 30%, var(--sim-bg-surface)); }
.vt-more { margin-left: 22px; font: 700 var(--sim-text-sm)/1 var(--sim-font); color: var(--sim-label-muted); }
.vt-slot { width: 100%; height: 56px; border-radius: var(--sim-radius-sm);
  display: flex; align-items: center; justify-content: center;
  background: color-mix(in oklab, var(--c) 10%, var(--sim-bg-cell)); }
.vt-hint { font: 700 var(--sim-text-sm)/1 var(--sim-font); color: var(--sim-label-muted); }
.vt-sheet[data-counted="1"] .vt-hint { display: none; }
.vt-btn { padding: 10px 18px; border-radius: var(--sim-radius-pill); border: 2.5px solid var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface)); color: var(--sim-label);
  font: 800 var(--sim-text-sm)/1 var(--sim-font); cursor: pointer; }
.vt-btn:hover { box-shadow: var(--sim-lift); }
@keyframes vt-pop { from { transform: scale(.4); opacity: 0; } 60% { transform: scale(1.15); } to { transform: scale(1); opacity: 1; } }
.sim-dom-root--portrait .vt-sheet h3 { font-size: 20px; }
.sim-dom-root--portrait.sim-dom-root--portrait .vt-btn { font-size: 18px; min-height: 62px; min-width: 88px; }
.sim-dom-root--portrait .vt-hint { font-size: 16px; text-align: center; }
.sim-dom-root--portrait .vt-chip { font-size: 20px; }
.sim-dom-root--portrait .vt-sim-note { font-size: 16px; }
`;

export class VolunteerTallySceneL04 extends VolunteerTallyBase {
  static WIDTH = 660;
  static HEIGHT = 400;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 480;  // the sheets stay side by side: the predict card shows this mount at 274 px
  static BEAT_STEP_MAP = [
    [{ idx: 0, dwellMs: null }],  // both sheets blank, both Count buttons live
    [{ idx: 1, dwellMs: null }],  // both sheets carry their tally
  ];
  static ARIA_LABEL = 'Two volunteer sign-up sheets: 92 names on the language sheet, 46 on the maths sheet, against 120 volunteers.';
  static CONTROLS = [];

  extraCss() { return EXTRA_CSS; }

  headHtml() {
    // The helper's chip, with one volunteer bust in front of the total: 120 is a crowd of people.
    return `<span class="sim-tag vt-chip" data-chip="volunteers">${bustSvg('vt-bust--chip')}` +
      `<span>Volunteers: <b>${VOLUNTEERS}</b></span></span>`;
  }

  bodyHtml() {
    const sheet = ([id, label, , tone]) =>
      `<div class="sim-card vt-sheet" data-sheet="${id}" data-counted="0" data-done="0" style="--c: var(--sim-series-${tone})">` +
      `<div class="vt-sheethead"><h3>${label}</h3>` +
      `<svg class="vt-tick" viewBox="0 0 24 24" aria-hidden="true" focusable="false">` +
      `<path d="M 4.5 12.5 L 10 18 L 19.5 6.5" fill="none" stroke="currentColor" stroke-width="3.6" ` +
      `stroke-linecap="round" stroke-linejoin="round"/></svg></div>` +
      `<div class="vt-rows" aria-hidden="true">${ROW_W.map((w) =>
        `<i class="vt-row">${bustSvg()}<i class="vt-bar" style="width: ${w}%"></i></i>`).join('')}` +
      `<i class="vt-more">...</i></div>` +
      `<div class="vt-slot" data-slot="${id}"><span class="vt-hint">not counted yet</span></div>` +
      `<button type="button" class="vt-btn" data-count="${id}">Count</button></div>`;
    return `<div class="vt-sheets">${SHEETS.map(sheet).join('')}</div>`;
  }

  noteRows() {
    return [{ text: 'Only a few names are drawn: every figure is one volunteer, and each tally is counted in fives.' }];
  }

  wire() {
    this.root.querySelectorAll('[data-count]').forEach((b) => {
      b.addEventListener('click', () => this._count(b.getAttribute('data-count')));
    });
    this._els.slot = {
      lang: this.root.querySelector('[data-slot="lang"]'),
      maths: this.root.querySelector('[data-slot="maths"]'),
    };
  }

  testState() {
    return {
      stage: this.stepIndex ?? 0,
      volunteers: VOLUNTEERS,
      langStarted: this._s.langAt !== undefined && this._s.langAt !== null,
      mathsStarted: this._s.mathsAt !== undefined && this._s.mathsAt !== null,
      langDone: !!this._s.langDone,
      mathsDone: !!this._s.mathsDone,
      langRuns: this._s.langRuns ?? 0,
      mathsRuns: this._s.mathsRuns ?? 0,
      buttons: this.root.querySelectorAll('[data-count]').length,
      controls: (this.constructor.CONTROLS || []).length,
    };
  }

  onStep(step) {
    const c = this.clock ?? 0;  // elapsed on the old timeline: shift it back so a tally in flight never restarts
    if (c > 0) {
      for (const k of Object.keys(this._s)) if (/At$/.test(k) && typeof this._s[k] === 'number') this._s[k] -= c;
    }
    this.clockReset();
    if (step >= 1) {
      for (const [id] of SHEETS) {
        if (this._s[`${id}At`] === undefined || this._s[`${id}At`] === null) this._count(id);
      }
    }
    // a tally that is already on the board must be drawn again after the clock was reset
    if (this._s.langAt !== undefined || this._s.mathsAt !== undefined) this._rerun(COUNT_DUR + 0.2);
  }

  animate(st, t) {
    const live = this.live;
    for (const [id, , n] of SHEETS) {
      const at = this._s[`${id}At`];
      if (at === undefined || at === null) continue;
      const slot = this._els.slot && this._els.slot[id];
      if (!slot) continue;
      const a = st.anchor(slot);
      const v = countSvg(live, id, 0, n, t - at, COUNT_DUR, a.x, a.y + 12, {
        size: 40, align: 'center', col: 'var(--sim-label)', fmt: (x) => tallyStep(x, n),
      });
      if (v >= n && !this._s[`${id}Done`]) {
        Object.assign(this._s, { [`${id}Done`]: true });
        this._mark(id, 'data-done', '1');
      }
    }
  }

  /** Flag a sheet card: 'data-counted' (its tally has started) or 'data-done' (it has landed). */
  _mark(id, attr, val) {
    const card = this.root.querySelector(`[data-sheet="${id}"]`);
    if (card) card.setAttribute(attr, val);
  }

  /** One tap per sheet: the tally runs from 0 to that sheet's number; a second tap runs it again. */
  _count(id) {
    Object.assign(this._s, {
      [`${id}At`]: this.clock ?? 0,
      [`${id}Done`]: false,
      [`${id}Runs`]: (this._s[`${id}Runs`] ?? 0) + 1,
    });
    this._mark(id, 'data-counted', '1');
    this._mark(id, 'data-done', '0');
    const card = this.root.querySelector(`[data-sheet="${id}"]`);
    card?.querySelector('.vt-hint')?.remove();   // the slot now carries the tally itself
    this._rerun(COUNT_DUR);
  }
}
