/**
 * SameSetGameScene - courses/sets L09, blk-l09-s05, a mini-game@1 (mounted once, no beats).
 *
 * One claim at a time: fill the case table for the claim's two sides, say whether the two
 * sides always agree, and mark every row where they disagree. Five claims, three of them
 * always equal and two not, so the four-case check - not a memory of the rule - is the only
 * way through. The win condition IS the rule (tie level L2).
 *
 * Base: withChallenge(DomSimulation) - panels, taps and a table (docs/dom-scene-kit.md);
 * the scene owns the five rounds and deals them; every cell is recomputed from the four
 * rows, so no answer key is ever stored beside the board.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { SIM_LOOK_DOM_CSS, burst } from 'simulations/base/kit/SimLookDom.js';

const UNION = '\u222a';
const INTER = '\u2229';
const EMPTY = 0;
const YES = 1;
const NO = 2;

/** The four rows, in the order the slide prints them: (in A?, in B?). */
const ROWS = [
  { name: 'The overlap', short: 'the overlap', inA: true, inB: true },
  { name: 'A only', short: 'A only', inA: true, inB: false },
  { name: 'B only', short: 'B only', inA: false, inB: true },
  { name: 'Outside both', short: 'outside', inA: false, inB: false },
];

/** One predicate per side of a claim. */
const SIDES = {
  nI: { label: `(A ${INTER} B)'`, of: (a, b) => !(a && b) },
  pUp: { label: `A' ${INTER} B'`, of: (a, b) => !a && !b },
  u: { label: `A ${UNION} B`, of: (a, b) => a || b },
  d: { label: 'A - B', of: (a, b) => a && !b },
  ai: { label: `A ${INTER} B'`, of: (a, b) => a && !b },
  sw: { label: 'B - A', of: (a, b) => b && !a },
  up: { label: `(A ${UNION} B)'`, of: (a, b) => !(a || b) },
};

/** The five claims, in the order the stub deals them. */
const CLAIMS = [
  { left: 'nI', right: 'pUp' },
  { left: 'u', right: 'u' },
  { left: 'd', right: 'ai' },
  { left: 'd', right: 'sw' },
  { left: 'up', right: 'pUp' },
];

/** One side's four cell values, recomputed from the four rows. */
function valuesOf(key) {
  return ROWS.map((r) => (SIDES[key].of(r.inA, r.inB) ? 'yes' : 'no'));
}

/**
 * The two set operators are drawn, not typed: the display font carries no
 * U+222A (it showed as a hollow tofu box in the look shots, in both themes),
 * and the same font is thin on U+2229. Both signs are tiny inline SVG arcs
 * that inherit the label colour, so the notation can never fall back to a
 * missing glyph. The plain-text labels stay for aria and testState().
 */
const CUP =
  '<svg class="ssg-setop ssg-cup" viewBox="0 0 24 24" role="img" aria-label="union"><path d="M4 2V13C4 20.5 20 20.5 20 13V2" fill="none" stroke="currentColor" stroke-width="3.4"/></svg>';
const CAP =
  '<svg class="ssg-setop ssg-cap" viewBox="0 0 24 24" role="img" aria-label="intersection"><path d="M4 22V11C4 3.5 20 3.5 20 11V22" fill="none" stroke="currentColor" stroke-width="3.4"/></svg>';

/** The label with its two operators drawn instead of typed. */
function labelHtml(label) {
  return label.split(UNION).join(CUP).split(INTER).join(CAP);
}

/** The answer key of one claim, derived - never stored. */
function keyOf(i) {
  const c = CLAIMS[i];
  const L = valuesOf(c.left);
  const R = valuesOf(c.right);
  const marks = [];
  for (let r = 0; r < ROWS.length; r++) if (L[r] !== R[r]) marks.push(r);
  return { L, R, marks, verdict: marks.length ? 'not' : 'always' };
}

