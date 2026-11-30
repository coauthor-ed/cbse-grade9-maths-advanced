/**
 * RuleDetectiveGameScene - the L06 mini-game (blk-l06-s07, mini-game@1).
 *
 * Four rounds on one field of the numbers 1 to 30. Round 0 lights {3,6,9,12,15}, round 1
 * {1,4,9,16,25}, round 2 {2,3,5,7,11,13}, round 3 {1,2,3,6} - the target set in the round's own
 * tone. The learner builds a set-builder rule out of seven chips on the rule line: three take a
 * number from the dial ("multiple of _", "factor of _", "less than _") and four do not ("square",
 * "prime", "odd", "even"). A rule chip sits on the line only when every chip on it agrees, so the
 * rule's set is an AND of the chips; the field re-lights live from the whole rule. A round is won
 * only when the rule's set and the target set are EQUAL, so a rule that lights the target plus one
 * more member loses like any other mismatch, and a wrong set says only how many members are extra
 * and how many are missing - never which. Rounds 1 and 3 need a second chip with a bound; rounds 2
 * and 4 need one chip each. Rounds advance on "Next round", revealed only once the round is won;
 * nothing is dealt on a timer. No penalty, unlimited retries.
 *
 * The board is a withChallenge(SvgScene): the field of 30 numbered chips is one SVG figure laid out
 * for the stage width, and the challenge wrapper supplies the objective, the verdict and the XP.
 * The scene owns the four rounds; checkObjective() returns null until all four are won.
 *
 * Tie level L2: the win condition IS the concept's rule (equality of two sets), so the learner can
 * never win by lighting the target by hand or by lighting a superset of it.
 */
import { SvgScene, chip, tone } from 'simulations/base/kit/SimSvg.js';
import { noteLineHtml } from 'simulations/base/kit/SimLookDom.js';
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { esc } from 'simulations/base/SimUi.js';

const FIELD_MAX = 30;

/** The four rounds: the set a rule must pick out exactly [stub]. */
const TARGETS = [
  [3, 6, 9, 12, 15],
  [1, 4, 9, 16, 25],
  [2, 3, 5, 7, 11, 13],
  [1, 2, 3, 6],
];

const isPrime = (x) => {
  if (x < 2) return false;
  for (let d = 2; d * d <= x; d += 1) if (x % d === 0) return false;
  return true;
};

/** Seven rule chips; the three with a blank take the dial's number [stub]. */
const RULES = [
  { id: 'multiple', label: 'multiple of', blank: true, pass: (x, n) => x % n === 0 },
  { id: 'factor', label: 'factor of', blank: true, pass: (x, n) => n % x === 0 },
  { id: 'less', label: 'less than', blank: true, pass: (x, n) => x < n },
  { id: 'square', label: 'square', pass: (x) => Number.isInteger(Math.sqrt(x)) },
  { id: 'prime', label: 'prime', pass: (x) => isPrime(x) },
  { id: 'odd', label: 'odd', pass: (x) => x % 2 === 1 },
  { id: 'even', label: 'even', pass: (x) => x % 2 === 0 },
];

const RULE_OF = new Map(RULES.map((r) => [r.id, r]));

/**
 * The rule line holds at most three chips. The bands are sized for three (one row of chips in
 * landscape, two in portrait), and a fourth wide chip would wrap the line out of its dashed band
 * and into the tray. No round needs more than two chips, so the tray says so instead of spilling.
 */
const MAX_LINE = 3;

const NOTE = 'Target lit behind the rule; rule picks outlined; counts only, never which.';

