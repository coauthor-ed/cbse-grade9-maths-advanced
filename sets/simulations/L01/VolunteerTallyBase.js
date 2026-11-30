/**
 * VolunteerTallyBase - the shared base for the two L01 volunteer mounts of courses/sets:
 *   VolunteerTallyScene        (blk-l01-s01, two sign-up sheets and a sum that will not fit)
 *   VolunteerTallyScene-return (blk-l01-s07, the same 120 volunteers as a dot field under two rings)
 *
 * Owns the shared numbers, the shared shell (head row, body, note line), the "Volunteers: 120" chip,
 * the two ring buttons, the 120-dot field layout, the shared stylesheet and the clock re-run.
 * A subclass sets its own static BEAT_STEP_MAP, overrides extraCss/headHtml/bodyHtml/noteRows/wire,
 * and touches this._s only through Object.assign(this._s, {...}). It never defines onBeatChange:
 * beat to state goes through onStep(step), which the base calls once at the end of setup() and the
 * engine calls again on every beat change.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { withClock } from 'simulations/base/kit/SimClock.js';
import { SIM_LOOK_DOM_CSS, noteLineHtml } from 'simulations/base/kit/SimLookDom.js';
import { vennSpec } from 'simulations/base/kit/SimVennSpec.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

export const VOLUNTEERS = 120;  // the drive's volunteer total [slide blk-l01-s01]
export const LANG_COUNT = 92;   // names on the language sheet [slide]
export const MATHS_COUNT = 46;  // names on the maths sheet [slide]
export const SHEET_SUM = 138;   // 92 + 46 [derived] - the sheets mount shows it, this one never does

export const FIELD_W = 620;     // the dot field's own design box
export const FIELD_H = 316;
export const DOT_R = 7;

/** Ring geometry plus the 120 dot positions: 74 language only, 18 in the lens, 28 maths only. */
export function fieldLayout() {
  const V = vennSpec({
    box: { x: 0, y: 0, w: FIELD_W, h: FIELD_H, rx: 18 },
    rings: [{ id: 'L', label: 'teach a language' }, { id: 'M', label: 'teach maths' }],
    pad: 14, labelRoom: 6, overlap: 0.42,
  });
  const dots = [];
  for (const [m, n] of [[1, 74], [3, 18], [2, 28]]) {
    for (const p of V.slots(m, n, { r: DOT_R, gap: 3 })) dots.push({ x: p.x, y: p.y, m });
  }
  return { V, dots, lens: V.region(3).anchor };
}

export const TALLY_CSS = SIM_LOOK_DOM_CSS + `
.vt { display: flex; flex-direction: column; gap: var(--sim-space-3); height: 100%; box-sizing: border-box; }
.vt-head { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sim-space-2); }
.vt-chip { font-size: var(--sim-text-md); }
.vt-chip b { font-size: var(--sim-text-lg); }
.vt-body { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; gap: var(--sim-space-3); }
.vt-ringchip { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; box-sizing: border-box; padding: 8px 14px; border-radius: var(--sim-radius-pill);
  border: 2.5px solid var(--c); background: color-mix(in oklab, var(--c) 14%, var(--sim-bg-surface));
  font: 800 var(--sim-text-md)/1.2 var(--sim-font); color: var(--sim-label); cursor: pointer; }
.vt-ringchip b { font-size: var(--sim-text-lg); }
.vt-ringchip[aria-pressed="true"] { box-shadow: var(--sim-lift); }
.vt-ringchip[hidden] { display: none; }
.vt-swatch { width: 14px; height: 14px; border-radius: var(--sim-radius-pill); background: var(--c); }
.vt-fieldbox { position: relative; flex: 1 1 auto; min-height: 0; }
.vt-field { display: block; width: 100%; height: auto; }
.vt-dot { fill: color-mix(in oklab, var(--sim-label) 38%, var(--sim-bg-surface));
  transition: fill 0.25s ease, fill-opacity 0.25s ease; }
.vt-hit { fill: transparent; pointer-events: all; cursor: pointer; }
.vt-field[data-lit="L"] .vt-dot[data-m="1"], .vt-field[data-lit="L"] .vt-dot[data-m="3"] { fill: var(--sim-series-1); }
.vt-field[data-lit="M"] .vt-dot[data-m="2"], .vt-field[data-lit="M"] .vt-dot[data-m="3"] { fill: var(--sim-series-4); }
.vt-field[data-lit="L"] .vt-dot[data-m="2"], .vt-field[data-lit="M"] .vt-dot[data-m="1"] { fill-opacity: 0.22; }
`;