const CSS = `
.ssg { display: flex; flex-direction: column; gap: var(--sim-space-3); }
.ssg-body { display: grid; grid-template-columns: minmax(0, 0.78fr) minmax(0, 1.22fr); gap: var(--sim-space-3); align-items: start; }
.ssg-left, .ssg-right { display: flex; flex-direction: column; gap: var(--sim-space-2); min-width: 0; }
.ssg-head { display: flex; align-items: center; gap: var(--sim-space-2); flex-wrap: wrap; }
.ssg-badge { display: none; padding: 1px 12px; border-radius: var(--sim-radius-pill); background: var(--sim-good);
  color: var(--sim-bg-deep); font: 800 var(--sim-text-sm)/1.6 var(--sim-font); }
.ssg-badge[data-on="1"] { display: inline-block; }
.ssg-left[data-green="1"] .sim-title { color: var(--sim-good); }
.ssg-claim { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px; font: 800 var(--sim-text-xl)/1.2 var(--sim-font); color: var(--sim-label); }
.ssg-claim .ssg-eq { color: var(--sim-label-muted); font-size: var(--sim-text-lg); }
.ssg-stepsof { font: 700 var(--sim-text-sm)/1.2 var(--sim-font); color: var(--sim-label-muted); }
.ssg-recordrow { display: flex; align-items: center; gap: var(--sim-space-2); flex-wrap: wrap; }
.ssg-recordrow .sim-record { grid-template-columns: repeat(5, minmax(0, 1fr)); gap: var(--sim-space-1); }
.ssg-recordrow .sim-record__step { min-width: 0; padding: 2px 4px; font-size: var(--sim-text-sm); text-align: center; }
.ssg-actions { display: flex; flex-wrap: wrap; gap: var(--sim-space-2); }
.ssg-btn { min-height: 44px; padding: 8px 14px; border: 2px solid var(--sim-accent); border-radius: var(--sim-radius-pill);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface)); color: var(--sim-label);
  font: 800 var(--sim-text-sm)/1.2 var(--sim-font); cursor: pointer; }
.ssg-btn[disabled] { border-color: var(--sim-stroke); background: var(--sim-bg-cell); color: var(--sim-label-muted); cursor: default; }
.ssg-msg { min-height: 20px; font: 700 var(--sim-text-sm)/1.3 var(--sim-font); color: var(--sim-label-muted); }
.ssg-right[data-green="1"] { border-color: var(--sim-good); }
.ssg-msg[data-good="1"] { color: var(--sim-good); }
.ssg-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
.ssg-table th, .ssg-table td { padding: 5px 3px; text-align: center; vertical-align: middle; }
.ssg-regionh, .ssg-rowh { text-align: left; font: 700 var(--sim-text-sm)/1.2 var(--sim-font); color: var(--sim-label-muted); }
.ssg-rowh { width: 40%; }
.ssg-rowname { display: block; font-weight: 800; color: var(--sim-label); }
.ssg-rowsaid { display: block; margin-top: 3px; font: 700 var(--sim-text-sm)/1.2 var(--sim-font); color: var(--sim-label-muted); }
.ssg-sideh { font: 800 var(--sim-text-md)/1.15 var(--sim-font); color: var(--sim-label);
  border-bottom: 2px solid var(--sim-stroke); padding-bottom: 6px; }
.ssg-cell { width: 100%; min-height: 44px; padding: 0; border: 2px solid var(--sim-stroke);
  border-radius: var(--sim-radius-sm); background: var(--sim-bg-cell); color: var(--sim-label);
  cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
.ssg-glyph { position: relative; display: inline-block; width: 24px; height: 24px; }
.ssg-glyph[data-k="yes"]::before { content: ''; position: absolute; inset: 0; margin: auto; width: 11px; height: 19px;
  border-right: 4px solid var(--sim-accent); border-bottom: 4px solid var(--sim-accent); transform: rotate(45deg); }
.ssg-glyph[data-k="no"]::before, .ssg-glyph[data-k="no"]::after { content: ''; position: absolute; inset: 0; margin: auto;
  width: 20px; height: 4px; border-radius: 2px; background: currentColor; }
.ssg-glyph[data-k="no"]::before { transform: rotate(45deg); }
.ssg-glyph[data-k="no"]::after { transform: rotate(-45deg); }
.ssg-glyph[data-k="none"]::before { content: ''; position: absolute; inset: 0; margin: auto; width: 4px; height: 4px;
  border-radius: 50%; background: var(--sim-label-muted); opacity: 0.35; }
.ssg-right[data-green="1"] .ssg-cell { background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface));
  border-color: var(--sim-good); }
.ssg-right[data-green="1"] .ssg-glyph[data-k="yes"]::before { border-color: var(--sim-good); }
.ssg-right[data-green="1"] .ssg-glyph[data-k="no"]::before,
.ssg-right[data-green="1"] .ssg-glyph[data-k="no"]::after { background: var(--sim-good); }
.ssg-markstrip { display: flex; flex-direction: column; gap: var(--sim-space-2); padding: var(--sim-space-2) var(--sim-space-3);
  border: 2px solid var(--sim-stroke); border-radius: var(--sim-radius-md);
  background: color-mix(in oklab, var(--sim-bg-cell) 45%, var(--sim-bg-surface)); }
.ssg-marklabel { font: 700 var(--sim-text-sm)/1.3 var(--sim-font); color: var(--sim-label-muted); }
.ssg-marks { display: flex; flex-wrap: wrap; gap: var(--sim-space-1); }
.ssg-mark { display: inline-flex; align-items: center; min-height: 44px; padding: 7px 13px; border: 2px solid var(--sim-stroke);
  border-radius: var(--sim-radius-pill); background: var(--sim-bg-surface); color: var(--sim-label-muted);
  font: 700 var(--sim-text-sm)/1.2 var(--sim-font); cursor: pointer; }
.ssg-mark::before { content: ''; display: none; width: 8px; height: 14px; margin-right: 7px;
  border-right: 3px solid currentColor; border-bottom: 3px solid currentColor; transform: rotate(45deg); }
.ssg-mark[aria-pressed="true"] { border-color: var(--sim-warning); color: var(--sim-label); font-weight: 800;
  background: color-mix(in oklab, var(--sim-warning) 45%, var(--sim-bg-surface)); }
.ssg-mark[aria-pressed="true"]::before { display: inline-block; }
.ssg-verdicts { display: flex; flex-wrap: wrap; gap: var(--sim-space-2); }
.ssg-verdict { min-height: 44px; padding: 9px 16px; border: 2.5px solid var(--sim-stroke); border-radius: var(--sim-radius-pill);
  background: var(--sim-bg-cell); color: var(--sim-label); font: 800 var(--sim-text-md)/1.2 var(--sim-font); cursor: pointer; }
.ssg-verdict[aria-pressed="true"] { border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 20%, var(--sim-bg-surface)); }
.ssg-verdict[disabled] { opacity: 0.55; cursor: default; }
.ssg-verdict[aria-pressed="true"][disabled] { opacity: 1; }
.ssg-note { margin: 0; }
.ssg-setop { display: inline-block; width: .72em; height: .72em; overflow: visible; }
.ssg-cap { vertical-align: -.06em; }
.ssg-cup { vertical-align: -.16em; }
.sim-dom-root--portrait .ssg-body { grid-template-columns: minmax(0, 1fr); }
.sim-dom-root--portrait .ssg-rowh { width: 34%; }
.sim-dom-root--portrait .ssg-recordrow .sim-record { grid-template-columns: repeat(5, minmax(0, 1fr)); }
`;

