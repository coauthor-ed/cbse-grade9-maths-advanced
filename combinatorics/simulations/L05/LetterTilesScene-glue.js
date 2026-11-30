/**
 * LetterTilesScene-glue - L05 s11, the "vowels together / vowels not all together" pair.
 *
 * Eight letter tiles spell DAUGHTER; A, U and E carry a small vowel tag. Pressing Tape pulls the
 * three vowel tiles together and redraws the row as six units - the five consonants in place plus
 * one taped block that still shows A, U and E inside it. The count strip then reads
 * "all arrangements 8! = 40,320" and "vowels together 6! x 3! = 4,320" (the second field is a
 * dashed "?" until the tape lands). In beat 1 a third field appears, "not all together", and the
 * result counts DOWN from 40,320 to 36,000, so 36,000 shows only when the subtraction has run.
 * No arrangement is ever drawn apart: the split case is the subtraction and nothing else.
 *
 * Shared tiles: ./TilesKit.js (written here, FIRST; imported, never edited here).
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withClock } from 'simulations/base/kit/SimClock.js';
import { fmtNum } from 'simulations/base/kit/SimText.js';
import { clamp } from 'simulations/base/kit/SimLook.js';
import { SIM_LOOK_DOM_CSS, noteLineHtml, burst } from 'simulations/base/kit/SimLookDom.js';
import { SimMascotDom } from 'simulations/base/SimMascotDom.js';
import { TILES_CSS, el, letterTile } from './TilesKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],   // eight tiles, the "all" count, the Tape action
  [{ idx: 1, dwellMs: null }],   // the third part: the subtraction counts down to 36,000
];

const WORD = 'DAUGHTER';          // 8 different letters [slide]
const VOWELS = ['A', 'U', 'E'];   // the three vowel tiles [slide]
const ALL = 40320;                // 8!                 [derived]
const TOGETHER = 4320;            // 6! x 3! = 720 x 6  [derived]
const NOT_ALL = ALL - TOGETHER;   // 36,000             [derived]

const TAPE_LEN = 1.95;   // the whole tape run
const PULL_AT = 1.0;     // the vowels have come together by now
const COUNT_AT = 1.15;   // the together count starts
const NOT_LEN = 2.0;     // the whole beat-1 count
const NOT_AT = 0.8;      // the beat-1 count starts (the field shows "-" until then)

const group = (n) => fmtNum(n, { intl: true });

// The base class line names ONE kit base directly: the check tools (sim-layout, check-scene) read
// the scene's base from this line, and they do not follow a nested or a local mixin. The frame clock
// (withClock) is the one that matters here - the tape run and the beat-1 count are clock-driven.
// The beats ride on DomSimulation's own declarative BEAT_STEP_MAP path (it clamps the beat, keeps
// stepIndex and calls onStep), and the note line is the kit's noteLineHtml, mounted per step.

const CSS = SIM_LOOK_DOM_CSS + TILES_CSS + SimMascotDom.styles() + `
.ltg { display: grid; flex: 1; align-content: center; gap: 18px; }
.ltg-hero { display: flex; justify-content: center; }
.ltg-body { display: flex; align-items: flex-end; gap: 16px; }
.ltg-col { flex: 1 1 auto; min-width: 0; display: grid; gap: 12px; }
.ltg-figure { position: relative; flex: 0 0 124px; height: 160px; }
.ltg-figure .q-mascot { left: 50% !important; top: auto !important; bottom: 0 !important; transform: translateX(-50%); }
.ltg-row { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: center; gap: var(--sim-space-2); }
.ltg-row .tk-tile { width: 68px; }
.ltg-row .tk-letter { font-size: 30px; }
.ltg-row .tk-tag { min-height: 18px; }
.ltg-block { display: flex; align-items: center; justify-content: center; gap: 4px;
  min-height: 62px; padding: 5px; border: 3px solid var(--sim-warning); border-radius: var(--sim-radius-md);
  background: repeating-linear-gradient(45deg, color-mix(in oklab, var(--sim-warning) 30%, var(--sim-bg-surface)) 0 6px, var(--sim-bg-surface) 6px 12px); }
.ltg-block__tile { display: flex; align-items: center; justify-content: center; width: 62px; height: 58px;
  border: 2px solid var(--sim-stroke); border-radius: var(--sim-radius-sm); background: var(--sim-bg-surface);
  color: var(--sim-label); }
.ltg-block__tile .tk-letter { font-size: 30px; }
.ltg-units { display: flex; }
.ltg-actions { display: flex; align-items: center; gap: var(--sim-space-3); flex-wrap: wrap; }
.ltg-btn { font-size: var(--sim-text-md); padding: var(--sim-space-2) var(--sim-space-4);
  border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-surface);
  color: var(--sim-label); font-family: var(--sim-font); font-weight: 600; cursor: pointer; }
.ltg-btn--accent { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface)); }
.ltg-hint { animation: ltg-pulse 1.4s ease-in-out 3; }
@keyframes ltg-pulse {
  0%, 100% { box-shadow: 0 0 0 0 transparent; }
  50% { box-shadow: 0 0 0 4px color-mix(in oklab, var(--sim-accent) 55%, transparent); }
}
.ltg-strip { display: grid; gap: var(--sim-space-2); }
.ltg-part { font-size: var(--sim-text-md); }
.ltg-part--done { border-color: var(--sim-good); }
.ltg-part--done .sim-field__value { font-weight: 800; }
/* the value is a row: the number and the tick are two boxes side by side, so a
   wrapped number (portrait) can never collide with the badge */
