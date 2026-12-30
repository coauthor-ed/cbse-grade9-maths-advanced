/**
 * PasscodePadScene - the L02 phone passcode pad.
 * Standalone mode (hostRole !== 'episode'): four slots + keypad, mounted on blk-l02-s01/s03.
 * Socratic Episode mode (hostRole === 'episode'): interactive 4-digit passcode lab
 * comparing with-repeats (10,000) vs no-repeats (10 x 9 x 8 x 7 = 5,040), plus
 * rule-comparison and fresh 3-digit locker transfer views.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { SimMascotDom } from 'simulations/base/SimMascotDom.js';
import { burst, SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';

const MOUNT_BEATS = 3;
const SLOT_COUNT = 4;
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const EP_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const DEMO_CODE = ['4', '7', '2', '9'];
const HINTS = [
  'tap a key',
  'one digit in - tap 3 more',
  'two digits in - tap 2 more',
  'three digits in - tap 1 more',
  'four digits in - the pad is full',
];
const LOCK_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

const NOTE = 'Each chip counts the choices still free, not the digits typed.';

const CSS = `
.pb-root { display: flex; flex-direction: column; }
.pb-wrap { display: flex; flex-direction: row; gap: var(--sim-space-2); flex: 1 1 auto; min-height: 0; }
.pb-pad { padding: 6px 10px; gap: 4px; flex: 1 1 0; min-width: 0; min-height: 0; }
.pb-head { display: flex; align-items: center; gap: var(--sim-space-2); }
.pb-head .sim-title { flex: 1 1 auto; white-space: nowrap; margin: 0; }
.pb-lock { position: relative; flex: none; width: 18px; height: 14px; border: 2.5px solid var(--sim-stroke); border-radius: 4px; }
.pb-lock::before { content: ''; position: absolute; left: 50%; bottom: 100%; transform: translateX(-50%); width: 9px; height: 8px; border: 2.5px solid var(--sim-stroke); border-bottom: none; border-radius: 5px 5px 0 0; }
.pb-hint { display: flex; justify-content: center; }
.pb-hint[hidden] { display: none; }
.pb-hint .sim-tag { font-weight: 700; padding: 2px 8px; }
.pb-slots { display: flex; gap: var(--sim-space-2); justify-content: center; margin: 2px 0; }
.pb-slot { display: flex; flex-direction: column; align-items: center; gap: 2px; flex: 1 1 0; min-width: 0; }
.pb-chip { font-size: var(--sim-text-sm); font-weight: 800; color: var(--sim-accent); border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface)); border-radius: var(--sim-radius-sm); min-width: 40px; padding: 1px 6px; text-align: center; }
.pb-box { display: flex; align-items: center; justify-content: center; width: 100%; min-height: 30px; font-size: var(--sim-text-lg); font-weight: 800; border: var(--sim-border); border-radius: var(--sim-radius-sm); background: var(--sim-bg-surface); }
.pb-box--empty { border-style: dashed; }
.pb-box--filled { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface)); }
.pb-box--new { animation: pb-pop 280ms cubic-bezier(0.22, 1.2, 0.36, 1); }
.pb-slots--full .pb-box { background: var(--sim-accent); color: var(--sim-bg-deep); }
.pb-keys { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; flex: 1 1 auto; grid-auto-rows: minmax(28px, 1fr); }
.pb-key { font-size: var(--sim-text-md); font-weight: 700; padding: 2px 0; border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-cell); color: var(--sim-label); cursor: pointer; }
.pb-key--used { color: color-mix(in oklab, var(--sim-label) 58%, var(--sim-label-muted)); background: color-mix(in oklab, var(--sim-label-muted) 14%, var(--sim-bg-cell)); border-style: dashed; border-color: var(--sim-label-muted); text-decoration: line-through; text-decoration-color: var(--sim-label-muted); cursor: default; }
.pb-key--blank { visibility: hidden; }
.pb-clear { font-size: var(--sim-text-sm); font-weight: 700; padding: 2px 0; border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-cell); color: var(--sim-label); cursor: pointer; }
.pb-side { flex: 0 0 112px; align-self: flex-end; display: flex; flex-direction: column; justify-content: flex-end; min-width: 0; }
.pb-figure { position: relative; flex: 0 0 130px; height: 130px; }
.pb-figure .q-mascot { left: 50% !important; top: auto !important; bottom: 0 !important; transform: translateX(-50%); }
@keyframes pb-pop { 0% { transform: scale(0.62); } 62% { transform: scale(1.07); } 100% { transform: scale(1); } }
@keyframes pp-slide-in { 0% { opacity: 0; transform: translateY(-6px) scale(0.86); } 65% { opacity: 1; transform: translateY(0) scale(1.05); } 100% { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes pp-bar-grow { 0% { transform: scaleX(0.18); transform-origin: left center; } 100% { transform: scaleX(1); transform-origin: left center; } }
@media (prefers-reduced-motion: reduce) { .pb-box--new, .pp-ep__box--pop, .pp-ep__chip--pop, .pp-ep__bar-anim { animation: none !important; transition: none !important; } }

/* Episode mode (compact 680x350 landscape, 380x500 portrait) */
.pp-ep {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 104px;
  grid-template-rows: auto auto auto auto;
  gap: 8px 10px;
  width: 100%;
  height: 100%;
  padding: 10px 12px;
  box-sizing: border-box;
  align-content: center;
  font-family: var(--sim-font);
  color: var(--sim-label);
}
.pp-ep__head {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.pp-ep__title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font: 800 17px/1.15 var(--sim-font);
  color: var(--sim-label);
}
.pp-ep__badge {
  padding: 4px 10px;
  border-radius: var(--sim-radius-pill);
  border: 2px solid color-mix(in oklab, var(--sim-accent) 60%, var(--sim-label));
  background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface));
  color: var(--sim-label);
  font: 700 14px/1.1 var(--sim-font);
  white-space: nowrap;
}
.pp-ep__card {
  grid-column: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
}
.pp-ep__slots {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}
.pp-ep__slots--3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  max-width: 340px;
  margin: 0 auto;
  width: 100%;
}
.pp-ep__slot {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.pp-ep__chip {
  min-width: 66px;
  padding: 2px 7px;
  border-radius: var(--sim-radius-pill);
  border: 2px solid var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
  color: var(--sim-label);
  font: 800 14px/1.1 var(--sim-font);
  text-align: center;
  white-space: nowrap;
}
.pp-ep__chip--muted {
  border-color: var(--sim-label-muted);
  background: transparent;
  color: var(--sim-label-muted);
}
.pp-ep__chip--hi {
  border-color: var(--sim-accent);
  background: var(--sim-accent);
  color: var(--sim-bg-deep);
}
.pp-ep__box {
  width: 100%;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--sim-radius-sm);
  border: 2px dashed var(--sim-label-muted);
  background: var(--sim-bg-cell);
  font: 800 22px/1 var(--sim-font-display);
  color: var(--sim-label);
  box-sizing: border-box;
}
.pp-ep__box--filled {
  border-style: solid;
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 18%, var(--sim-bg-surface));
}
.pp-ep__box--full {
  border-style: solid;
  border-color: var(--sim-accent);
  background: var(--sim-accent);
  color: var(--sim-bg-deep);
}
.pp-ep__box--pop {
  animation: pb-pop 280ms cubic-bezier(0.22, 1.2, 0.36, 1) both;
}
.pp-ep__chip--pop {
  animation: pp-slide-in 260ms cubic-bezier(0.22, 1.2, 0.36, 1) both;
}
.pp-ep__bar-anim {
  animation: pp-bar-grow 380ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
.pp-ep__prod {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 8px;
  border-radius: var(--sim-radius-sm);
  background: color-mix(in oklab, var(--sim-accent) 10%, var(--sim-bg-cell));
  font: 800 15px/1.15 var(--sim-font-display);
  color: var(--sim-label);
}
.pp-ep__prod-muted {
  font: 700 14px/1.15 var(--sim-font);
  color: var(--sim-label-muted);
}
.pp-ep__head-r {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.pp-ep__replay {
  padding: 4px 10px;
  border-radius: var(--sim-radius-pill);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 55%, var(--sim-bg-surface));
  background: var(--sim-bg-cell);
  color: var(--sim-label);
  font: 700 14px/1.1 var(--sim-font);
  cursor: pointer;
  white-space: nowrap;
}
.pp-ep__replay:hover {
  border-color: var(--sim-accent);
}
.pp-ep__dup {
  display: inline-block;
  padding: 0 2px;
  border-radius: 3px;
  background: var(--sim-danger);
  color: var(--sim-bg-deep);
}
.pp-ep__mini-slots {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}
.pp-ep__mini-chip {
  padding: 2px 7px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
  font: 800 14px/1.1 var(--sim-font-display);
  color: var(--sim-label);
}
.pp-ep__mini-chip--bad {
  border-color: var(--sim-danger);
  background: color-mix(in oklab, var(--sim-danger) 16%, var(--sim-bg-surface));
}
.pp-ep__mini-op {
  font: 800 14px/1 var(--sim-font);
  color: var(--sim-label-muted);
}
.pp-ep__scale-bar {
  height: 10px;
  border-radius: 5px;
  background: var(--sim-bg-cell);
  overflow: hidden;
  border: 1px solid color-mix(in oklab, var(--sim-stroke) 35%, var(--sim-bg-surface));
}
.pp-ep__scale-fill {
  height: 100%;
  background: var(--sim-accent);
  border-radius: 5px;
}
.pp-ep__scale-fill--bad {
  background: var(--sim-danger);
}
.pp-ep__slot-lbl {
  font: 700 14px/1 var(--sim-font);
  color: var(--sim-label-muted);
}
.pp-ep__keys {
  display: grid;
  grid-template-columns: repeat(10, minmax(0, 1fr));
  gap: 5px;
}
.pp-ep__keys--5 {
  grid-template-columns: repeat(5, minmax(0, 1fr));
  max-width: 340px;
  margin: 0 auto;
  width: 100%;
}
.pp-ep__key {
  height: 36px;
  border-radius: var(--sim-radius-sm);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 45%, var(--sim-bg-surface));
  background: var(--sim-bg-cell);
  color: var(--sim-label);
  font: 800 16px/1 var(--sim-font);
  cursor: pointer;
  padding: 0;
}
.pp-ep__key--locked {
  cursor: default;
}
.pp-ep__key--used {
  border-style: dashed;
  border-color: var(--sim-label-muted);
  background: color-mix(in oklab, var(--sim-label-muted) 16%, var(--sim-bg-cell));
  color: var(--sim-label-muted);
  text-decoration: line-through;
  cursor: default;
}
.pp-ep__mascot {
  grid-column: 2;
  grid-row: 2 / 4;
  position: relative;
  width: 104px;
  height: 132px;
  align-self: end;
  justify-self: center;
}
.pp-ep__mascot .q-mascot {
  left: 50% !important;
  top: auto !important;
  bottom: 0 !important;
  transform: translateX(-50%);
}
.pp-ep__bar-wrap {
  grid-column: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.pp-ep__bar {
  display: flex;
  height: 28px;
  border-radius: 7px;
  overflow: hidden;
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 50%, var(--sim-bg-surface));
  background: var(--sim-bg-cell);
}
.pp-ep__bar-keep {
  display: flex;
  align-items: center;
  justify-content: center;
  background: color-mix(in oklab, var(--sim-accent) 26%, var(--sim-bg-surface));
  color: var(--sim-label);
  font: 800 14px/1 var(--sim-font);
  white-space: nowrap;
  overflow: hidden;
  border-right: 2px solid var(--sim-stroke);
}
.pp-ep__bar-keep--hi {
  background: var(--sim-accent);
  color: var(--sim-bg-deep);
}
.pp-ep__bar-drop {
  display: flex;
  align-items: center;
  justify-content: center;
  background: color-mix(in oklab, var(--sim-danger) 24%, var(--sim-bg-surface));
  color: var(--sim-label);
  font: 800 14px/1 var(--sim-font);
  white-space: nowrap;
  overflow: hidden;
}
.pp-ep__bar-drop--hi {
  background: var(--sim-danger);
  color: var(--sim-bg-deep);
}
.pp-ep__bar-unknown {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font: 700 14px/1 var(--sim-font);
  color: var(--sim-label-muted);
}
.pp-ep__foot {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 12px;
  border-radius: 10px;
  border: 2px solid color-mix(in oklab, var(--sim-accent) 45%, var(--sim-bg-surface));
  background: color-mix(in oklab, var(--sim-bg-surface) 92%, var(--sim-accent));
}
.pp-ep__verdict {
  margin: 0;
  font: 700 15px/1.25 var(--sim-font);
  color: var(--sim-label);
}
.pp-ep__hi { color: var(--sim-accent); font-weight: 800; }
.pp-ep__bad { color: var(--sim-danger); font-weight: 800; }
.pp-ep__cue {
  flex: none;
  padding: 5px 11px;
  border-radius: var(--sim-radius-pill);
  border: 2px solid var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
  color: var(--sim-label);
  font: 700 14px/1.1 var(--sim-font);
  cursor: pointer;
  white-space: nowrap;
}
.pp-ep__compare {
  grid-column: 1;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.pp-ep__col {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 11px;
  border-radius: var(--sim-radius-md);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 35%, var(--sim-bg-surface));
  background: var(--sim-bg-surface);
}
.pp-ep__col--accent {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 10%, var(--sim-bg-surface));
}
.pp-ep__col--danger {
  border-color: var(--sim-danger);
  background: color-mix(in oklab, var(--sim-danger) 10%, var(--sim-bg-surface));
}
.pp-ep__col-h {
  font: 800 15px/1.15 var(--sim-font);
  color: var(--sim-label);
}
.pp-ep__eq {
  font: 800 17px/1.2 var(--sim-font-display);
  color: var(--sim-accent);
}
.pp-ep__eq--bad {
  color: var(--sim-danger);
}
.pp-ep__sub {
  font: 700 14px/1.25 var(--sim-font);
  color: var(--sim-label-muted);
}
.pp-ep__examples {
  grid-column: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  font: 700 14px/1.2 var(--sim-font);
  color: var(--sim-label-muted);
}
.pp-ep__ex-pill {
  padding: 2px 8px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-danger);
  background: color-mix(in oklab, var(--sim-danger) 14%, var(--sim-bg-surface));
  color: var(--sim-label);
  font: 800 14px/1.1 var(--sim-font);
}

