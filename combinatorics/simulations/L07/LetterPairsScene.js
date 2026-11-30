/**
 * LetterPairsScene - the L07 summary table slide (blk-l07-s06).
 *
 * The learner taps two letters to lay ONE ORDERED PAIR card (AB and BA are
 * different cards), then flips "forget the order" and watches each mirror pair
 * merge into one, then taps the chapter's own p.83 table open one row at a
 * time.
 *
 * The scene never says "permutation" or "combination" on a pair card, never
 * divides 6 by 2, and never writes a rule: the six cards and the three merged
 * cards are the evidence, and the table is the textbook's own.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';

const LETTERS = ['A', 'B', 'C'];

const MAP3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const ROWS = [
  { key: 'core', label: 'Core idea', perm: 'Arranging the chosen letters', comb: 'Just selecting the letters' },
  { key: 'order', label: 'Does order matter?', perm: 'Yes. AB and BA are different.', comb: 'No. AB and BA are the same.' },
  { key: 'process', label: 'Process', perm: 'First choose and then arrange them.', comb: 'Just choose the pair.' },
  { key: 'results', label: 'Possible results', perm: 'AB, BA, AC, CA, BC, CB', comb: 'AB, AC, BC' },
  { key: 'totals', label: 'Total cases', perm: '3P2 = 6', comb: '3C2 = 3' },
];

const NOTE = 'The chapter\'s own table. Cards are laid by tapping, never by a rule.';

const CSS = `
.lp-wrap { display: flex; flex-direction: column; gap: var(--sim-space-3); flex: 1 1 auto; min-height: 0; }
.lp-cols { display: grid; grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr); gap: var(--sim-space-3); align-items: stretch; flex: 1 1 auto; min-height: 0; }
.lp-card { padding: var(--sim-space-3); display: flex; flex-direction: column; gap: var(--sim-space-2); }
.lp-title { margin: 0; }
.lp-chips { display: flex; gap: var(--sim-space-2); flex-wrap: wrap; }
.lp-chip { font-size: var(--sim-text-lg); font-weight: 800; min-width: 44px; padding: var(--sim-space-1) var(--sim-space-3); border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-surface); color: var(--sim-label); cursor: pointer; }
.lp-chip--on { background: color-mix(in oklab, var(--sim-accent) 22%, var(--sim-bg-surface)); color: var(--sim-label); border-color: var(--sim-accent); box-shadow: 0 var(--sim-lift) 0 var(--sim-accent); }
.lp-hint { margin: 0; font-size: var(--sim-text-sm); color: var(--sim-label-muted); min-height: 1.2em; }
.lp-cards { display: flex; flex-wrap: wrap; align-content: center; gap: 4px; flex: 1 1 auto; min-height: 48px; padding: var(--sim-space-2) var(--sim-space-1); background: color-mix(in oklab, var(--sim-bg-cell) 45%, var(--sim-bg-surface)); border: 2px dashed var(--sim-stroke); border-radius: var(--sim-radius-md); }
.lp-pair { display: inline-flex; align-items: center; gap: 2px; padding: 3px 5px; border: var(--sim-border); border-radius: var(--sim-radius-sm); background: var(--sim-bg-cell); font-size: var(--sim-text-md); font-weight: 800; white-space: nowrap; }
.lp-pair--merged { border-style: dashed; color: var(--sim-label-muted); }
.lp-count { margin: 0; font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.lp-switch { align-self: flex-start; font-size: var(--sim-text-md); padding: var(--sim-space-1) var(--sim-space-3); border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-surface); color: var(--sim-label); cursor: pointer; }
.lp-switch[aria-pressed="true"] { background: color-mix(in oklab, var(--sim-accent) 22%, var(--sim-bg-surface)); color: var(--sim-label); border-color: var(--sim-accent); box-shadow: 0 var(--sim-lift) 0 var(--sim-accent); }
.lp-switch:disabled { opacity: 0.55; cursor: default; }
.lp-table { display: flex; flex-direction: column; gap: var(--sim-space-1); flex: 1 1 auto; min-height: 0; }
.lp-thead, .lp-row { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr) minmax(0, 1fr); gap: var(--sim-space-2); align-items: start; }
.lp-thead { font-size: var(--sim-text-sm); font-weight: 800; color: var(--sim-label-muted); }
.lp-cell { font-size: var(--sim-text-sm); line-height: 1.15; overflow-wrap: anywhere; }
.lp-feature { font-weight: 800; color: var(--sim-label); line-height: 1.15; overflow-wrap: anywhere; }
.lp-band { border: var(--sim-border); border-style: dashed; border-radius: var(--sim-radius-sm); min-height: 24px; flex: 1 1 0; display: flex; align-items: center; padding: 0 var(--sim-space-2); font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label-muted); }
.lp-row { padding: 3px var(--sim-space-2); border: var(--sim-border); border-radius: var(--sim-radius-sm); background: var(--sim-bg-surface); }
#lp-table { padding: var(--sim-space-2); }
#lp-table .lp-title { font-size: var(--sim-text-md); }
.lp-verdict { margin: 0; align-self: flex-start; font-size: var(--sim-text-sm); font-weight: 800; color: var(--sim-label); background: color-mix(in oklab, var(--sim-accent) 20%, var(--sim-bg-surface)); border: 2px solid var(--sim-accent); border-radius: var(--sim-radius-pill); padding: var(--sim-space-1) var(--sim-space-3); }
.lp-verdict:empty { display: none; }
.lp-tap { font-size: var(--sim-text-sm); color: var(--sim-label-muted); margin: 0; }
.sim-ui.sim-dom-root--portrait { padding: var(--sim-space-2) var(--sim-space-3); }
.sim-dom-root--portrait .lp-wrap { gap: var(--sim-space-2); }
.sim-dom-root--portrait .lp-cols { grid-template-columns: minmax(0, 1fr); align-content: start; gap: var(--sim-space-2); }
.sim-dom-root--portrait .lp-card { padding: var(--sim-space-2); gap: var(--sim-space-1); }
.sim-dom-root--portrait .lp-title { font-size: var(--sim-text-md); }
.sim-dom-root--portrait .lp-cards { min-height: 36px; padding: var(--sim-space-1); }
.sim-dom-root--portrait .lp-cell, .sim-dom-root--portrait .lp-feature { line-height: 1.1; }
.sim-dom-root--portrait .lp-row { padding: 1px var(--sim-space-1); gap: var(--sim-space-1); }
.sim-dom-root--portrait .lp-thead { gap: var(--sim-space-1); }
.sim-dom-root--portrait .lp-band { min-height: 18px; }
.sim-dom-root--portrait .lp-verdict { padding: 2px var(--sim-space-2); }
`;

export class LetterPairsScene extends withBeats(DomSimulation) {
  static WIDTH = 720;
  static HEIGHT = 460;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 760;
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = { 3: MAP3 };
  static NOTES = [NOTE, NOTE, NOTE];
  static ARIA_LABEL = 'Two ordered pairs from the letters A, B and C: tap two letters to lay a pair card, flip the forget-the-order switch to merge each mirror pair, then open the chapter\'s comparison table one row at a time.';
  static CONTROLS = [];

  async setup() {
    this._pending = null;      // the first letter of the pair being tapped
    this._pairs = [];          // laid ordered pairs, in the order they were laid
    this._forgot = false;      // the switch is flipped
    this._openRows = 0;        // table rows unfolded
    this._step = 0;            // the beat the scene is on
    await super.setup();
    this.render({ css: CSS });
    this._build();
    this._paint();
  }

  // withBeats clamps the beat, sets this.stepIndex, then calls onStep(step, beat, count).
  onStep(step, beat, count) {
    this._step = step;
    this._paint();
  }

  _build() {
    const wrap = document.createElement('div');
    wrap.className = 'lp-wrap';

    const cols = document.createElement('div');
    cols.className = 'lp-cols';

    // --- the bench: chips, laid pair cards, the switch
    const bench = document.createElement('article');
    bench.className = 'sim-card lp-card';

    const title = document.createElement('h3');
    title.className = 'sim-title lp-title';
    title.textContent = 'Every ordered pair from A, B, C';

    this._chipsEl = document.createElement('div');
    this._chipsEl.className = 'lp-chips';

    this._hintEl = document.createElement('p');
    this._hintEl.className = 'lp-hint';

    this._cardsEl = document.createElement('div');
    this._cardsEl.className = 'lp-cards';

    this._countEl = document.createElement('p');
    this._countEl.className = 'lp-count';

    this._verdictEl = document.createElement('p');
    this._verdictEl.className = 'lp-verdict';
    this._verdictEl.id = 'lp-verdict';

    this._switchEl = document.createElement('button');
    this._switchEl.type = 'button';
    this._switchEl.className = 'lp-switch';
    this._switchEl.id = 'lp-switch';
    this._switchEl.setAttribute('aria-pressed', 'false');
    this._switchEl.addEventListener('click', () => { this._flip(); });

    bench.append(title, this._chipsEl, this._hintEl, this._cardsEl, this._countEl, this._verdictEl, this._switchEl);

    // --- the chapter's table
    const table = document.createElement('article');
    table.className = 'sim-card lp-card';
    table.id = 'lp-table';

    const tTitle = document.createElement('h3');
    tTitle.className = 'sim-title lp-title';
    tTitle.textContent = 'Permutation vs Combination';

    this._rowsEl = document.createElement('div');
    this._rowsEl.className = 'lp-table';

    this._tapEl = document.createElement('p');
    this._tapEl.className = 'lp-tap';

    table.append(tTitle, this._rowsEl, this._tapEl);
    table.addEventListener('click', () => { this._openRow(); });

    cols.append(bench, table);
    wrap.append(cols);
    this.root.appendChild(wrap);
  }

  // ---- the learner's actions

  /** Tap a letter: the first tap picks the first letter, the second lays the card. */
  _tap(letter) {
    if (this._forgot) return;                       // order is already forgotten
    if (this._pending === null) {
      this._pending = letter;
      this._paint();
      return;
    }
    if (this._pending === letter) {                  // same letter twice: cancel
      this._pending = null;
      this._paint();
      return;
    }
    const key = this._pending + letter;
    if (!this._pairs.includes(key)) this._pairs.push(key);
    this._pending = null;
    this._paint();
  }

  /** Flip "forget the order": each mirror pair becomes one card. */
  _flip() {
    if (this._step < 1) return;                     // the switch is live from the second beat
    this._forgot = !this._forgot;
    this._pending = null;
    this._paint();
  }

  /** Tap the table: the next folded band opens. */
  _openRow() {
    if (this._step < 2) return;                     // the table is live from the last beat
    if (this._openRows >= ROWS.length) return;
    this._openRows += 1;
    this._paint();
  }

  // ---- what is on screen

  /** The pair cards as they read now: ordered, or merged when the order is forgotten. */
  _shownPairs() {
    if (!this._forgot) return this._pairs.map((k) => ({ text: k, merged: false }));
    const seen = [];
    for (const k of this._pairs) {
      const sorted = k.split('').sort().join('');
      if (!seen.some((s) => s.sorted === sorted)) seen.push({ sorted, text: sorted });
    }
    return seen.map((s) => ({ text: s.text, merged: true }));
  }

  _paint() {
    if (!this._chipsEl) return;

    // chips
    this._chipsEl.replaceChildren();
    for (const L of LETTERS) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'lp-chip' + (this._pending === L ? ' lp-chip--on' : '');
      chip.id = 'lp-chip-' + L;
      chip.textContent = L;
      chip.setAttribute('aria-label', 'letter ' + L + (this._pending === L ? ', first letter chosen' : ''));
      chip.addEventListener('click', () => { this._tap(L); });
      this._chipsEl.appendChild(chip);
    }

    this._hintEl.textContent = this._forgot
      ? 'The order is forgotten: each mirror pair is one card now.'
      : (this._pending ? 'First letter ' + this._pending + ' - now tap the second letter.'
        : 'Tap two letters to lay one ordered pair card.');

    // laid cards
    this._cardsEl.replaceChildren();
    for (const p of this._shownPairs()) {
      const card = document.createElement('span');
      card.className = 'lp-pair' + (p.merged ? ' lp-pair--merged' : '');
      card.textContent = p.text;
      card.setAttribute('aria-label', p.merged ? p.text + ', order forgotten' : p.text[0] + ' then ' + p.text[1]);
      this._cardsEl.appendChild(card);
    }

    const shown = this._shownPairs();
    this._countEl.textContent = shown.length === 0
      ? 'No pair cards yet.'
      : (this._forgot
        ? shown.length + ' card' + (shown.length === 1 ? '' : 's') + ' on the table.'
        : shown.length + ' ordered pair card' + (shown.length === 1 ? '' : 's') + ' on the table.');

    // the one reading that says the result in a glance: all six pairs laid, or the merge
    this._verdictEl.textContent = this._forgot
      ? (this._pairs.length + ' ordered cards became ' + shown.length + (shown.length === 1 ? ' card' : ' cards'))
      : (this._pairs.length >= 6 ? 'all six ordered pairs are on the table' : '');

    // the switch
    this._switchEl.textContent = this._forgot ? 'forget the order: on' : 'forget the order: off';
    this._switchEl.setAttribute('aria-pressed', String(this._forgot));
    this._switchEl.disabled = this._step < 1;

    // the table
    this._rowsEl.replaceChildren();
    const head = document.createElement('div');
    head.className = 'lp-thead';
    for (const h of ['Feature', 'Permutation', 'Combination']) {
      const cell = document.createElement('span');
      cell.textContent = h;
      head.appendChild(cell);
    }
    this._rowsEl.appendChild(head);
    for (let i = 0; i < ROWS.length; i += 1) {
      if (i >= this._openRows) {
        const band = document.createElement('div');
        band.className = 'lp-band';
        band.textContent = ROWS[i].label;
        this._rowsEl.appendChild(band);
        continue;
      }
      const r = ROWS[i];
      const row = document.createElement('div');
      row.className = 'lp-row';
      row.dataset.row = r.key;
      row.id = 'lp-row-' + r.key;
      const feat = document.createElement('span');
      feat.className = 'lp-feature';
      feat.textContent = r.label;
      const perm = document.createElement('span');
      perm.className = 'lp-cell';
      perm.textContent = r.perm;
      const comb = document.createElement('span');
      comb.className = 'lp-cell';
      comb.textContent = r.comb;
      row.append(feat, perm, comb);
      this._rowsEl.appendChild(row);
    }
    this._tapEl.textContent = this._openRows >= ROWS.length
      ? 'All five rows are open.'
      : (this._step < 2 ? 'The table opens in the last step.' : 'Tap the table to open the next row (' + this._openRows + ' of 5 open).');
  }

  testState() {
    const shown = this._shownPairs();
    return {
      stage: this.stepIndex ?? 0,
      picked: this._pending,
      locked: this._forgot,
      cards: shown.map((p) => p.text),
      merged: this._forgot,
      openRows: this._openRows,
    };
  }
}