const CSS = `
/* The overlay (.sv-over) is pointer-events:none, so both bands opt back in. */
.rd-line { position: absolute; box-sizing: border-box; display: flex; flex-wrap: wrap; gap: 8px;
  align-items: center; align-content: center; justify-content: center; padding: 8px;
  border-radius: var(--sim-radius-lg); border: 2px dashed var(--sim-track);
  background: color-mix(in oklab, var(--sim-stroke) 18%, var(--sim-bg-surface)); pointer-events: auto; }
.rd-tray { position: absolute; box-sizing: border-box; display: flex; flex-wrap: wrap; gap: 8px;
  align-items: center; align-content: center; justify-content: center; padding: 8px;
  border-radius: var(--sim-radius-lg); border: 2px dashed var(--sim-track);
  background: color-mix(in oklab, var(--sim-stroke) 30%, var(--sim-bg-surface)); pointer-events: auto; }
.rd-empty { font: 700 var(--sim-text-sm)/1 var(--sim-font); color: var(--sim-label-muted); }
.rd-chip { font: 800 var(--sim-text-sm)/1 var(--sim-font); color: var(--sim-label);
  background: var(--sim-bg-cell); border: 2px solid var(--sim-stroke);
  border-radius: var(--sim-radius-pill); padding: 7px 13px; min-height: 44px; cursor: pointer;
  box-shadow: 0 3px 0 var(--sim-stroke); }
.rd-ctl { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: var(--sim-space-2); margin-top: var(--sim-space-2); }
.rd-ctl .rd-chip { min-width: 44px; }
.rd-ctl .rd-chip:disabled { opacity: 0.45; cursor: default; }
.rd-n { min-width: 2em; text-align: center; font-family: var(--sim-font-display, var(--sim-font)); font-size: var(--sim-text-xl); color: var(--sim-label); }
.rd-chip:hover { border-color: var(--sim-accent); }
.rd-chip:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.rd-chip--line { background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
  border-color: var(--sim-accent); }
.rd-chip--active { box-shadow: 0 0 0 3px color-mix(in oklab, var(--sim-accent) 40%, transparent); }
`;

export class RuleDetectiveGameScene extends withChallenge(SvgScene) {
  static WIDTH = 680;
  static HEIGHT = 470;
  static PORTRAIT_WIDTH = 320;
  static PORTRAIT_HEIGHT = 780;
  static ARIA_LABEL =
    'A rule-detective game. A field of the numbers 1 to 30 lights a target set in this round\u2019s ' +
    'colour. Build a rule from seven chips on the rule line - multiple of, factor of, less than, ' +
    'square, prime, odd, even - and the field re-lights from the whole rule. A round is won only ' +
    'when the rule picks out exactly the target, with no member extra and none missing. Four rounds.';
  static CONTROLS = [];
  static OBJECTIVE = {
    prompt: { en: 'In each round, build a rule whose set is exactly the lit target - no extra member and none missing.' },
  };
  static SCORING = {};

  constructor(container, config) {
    super(container, config);
    this._round = 0;
    this._won = TARGETS.map(() => false);
    this._line = [];
    this._n = 2;
    this._msg = '';
    this._dealt = false;
    this._onClick = null;
  }

  css() { return CSS; }

  enter() {
    if (this._dealt) return;
    this._dealt = true;
    this._deal();
  }

  async setup() {
    await super.setup();
    this._row = document.createElement('div');
    this._row.className = 'rd-ctl';
    this._row.innerHTML = '<button type="button" class="rd-chip" data-k="minus" aria-label="number less">\u2212</button><b class="rd-n" aria-live="polite"></b>'
      + '<button type="button" class="rd-chip" data-k="plus" aria-label="number more">+</button><button type="button" class="rd-chip" data-k="clear">Clear</button><button type="button" class="rd-chip" data-k="next">Next round</button>';
    this._row.addEventListener('click', (e) => {
      const k = e.target.closest?.('[data-k]')?.dataset.k;
      if (k === 'minus') this.onControlChange('n', this._n - 1);
      else if (k === 'plus') this.onControlChange('n', this._n + 1);
      else if (k) this.onControlChange(k, true);
      e.stopPropagation();
    });
    this.root.appendChild(this._row);
    this._syncRow();
    this._onClick = (e) => this._clicked(e);
    this.root.addEventListener('click', this._onClick);
  }

  destroy() {
    if (this._onClick) this.root?.removeEventListener('click', this._onClick);
    this._onClick = null;
    super.destroy();
  }

  resetChallenge() {
    super.resetChallenge();
    this._round = 0;
    this._won = TARGETS.map(() => false);
    this._deal();
    this.repaint();
  }

  /* ---- the deal (the scene owns the rounds; withChallenge has none) ---- */

  _deal() {
    this._line = [];
    this._n = 2;
    this._msg = '';
  }

  /* ---- the rule ---- */

  /** The last blank chip on the line: the one the single dial edits (and rings). */
  _activeBlank() {
    for (let i = this._line.length - 1; i >= 0; i -= 1) if (this._line[i].blank) return this._line[i];
    return null;
  }

  /** An empty rule line picks nothing; otherwise a number is picked when every lined chip passes. */
  _picks() {
    if (!this._line.length) return [];
    const out = [];
    for (let x = 1; x <= FIELD_MAX; x += 1) {
      let ok = true;
      for (const c of this._line) { if (!RULE_OF.get(c.id).pass(x, c.n)) { ok = false; break; } }
      if (ok) out.push(x);
    }
    return out;
  }

