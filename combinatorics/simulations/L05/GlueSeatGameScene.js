/**
 * GlueSeatGameScene - the L05 mini-game (mini-game@1, tie level L2).
 * Three rounds on a bench of chairs: tape the chips that must sit together,
 * read the unit count, type the number of seatings the condition allows.
 * The win condition IS the glue rule: the only way to a round's answer is to
 * tape the group, count the units and count the order inside the block (and,
 * in round 2, to subtract the together count from all the arrangements).
 * People are name chips and books are book spines; nobody is ever drawn.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import {
  SHELF_KIT_CSS, el, chipEl, spineEl, blockEl, chairEl, unitCell,
  buttonEl, hintEl, shuffleOrders,
} from './ShelfKit.js';

const fact = (n) => {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
};

const PEOPLE = 'person';
const BOOK = 'book';

// The three rounds. The answers are the glue rule's arithmetic, worked out
// here so the scene cannot drift from it:
//   round 1: 6 chips, the 2 siblings taped -> 5 units, one block of 2
//            5! x 2! = 240
//   round 2: 5 students, Riya and Kabir must NOT sit together
//            5! - 4! x 2! = 120 - 48 = 72
//   round 3: 7 books, 3 science and 2 maths taped -> 4 units, blocks of 3 and 2
//            4! x 3! x 2! = 288
const ROUNDS = [
  {
    id: 'r1',
    cond: 'Four friends and two siblings. The two siblings must sit together.',
    items: [
      { id: 'a', label: 'Aarav', kind: PEOPLE },
      { id: 'b', label: 'Bhavna', kind: PEOPLE },
      { id: 'c', label: 'Chirag', kind: PEOPLE },
      { id: 'd', label: 'Devika', kind: PEOPLE },
      { id: 'e', label: 'Ishaan', kind: PEOPLE },
      { id: 'f', label: 'Kavya', kind: PEOPLE },
    ],
    group: 2,
    expected: fact(5) * fact(2),
  },
  {
    id: 'r2',
    cond: 'Five students. Riya and Kabir must not sit together.',
    items: [
      { id: 'g', label: 'Riya', kind: PEOPLE },
      { id: 'h', label: 'Kabir', kind: PEOPLE },
      { id: 'i', label: 'Tanvi', kind: PEOPLE },
      { id: 'j', label: 'Uday', kind: PEOPLE },
      { id: 'k', label: 'Zoya', kind: PEOPLE },
    ],
    together: 2,
    notTogether: true,
    expected: fact(5) - fact(4) * fact(2),
  },
  {
    id: 'r3',
    cond: 'Seven books. The three science books together, and the two maths books together.',
    items: [
      { id: 's1', label: 'SA1', kind: BOOK, subj: 'sci' },
      { id: 's2', label: 'SA2', kind: BOOK, subj: 'sci' },
      { id: 's3', label: 'SA3', kind: BOOK, subj: 'sci' },
      { id: 'm1', label: 'MA1', kind: BOOK, subj: 'maths' },
      { id: 'm2', label: 'MA2', kind: BOOK, subj: 'maths' },
      { id: 'e1', label: 'EN1', kind: BOOK, subj: 'en' },
      { id: 'e2', label: 'EN2', kind: BOOK, subj: 'en' },
    ],
    group: 3,
    group2: 2,
    expected: fact(4) * fact(3) * fact(2),
  },
];

const CSS = SHELF_KIT_CSS + `
.gs-wrap { display: flex; flex-direction: column; gap: var(--sim-space-3); }
.gs-top { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--sim-space-3); flex-wrap: wrap; }
.gs-round { flex: 1 1 340px; }
.gs-cond { font-size: var(--sim-text-md); color: var(--sim-label); margin: var(--sim-space-2) 0 0; }
.gs-pips { display: flex; align-items: center; gap: var(--sim-space-2); }
.gs-pip { display: inline-flex; align-items: center; justify-content: center; min-width: 34px; height: 34px; padding: 0 var(--sim-space-1); border: var(--sim-border); border-radius: var(--sim-radius-pill); background: var(--sim-bg-cell); color: var(--sim-label-muted); font-size: var(--sim-text-sm); font-weight: 700; }
.gs-pip--on { border-color: var(--sim-good); background: color-mix(in oklab, var(--sim-good) 22%, var(--sim-bg-surface)); color: var(--sim-label); }
/* The win tick is drawn in CSS, not with the character: the headless font has
   no U+2713, so the glyph rendered as an empty box in both themes (look pass
   2). The character stays in the DOM - zero size, transparent - so the probe
   steps and screen readers still read it; the visible mark is the CSS tick. */
