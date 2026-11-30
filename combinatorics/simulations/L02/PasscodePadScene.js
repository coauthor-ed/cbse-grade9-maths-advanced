/**
 * PasscodePadScene - the L02 phone passcode pad.
 * Mounted twice: blk-l02-s01 (a setup mount with no beats, beside the predict
 * prompt - four empty slots and no counts) and blk-l02-s03 (3 beats).
 * The scene tells the two apart by the beat count the host passes: the count
 * chips appear only on the three-beat mount, so the predict is never leaked.
 *
 * A typed digit settles into the next empty slot and greys out on the keypad;
 * a greyed key refuses the click with no change. The chip above a slot is the
 * number of choices still free for it.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { SimMascotDom } from 'simulations/base/SimMascotDom.js';
import { burst, SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';

const MOUNT_BEATS = 3;
const SLOT_COUNT = 4;
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const HINTS = [
  'tap a key',
  'one digit in - tap 3 more',
  'two digits in - tap 2 more',
  'three digits in - tap 1 more',
  'four digits in - the pad is full',
];
const NOTE = 'Each chip counts the choices still free, not the digits typed.';

const CSS = `
.pb-root { display: flex; flex-direction: column; }
.pb-wrap { display: flex; flex-direction: row; gap: var(--sim-space-3); flex: 1 1 auto; min-height: 0; }
.pb-pad { padding: var(--sim-space-4) var(--sim-space-3) var(--sim-space-3); flex: 1 1 0; min-width: 0; min-height: 0; }
.pb-head { display: flex; align-items: center; gap: var(--sim-space-2); }
.pb-head .sim-title { flex: 1 1 auto; white-space: nowrap; }
.pb-lock { position: relative; flex: none; width: 20px; height: 16px; border: 3px solid var(--sim-stroke); border-radius: 5px; }
.pb-lock::before { content: ''; position: absolute; left: 50%; bottom: 100%; transform: translateX(-50%); width: 10px; height: 10px; border: 3px solid var(--sim-stroke); border-bottom: none; border-radius: 6px 6px 0 0; }
.pb-hint { display: flex; justify-content: center; }
.pb-hint[hidden] { display: none; }
.pb-hint .sim-tag { font-weight: 700; }
.pb-slots { display: flex; gap: var(--sim-space-2); justify-content: center; margin: var(--sim-space-2) 0; }
.pb-slot { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-1); flex: 1 1 0; min-width: 0; }
.pb-chip { font-size: var(--sim-text-lg); font-weight: 800; color: var(--sim-accent); border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface)); border-radius: var(--sim-radius-sm); min-width: 48px; text-align: center; }
.pb-box { display: flex; align-items: center; justify-content: center; width: 100%; min-height: 52px; font-size: var(--sim-text-xl); font-weight: 800; border: var(--sim-border); border-radius: var(--sim-radius-sm); background: var(--sim-bg-surface); }
.pb-box--empty { border-style: dashed; }
.pb-box--filled { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface)); }
.pb-box--new { animation: pb-pop 280ms cubic-bezier(0.22, 1.2, 0.36, 1); }
.pb-slots--full .pb-box { background: var(--sim-accent); color: var(--sim-bg-deep); }
.pb-keys { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--sim-space-2); flex: 1 1 auto; grid-auto-rows: minmax(46px, 1fr); }
.pb-key { font-size: var(--sim-text-lg); font-weight: 700; padding: var(--sim-space-2) 0; border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-cell); color: var(--sim-label); cursor: pointer; }
.pb-key--used { color: color-mix(in oklab, var(--sim-label) 58%, var(--sim-label-muted)); background: color-mix(in oklab, var(--sim-label-muted) 14%, var(--sim-bg-cell)); border-style: dashed; border-color: var(--sim-label-muted); text-decoration: line-through; text-decoration-color: var(--sim-label-muted); cursor: default; }
.pb-key--blank { visibility: hidden; }
.pb-clear { font-size: var(--sim-text-md); font-weight: 700; padding: var(--sim-space-2) 0; border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-cell); color: var(--sim-label); cursor: pointer; }
.pb-side { flex: 0 0 124px; align-self: flex-end; display: flex; flex-direction: column; justify-content: flex-end; min-width: 0; }
.pb-figure { position: relative; flex: 0 0 150px; height: 150px; }
.pb-figure .q-mascot { left: 50% !important; top: auto !important; bottom: 0 !important; transform: translateX(-50%); }
@keyframes pb-pop { 0% { transform: scale(0.62); } 62% { transform: scale(1.07); } 100% { transform: scale(1); } }
@media (prefers-reduced-motion: reduce) { .pb-box--new { animation: none; } }
.sim-dom-root--portrait .pb-side { flex: 0 0 88px; }
.sim-dom-root--portrait .pb-figure { flex: 0 0 96px; height: 96px; }
.sim-dom-root--portrait .pb-figure .q-mascot { width: 77px !important; height: 96px !important; }
.sim-dom-root--portrait .pb-head .sim-title { font-size: var(--sim-text-lg); }
.sim-dom-root--portrait .pb-box { min-height: 44px; }
.sim-dom-root--portrait .pb-slots { flex-wrap: wrap; }
.sim-dom-root--portrait .pb-slot { flex: 1 1 40%; }
`;

export class PasscodePadScene extends withBeats(DomSimulation) {
  static WIDTH = 520;
  static HEIGHT = 560;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 700;
  static BEAT_STEP_MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
  static NOTES = [NOTE, NOTE, NOTE];
  static ARIA_LABEL = 'A phone passcode pad: four slots, each with a count chip above it, and a keypad of ten digit keys below; a typed digit settles into the next slot and greys out on the keypad. Quill the penguin stands beside the pad, watching the counts fall.';
  static CONTROLS = [];

  async setup() {
    this._typed = [];
    this._beatMount = false;
    this._hint = '';
    this._cheered = false;
    this._popIndex = -1;
    await super.setup();
    this.injectStyle(SimMascotDom.styles());
    this.injectStyle(SIM_LOOK_DOM_CSS);
    this.root.classList.add('pb-root');
    this.render({ css: CSS });
    this._build();
    this._paint();
  }

  // withBeats clamps the beat, sets this.stepIndex, then calls onStep(step, beat, count).
  onStep(step, beat, count) {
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

    // the prompt chip sits on its own row, so the title never wraps and the
    // chip always reads as one line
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

    // the sidekick stands beside the pad, watching the counts fall
    const side = document.createElement('div');
    side.className = 'pb-side';
    const figure = document.createElement('div');
    figure.className = 'pb-figure';
    side.appendChild(figure);

    wrap.appendChild(pad);
    wrap.appendChild(side);
    this.root.appendChild(wrap);
    this.quill = SimMascotDom.mount(figure, { x: 0, y: 0, height: 150, flip: true, bubbleSide: 'left' });
  }

  // The number of choices still free for slot i.
  _chip(i) {
    return 10 - Math.min(i, this._typed.length);
  }

  _paint() {
    if (!this._slotsEl) return;
    // the prompt chip says what to do next, so it never contradicts the pad
    if (this._hintEl) {
      const text = this._beatMount ? (HINTS[Math.min(this._typed.length, HINTS.length - 1)] ?? '') : '';
      this._hintEl.textContent = text;
      this._hintRow.hidden = !text;
    }

    // the slot row, with the count chips only when there is something to count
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

    // the keypad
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
    if (this._typed.includes(d)) return;            // a greyed key is refused
    if (this._typed.length >= SLOT_COUNT) return;   // the pad is full
    this._typed.push(d);
    this._popIndex = this._typed.length - 1;        // the new digit pops into its slot
    this._paint();
    if (this._typed.length === SLOT_COUNT) this._settled();
  }

  // The pad is full: the counts have fallen to 10, 9, 8, 7. That is the
  // moment the lesson is about, so Quill celebrates it - but only on the
  // three-beat mount, where the counts are on screen. The setup mount stays
  // plain so the prediction is never signalled.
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
    this.quill?.destroy();
    super.destroy();
  }

  testState() {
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