const mk = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
};

export class SameSetGameScene extends withChallenge(DomSimulation) {
  static WIDTH = 720;
  static HEIGHT = 580;
  static PORTRAIT_WIDTH = 320;   // mini-game@1 gives a scene 320 px on a phone: scale 1, so a 44 px target is 44 px
  static PORTRAIT_HEIGHT = 1000;
  static FIT = true;
  static ARIA_LABEL =
    'A claim card "left side = right side" beside a case table with four region rows and the two sides as columns; each cell is tapped empty, tick or cross, then a verdict and the rows that disagree are marked.';
  static OBJECTIVE = {
    prompt: {
      en: 'For each of the five claims, fill the case table for both sides, decide whether the two sides always agree, and mark every row where they disagree.',
    },
  };
  static CONTROLS = [];

  async setup() {
    this._round = 0;
    this._cells = { L: [EMPTY, EMPTY, EMPTY, EMPTY], R: [EMPTY, EMPTY, EMPTY, EMPTY] };
    this._verdict = null;
    this._marks = [false, false, false, false];
    this._won = [false, false, false, false, false];
    this._green = false;
    this._msg = '';
    this._els = { cells: { L: [], R: [] }, glyphs: { L: [], R: [] }, marks: [], steps: [] };
    await super.setup();
    this.render({ css: SIM_LOOK_DOM_CSS + CSS });
    this._build();
    this._paint();
  }