.sim-dom-root--portrait .pb-side { flex: 0 0 84px; }
.sim-dom-root--portrait .pb-figure { flex: 0 0 92px; height: 92px; }
.sim-dom-root--portrait .pb-figure .q-mascot { width: 74px !important; height: 92px !important; }
.sim-dom-root--portrait .pb-head .sim-title { font-size: var(--sim-text-md); }
.sim-dom-root--portrait .pb-box { min-height: 32px; }
.sim-dom-root--portrait .pb-keys { grid-auto-rows: minmax(28px, 1fr); }
.sim-dom-root--portrait .pb-slots { flex-wrap: wrap; }
.sim-dom-root--portrait .pb-slot { flex: 1 1 40%; }

.sim-dom-root--portrait .pp-ep {
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 6px;
  padding: 8px;
}
.sim-dom-root--portrait .pp-ep__head { flex-wrap: wrap; }
.sim-dom-root--portrait .pp-ep__mascot {
  grid-column: 1;
  grid-row: auto;
  width: 72px;
  height: 84px;
  justify-self: center;
}
.sim-dom-root--portrait .pp-ep__mascot .q-mascot {
  width: 68px !important;
  height: 84px !important;
}
.sim-dom-root--portrait .pp-ep__keys { grid-template-columns: repeat(5, minmax(0, 1fr)); }
.sim-dom-root--portrait .pp-ep__compare { grid-template-columns: minmax(0, 1fr); }
.sim-dom-root--portrait .pp-ep__foot { flex-direction: column; align-items: flex-start; gap: 6px; }
`;

export class PasscodePadScene extends withBeats(DomSimulation) {
  static WIDTH = 680;
  static HEIGHT = 350;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 500;
  static PORTRAIT_BREAKPOINT_PX = 420;
  static BEAT_STEP_MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
  static NOTES = [NOTE, NOTE, NOTE];
  static ARIA_LABEL = 'A phone passcode pad: four slots, each with a count chip above it, and a keypad of ten digit keys below; a typed digit settles into the next slot and greys out on the keypad. Quill the penguin stands beside the pad, watching the counts fall.';

  static CONTROLS = [
    {
      id: 'step',
      type: 'segmented',
      label: 'Passcode test',
      value: 'Empty pad',
      options: [
        { value: 'Empty pad', label: 'Empty pad' },
        { value: 'Fill 2 slots', label: 'Fill 2 slots' },
        { value: 'Fill all 4 slots', label: 'Fill all 4 slots' },
      ],
    },
  ];

  static EPISODE_STATES = {
    'setup-pad': {
      params: { mode: 'pad', step: 'Empty pad' },
      interactiveControls: [],
      ariaLabel: {
        en: 'Empty four-digit phone passcode pad with ten digits 0 to 9 available and no repeated digits allowed. How many of 10,000 codes remain is not yet revealed.',
      },
    },
    'observe-pad': {
      params: { mode: 'pad', step: 'Empty pad' },
      interactiveControls: ['step'],
      ariaLabel: {
        en: 'Interactive four-digit passcode pad. Fill slots by tapping digits or choosing Fill 2 slots and Fill all 4 slots to see available choices fall from 10 to 9, 8, and 7.',
      },
      observations: {
        step: {
          'Empty pad': { en: 'Four empty passcode slots with all 10 digits 0 to 9 ready.' },
          'Fill 2 slots': { en: 'Two digits placed: slot 1 had 10 choices and slot 2 had 9 choices (90% survive so far).' },
          'Fill all 4 slots': { en: 'All 4 slots filled without repeats: 10 x 9 x 8 x 7 = 5,040 allowed (50.4%), and 4,960 thrown out (49.6% - about half).' },
        },
      },
    },
    'coach-rare': {
      params: { mode: 'pad', step: 'Fill all 4 slots', focus: 'thrown-out' },
      interactiveControls: [],
      ariaLabel: {
        en: 'Four-digit no-repeat pad showing 4,960 codes thrown out (49.6%) and examples like 1123, 4047, and 8292 where any two matching digits disqualify a code.',
      },
    },
    'coach-tenth': {
      params: { mode: 'pad', step: 'Fill all 4 slots', focus: 'all-slots' },
      interactiveControls: [],
      ariaLabel: {
        en: 'Four-digit no-repeat pad highlighting the shrinking chips 10, 9, 8, and 7 across all four slots, showing why the loss builds up beyond one tenth to nearly half.',
      },
    },
    'coach-over': {
      params: { mode: 'pad', step: 'Fill all 4 slots', focus: 'allowed' },
      interactiveControls: [],
      ariaLabel: {
        en: 'Four-digit no-repeat pad highlighting 5,040 allowed codes (50.4%), showing that just over half of all 10,000 codes still work.',
      },
    },
    'compare-rules': {
      params: { mode: 'compare', focus: 'both' },
      interactiveControls: [],
      ariaLabel: {
        en: 'Side-by-side comparison of 4-digit passcodes: with repeats 10 x 10 x 10 x 10 = 10,000 versus no repeats 10 x 9 x 8 x 7 = 5,040.',
      },
    },
    'compare-add-trap': {
      params: { mode: 'compare', focus: 'add-trap' },
      interactiveControls: [],
      ariaLabel: {
        en: 'Comparison contrasting adding slot counts (10 + 9 + 8 + 7 = 34, far too small) with multiplying choices across all four slots (10 x 9 x 8 x 7 = 5,040).',
      },
    },
    'transfer-locker': {
      params: { mode: 'transfer' },
      interactiveControls: [],
      ariaLabel: {
        en: 'Fresh 3-digit locker code puzzle using digits 1 to 5 with no repeated digits allowed.',
      },
    },
    'summary-passcode': {
      params: { mode: 'pad', step: 'Fill all 4 slots', focus: 'summary' },
      interactiveControls: [],
      ariaLabel: {
        en: 'Summary of the 4-digit passcode lab: shrinking slot choices 10, 9, 8, and 7 multiply to 5,040 allowed codes, throwing out 4,960 (about half of 10,000).',
      },
    },
  };

  get _isEpisode() {
    return this.hostRole === 'episode';
  }

  async setup() {
    this._typed = [];
    this._beatMount = false;
    this._hint = '';
    this._cheered = false;
    this._popIndex = -1;
    this._epMode = 'pad';
    this._epStep = 'Empty pad';
    this._epFocus = null;
    this._epDigits = [];
    this._epCheered = false;
    this._epPopIdx = -1;
    this._epAnimBar = false;
    this._epReplayTimers = [];
    await super.setup();
    this.injectStyle(SimMascotDom.styles());
    this.injectStyle(SIM_LOOK_DOM_CSS);
    this.root.classList.add('pb-root');
    this.render({ css: CSS });
    if (this._isEpisode) {
      this._buildEpisode();
      this._renderEpisode();
      return;
    }
    this._build();
    this._paint();
  }

  // ------------------------------------------------------------- episode hooks

  _guard(id) {
    return !Array.isArray(this._episodeInteractiveControls) || this._episodeInteractiveControls.includes(id);
  }

  _clearReplayTimers() {
    if (!this._epReplayTimers) return;
    for (const tid of this._epReplayTimers) clearTimeout(tid);
    this._epReplayTimers = [];
  }

  _startReplay(targetCount = SLOT_COUNT, celebrate = false) {
    this._clearReplayTimers();
    if (reducedMotion()) {
      this._epDigits = DEMO_CODE.slice(0, targetCount);
      this._epPopIdx = -1;
      this._epAnimBar = false;
      this._renderEpisode();
      if (celebrate) this._epCelebrate();
      return;
    }
    this._epDigits = [];
    this._epPopIdx = -1;
    this._epAnimBar = false;
    this._renderEpisode();
    for (let k = 1; k <= targetCount; k += 1) {
      const tid = setTimeout(() => {
        if (!this._epWrap) return;
        this._epDigits = DEMO_CODE.slice(0, k);
        this._epPopIdx = k - 1;
        this._epAnimBar = k === targetCount;
        this._renderEpisode();
        if (k === targetCount && celebrate) this._epCelebrate();
      }, k * 210);
      this._epReplayTimers.push(tid);
    }
  }

  onControlChange(id, v) {
    if (!this._applyingEpisodeState && !this._guard(id)) return;
    if (id === 'step') {
      this._clearReplayTimers();
      this._epMode = 'pad';
      this._epStep = String(v);
      this._epPopIdx = -1;
      this._epAnimBar = true;
      if (this._epStep === 'Empty pad') this._epDigits = [];
      else if (this._epStep === 'Fill 2 slots') this._epDigits = DEMO_CODE.slice(0, 2);
      else if (this._epStep === 'Fill all 4 slots') this._epDigits = DEMO_CODE.slice(0, 4);
      this._renderEpisode();
      if (!this._applyingEpisodeState) {
        this.recordObservation('step', this._epStep);
        if (this._epStep === 'Fill all 4 slots') this._epCelebrate();
      }
    }
  }

  applyWorldParams(p) {
    if (!p) return;
    this._clearReplayTimers();
    if (p.mode) this._epMode = p.mode;
    this._epFocus = p.focus ?? null;
    this._epPopIdx = -1;
    this._epAnimBar = false;
    if (p.step) {
      this._epStep = String(p.step);
      if (this._epStep === 'Empty pad') this._epDigits = [];
      else if (this._epStep === 'Fill 2 slots') this._epDigits = DEMO_CODE.slice(0, 2);
      else if (this._epStep === 'Fill all 4 slots') {
        this._epDigits = DEMO_CODE.slice(0, 4);
        this._epAnimBar = true;
      }
    }
    this._renderEpisode();
  }

  getControlValue(id) {
    if (id === 'step') return this._epStep;
    return undefined;
  }

  _buildEpisode() {
    this._epWrap = document.createElement('div');
    this._epWrap.className = 'pp-ep';
    this.root.appendChild(this._epWrap);
    this._epClick = (e) => this._onEpisodeClick(e);
    this.root.addEventListener('click', this._epClick);
  }

  _onEpisodeClick(ev) {
    if (!this._isEpisode) return;
    const replayBtn = ev?.target?.closest?.('[data-ep-replay]');
    if (replayBtn && this.root.contains(replayBtn)) {
      const n = this._epDigits.length || SLOT_COUNT;
      this._startReplay(n, false);
      return;
    }
    if (!this._guard('step')) return;
    const resetBtn = ev?.target?.closest?.('[data-ep-reset]');
    if (resetBtn && this.root.contains(resetBtn)) {
      this._clearReplayTimers();
      this._epStep = 'Empty pad';
      this._epDigits = [];
      this._epPopIdx = -1;
      this._epAnimBar = false;
      this._epCheered = false;
      this._renderEpisode();
      this.recordObservation('step', 'Empty pad');
      this.requestUiUpdate?.();
      return;
    }
    const keyBtn = ev?.target?.closest?.('[data-ep-digit]');
    if (keyBtn && this.root.contains(keyBtn)) {
      const d = keyBtn.getAttribute('data-ep-digit');
      if (!d || this._epDigits.includes(d) || this._epDigits.length >= SLOT_COUNT) return;
      this._clearReplayTimers();
      this._epDigits.push(d);
      this._epPopIdx = this._epDigits.length - 1;
      this._epAnimBar = true;
      if (this._epDigits.length >= SLOT_COUNT) {
        this._epStep = 'Fill all 4 slots';
        this._renderEpisode();
        this.recordObservation('step', 'Fill all 4 slots');
        this._epCelebrate();
      } else if (this._epDigits.length === 2) {
        this._epStep = 'Fill 2 slots';
        this._renderEpisode();
        this.recordObservation('step', 'Fill 2 slots');
      } else {
        this._renderEpisode();
      }
      this.requestUiUpdate?.();
      return;
    }
    const cueBtn = ev?.target?.closest?.('[data-ep-fill]');
    if (cueBtn && this.root.contains(cueBtn)) {
      this._epMode = 'pad';
      this._epStep = 'Fill all 4 slots';
      this.recordObservation('step', 'Fill all 4 slots');
      this._startReplay(SLOT_COUNT, true);
      this.requestUiUpdate?.();
    }
  }

  _epCelebrate() {
    if (this._epCheered) return;
    this._epCheered = true;
    this.quill?.setExpression('happy');
    Promise.resolve(this.quill?.perform('cheer')).catch(() => {});
    if (this._epWrap) burst(this._epWrap, 12);
  }

  _renderEpisode() {
    if (!this._epWrap) return;
    this.quill?.destroy();
    this.quill = null;

    if (this._epMode === 'compare') {
      this._epWrap.innerHTML = this._compareHtml();
      this._mountEpisodeMascot(this._epFocus === 'add-trap' ? 'confused' : 'happy');
      return;
    }
    if (this._epMode === 'transfer') {
      this._epWrap.innerHTML = this._transferHtml();
      this._mountEpisodeMascot('thinking');
      return;
    }
    this._epWrap.innerHTML = this._padEpisodeHtml();
    const full = this._epDigits.length === SLOT_COUNT;
    this._mountEpisodeMascot(full ? 'happy' : 'curious');
  }

  _mountEpisodeMascot(expr) {
    const slot = this._epWrap?.querySelector?.('[data-ep-mascot]');
    if (!slot) return;
    this.quill = SimMascotDom.mount(slot, { x: 0, y: 0, height: 122, flip: true, bubbleSide: 'left' });
    this.quill?.setExpression(expr);
  }

  _padEpisodeHtml() {
    const n = this._epDigits.length;
    const canTap = this._guard('step');
    const full = n === SLOT_COUNT;
    const showChips = n > 0;
    const focus = this._epFocus;

    let badge = 'With repeats: 10,000 codes';
    if (full) badge = 'Allowed: 5,040 of 10,000';
    else if (n === 2) badge = 'After 2 slots: 90 of 100';

    const slotsHtml = Array.from({ length: SLOT_COUNT }, (_, i) => {
      const val = this._epDigits[i] ?? '';
      const free = 10 - i;
      const isPop = i === this._epPopIdx;
      let chipHtml = '';
      if (showChips) {
        const revealed = i < n;
        const hi = revealed && (focus === 'all-slots' || (full && i === 3));
        const chipCls = 'pp-ep__chip'
          + (hi ? ' pp-ep__chip--hi' : (!revealed ? ' pp-ep__chip--muted' : ''))
          + (isPop ? ' pp-ep__chip--pop' : '');
        chipHtml = `<span class="${chipCls}">${revealed ? `${free} choices` : '?'}</span>`;
      }
      const boxCls = 'pp-ep__box'
        + (full ? ' pp-ep__box--full' : (val ? ' pp-ep__box--filled' : ''))
        + (isPop ? ' pp-ep__box--pop' : '');
      return `<div class="pp-ep__slot">${chipHtml}<div class="${boxCls}">${val || (showChips ? '' : '?')}</div><span class="pp-ep__slot-lbl">Slot ${i + 1}</span></div>`;
    }).join('');

    let prodHtml = '';
    if (n > 0) {
      const factors = Array.from({ length: n }, (_, i) => 10 - i);
      const total = factors.reduce((a, b) => a * b, 1);
      const withRep = Math.pow(10, n);
      prodHtml = `<div class="pp-ep__prod"><span>${factors.join(' &times; ')} = <span class="pp-ep__hi">${total.toLocaleString()}</span></span><span class="pp-ep__prod-muted">vs ${withRep.toLocaleString()} with repeats</span></div>`;
    }

    const keysHtml = EP_DIGITS.map((d) => {
      const used = this._epDigits.includes(d);
      const cls = 'pp-ep__key' + (used ? ' pp-ep__key--used' : (!canTap ? ' pp-ep__key--locked' : ''));
      const dis = used || !canTap ? 'aria-disabled="true"' : '';
      return `<button type="button" class="${cls}" data-ep-digit="${d}" ${dis}>${d}</button>`;
    }).join('');

    const barAnim = this._epAnimBar ? ' pp-ep__bar-anim' : '';
    let barHtml = '';
    if (!showChips) {
      barHtml = `<div class="pp-ep__bar"><div class="pp-ep__bar-unknown">10,000 total 4-digit codes — how many survive with no repeats?</div></div>`;
    } else if (n < SLOT_COUNT) {
      const pct = n === 1 ? 100 : (n === 2 ? 90 : 72);
      const lost = 100 - pct;
      barHtml = `<div class="pp-ep__bar"><div class="pp-ep__bar-keep${barAnim}" style="width:${pct}%">${pct}% survive</div>${lost > 0 ? `<div class="pp-ep__bar-drop" style="width:${lost}%">${lost}% out</div>` : ''}</div>`;
    } else {
      const keepHi = focus === 'allowed' || focus === 'summary' ? ' pp-ep__bar-keep--hi' : '';
      const dropHi = focus === 'thrown-out' ? ' pp-ep__bar-drop--hi' : '';
      barHtml = `<div class="pp-ep__bar"><div class="pp-ep__bar-keep${keepHi}${barAnim}" style="width:50.4%">5,040 allowed (50.4%)</div><div class="pp-ep__bar-drop${dropHi}" style="width:49.6%">4,960 thrown out (49.6%)</div></div>`;
    }

    let extraRow = '';
    if (focus === 'thrown-out') {
      extraRow = `<div class="pp-ep__examples">Any matching pair disqualifies: <span class="pp-ep__ex-pill"><span class="pp-ep__dup">11</span>23</span><span class="pp-ep__ex-pill"><span class="pp-ep__dup">4</span>0<span class="pp-ep__dup">4</span>7</span><span class="pp-ep__ex-pill">8<span class="pp-ep__dup">2</span>9<span class="pp-ep__dup">2</span></span><span class="pp-ep__ex-pill"><span class="pp-ep__dup">5</span>30<span class="pp-ep__dup">5</span></span></div>`;
    }

    let verdict = '4 digits from 0 to 9, no repeats allowed. Predict how many of 10,000 codes are thrown out.';
    if (full) {
      if (focus === 'thrown-out') {
        verdict = 'Any two matching slots break the rule: <span class="pp-ep__bad">4,960 codes (49.6%)</span> are thrown out — almost half!';
      } else if (focus === 'all-slots') {
        verdict = 'Choices shrink at every step: <span class="pp-ep__hi">10 &times; 9 &times; 8 &times; 7 = 5,040</span> — loss compounds well past 10%.';
      } else if (focus === 'allowed') {
        verdict = '<span class="pp-ep__hi">5,040 of 10,000 codes (50.4%)</span> still work — just over half, not a quarter.';
      } else {
        verdict = 'No repeats: <span class="pp-ep__hi">10 &times; 9 &times; 8 &times; 7 = 5,040</span> survive, throwing out <span class="pp-ep__bad">4,960</span> (about half).';
      }
    } else if (n === 2) {
      verdict = 'Slot 2 drops 10 to 9 (10% lost so far). Keep filling slots 3 and 4 to see the full drop.';
    } else if (n > 0) {
      verdict = `${n} of 4 digits placed. Notice each used digit greys out and shrinks the next slot.`;
    }

    const cueBtn = (canTap && !full)
      ? '<button type="button" class="pp-ep__cue" data-ep-fill>Fill all 4</button>'
      : (canTap && full ? '<button type="button" class="pp-ep__cue" data-ep-reset>Clear</button>' : '');
    const replayBtn = full
      ? '<button type="button" class="pp-ep__replay" data-ep-replay aria-label="Replay fill animation">&#8635; Replay</button>'
      : '';

    return `
  <div class="pp-ep__head">
    <span class="pp-ep__title">${LOCK_SVG}4-digit passcode (no repeats)</span>
    <span class="pp-ep__head-r">${replayBtn}<span class="pp-ep__badge">${badge}</span></span>
  </div>
  <div class="pp-ep__card">
    <div class="pp-ep__slots">${slotsHtml}</div>
    ${prodHtml}
    <div class="pp-ep__keys">${keysHtml}</div>
  </div>
  <div class="pp-ep__mascot" data-ep-mascot></div>
  <div class="pp-ep__bar-wrap">${barHtml}${extraRow}</div>
  <div class="pp-ep__foot">
    <p class="pp-ep__verdict">${verdict}</p>
    ${cueBtn}
  </div>`;
  }

  _compareHtml() {
    const addTrap = this._epFocus === 'add-trap';
    const chain = (nums, op, bad = false) => nums.map((n, i) =>
      `<span class="pp-ep__mini-chip${bad ? ' pp-ep__mini-chip--bad' : ''}">${n}</span>${i < nums.length - 1 ? `<span class="pp-ep__mini-op">${op}</span>` : ''}`
    ).join('');
    const leftCard = addTrap
      ? `<div class="pp-ep__col pp-ep__col--danger">
          <div class="pp-ep__col-h">Adding choices (wrong)</div>
          <div class="pp-ep__mini-slots">${chain([10, 9, 8, 7], '+', true)}</div>
          <div class="pp-ep__eq pp-ep__eq--bad">= 34 codes</div>
          <div class="pp-ep__scale-bar"><div class="pp-ep__scale-fill pp-ep__scale-fill--bad" style="width:2%"></div></div>
          <div class="pp-ep__sub">Starting with 4 alone already gives 9 &times; 8 &times; 7 = 504 codes!</div>
        </div>`
      : `<div class="pp-ep__col">
          <div class="pp-ep__col-h">Repeats allowed</div>
          <div class="pp-ep__mini-slots">${chain([10, 10, 10, 10], '&times;')}</div>
          <div class="pp-ep__eq">= 10,000 codes</div>
          <div class="pp-ep__scale-bar"><div class="pp-ep__scale-fill" style="width:100%"></div></div>
          <div class="pp-ep__sub">Every slot keeps all 10 digits.</div>
        </div>`;

    const rightCard = `<div class="pp-ep__col pp-ep__col--accent">
        <div class="pp-ep__col-h">No repeats allowed</div>
        <div class="pp-ep__mini-slots">${chain([10, 9, 8, 7], '&times;')}</div>
        <div class="pp-ep__eq">= 5,040 codes</div>
        <div class="pp-ep__scale-bar"><div class="pp-ep__scale-fill" style="width:50.4%"></div></div>
        <div class="pp-ep__sub">Pool shrinks by 1 each slot; multiply across all 4.</div>
      </div>`;

    const verdict = addTrap
      ? 'Each of the 10 first digits branches into 9, then 8, then 7 choices — <span class="pp-ep__hi">multiply</span>, never add.'
      : 'No-repeat codes shrink the pool by 1 each slot and <span class="pp-ep__hi">multiply</span> to 5,040 (about half of 10,000).';

    return `
  <div class="pp-ep__head">
    <span class="pp-ep__title">${LOCK_SVG}Counting rule comparison</span>
    <span class="pp-ep__badge">4 slots from 10 digits</span>
  </div>
  <div class="pp-ep__compare">${leftCard}${rightCard}</div>
  <div class="pp-ep__mascot" data-ep-mascot></div>
  <div class="pp-ep__bar-wrap">
    <div class="pp-ep__bar">
      <div class="pp-ep__bar-keep pp-ep__bar-keep--hi" style="width:50.4%">5,040 no-repeat</div>
      <div class="pp-ep__bar-drop" style="width:49.6%">4,960 have a repeat</div>
    </div>
  </div>
  <div class="pp-ep__foot">
    <p class="pp-ep__verdict">${verdict}</p>
  </div>`;
  }

  _transferHtml() {
    const slotsHtml = [1, 2, 3].map((i) =>
      `<div class="pp-ep__slot"><span class="pp-ep__chip pp-ep__chip--muted">? choices</span><div class="pp-ep__box">?</div><span class="pp-ep__slot-lbl">Slot ${i}</span></div>`
    ).join('');
    const keysHtml = ['1', '2', '3', '4', '5'].map((d) =>
      `<button type="button" class="pp-ep__key pp-ep__key--locked" aria-disabled="true">${d}</button>`
    ).join('');
    return `
  <div class="pp-ep__head">
    <span class="pp-ep__title">${LOCK_SVG}Fresh puzzle: 3-digit locker</span>
    <span class="pp-ep__badge">Digits 1 to 5, no repeats</span>
  </div>
  <div class="pp-ep__card">
    <div class="pp-ep__slots pp-ep__slots--3">${slotsHtml}</div>
    <div class="pp-ep__keys pp-ep__keys--5">${keysHtml}</div>
  </div>
  <div class="pp-ep__mascot" data-ep-mascot></div>
  <div class="pp-ep__bar-wrap">
    <div class="pp-ep__bar"><div class="pp-ep__bar-unknown">5 digits available, 3 slots, no digit may repeat</div></div>
  </div>
  <div class="pp-ep__foot">
    <p class="pp-ep__verdict">How many valid 3-digit locker codes can be made from <span class="pp-ep__hi">1, 2, 3, 4, 5</span> without repeats?</p>
  </div>`;
  }

  // ------------------------------------------------------------- standalone mode

  onStep(step, beat, count) {
    if (this._isEpisode) return;
    this._beatMount = count === MOUNT_BEATS;
    this._paint();
  }

  _build() {
    const wrap = document.createElement('div');
    wrap.className = 'pb-wrap';

    const pad = document.createElement('div');
    pad.className = 'sim-card pb-pad';

    const head = document.createElement('div');
    head.className = 'pb-head';
    const lock = document.createElement('span');
    lock.className = 'pb-lock';
    lock.setAttribute('aria-hidden', 'true');
    const title = document.createElement('h3');
    title.className = 'sim-title';
    title.textContent = 'Passcode pad';
    head.appendChild(lock);
    head.appendChild(title);

    this._hintRow = document.createElement('div');
    this._hintRow.className = 'pb-hint';
    this._hintEl = document.createElement('span');
    this._hintEl.className = 'sim-tag sim-tag--accent';
    this._hintRow.appendChild(this._hintEl);

    this._slotsEl = document.createElement('div');
    this._slotsEl.className = 'pb-slots';

    this._keysEl = document.createElement('div');
    this._keysEl.className = 'pb-keys';

    pad.appendChild(head);
    pad.appendChild(this._hintRow);
    pad.appendChild(this._slotsEl);
    pad.appendChild(this._keysEl);
    this._padEl = pad;

    const side = document.createElement('div');
    side.className = 'pb-side';
    const figure = document.createElement('div');
    figure.className = 'pb-figure';
    side.appendChild(figure);

    wrap.appendChild(pad);
    wrap.appendChild(side);
    this.root.appendChild(wrap);
    this.quill = SimMascotDom.mount(figure, { x: 0, y: 0, height: 130, flip: true, bubbleSide: 'left' });
  }

  _chip(i) {
    return 10 - Math.min(i, this._typed.length);
  }

  _paint() {
    if (!this._slotsEl) return;
    if (this._hintEl) {
      const text = this._beatMount ? (HINTS[Math.min(this._typed.length, HINTS.length - 1)] ?? '') : '';
      this._hintEl.textContent = text;
      this._hintRow.hidden = !text;
    }

    this._slotsEl.replaceChildren();
    const full = this._typed.length === SLOT_COUNT;
    this._slotsEl.className = 'pb-slots' + (full ? ' pb-slots--full' : '');
    const showChips = this._beatMount && this._typed.length > 0;
    for (let i = 0; i < SLOT_COUNT; i += 1) {
      const slot = document.createElement('div');
      slot.className = 'pb-slot';
      if (showChips) {
        const chip = document.createElement('span');
        chip.className = 'sim-tag pb-chip';
        chip.textContent = String(this._chip(i));
        slot.appendChild(chip);
      }
      const box = document.createElement('div');
      const filled = this._typed[i];
      box.className = 'pb-box' + (filled == null ? ' pb-box--empty' : ' pb-box--filled') + (i === this._popIndex ? ' pb-box--new' : '');
      box.textContent = filled == null ? '' : filled;
      box.setAttribute('aria-label', 'slot ' + (i + 1) + (filled == null ? ', empty' : ', ' + filled));
      slot.appendChild(box);
      this._slotsEl.appendChild(slot);
    }
    this._popIndex = -1;

    this._keysEl.replaceChildren();
    for (const d of KEYS) this._keysEl.appendChild(this._keyEl(d));
    this._keysEl.appendChild(this._clearEl());
    this._keysEl.appendChild(this._keyEl('0'));
    const blank = document.createElement('div');
    blank.className = 'pb-key pb-key--blank';
    blank.setAttribute('aria-hidden', 'true');
    this._keysEl.appendChild(blank);
  }

  _keyEl(d) {
    const used = this._typed.includes(d);
    const key = document.createElement('button');
    key.type = 'button';
    key.className = 'pb-key' + (used ? ' pb-key--used' : '');
    key.textContent = d;
    key.setAttribute('aria-label', 'digit ' + d);
    if (used) key.setAttribute('aria-disabled', 'true');
    key.addEventListener('click', () => { this._type(d); });
    return key;
  }

  _clearEl() {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pb-clear';
    btn.textContent = 'Clear';
    btn.setAttribute('aria-label', 'clear the pad');
    btn.addEventListener('click', () => { this._clear(); });
    return btn;
  }

  _type(d) {
    if (this._typed.includes(d)) return;
    if (this._typed.length >= SLOT_COUNT) return;
    this._typed.push(d);
    this._popIndex = this._typed.length - 1;
    this._paint();
    if (this._typed.length === SLOT_COUNT) this._settled();
  }

  _settled() {
    if (this._cheered || !this._beatMount) return;
    this._cheered = true;
    this.quill?.setExpression('happy');
    Promise.resolve(this.quill?.perform('cheer')).catch(() => {});
    burst(this._padEl, 14);
  }

  _clear() {
    if (!this._typed.length) return;
    this._typed = [];
    this._cheered = false;
    this._paint();
  }

  destroy() {
    this._clearReplayTimers();
    if (this.root && this._epClick) this.root.removeEventListener('click', this._epClick);
    this._epClick = null;
    this.quill?.destroy();
    super.destroy();
  }

  testState() {
    if (this._isEpisode) {
      return {
        mode: this._epMode,
        step: this._epStep,
        digits: this._epDigits.slice(),
        focus: this._epFocus,
      };
    }
    const shown = this._beatMount && this._typed.length > 0;
    return {
      stage: this.stepIndex ?? 0,
      beatMount: this._beatMount,
      typed: this._typed.slice(),
      used: this._typed.slice(),
      chips: shown ? Array.from({ length: SLOT_COUNT }, (_v, i) => this._chip(i)) : [],
    };
  }
}