.gs-pip-mark { font-size: 0; }
.gs-pip-num { font-size: var(--sim-text-sm); }
.gs-pip--on::before { content: ''; display: block; width: 9px; height: 5px; margin-right: 5px; border-right: 3px solid var(--sim-good); border-bottom: 3px solid var(--sim-good); transform: rotate(45deg) translate(-1px, -2px); }
.gs-bench { display: flex; flex-direction: column; gap: var(--sim-space-1); padding: var(--sim-space-2); }
/* One row of unit cells; each cell carries its own chair, so a chair is always
   under its own chip and the row may wrap in portrait. */
.gs-units { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: center; gap: var(--sim-space-1) var(--sim-space-2); }
.gs-units .sk-unit { display: flex; flex-direction: column; align-items: center; gap: 2px; }
.gs-units .sk-unit .sk-chair { flex: 0 0 auto; align-self: stretch; margin: 0; }
.gs-chipbtn, .gs-spinebtn { display: inline-flex; align-items: flex-end; justify-content: center; padding: 0; border: 2px solid transparent; border-radius: var(--sim-radius-pill); background: none; cursor: pointer; }
/* Six name chips must fit on one bench row: a compact chip, not a smaller name. */
.gs-chipbtn .sk-chip { font-size: var(--sim-text-sm); padding: 3px var(--sim-space-1); }
.gs-spinebtn { border-radius: var(--sim-radius-sm); }
.gs-chipbtn--sel, .gs-spinebtn--sel { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface)); }
/* A taped member is locked, not faded: the host page dims every disabled
   button to 0.35, which made the names inside a taped block hard to read. The
   block's own border and tape band already say "taped". */
.gs-chipbtn:disabled, .gs-spinebtn:disabled { opacity: 1; cursor: default; }
.gs-spine--en { border-color: var(--sim-series-4); background: color-mix(in oklab, var(--sim-series-4) 26%, var(--sim-bg-surface)); }
.gs-actions { display: flex; align-items: center; gap: var(--sim-space-2); flex-wrap: wrap; }
.gs-bottom { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--sim-space-3); align-items: start; }
.gs-row { display: flex; align-items: center; gap: var(--sim-space-2); flex-wrap: wrap; }
.gs-entry { font: inherit; font-size: var(--sim-text-lg); width: 116px; padding: var(--sim-space-1) var(--sim-space-2); border: var(--sim-border); border-radius: var(--sim-radius-sm); background: var(--sim-bg-cell); color: var(--sim-label); }
.gs-verdict { font-size: var(--sim-text-md); font-weight: 700; margin-top: var(--sim-space-2); }
.gs-verdict--good { color: var(--sim-good); font-size: var(--sim-text-lg); }
.gs-verdict--bad { color: var(--sim-error); }
.gs-orders { display: flex; flex-direction: column; align-items: flex-start; gap: var(--sim-space-1); }
.gs-orders-cap { font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label); }
.gs-order { font-size: var(--sim-text-sm); color: var(--sim-label); background: var(--sim-bg-cell); border: var(--sim-border); border-radius: var(--sim-radius-pill); padding: 2px var(--sim-space-2); }
.gs-shake { animation: gs-shake 0.45s ease; }
@keyframes gs-shake { 0%, 100% { transform: none; } 20% { transform: translateX(-7px); } 60% { transform: translateX(7px); } }
@media (prefers-reduced-motion: reduce) { .gs-shake { animation: none; } }
.sim-dom-root--portrait .gs-bottom { grid-template-columns: minmax(0, 1fr); }
/* In portrait the bench is narrower than six chips: let the cells keep their
   own width and the row wrap onto two lines of chairs. */