  _counts() {
    const picks = this._picks();
    const t = TARGETS[this._round];
    return {
      picks,
      extra: picks.filter((x) => t.indexOf(x) < 0).length,
      missing: t.filter((x) => picks.indexOf(x) < 0).length,
    };
  }

  /** Redo the verdict; a win is exact set equality and locks the round (the line stays readable). */
  _apply() {
    if (this._won[this._round]) return;
    const { extra, missing } = this._counts();
    if (extra || missing) { this._msg = ''; return; }
    this._won[this._round] = true;
    this._msg = this._won.every(Boolean)
      ? 'all four rounds solved'
      : `round ${this._round + 1} solved - press Next round`;
    this.celebrate();
    if (this._won.every(Boolean)) this.requestCheck?.();
  }

  /* ---- input ---- */

  _clicked(e) {
    const el = e.target?.closest?.('[data-rule]');
    if (!el || this._won[this._round]) return;
    const id = el.dataset.rule;
    if (el.dataset.line) this._line = this._line.filter((c) => c.id !== id);
    else {
      const def = RULE_OF.get(id);
      if (!def || this._line.some((c) => c.id === id)) return;
      if (this._line.length >= MAX_LINE) return;
      this._line = [...this._line, { id: def.id, label: def.label, blank: !!def.blank, n: def.blank ? this._n : null }];
    }
    this._apply();
    this.repaint();
    this.requestUiUpdate?.();
  }

  repaint() { super.repaint(); this._syncRow?.(); }

  _syncRow() {
    const r = this._row;
    if (!r) return;
    const n = r.querySelector('.rd-n');
    if (!n) return;
    n.textContent = String(this._n);
    for (const k of ['minus', 'plus']) r.querySelector(`[data-k="${k}"]`).disabled = this.isControlDisabled('n');
    r.querySelector('[data-k="clear"]').disabled = this.isControlDisabled('clear');
    r.querySelector('[data-k="next"]').hidden = this.isControlHidden('next');
  }

  isControlHidden(id) {
    return id === 'next' && (!this._won[this._round] || this._round >= TARGETS.length - 1);
  }

  isControlDisabled(id) {
    if (id === 'n') return this._won[this._round] || !this._activeBlank();
    if (id === 'clear') return this._won[this._round] || this._line.length === 0;
    return false;
  }

  getControlValue(id) { return id === 'n' ? String(this._n) : super.getControlValue(id); }

  onControlChange(id, value) {
    if (id === 'n') {
      if (this._won[this._round]) return;
      const v = Math.max(2, Math.min(FIELD_MAX, Math.round(Number(value) || 2)));
      this._n = v;
      const c = this._activeBlank();
      if (c) c.n = v;
      this._apply();
      this.repaint();
      this.requestUiUpdate?.();
      return;
    }
    if (id === 'clear') {
      if (this._won[this._round]) return;
      this._deal();
      this.repaint();
      this.requestUiUpdate?.();
      return;
    }
    if (id === 'next') {
      if (!this._won[this._round] || this._round >= TARGETS.length - 1) return;
      this._round += 1;
      this._deal();
      this.repaint();
      this.requestUiUpdate?.();
    }
  }

  /* ---- layout (all of it from st.W; no pixel x/y here) ---- */

  fieldRect(st) {
    const cols = st.portrait ? 5 : 10, size = 46, gap = 8;
    const w = cols * size + (cols - 1) * gap;
    const rows = Math.ceil(FIELD_MAX / cols);
    const h = rows * size + (rows - 1) * gap;
    return { cols, size, gap, w, h, rows, x: Math.round((st.W - w) / 2), y: 12 };
  }

  lineRect(st, F) {
    const x = st.portrait ? 12 : 20;
    return { x, y: F.y + F.h + 22, w: st.W - 2 * x, h: st.portrait ? 96 : 74 };
  }

  trayRect(st, L) {
    return { x: L.x, y: L.y + L.h + 14, w: L.w, h: st.portrait ? 128 : 90 };
  }

  stageHeight(st) {
    const F = this.fieldRect(st), L = this.lineRect(st, F), T = this.trayRect(st, L);
    return Math.round(T.y + T.h + 8);
  }

  /* ---- paint ---- */

  _lineChip(c) {
    const active = c.blank && this._activeBlank() === c;
    const text = c.blank ? `${c.label} ${c.n}` : c.label;
    return `<button type="button" class="rd-chip rd-chip--line${active ? ' rd-chip--active' : ''}" `
      + `data-rule="${esc(c.id)}" data-line="1" aria-pressed="true" aria-label="${esc(text)} on the rule line">${esc(text)}</button>`;
  }

