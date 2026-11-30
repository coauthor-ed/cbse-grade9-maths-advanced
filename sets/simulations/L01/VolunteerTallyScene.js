/**
 * VolunteerTallyScene - blk-l01-s01, "Two Sign-up Sheets" (courses/sets, L01).
 *
 * Two paper sign-up sheets side by side ("Teach a language", "Teach maths"), each with a Count button
 * and an empty tally slot, under a "Volunteers: 120" chip. Counting a sheet runs its tally up from 0
 * over 1.5 s; "Add the sheets" (live only once both have run) settles the strip into 92 + 46 = 138 and
 * the 138 chip appears beside the 120 chip and flashes once. The scene never says why the two counts
 * refuse to fit 120 - that is the next slide's question.
 *
 * Subclass of the shared VolunteerTallyBase (as VolunteerTallyScene-return): it overrides only the
 * hooks, never onBeatChange, and mutates this._s only through Object.assign.
 * Base chain: extends DomSimulation, via ./VolunteerTallyBase.js
 * (that file wraps it as withClock(DomSimulation)).
 */
import { VolunteerTallyBase, LANG_COUNT, MATHS_COUNT, SHEET_SUM } from './VolunteerTallyBase.js';
import { countSvg, transformTermsSvg, MORPH_SVG_CSS } from 'simulations/base/kit/SimMorphSvg.js';
import { flashSvg } from 'simulations/base/kit/SimFocusSvg.js';

const COUNT_DUR = 1.5;  // one tally, 0 to its number
const SUM_DUR = 1.2;    // "92 + 46" settles into "92 + 46 = 138"
const FLASH_AT = 1.0;   // the flash starts this long into the reveal
const FLASH_LEN = 0.7;

const SUM_A = [String(LANG_COUNT), ' + ', String(MATHS_COUNT)];
const SUM_B = [String(LANG_COUNT), ' + ', String(MATHS_COUNT), ' = ', String(SHEET_SUM)];
const SHEETS = [['lang', 'Teach a language', LANG_COUNT, 1], ['maths', 'Teach maths', MATHS_COUNT, 4]];
const BAR_W = [72, 54, 84, 46, 66];

const clamp01 = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : v);

const EXTRA_CSS = MORPH_SVG_CSS + `
.vt-sheets { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--sim-space-3); }
.vt-sheet { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-2); text-align: center;
  border-color: color-mix(in oklab, var(--c) 55%, var(--sim-stroke)); }
.vt-sheet h3 { margin: 0; font: 800 var(--sim-text-md)/1.2 var(--sim-font); color: var(--sim-label); }
.vt-bars { display: flex; flex-direction: column; gap: 6px; width: 82%; }
.vt-bar { display: block; height: 8px; border-radius: var(--sim-radius-pill);
  background: color-mix(in oklab, var(--sim-label) 16%, var(--sim-bg-surface)); }
.vt-slot { width: 100%; height: 56px; }
.vt-btn { min-height: 44px; box-sizing: border-box; padding: 10px 18px; border-radius: var(--sim-radius-pill); border: 2.5px solid var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface)); color: var(--sim-label);
  font: 800 var(--sim-text-md)/1 var(--sim-font); cursor: pointer; }
.vt-btn[disabled] { border-color: var(--sim-stroke); background: var(--sim-bg-cell);
  color: var(--sim-label-muted); cursor: default; }
.vt-actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sim-space-3); }
.vt-strip { flex: 1 1 auto; min-width: 170px; height: 64px; border: 2.5px dashed var(--sim-stroke);
  border-radius: var(--sim-radius-md); }
.sim-dom-root--portrait .vt-actions { flex-direction: column; align-items: stretch; }
`;

export class VolunteerTallyScene extends VolunteerTallyBase {
  static WIDTH = 660;
  static HEIGHT = 460;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 560;
  static BEAT_STEP_MAP = [
    [{ idx: 0, dwellMs: null }],  // blank sheets, Count live, Add disabled
    [{ idx: 1, dwellMs: null }],  // both tallies shown, Add live
    [{ idx: 2, dwellMs: null }],  // the sum on the strip, the 138 chip beside the 120 chip
  ];
  static ARIA_LABEL = 'Two sign-up sheets count 92 and 46 names; added they make 138, against 120 volunteers.';
  static CONTROLS = [];

  headHtml() {
    return this.volunteersChip() +
      `<span class="sim-tag vt-chip" data-chip="sum" hidden>Sheets: <b>${SHEET_SUM}</b></span>`;
  }

  extraCss() { return EXTRA_CSS; }

  bodyHtml() {
    const sheet = ([id, label, n, tone]) =>
      `<div class="sim-card vt-sheet" data-sheet="${id}" style="--c: var(--sim-series-${tone})">` +
      `<h3>${label}</h3>` +
      `<div class="vt-bars" aria-hidden="true">${BAR_W.map((w) => `<i class="vt-bar" style="width: ${w}%"></i>`).join('')}</div>` +
      `<div class="vt-slot" data-slot="${id}"></div>` +
      `<button type="button" class="vt-btn" data-count="${id}">Count</button></div>`;
    return `<div class="vt-sheets">${SHEETS.map(sheet).join('')}</div>` +
      `<div class="vt-actions"><button type="button" class="vt-btn" data-add disabled>Add the sheets</button>` +
      `<div class="vt-strip" data-strip></div></div>`;
  }