.sim-dom-root--portrait .gs-units .sk-unit { flex: 0 0 auto; }
`;

export class GlueSeatGameScene extends withChallenge(DomSimulation) {
  static WIDTH = 720;
  static HEIGHT = 600;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 900;
  static FIT = true;
  static ARIA_LABEL = 'Glue-and-count game on a bench of chairs: name chips or book spines that are taped into blocks, a card counting the units and the blocks, a number entry and a Check button, across three rounds.';
  static CONTROLS = [];
  static OBJECTIVE = { prompt: { en: 'Tape the chips that must sit together, then enter how many seatings the condition allows.' } };
  static SCORING = { tolerance: 0.02, maxAttempts: Infinity };

  async setup() {
    this._round = 0;
    this._units = [];
    this._sel = new Set();
    this._won = [];
    this._verdict = '';
    await super.setup();
    this.render({ css: CSS });
    this._build();
    this._deal(0);
  }

  _build() {
    const wrap = el('div', 'gs-wrap');

    const top = el('div', 'gs-top');
    this._roundCard = el('article', 'sim-card gs-round');
    this._roundTitle = el('h3', 'sim-title', '');
    this._condEl = el('p', 'gs-cond', '');
    this._roundCard.appendChild(this._roundTitle);
    this._roundCard.appendChild(this._condEl);
    top.appendChild(this._roundCard);
    const pips = el('div', 'gs-pips');
    this._pips = [];
    for (let i = 0; i < ROUNDS.length; i++) {
      const pip = el('span', 'gs-pip', String(i + 1));
      pip.id = 'gs-pip-' + i;
      pip.setAttribute('aria-label', 'round ' + (i + 1));
      pips.appendChild(pip);
      this._pips.push(pip);
    }
    top.appendChild(pips);
    wrap.appendChild(top);

    this._bench = el('div', 'sim-card gs-bench');
    this._bench.id = 'gs-bench';
    this._unitsEl = el('div', 'gs-units');
    this._bench.appendChild(this._unitsEl);
    wrap.appendChild(this._bench);

    const actions = el('div', 'gs-actions');
    this._tapeBtn = buttonEl('Tape', { id: 'gs-tape', accent: true, onClick: () => this._tape() });
    this._untapeBtn = buttonEl('Untap', { id: 'gs-untape', onClick: () => this._untape() });
    this._hint = hintEl('');
    this._hint.id = 'gs-hint';
    actions.appendChild(this._tapeBtn);
    actions.appendChild(this._untapeBtn);
    actions.appendChild(this._hint);
    wrap.appendChild(actions);

    const bottom = el('div', 'gs-bottom');
    const countCard = el('article', 'sim-card');
    countCard.appendChild(el('h3', 'sim-title', 'On the bench'));
    this._unitsVal = el('span', 'sim-field__value', '0');
    this._unitsVal.id = 'gs-units';
    const unitField = el('div', 'sim-field');
    unitField.appendChild(el('span', 'sim-field__label', 'Units'));
    unitField.appendChild(this._unitsVal);
    countCard.appendChild(unitField);
    this._blocksVal = el('span', 'sim-field__value', '0');
    this._blocksVal.id = 'gs-blocks';
    const blockField = el('div', 'sim-field');
    blockField.appendChild(el('span', 'sim-field__label', 'Blocks'));
    blockField.appendChild(this._blocksVal);
    countCard.appendChild(blockField);
    bottom.appendChild(countCard);

    const ansCard = el('article', 'sim-card');
    ansCard.appendChild(el('h3', 'sim-title', 'How many seatings?'));
    this._rowEl = el('div', 'gs-row');
    this._entryEl = document.createElement('input');
    this._entryEl.type = 'number';
    this._entryEl.id = 'gs-entry';
    this._entryEl.className = 'gs-entry';
    this._entryEl.setAttribute('aria-label', 'number of seatings');
    this._rowEl.appendChild(this._entryEl);
    this._checkBtn = buttonEl('Check', { id: 'gs-check', accent: true, onClick: () => this._check() });
    this._rowEl.appendChild(this._checkBtn);
    this._nextBtn = buttonEl('Next round', { id: 'gs-next', accent: true, onClick: () => this._next() });
    this._nextBtn.disabled = true;
    this._rowEl.appendChild(this._nextBtn);
    ansCard.appendChild(this._rowEl);
    this._verdictEl = el('div', 'gs-verdict', '');
    this._verdictEl.id = 'gs-verdict';
    ansCard.appendChild(this._verdictEl);
    bottom.appendChild(ansCard);
    wrap.appendChild(bottom);

    this._ordersEl = el('div', 'gs-orders');
    this._ordersEl.id = 'gs-orders';
    wrap.appendChild(this._ordersEl);

    this.root.appendChild(wrap);
    this._bench.addEventListener('animationend', (e) => {
      if (e.target === this._bench) this._bench.classList.remove('gs-shake');
    });
  }

  // A new round: fresh singles, nothing selected, the entry empty.
  _deal(i) {
    const round = ROUNDS[i];
    this._round = i;
    this._units = round.items.map((it) => ({ members: [it], taped: false }));
    this._sel = new Set();
    this._entryEl.value = '';
    this._verdict = '';
    this._verdictKind = '';
    this._verdictEl.textContent = '';
    this._verdictEl.className = 'gs-verdict';
    this._ordersEl.replaceChildren();
    this._roundTitle.textContent = 'Round ' + (i + 1) + ' of ' + ROUNDS.length;
    this._condEl.textContent = round.cond;
    this._paint();
  }

  _paint() {
    if (!this._unitsEl) return;
    this._unitsEl.replaceChildren();
    for (const unit of this._units) {
      const cell = unitCell({ wide: unit.taped });
      if (unit.taped) {
        const members = unit.members.map((m) => this._memberEl(m, false));
        cell.appendChild(blockEl(members, { id: 'gs-block' }));
      } else {
        cell.appendChild(this._memberEl(unit.members[0], true));
      }
      cell.appendChild(chairEl());
      this._unitsEl.appendChild(cell);
    }
    this._unitsVal.textContent = String(this._units.length);
    this._blocksVal.textContent = String(this._units.filter((u) => u.taped).length);
    this._hint.textContent = this._hintText();
    this._paintPips();
    this.refit?.();
  }

  // The hint must match the round: in round 2 no tape can help at all.
  _hintText() {
    const round = ROUNDS[this._round];
    const groups = this._units.filter((u) => u.taped).length;
    const groupsWanted = (round.group ? 1 : 0) + (round.group2 ? 1 : 0);
    if (round.notTogether) {
      return groups
        ? 'That tape does not help here: they must not sit together.'
        : 'Nothing to tape here: they must not sit together.';
    }
    if (groups && groups < groupsWanted) return 'Now tape the other group too.';
    if (groups) return 'Now type how many seatings the condition allows.';
    if (round.group2) return 'Tape the three science books, then the two maths books.';
    return 'Select the two siblings, then tape them.';
  }

  _paintPips() {
    if (!this._pips) return;
    for (let i = 0; i < this._pips.length; i++) {
      const pip = this._pips[i];
      const won = !!this._won[i];
      pip.classList.toggle('gs-pip--on', won);
      pip.replaceChildren();
      if (won) {
        // The character stays in the DOM for the probe steps and screen
        // readers; the visible tick is drawn in CSS (see .gs-pip-mark).
        const mark = el('span', 'gs-pip-mark', '✓');
        pip.appendChild(mark);
      }
      pip.appendChild(el('span', 'gs-pip-num', String(i + 1)));
    }
  }

  _memberEl(item, selectable) {
    const btn = document.createElement('button');
    btn.type = 'button';
    const selected = selectable && this._sel.has(item.id);
    if (item.kind === BOOK) {
      btn.className = 'gs-spinebtn' + (selected ? ' gs-spinebtn--sel' : '');
      const spine = spineEl(item.label, { maths: item.subj === 'maths' });
      if (item.subj === 'en') spine.classList.add('gs-spine--en');
      btn.appendChild(spine);
    } else {
      btn.className = 'gs-chipbtn' + (selected ? ' gs-chipbtn--sel' : '');
      btn.appendChild(chipEl(item.label));
    }
    btn.dataset.chip = item.label;
    if (selectable) {
      btn.setAttribute('aria-label', item.label);
      btn.addEventListener('click', () => this._toggle(item.id));
    } else {
      btn.disabled = true;
      btn.setAttribute('aria-label', item.label + ' (taped)');
    }
    return btn;
  }

  _toggle(id) {
    if (this._sel.has(id)) this._sel.delete(id);
    else this._sel.add(id);
    this._paint();
  }

  // The selected singles become one block, in the place of the first one.
  _tape() {
    const picked = this._units.filter((u) => !u.taped && u.members.some((m) => this._sel.has(m.id)));
    if (picked.length < 2) {
      this._say('Select at least two chips, then tape them into one block.', 'bad');
      return;
    }
    const members = [];
    for (const u of picked) members.push(...u.members);
    const block = { members, taped: true };
    const next = [];
    for (const u of this._units) {
      if (u === picked[0]) next.push(block);
      if (!picked.includes(u)) next.push(u);
    }
    this._units = next;
    this._sel.clear();
    this._say('', '');
    this._paint();
  }

  // Undo every tape: a wrong tape must not be a dead end.
  _untape() {
    const next = [];
    let changed = false;
    for (const u of this._units) {
      if (u.taped) {
        changed = true;
        for (const m of u.members) next.push({ members: [m], taped: false });
      } else {
        next.push(u);
      }
    }
    if (!changed) return;
    this._units = next;
    this._sel.clear();
    this._paint();
  }

  _say(text, kind) {
    this._verdict = text;
    this._verdictKind = kind;
    this._verdictEl.textContent = text;
    this._verdictEl.className = 'gs-verdict' + (kind ? ' gs-verdict--' + kind : '');
  }

  _check() {
    const round = ROUNDS[this._round];
    const raw = this._entryEl.value;
    const entry = Number(raw);
    if (raw === '' || !Number.isFinite(entry)) {
      this._say('Type a number first.', 'bad');
      this.refit?.();
      return;
    }
    if (entry === round.expected) {
      this._won[this._round] = true;
      this._say('Right', 'good');
      this._showOrders();
      this._paintPips();
      if (this._round < ROUNDS.length - 1) this._showNext();
      else this.requestCheck?.();
      this.refit?.();
      return;
    }
    this._say(this._nudge(entry), 'bad');
    this._shake();
    this.refit?.();
  }

  // The nudge names the stage the learner missed; it never prints an answer.
  _nudge(entry) {
    const round = ROUNDS[this._round];
    const n = round.items.length;
    const all = fact(n);
    const together = round.together ? fact(n - round.together + 1) * fact(round.together) : null;
    if (together != null && entry === together) {
      return 'Not together = all - together: subtract the together count from all.';
    }
    if (round.notTogether && entry === all) {
      return 'Not together = all - together: all minus the ones that are together.';
    }
    if (entry === all) {
      return 'Units: the group is not taped yet. Tape it, then count what is left.';
    }
    const units = this._units.length;
    const groups = this._units.filter((u) => u.taped);
    const wanted = (round.group || 0) + (round.group2 || 0);
    if (groups.length && groups.reduce((a, u) => a + u.members.length, 0) === wanted) {
      const inside = fact(units);
      if (entry === inside) {
        return 'Inside: the members of a taped block can still swap places.';
      }
    }
    const mine = groups.reduce((a, u) => a * fact(u.members.length), 1) * fact(units);
    if (entry === mine) {
      return 'Your tape leaves ' + units + ' units. Check which chips belong together.';
    }
    return 'Not this. Count the units first, then the order inside each block.';
  }

  _showNext() {
    if (!this._nextBtn) return;
    this._nextBtn.disabled = false;
  }

  _next() {
    if (this._nextBtn) this._nextBtn.disabled = true;
    this._deal(this._round + 1);
  }

  // A few of the orders that the condition allows: examples, never a count.
  _showOrders() {
    this._ordersEl.replaceChildren();
    this._ordersEl.appendChild(el('div', 'gs-orders-cap', 'Some orders the condition allows'));
    const orders = shuffleOrders(this._units.length, 3, 7);
    for (let i = 0; i < orders.length; i++) {
      const parts = orders[i].map((idx) => {
        const u = this._units[idx];
        if (!u) return '';
        return u.taped ? '(' + u.members.map((m) => m.label).join(' + ') + ')' : u.members[0].label;
      }).filter((s) => s !== '');
      const line = el('div', 'gs-order sk-drop', parts.join(' , '));
      if (line.style && line.style.setProperty) {
        line.style.setProperty('animation-delay', (i * 0.12).toFixed(2) + 's');
      }
      this._ordersEl.appendChild(line);
    }
  }

  _shake() {
    if (!this._bench) return;
    this._bench.classList.remove('gs-shake');
    this._bench.classList.add('gs-shake');
  }

  checkObjective() {
    if (this._won.length < ROUNDS.length || !this._won.every(Boolean)) return null;
    return { ok: true, hint: 'All three rounds are right.' };
  }

  resetChallenge() {
    super.resetChallenge();
    this._won = [];
    if (this._nextBtn) this._nextBtn.disabled = true;
    this._deal(0);
  }

  testState() {
    return {
      stage: this._round,
      picked: this._sel.size,
      locked: this._won.filter(Boolean).length,
      units: this._units.length,
      blocks: this._units.filter((u) => u.taped).length,
      entry: this._entryEl ? this._entryEl.value : '',
      verdict: this._verdict,
    };
  }
}