.ltg-part .sim-field__value { display: flex; align-items: flex-end; justify-content: flex-end; gap: 6px; }
.ltg-part .sim-field__label { flex: 0 0 auto; }
.ltg-tick { display: inline-flex; align-items: center; justify-content: center; flex: none;
  width: 26px; height: 26px; border: 2px solid var(--sim-good); border-radius: 50%;
  background: color-mix(in oklab, var(--sim-good) 22%, var(--sim-bg-surface)); }
/* the tick is drawn in CSS: the headless font has no check glyph, and a tick
   must not depend on a font that may be missing */
.ltg-tick::after { content: ''; width: 5px; height: 10px;
  border: solid var(--sim-good); border-width: 0 3px 3px 0; transform: rotate(45deg) translateY(-2px); }
.tk-tile--pull { animation: ltg-pull 0.9s cubic-bezier(0.34, 0, 0.2, 1) both; }
@keyframes ltg-pull {
  0% { transform: translateY(0) scale(1) rotate(0deg); }
  25% { transform: translateY(-20px) scale(0.92) rotate(var(--pull-rot, 0deg)); }
  80% { transform: translateY(-20px) scale(0.92) rotate(var(--pull-rot, 0deg)); }
  100% { transform: translateY(0) scale(1) rotate(0deg); }
}
.ltg-land { animation: ltg-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
@keyframes ltg-pop { from { opacity: 0; transform: scale(0.7); } to { opacity: 1; transform: scale(1); } }
.sim-dom-root--portrait .ltg-row { justify-content: center; }
.sim-dom-root--portrait .ltg-body { flex-direction: column; align-items: stretch; }
.sim-dom-root--portrait .ltg-figure { order: -1; flex: 0 0 96px; height: 128px; }
.sim-dom-root--portrait .ltg-figure .q-mascot { width: 96px !important; height: 120px !important; }
`;

export class LetterTilesSceneGlue extends withClock(DomSimulation) {
  static WIDTH = 660;
  static HEIGHT = 430;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 780;
  static MIN_SCALE = 1;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static NOTES = [
    'The block keeps the three letters visible inside it; the other five letters keep their places.',
    'No arrangement is ever drawn apart - the split case appears only as the subtraction.',
  ];
  static ARIA_LABEL =
    'Eight letter tiles spelling DAUGHTER with A, U and E tagged as vowels. Pressing Tape wraps the three '
    + 'vowels into one block, leaving six units and 6 times 3 factorial equals 4,320; in the next beat '
    + '40,320 minus 4,320 counts down to 36,000. Quill the penguin stands beside the readings and cheers '
    + 'when each count lands.';
  static CONTROLS = [];

  async setup() {
    await super.setup();
    this._taped = false;
    this._tapeRunning = false;
    this._notRunning = false;
    this._togetherValue = null;
    this._notValue = null;
    this._notBefore = '';
    this._vowelTiles = [];
    this._cheered = false;
    this._cheeredNot = false;
    this.render({ css: CSS, rootClass: 'sl-backdrop' });
    this.root.appendChild(this._build());
    this.quill = SimMascotDom.mount(this._figure, { x: 0, y: 0, height: 150, flip: true, bubbleSide: 'left' });
    this.onStep(this.stepIndex ?? 0);
  }

  // ---- build (createElement only: the headless fake DOM cannot see inside an HTML mount) ----
  _build() {
    const wrap = el('div', 'ltg');

    // Hero band: the eight letter tiles (six after the tape).
    const hero = el('div', 'ltg-hero');
    this._row = el('div', 'ltg-row');
    this._row.setAttribute('aria-label', 'the eight letter tiles');
    hero.appendChild(this._row);
    wrap.appendChild(hero);

    // Body band: the readings and the action on the left, the helper on the right.
    const body = el('div', 'ltg-body');
    const col = el('div', 'ltg-col');

    this._unitsChip = el('span', 'tk-chip');
    this._unitsChip.textContent = '8 units';
    const units = el('div', 'ltg-units');
    units.appendChild(this._unitsChip);
    col.appendChild(units);

    this._tapeBtn = el('button', 'ltg-btn ltg-btn--accent');
    this._tapeBtn.type = 'button';
    this._tapeBtn.textContent = 'Tape';
    this._tapeBtn.setAttribute('aria-label', 'tape the three vowel tiles into one block');
    this._tapeBtn.addEventListener('click', () => this._tape());
    this._hint = el('span', 'sim-tag sim-tag--accent ltg-hint');
    this._hint.textContent = 'Tape A, U, E into one block';
    const actions = el('div', 'ltg-actions');
    actions.appendChild(this._tapeBtn);
    actions.appendChild(this._hint);
    col.appendChild(actions);

    this._strip = el('div', 'ltg-strip');
    const all = this._field('all arrangements', '8! = ' + group(ALL));
    all.field.classList.add('ltg-part', 'ltg-part--all');
    this._strip.appendChild(all.field);

    this._qBadge = el('span', 'sim-q');
    this._qBadge.setAttribute('aria-hidden', 'true');
    this._qBadge.textContent = '?';
    const together = this._field('vowels together', null, true);
    this._togetherField = together.field;
    this._togetherValueEl = together.value;
    this._togetherText = together.text;
    this._togetherValueEl.appendChild(this._qBadge);
    together.field.classList.add('ltg-part', 'ltg-part--together');
    this._strip.appendChild(together.field);

    this._tickBadge = el('span', 'ltg-tick');
    this._tickBadge.setAttribute('aria-hidden', 'true');
    this._tickBadge.hidden = true;
    this._togetherValueEl.appendChild(this._tickBadge);

    this._notTickBadge = el('span', 'ltg-tick');
    this._notTickBadge.setAttribute('aria-hidden', 'true');
    this._notTickBadge.hidden = true;

    const not = this._field('not all together', '');
    not.field.classList.add('ltg-part', 'ltg-part--not');
    not.field.hidden = true;
    this._notField = not.field;
    this._notValueEl = not.value;
    this._notText = not.text;
    this._notValueEl.appendChild(this._notTickBadge);
    this._strip.appendChild(not.field);

    col.appendChild(this._strip);
    body.appendChild(col);

    this._figure = el('div', 'ltg-figure');
    body.appendChild(this._figure);

    wrap.appendChild(body);

    this._note = el('div', 'css-note');
    wrap.appendChild(this._note);
    return wrap;
  }

  /** The kit's note line for this step (one line per step, as static NOTES says). */
  _paintNote(step) {
    if (!this._note) return;
    const lines = this.constructor.NOTES || [];
    const text = lines[step] ?? lines[0] ?? '';
    this._note.innerHTML = noteLineHtml([{ text }]);
  }

  /**
   * A labelled field: the label on the left, the value on the right. The value
   * holds a TEXT span (so writing the number never wipes a badge or a tick
   * that sits beside it) and may carry extra marks.
   */
  _field(label, text, missing = false) {
    const field = el('div', 'sim-field' + (missing ? ' sim-field--missing' : ''));
    const l = el('span', 'sim-field__label');
    l.textContent = label;
    const value = el('span', 'sim-field__value');
    const t = el('span', 'ltg-text');
    if (text) t.textContent = text;
    value.appendChild(t);
    field.appendChild(l);
    field.appendChild(value);
    return { field, value, text: t };
  }

  // ---- beats ---------------------------------------------------------------------------------
  onStep(step) {
    this._paintNote(step);
    this._tapeRunning = false;
    this._notRunning = false;
    this._cheered = false;
    this._cheeredNot = false;
    if (step === 0) {
      this._taped = false;
      this._togetherValue = null;
      this._notValue = null;
      this._notBefore = '';
      this._paintRow(false);
      this._unitsChip.textContent = '8 units';
      this._tapeBtn.hidden = false;
      this._hint.hidden = false;
      this._paintTogether();
      this._notField.hidden = true;
      this._paintNot();
    } else {
      this._notField.hidden = false;
      if (!this._taped) this._setTaped(TOGETHER);
      this._notValue = null;
      this._paintNot();
      this._notBefore = this._notText.textContent;
      this._notRunning = true;
      this.play(NOT_LEN);
    }
  }

  // ---- the tape ------------------------------------------------------------------------------
  _tape() {
    if (this._taped || this._tapeRunning) return;
    this._tapeRunning = true;
    this._tapeBtn.hidden = true;
    this._hint.hidden = true;
    this._vowelTiles.forEach((t, k) => {
      t.classList.add('tk-tile--pull');
      t.style.animationDelay = (k * 0.06) + 's';
      t.style.setProperty('--pull-rot', (k % 2 === 0 ? -5 : 5) + 'deg');
    });
    this.play(TAPE_LEN);
  }

  /** The taped state: six units, the block holding A, U and E. value = the together count to show. */
  _setTaped(value) {
    this._taped = true;
    this._paintRow(true);
    this._unitsChip.textContent = '6 units';
    this._tapeBtn.hidden = true;
    this._hint.hidden = true;
    this._togetherValue = value;
    this._paintTogether();
  }

  /**
   * The concept is FOUND here (the three vowels have become one unit), so this is
   * where the scene celebrates: confetti over the whole scene and a cheer from
   * Quill. It fires when the count lands, not when the button is pressed.
   */
  _celebrate() {
    burst(this.root);
    this.quill?.setExpression('happy');
    Promise.resolve(this.quill?.perform('cheer')).catch(() => {});
  }

  _paintRow(taped) {
    const row = this._row;
    while (row.firstChild) row.removeChild(row.firstChild);
    this._vowelTiles = [];
    let block = null;
    for (const ch of WORD) {
      if (VOWELS.includes(ch)) {
        if (taped) {
          if (!block) {
            block = el('div', 'ltg-block ltg-land');
            block.setAttribute('aria-label', 'one block holding A, U and E');
            for (const v of VOWELS) {
              const cell = el('div', 'ltg-block__tile');
              const s = el('span', 'tk-letter');
              s.textContent = v;
              cell.appendChild(s);
              block.appendChild(cell);
            }
            row.appendChild(block);
          }
        } else {
          const t = letterTile(ch, { vowel: true });
          row.appendChild(t);
          this._vowelTiles.push(t);
        }
        continue;
      }
      row.appendChild(letterTile(ch, { vowel: false }));
    }
  }

  /** The together part: "6! × 3! = 4,320", with a tick once the count has landed. */
  /**
   * The "vowels together" part. Before the tape it is an unknown ("?"). While
   * the count runs it shows a bare odometer counting up - a partial count is
   * NOT written as "6! × 3! = 1,234", because that is a false equation. The
   * full equation lands with the answer and a tick.
   */
  _paintTogether() {
    const t = this._togetherText;
    if (this._togetherValue === null) {
      t.textContent = '';
      this._togetherField.classList.add('sim-field--missing');
      this._togetherField.classList.remove('ltg-part--done');
      this._qBadge.hidden = false;
      this._tickBadge.hidden = true;
      return;
    }
    this._togetherField.classList.remove('sim-field--missing');
    this._qBadge.hidden = true;
    const done = this._togetherValue >= TOGETHER;
    t.textContent = done ? '6! × 3! = ' + group(TOGETHER) : group(this._togetherValue);
    this._togetherField.classList.toggle('ltg-part--done', done);
    this._tickBadge.hidden = !done;
  }

  /**
   * The "not all together" part. Before the subtraction runs it shows the
   * promised equation with an unknown result ("40,320 - 4,320 = -"). While the
   * count runs, the amount thrown out grows from 0 to 4,320 and the remainder
   * falls from 40,320 to 36,000, so every frame is a TRUE equation - never
   * "40,320 - 4,320 = 38,912". The tick lands on the final frame only.
   */
  _paintNot() {
    const t = this._notText;
    if (this._notValue === null) {
      t.textContent = group(ALL) + ' - ' + group(TOGETHER) + ' = -';
      this._notField.classList.remove('ltg-part--done');
      this._notTickBadge.hidden = true;
      return;
    }
    const thrownOut = ALL - this._notValue;
    t.textContent = group(ALL) + ' - ' + group(thrownOut) + ' = ' + group(this._notValue);
    const done = this._notValue <= NOT_ALL;
    this._notField.classList.toggle('ltg-part--done', done);
    this._notTickBadge.hidden = !done;
  }

  // ---- the frame clock -----------------------------------------------------------------------
  animate(st, t) {
    if (this._tapeRunning) {
      if (!this._taped && t >= PULL_AT) this._setTaped(null);
      if (this._taped) {
        const p = clamp((t - COUNT_AT) / (TAPE_LEN - COUNT_AT), 0, 1);
        const eased = 1 - (1 - p) * (1 - p);
        this._togetherValue = p <= 0 ? null : Math.round(TOGETHER * eased);
        this._paintTogether();
        if (this._togetherValue === TOGETHER && !this._cheered) {
          this._cheered = true;
          this._celebrate();
        }
      }
    }
    if (this._notRunning) {
      const p = clamp((t - NOT_AT) / (NOT_LEN - NOT_AT), 0, 1);
      this._notValue = p <= 0 ? null : Math.round(ALL - TOGETHER * p);
      this._paintNot();
      if (this._notValue !== null && this._notValue <= NOT_ALL && !this._cheeredNot) {
        this._cheeredNot = true;
        this.quill?.setExpression('happy');
        Promise.resolve(this.quill?.perform('cheer')).catch(() => {});
      }
    }
  }

  // ---- what a test can read -------------------------------------------------------------------
  testState() {
    return {
      stage: this.stepIndex,
      taped: this._taped,
      units: this._unitsChip.textContent,
      tileCount: this._row ? this._row.children.length : 0,
      vowelCount: this._vowelTiles.length,
      togetherValue: this._togetherValue,
      notValue: this._notValue,
      notText: this._notText ? this._notText.textContent : '',
      notBeforeText: this._notBefore || '',
    };
  }

  destroy() {
    this.quill?.destroy();
    this.quill = null;
    this._row = null;
    this._figure = null;
    this._unitsChip = null;
    this._tapeBtn = null;
    this._hint = null;
    this._strip = null;
    this._qBadge = null;
    this._tickBadge = null;
    this._notTickBadge = null;
    this._togetherField = null;
    this._togetherValueEl = null;
    this._togetherText = null;
    this._notField = null;
    this._notValueEl = null;
    this._notText = null;
    this._vowelTiles = [];
    this._note = null;
    super.destroy();
  }
}