  noteRows() { return [{ text: 'Each bar stands for a name.' }]; }

  wire() {
    this.root.querySelectorAll('[data-count]').forEach((b) => {
      b.addEventListener('click', () => this._count(b.getAttribute('data-count')));
    });
    this._els.add = this.root.querySelector('[data-add]');
    this._els.strip = this.root.querySelector('[data-strip]');
    this._els.sumChip = this.root.querySelector('[data-chip="sum"]');
    this._els.slot = { lang: this.root.querySelector('[data-slot="lang"]'), maths: this.root.querySelector('[data-slot="maths"]') };
    if (this._els.add) this._els.add.addEventListener('click', () => this._add());
  }

  testState() {
    return {
      stage: this.stepIndex ?? 0,
      langDone: !!(this._s.lang && this._s.lang.done),
      mathsDone: !!(this._s.maths && this._s.maths.done),
      addEnabled: !(this._els.add && this._els.add.hasAttribute && this._els.add.hasAttribute('disabled')),
      sumShown: !!this._s.sum,
      sumDone: !!this._s.sumDone,
    };
  }

  onStep(step) {
    const c = this.clock ?? 0;  // elapsed on the old timeline: shift it back so a run in flight never restarts
    if (c > 0) {
      for (const k of Object.keys(this._s)) if (/At$/.test(k) && typeof this._s[k] === 'number') this._s[k] -= c;
      for (const [id] of SHEETS) if (this._s[id]) this._s[id].at -= c;  // each tally's own start: nested, so the loop above misses it
    }
    this.clockReset();
    if (step >= 1) {  // beat 0 leaves both sheets blank: the learner taps Count first
      for (const [id] of SHEETS) if (!this._s[id]) this._count(id);  // the beat tallies any untapped sheet
      if (step >= 2 && !this._s.sum) this._reveal();                 // the slide's reveal, however far they got
    }
    this._sync();
    // nothing runs on a fresh beat 0; a beat 0 reached with state already on it re-plays that state
    if (step >= 1 || this._s.lang || this._s.maths) this._rerun(Math.max(SUM_DUR + FLASH_AT + FLASH_LEN, COUNT_DUR + 0.2) + c);
  }

  animate(st, t) {
    const live = this.live;
    for (const [id, , n, tone] of SHEETS) {
      const c = this._s[id], slot = this._els.slot && this._els.slot[id];
      if (!c || !slot) continue;
      const a = st.anchor(slot);
      const v = countSvg(live, id, 0, n, t - c.at, COUNT_DUR, a.x, a.y + 16, { size: 40, align: 'center', col: `var(--sim-series-${tone}-ink)` });
      if (v >= n) c.done = true;
    }
    if (!this._s.sum) return;
    const u = this._s.sumDone ? 1 : clamp01((t - (this._s.sumAt ?? 0)) / SUM_DUR);
    if (u >= 1) this._s.sumDone = true;
    if (this._els.strip) {
      const a = st.anchor(this._els.strip);
      transformTermsSvg(live, 'sum', SUM_A, SUM_B, a.x, a.y + 14, u, { size: 34, align: 'center', col: 'var(--sim-label)' });
    }
    const chip = this._els.sumChip;
    if (chip) {
      const p = st.anchor(chip);
      const fu = this._s.flashDone ? 1 : clamp01((t - (this._s.sumAt ?? 0) - FLASH_AT) / FLASH_LEN);
      if (fu > 0 && fu < 1) flashSvg(live, 'flash', p.x, p.y, fu, { r: 30 });
      else if (fu >= 1) this._s.flashDone = true;
    }
  }

  /** One tap per sheet: the tally runs, the button spends itself. */
  _count(id) {
    if (this._s[id]) return;
    Object.assign(this._s, { [id]: { at: this.clock ?? 0, done: false } });
    const b = this.root.querySelector(`[data-count="${id}"]`);
    if (b) { b.setAttribute('disabled', ''); b.textContent = 'Counted'; }
    this._rerun(COUNT_DUR);
  }

  _add() {
    if (!this._s.lang || !this._s.maths || this._s.sum) return;
    this._reveal();
    this._rerun(SUM_DUR + FLASH_AT + FLASH_LEN);
  }

  _reveal() {
    Object.assign(this._s, { sum: true, sumAt: this.clock ?? 0, sumDone: false, flashDone: false });
    this._sync();
  }

  _sync() {
    const ready = !!(this._s.lang && this._s.maths);
    if (this._els.add) this._els.add[ready ? 'removeAttribute' : 'setAttribute']('disabled', '');
    if (this._els.sumChip) this._els.sumChip[ready && this._s.sum ? 'removeAttribute' : 'setAttribute']('hidden', '');
  }
}