  _trayChip(r) {
    const text = r.blank ? `${r.label} ?` : r.label;
    return `<button type="button" class="rd-chip" data-rule="${esc(r.id)}" aria-pressed="false" `
      + `aria-label="${esc(text)}">${esc(text)}</button>`;
  }

  /**
   * The round's own series tone. It starts at series 2: series 1 is the accent's blue, and a
   * target lit in the accent's own hue would read as one of the rule's picks, so the two sets
   * the learner compares on one field must never share a hue.
   */
  roundTone() { return (this._round % 4) + 2; }

  headHtml(extra, missing, picks) {
    const t = TARGETS[this._round];
    const done = extra === 0 && missing === 0 && this._line.length > 0;
    let h = chip(`Round ${this._round + 1} of ${TARGETS.length}`, 0, 0, { static: true });
    h += chip(`target ${t.join(', ')}`, 0, 0, { static: true, size: 'sm', tone: this.roundTone() });
    h += chip(`picks ${picks.length}`, 0, 0, { static: true, size: 'sm', tone: done ? 'good' : 'plain' });
    h += chip(`${extra} extra, ${missing} missing`, 0, 0, { static: true, size: 'sm', tone: done ? 'good' : 'plain' });
    if (this._msg) h += chip(this._msg, 0, 0, { static: true, size: 'sm', tone: 'good' });
    h += noteLineHtml([{ text: NOTE }]);
    return h;
  }

  paint(st) {
    const F = this.fieldRect(st);
    const L = this.lineRect(st, F);
    const T = this.trayRect(st, L);
    const { picks, extra, missing } = this._counts();
    const pickSet = new Set(picks);
    const targetSet = new Set(TARGETS[this._round]);
    const tint = `color-mix(in oklab, ${tone(this.roundTone())} 42%, var(--sim-bg-surface))`;

    let svg = '';
    for (let i = 0; i < FIELD_MAX; i += 1) {
      const n = i + 1;
      const x = F.x + (i % F.cols) * (F.size + F.gap);
      const y = F.y + Math.floor(i / F.cols) * (F.size + F.gap);
      const fill = targetSet.has(n) ? tint : 'var(--sim-bg-cell)';
      const edge = pickSet.has(n) ? 'var(--sim-accent)' : 'var(--sim-stroke)';
      const w = pickSet.has(n) ? 3.5 : 2;
      svg += `<rect x="${x}" y="${y}" width="${F.size}" height="${F.size}" rx="10" style="fill:${fill};stroke:${edge};stroke-width:${w}"/>`
        + `<text x="${x + F.size / 2}" y="${y + F.size / 2 + 6}" text-anchor="middle" style="fill:var(--sim-label);font-size:18px">${n}</text>`;
    }

    let over = `<div class="rd-line" style="left:${L.x}px;top:${L.y}px;width:${L.w}px;height:${L.h}px" aria-label="Rule line">`
      + (this._line.length ? this._line.map((c) => this._lineChip(c)).join('') : '<span class="rd-empty">tap a chip below to build the rule</span>')
      + '</div>';
    const onLine = new Set(this._line.map((c) => c.id));
    const full = this._line.length >= MAX_LINE;
    over += `<div class="rd-tray" style="left:${T.x}px;top:${T.y}px;width:${T.w}px;height:${T.h}px" aria-label="Rule chips">`
      + (full
        ? '<span class="rd-empty">the rule line holds three chips - take one off to swap</span>'
        : RULES.filter((r) => !onLine.has(r.id)).map((r) => this._trayChip(r)).join(''))
      + '</div>';

    return { svg, over, head: this.headHtml(extra, missing, picks), floor: st.H - 6 };
  }

  /* ---- the hand-over state the Tests rows read ---- */

  testState() {
    const { picks, extra, missing } = this._counts();
    const t = TARGETS[this._round];
    return {
      stage: this.stepIndex,
      round: this._round,
      won: [...this._won],
      solved: this.checkObjective()?.ok === true,
      ids: this._line.map((c) => c.id).join(','),
      nums: this._line.filter((c) => c.blank).map((c) => c.n).join(','),
      rule: this._line.map((c) => (c.blank ? `${c.label} ${c.n}` : c.label)).join(' + '),
      target: t.join(','),
      count: picks.length,
      extra,
      missing,
      cmp: `${extra} extra, ${missing} missing`,
      cells: FIELD_MAX,
      msg: this._msg,
      dial: this._n,
      dialLive: !this.isControlDisabled('n'),
    };
  }

  checkObjective() {
    if (!this._won.every(Boolean)) return null;
    return { ok: true };
  }
}
