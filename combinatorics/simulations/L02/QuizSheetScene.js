/**
 * QuizSheetScene - the L02 answer sheet (blk-l02-s05, 2 beats).
 * Five rows, each with the options A, B, C and D; a tapped letter goes into
 * that row's answer box, and "Fill CCCCC" sets all five rows at once. The
 * counter card beside the sheet counts the possible sheets: 4 x 4 x 4 x 4 x 4.
 * It settles on 1024 when the sheet is complete, and from the second beat on
 * it is settled whatever the learner has written - the count of possible
 * sheets does not depend on the answers. Quill the penguin stands in the side
 * column and cheers when the learner fills the sheet.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { SimMascotDom } from 'simulations/base/SimMascotDom.js';
import { burst } from 'simulations/base/kit/SimLookDom.js';

const ROW_COUNT = 5;
const LETTERS = ['A', 'B', 'C', 'D'];
const FACTORS = [4, 4, 4, 4, 4];
const TOTAL = 1024;
const MUL = '×';
const HINTS = ['fill the sheet', 'change any answer'];
const NOTE = 'The counter counts every possible sheet, not the ones you filled.';

const CSS = `
.qs-wrap { display: flex; gap: var(--sim-space-3); align-items: stretch; }
.qs-sheet { flex: 1 1 0; min-width: 0; padding: var(--sim-space-3); }
.qs-head { display: flex; align-items: center; justify-content: space-between; gap: var(--sim-space-2); flex-wrap: wrap; }
.qs-rows { display: flex; flex-direction: column; gap: var(--sim-space-2); margin: var(--sim-space-3) 0; }
.qs-row { display: flex; align-items: center; gap: var(--sim-space-2); }
.qs-q { font-size: var(--sim-text-md); color: var(--sim-label-muted); width: 28px; }
.qs-letters { display: flex; gap: var(--sim-space-1); flex: 1 1 0; }
.qs-letter { font-size: var(--sim-text-md); padding: var(--sim-space-2) 0; flex: 1 1 0; border: var(--sim-border); border-radius: var(--sim-radius-sm); background: var(--sim-bg-cell); color: var(--sim-label); cursor: pointer; }
.qs-letter--on { background: color-mix(in oklab, var(--sim-accent) 20%, var(--sim-bg-surface)); border-color: var(--sim-accent); font-weight: 600; }
.qs-box { width: 44px; min-height: 40px; display: flex; align-items: center; justify-content: center; font-size: var(--sim-text-lg); border: var(--sim-border); border-radius: var(--sim-radius-sm); background: var(--sim-bg-surface); }
.qs-box--empty { border-style: dashed; }
.qs-fill { font-size: var(--sim-text-md); padding: var(--sim-space-2) var(--sim-space-3); border: var(--sim-border); border-radius: var(--sim-radius-sm); background: var(--sim-bg-cell); color: var(--sim-label); cursor: pointer; }
.qs-side { flex: 0 0 262px; display: flex; flex-direction: column; gap: var(--sim-space-2); }
.qs-counter { padding: var(--sim-space-3); }
.qs-line { display: flex; align-items: baseline; justify-content: center; gap: var(--sim-space-1); flex-wrap: nowrap; margin-top: var(--sim-space-3); }
.qs-product { white-space: nowrap; }
.qs-line:not(.qs-line--done) { gap: var(--sim-space-2); }
.qs-line:not(.qs-line--done) .qs-product { font-size: 15px; }
/* the celebration must never sit on the reading: the card's own words stay on top */
.qs-counter .sim-title, .qs-line, .qs-cap { position: relative; z-index: 7; }
.qs-value { font-size: var(--sim-text-2xl); font-weight: 700; color: var(--sim-accent); }
.qs-line--done { flex-direction: column; align-items: center; gap: var(--sim-space-1); }
.qs-line--done .qs-value { font-size: 34px; }
.qs-cap { margin: var(--sim-space-2) 0 0; font-size: var(--sim-text-sm); color: var(--sim-label-muted); text-align: center; }
.qs-figure { position: relative; flex: 1 1 auto; min-height: 180px; }
.qs-figure .q-mascot { left: 50% !important; top: auto !important; bottom: 0 !important; transform: translateX(-50%); }
.sim-dom-root--portrait .qs-wrap { flex-direction: column; }
.sim-dom-root--portrait .qs-side { flex: 1 1 auto; width: 100%; }
.sim-dom-root--portrait .qs-figure { min-height: 150px; }
.sim-dom-root--portrait .qs-figure .q-mascot { width: 110px !important; height: 138px !important; }
/* in portrait the two header labels stack, so the tag never crowds the card edge */
.sim-dom-root--portrait .qs-head { flex-direction: column; align-items: flex-start; gap: var(--sim-space-1); }
`;

export class QuizSheetScene extends withBeats(DomSimulation) {
  static WIDTH = 680;
  static HEIGHT = 460;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 840;
  static BEAT_STEP_MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);
  static NOTES = [NOTE, NOTE];
  static ARIA_LABEL = 'An answer sheet with five numbered rows, each offering the letters A, B, C and D and an answer box, beside a counter card that counts the possible sheets as four times four times four times four times four. Quill the penguin stands beside the sheet, watching the count settle.';
  static CONTROLS = [];

  async setup() {
    this._answers = new Array(ROW_COUNT).fill(null);
    this._hint = HINTS[0];
    this._cheered = false;
    await super.setup();
    this.injectStyle(SimMascotDom.styles());
    this.render({ css: CSS });
    this._build();
    this._paint();
  }

  // withBeats clamps the beat, sets this.stepIndex, then calls onStep(step, beat, count).
  onStep(step) {
    this._hint = HINTS[Math.min(step, HINTS.length - 1)] ?? '';
    this._paint();
  }

  _build() {
    const wrap = document.createElement('div');
    wrap.className = 'qs-wrap';

    const sheet = document.createElement('div');
    sheet.className = 'sim-card qs-sheet';
    const head = document.createElement('div');
    head.className = 'qs-head';
    const title = document.createElement('h3');
    title.className = 'sim-title';
    title.textContent = 'Answer sheet';
    this._hintEl = document.createElement('span');
    this._hintEl.className = 'sim-tag sim-tag--accent';
    head.appendChild(title);
    head.appendChild(this._hintEl);
    sheet.appendChild(head);

    this._rowsEl = document.createElement('div');
    this._rowsEl.className = 'qs-rows';
    sheet.appendChild(this._rowsEl);

    const fill = document.createElement('button');
    fill.type = 'button';
    fill.className = 'qs-fill';
    fill.textContent = 'Fill CCCCC';
    fill.setAttribute('aria-label', 'fill all five answers with C');
    fill.addEventListener('click', () => { this._fillAll(); });
    sheet.appendChild(fill);

    const side = document.createElement('div');
    side.className = 'qs-side';

    const counter = document.createElement('div');
    counter.className = 'sim-card qs-counter';
    this._counterEl = counter;
    const ctitle = document.createElement('h3');
    ctitle.className = 'sim-title';
    ctitle.textContent = 'Possible sheets';
    this._lineEl = document.createElement('div');
    this._lineEl.className = 'qs-line';
    this._prodEl = document.createElement('span');
    this._prodEl.className = 'qs-product';
    this._prodEl.textContent = FACTORS.join(' ' + MUL + ' ') + ' =';
    this._valueEl = document.createElement('span');
    this._valueEl.className = 'qs-value';
    this._lineEl.appendChild(this._prodEl);
    this._lineEl.appendChild(this._valueEl);
    const cap = document.createElement('p');
    cap.className = 'qs-cap';
    cap.textContent = 'the same letter may repeat';
    counter.appendChild(ctitle);
    counter.appendChild(this._lineEl);
    counter.appendChild(cap);

    const figure = document.createElement('div');
    figure.className = 'qs-figure';

    side.appendChild(counter);
    side.appendChild(figure);
    wrap.appendChild(sheet);
    wrap.appendChild(side);
    this.root.appendChild(wrap);

    // Quill the penguin stands in the side column, turned to the sheet.
    this.quill = SimMascotDom.mount(figure, { x: 0, y: 0, height: 170, flip: true, bubbleSide: 'left' });
  }

  _complete() {
    return this._answers.every((a) => a != null);
  }

  // The count of possible sheets is settled from the second beat on, and as
  // soon as the sheet is complete in any beat.
  _resolved() {
    return this._complete() || (this.stepIndex ?? 0) >= 1;
  }

  _paint() {
    if (!this._rowsEl) return;
    if (this._hintEl) this._hintEl.textContent = this._hint;

    this._rowsEl.replaceChildren();
    for (let r = 0; r < ROW_COUNT; r += 1) {
      const row = document.createElement('div');
      row.className = 'qs-row';
      const q = document.createElement('span');
      q.className = 'qs-q';
      q.textContent = 'Q' + (r + 1);
      row.appendChild(q);
      const letters = document.createElement('div');
      letters.className = 'qs-letters';
      for (const l of LETTERS) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'qs-letter' + (this._answers[r] === l ? ' qs-letter--on' : '');
        chip.textContent = l;
        chip.setAttribute('aria-label', 'question ' + (r + 1) + ', answer ' + l);
        chip.addEventListener('click', () => { this._answers[r] = l; this._paint(); });
        letters.appendChild(chip);
      }
      row.appendChild(letters);
      const box = document.createElement('div');
      const ans = this._answers[r];
      box.className = 'qs-box' + (ans == null ? ' qs-box--empty' : '');
      box.textContent = ans == null ? '' : ans;
      box.setAttribute('aria-label', 'question ' + (r + 1) + (ans == null ? ', empty' : ', answer ' + ans));
      row.appendChild(box);
      this._rowsEl.appendChild(row);
    }

    const resolved = this._resolved();
    if (this._lineEl) this._lineEl.classList.toggle('qs-line--done', resolved);
    if (this._valueEl) this._valueEl.textContent = resolved ? String(TOTAL) : '?';

    // The learner completed the sheet: the count settles, so the scene says so.
    if (resolved && !this._cheered && this._complete()) {
      this._cheered = true;
      this.quill?.setExpression('happy');
      Promise.resolve(this.quill?.perform('cheer')).catch(() => {});
      burst(this._counterEl, 12);
    }
  }

  _fillAll() {
    this._answers = new Array(ROW_COUNT).fill('C');
    this._paint();
  }

  destroy() {
    this.quill?.destroy();
    super.destroy();
  }

  testState() {
    return {
      stage: this.stepIndex ?? 0,
      answers: this._answers.slice(),
      rows: this._answers.length,
      letters: LETTERS.join(''),
      filled: this._answers.filter((a) => a != null).length,
      resolved: this._resolved(),
      value: this._resolved() ? String(TOTAL) : '?',
    };
  }
}