  /* ------------------------------------------------------------------ DOM */

  _build() {
    const wrap = mk('div', 'ssg');
    const body = mk('div', 'ssg-body');

    const left = mk('section', 'sim-card ssg-left');
    this._els.left = left;
    const head = mk('div', 'ssg-head');
    this._els.claimTitle = mk('h2', 'sim-title', 'claim 1 of 5');
    this._els.badge = mk('span', 'ssg-badge', 'right');
    this._els.badge.dataset.on = '0';
    head.append(this._els.claimTitle, this._els.badge);
    const claim = mk('div', 'ssg-claim');
    this._els.claimLeft = mk('span', '', '');
    this._els.claimRight = mk('span', '', '');
    claim.append(this._els.claimLeft, mk('span', 'ssg-eq', '='), this._els.claimRight);
    left.append(head, claim);

    const record = mk('div', 'ssg-recordrow');
    record.append(mk('span', 'ssg-stepsof', 'claims:'));
    const strip = mk('div', 'sim-record');
    for (let i = 0; i < CLAIMS.length; i++) {
      const s = mk('span', 'sim-record__step', String(i + 1));
      this._els.steps.push(s);
      strip.append(s);
    }
    record.append(strip);
    left.append(record);

    const actions = mk('div', 'ssg-actions');
    this._els.clearBtn = mk('button', 'ssg-btn', 'Clear');
    this._els.clearBtn.type = 'button';
    this._els.clearBtn.addEventListener('click', () => this._clear());
    this._els.nextBtn = mk('button', 'ssg-btn', 'Next claim');
    this._els.nextBtn.type = 'button';
    this._els.nextBtn.disabled = true;
    this._els.nextBtn.addEventListener('click', () => this._next());
    actions.append(this._els.clearBtn, this._els.nextBtn);
    left.append(actions);
    this._els.msg = mk('p', 'ssg-msg', '');
    left.append(this._els.msg);

    const right = mk('section', 'sim-card ssg-right');
    right.append(mk('h2', 'sim-title', 'the case table'));
    const table = mk('table', 'ssg-table');
    const thead = mk('thead');
    const hr = mk('tr');
    hr.append(mk('th', 'ssg-regionh', 'region'));
    this._els.headL = mk('th', 'ssg-sideh', '');
    this._els.headR = mk('th', 'ssg-sideh', '');
    hr.append(this._els.headL, this._els.headR);
    thead.append(hr);
    table.append(thead);
    const tbody = mk('tbody');
    for (let r = 0; r < ROWS.length; r++) {
      const tr = mk('tr');
      const th = mk('th', 'ssg-rowh');
      th.append(
        mk('span', 'ssg-rowname', ROWS[r].name),
        mk('span', 'ssg-rowsaid', `(${ROWS[r].inA ? 'yes' : 'no'}, ${ROWS[r].inB ? 'yes' : 'no'})`),
      );
      tr.append(th);
      for (const side of ['L', 'R']) {
        const td = mk('td', '');
        const b = mk('button', 'ssg-cell');
        b.type = 'button';
        b.dataset.cell = `${side}${r}`;
        const g = mk('span', 'ssg-glyph');
        g.dataset.k = 'none';
        b.append(g);
        b.setAttribute('aria-label', `${side === 'L' ? 'left' : 'right'} side, row ${r + 1}: not set`);
        b.addEventListener('click', () => this._tapCell(side, r));
        this._els.cells[side].push(b);
        this._els.glyphs[side].push(g);
        td.append(b);
        tr.append(td);
      }
      tbody.append(tr);
    }
    table.append(tbody);
    right.append(table);

    const markStrip = mk('div', 'ssg-markstrip');
    markStrip.append(mk('span', 'ssg-marklabel', 'mark the rows where the two sides differ'));
    const marks = mk('div', 'ssg-marks');
    for (let r = 0; r < ROWS.length; r++) {
      const b = mk('button', 'ssg-mark', ROWS[r].short);
      b.type = 'button';
      b.dataset.mark = String(r);
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => this._tapMark(r));
      this._els.marks.push(b);
      marks.append(b);
    }
    markStrip.append(marks);
    right.append(markStrip);