export class VolunteerTallyBase extends withClock(DomSimulation) {
  static WIDTH = 660;
  static HEIGHT = 480;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 560;
  static FIT = true;  // read-only board: size the frame to what the beat shows
  static BEAT_STEP_MAP = [
    [{ idx: 0, dwellMs: null }],
    [{ idx: 1, dwellMs: null }],
    [{ idx: 2, dwellMs: null }],
  ];
  static ARIA_LABEL = 'Two volunteer sign-up sheets, 92 and 46 names, against 120 volunteers.';
  static CONTROLS = [];

  async setup() {
    this._s = {};     // scene state; a subclass mutates it only through Object.assign
    this._els = {};   // elements the scene reads while animating
    await super.setup();
    this.render({
      css: PHONE_TARGETS + TALLY_CSS + this.extraCss(),
      html: `<div class="vt"><div class="vt-head">${this.headHtml()}</div>` +
        `<div class="vt-body">${this.bodyHtml()}</div>${noteLineHtml(this.noteRows())}</div>`,
    });
    this._els.head = this.root.querySelector('.vt-head');
    this._els.body = this.root.querySelector('.vt-body');
    this.wire();
    this.onStep(this.stepIndex ?? 0);
  }

  /* Hooks a subclass overrides. */
  extraCss() { return ''; }
  headHtml() { return this.volunteersChip(); }
  bodyHtml() { return ''; }
  noteRows() { return [{ text: 'One dot, one volunteer.' }]; }
  wire() {}
  onStep() {}  // beat to state: the engine calls this with (step, beat) after clamping the beat

  /** The plain count chip both mounts show. */
  volunteersChip() {
    return `<span class="sim-tag vt-chip" data-chip="volunteers">Volunteers: <b>${VOLUNTEERS}</b></span>`;
  }

  /** The two ring buttons: a swatch, the label and its count; hidden until the rings are taught. */
  ringChips() {
    return [['L', 'teach a language', LANG_COUNT, 1], ['M', 'teach maths', MATHS_COUNT, 4]].map(([id, label, n, tone]) =>
      `<button type="button" class="vt-ringchip" data-ringbtn="${id}" aria-pressed="false" style="--c: var(--sim-series-${tone})" hidden>` +
      `<i class="vt-swatch"></i>${esc(label)}: <b>${n}</b></button>`).join('');
  }

  /** The 120-dot field: the dots, then one whole-disc hit area per ring (the dots never take events). */
  dotFieldSvg() {
    const { V, dots } = fieldLayout();
    const ds = dots.map((d) => `<circle class="vt-dot" data-m="${d.m}" cx="${d.x.toFixed(1)}" cy="${d.y.toFixed(1)}" r="${DOT_R}"/>`).join('');
    const hits = V.rings.map((r) => `<circle class="vt-hit" cx="${r.cx.toFixed(1)}" cy="${r.cy.toFixed(1)}" r="${r.r.toFixed(1)}"/>`).join('');
    return `<svg class="vt-field" data-lit="none" viewBox="0 0 ${FIELD_W} ${FIELD_H}" role="img" ` +
      `aria-label="A field of 120 volunteer dots.">${ds}${hits}</svg>`;
  }

  /** A fresh clock run that keeps recorded "*At" start times meaningful (play always restarts at 0).
   *  A start may land before 0 - that is what keeps an already running tally from visibly restarting. */
  _rerun(dur) {
    const c = this.clock ?? 0;
    if (c > 0) {
      for (const k of Object.keys(this._s)) {
        if (/At$/.test(k) && typeof this._s[k] === 'number') this._s[k] -= c;
      }
    }
    this.play(Math.max(dur, 1.4) + c);
  }
}