    const verdicts = mk('div', 'ssg-verdicts');
    this._els.alwaysBtn = mk('button', 'ssg-verdict', 'Always equal');
    this._els.alwaysBtn.type = 'button';
    this._els.alwaysBtn.dataset.verdict = 'always';
    this._els.alwaysBtn.addEventListener('click', () => this._tapVerdict('always'));
    this._els.notBtn = mk('button', 'ssg-verdict', 'Not always');
    this._els.notBtn.type = 'button';
    this._els.notBtn.dataset.verdict = 'not';
    this._els.notBtn.addEventListener('click', () => this._tapVerdict('not'));
    verdicts.append(this._els.alwaysBtn, this._els.notBtn);
    right.append(verdicts);
    this._els.right = right;

    body.append(left, right);

    wrap.append(body);
    this.root.append(wrap);
  }

  /* --------------------------------------------------------------- taps */

  _tapCell(side, r) {
    if (this._green) return;
    const v = this._cells[side][r];
    this._cells[side][r] = v === EMPTY ? YES : v === YES ? NO : EMPTY;
    this._paint();
    this._judge();
  }

  _tapMark(r) {
    if (this._green) return;
    this._marks[r] = !this._marks[r];
    this._paint();
    this._judge();
  }

  _tapVerdict(v) {
    if (this._green) return;
    this._verdict = this._verdict === v ? null : v;
    this._paint();
    this._judge();
  }

  _clear() {
    this._resetClaim();
    this._paint();
  }

  _resetClaim() {
    this._cells = { L: [EMPTY, EMPTY, EMPTY, EMPTY], R: [EMPTY, EMPTY, EMPTY, EMPTY] };
    this._verdict = null;
    this._marks = [false, false, false, false];
    this._green = false;
    this._msg = '';
  }

  _next() {
    if (!this._green || this._round >= CLAIMS.length - 1) return;
    this._round += 1;
    this._resetClaim();
    this._paint();
  }

  /* -------------------------------------------------------------- judge */

  /** Every cell of both columns filled: the claim can be judged. */
  _complete() {
    return this._cells.L.concat(this._cells.R).every((v) => v !== EMPTY);
  }

  _marksPicked() {
    const out = [];
    for (let r = 0; r < this._marks.length; r++) if (this._marks[r]) out.push(r);
    return out;
  }

  /** Called after every tap; a claim turns green only for the whole right answer. */
  _judge() {
    if (this._green || !this._verdict || !this._complete()) return;
    const k = keyOf(this._round);
    const want = (side, r) => (k[side][r] === 'yes' ? YES : NO);
    const cellsOk = ROWS.every((row, r) => this._cells.L[r] === want('L', r) && this._cells.R[r] === want('R', r));
    const verdictOk = this._verdict === k.verdict;
    const picked = this._marksPicked();
    const marksOk = picked.length === k.marks.length && picked.every((v, i) => v === k.marks[i]);
    if (cellsOk && verdictOk && marksOk) {
      this._green = true;
      this._won[this._round] = true;
      this._msg = 'Right: every row checked, and every row that differs is marked.';
      this._paint();
      burst(this._els.right);
      if (this._round === CLAIMS.length - 1) {
        this._msg = 'All five claims checked.';
        this._paint();
        this.requestCheck?.();
      }
      return;
    }
    this._msg = cellsOk ? 'Not yet - check the verdict and the rows you marked.' : 'Not yet - work through the four rows again.';
    this._paint();
  }

  /* -------------------------------------------------------------- paint */

  _paint() {
    const claim = CLAIMS[this._round];
    this._els.claimTitle.textContent = `claim ${this._round + 1} of ${CLAIMS.length}`;
    this._els.badge.dataset.on = this._green ? '1' : '0';
    this._els.claimLeft.innerHTML = labelHtml(SIDES[claim.left].label);
    this._els.claimRight.innerHTML = labelHtml(SIDES[claim.right].label);
    this._els.headL.innerHTML = labelHtml(SIDES[claim.left].label);
    this._els.headR.innerHTML = labelHtml(SIDES[claim.right].label);
    for (let i = 0; i < this._els.steps.length; i++) {
      if (i === this._round) this._els.steps[i].setAttribute('aria-current', 'step');
      else this._els.steps[i].removeAttribute('aria-current');
    }
    for (const side of ['L', 'R']) {
      for (let r = 0; r < ROWS.length; r++) {
        const b = this._els.cells[side][r];
        const v = this._cells[side][r];
        b.dataset.v = v === YES ? 'yes' : v === NO ? 'no' : 'none';
        this._els.glyphs[side][r].dataset.k = b.dataset.v;
        b.setAttribute('aria-label', `${side === 'L' ? 'left' : 'right'} side, row ${r + 1}: ${v === YES ? 'yes' : v === NO ? 'no' : 'not set'}`);
        b.disabled = this._green;
      }
    }
    for (let r = 0; r < this._els.marks.length; r++) {
      this._els.marks[r].setAttribute('aria-pressed', this._marks[r] ? 'true' : 'false');
      this._els.marks[r].disabled = this._green;
    }
    this._els.alwaysBtn.setAttribute('aria-pressed', this._verdict === 'always' ? 'true' : 'false');
    this._els.notBtn.setAttribute('aria-pressed', this._verdict === 'not' ? 'true' : 'false');
    this._els.alwaysBtn.disabled = this._green;
    this._els.notBtn.disabled = this._green;
    this._els.msg.textContent = this._msg;
    this._els.msg.dataset.good = this._green ? '1' : '0';
    if (this._els.right.dataset) this._els.right.dataset.green = this._green ? '1' : '0';
    if (this._els.left.dataset) this._els.left.dataset.green = this._green ? '1' : '0';
    const last = this._round >= CLAIMS.length - 1;
    this._els.nextBtn.disabled = !this._green || last;
    this._els.nextBtn.textContent = last ? 'Last claim' : 'Next claim';
    this._els.clearBtn.disabled = this._green;
    this.refit?.();
  }

  /* ------------------------------------------------------------ scoring */

  /** The tie: five claims, each won only by the whole four-case check. */
  checkObjective() {
    return { value: this._won.filter(Boolean).length, target: CLAIMS.length };
  }

  resetChallenge() {
    super.resetChallenge();
    this._round = 0;
    this._won = [false, false, false, false, false];
    this._resetClaim();
    this._paint();
  }

  testState() {
    const text = this.root?.textContent ?? '';
    const shown = (side) => this._cells[side].map((v) => (v === YES ? 'y' : v === NO ? 'n' : 'e')).join(',');
    return {
      stage: this.stepIndex ?? 0,
      claim: this._round + 1,
      rows: ROWS.map((r) => r.name),
      sides: [SIDES[CLAIMS[this._round].left].label, SIDES[CLAIMS[this._round].right].label],
      left: shown('L'),
      right: shown('R'),
      verdict: this._verdict ?? '',
      marked: this._marksPicked().map((r) => ROWS[r].name).join('+'),
      green: this._green,
      won: this._won.filter(Boolean).length,
      keys: CLAIMS.map((c, i) => (keyOf(i).verdict === 'always' ? 'always equal' : 'not always')),
      marksFor: CLAIMS.map((c, i) => keyOf(i).marks.map((r) => ROWS[r].name).join('+')),
      forbidden: /De Morgan|\blaw\b/.test(text) ? 'found' : '',
    };
  }
}
