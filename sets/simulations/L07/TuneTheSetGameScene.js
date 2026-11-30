/**
 * TuneTheSetGameScene - blk-l07-s06, the "Tune the rule" mini-game (beat-less mount).
 *
 * One set-builder rule on a number line: where the lower bound sits, where the upper bound sits
 * (or that it has no end), and which kind of number the rule picks. Three rounds ask for a rule
 * with exactly 4 members, then a rule with no members at all, then a rule with no end.
 *
 * ---------------------------------------------------------------------------
 * THE WIN IS THE RULE'S OWN VALUE AND NOTHING ELSE
 * ---------------------------------------------------------------------------
 * Round 1 is won by ANY rule whose live member count is 4, round 2 by ANY rule whose live member
 * count is 0, round 3 by the upper bound being open. Nothing is stored per round and no rule is
 * recognised, so naturals 1..4, integers -1..2, multiples of 3 from 3..12 and multiples of 5 from
 * -5..12 all clear round 1, and any empty rule clears round 2. `_judge` reads `roundValue()` and
 * nothing else.
 *
 * ---------------------------------------------------------------------------
 * ROUNDS LIVE IN THE SCENE; THE HOST SEES ONE VERDICT
 * ---------------------------------------------------------------------------
 * withChallenge latches `solved` on the FIRST success, so `checkObjective()` must not report a
 * round's own target. It returns rounds-cleared out of 3 with tolerance 0, so the host pays XP
 * once, when all three are cleared. A round's own advance is immediate and internal (a win loads
 * the next round at once; the last calls `requestCheck?.()`).
 *
 * ---------------------------------------------------------------------------
 * THE UPPER BOUND HAS TWO STATES
 * ---------------------------------------------------------------------------
 * `_hi` is a number -6..12, or `null` for "no end". Dragging the upper handle past the right end of
 * the drawn line latches it open; dragging it back left closes it at the dragged value. A closed
 * line can never show "no end" (it stops at 12), which is what makes round 3 a real change of rule.
 */
import { SvgScene, chip, cardHtml, tone, fill } from 'simulations/base/kit/SimSvg.js';
import { numberLine, numberLineSvg, markerSvg, join, NUMBER_LINE_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { noteLineHtml } from 'simulations/base/kit/SimLookDom.js';
import { withChallenge } from 'simulations/base/ChallengeMode.js';

const MIN = -6;
const MAX = 12;
const ROUND_COUNT = 3;
/** The value each round's target reads: round 0 counts 4 members, round 1 counts 0, round 2 flags the open end. */
const TARGET = [4, 0, 1];
/** Handle pick radius and the travel past the right end that latches "no end", in stage px. */
const GRAB = 26;
const OPEN_PAD = 10;
/**
 * The upper bound pin rides higher than the lower one, so their balls and their number chips never
 * collide when the two bounds sit close together (in portrait one unit is only 16 px apart).
 * 112 px is what the bands need: the lower chip's top sits 96 px above the line, so the raised
 * ball (r 13) has to clear it, and the upper chip then still lands 20 px below the count chip.
 */
const UPPER_LIFT = 112;

const ROUNDS = [
  { goal: 'a set with exactly 4 members', lo: 0, hi: 8, kind: 'natural' },
  { goal: 'a set with no members at all', lo: 0, hi: 8, kind: 'natural' },
  { goal: 'a set with no end at all', lo: 0, hi: 8, kind: 'natural' },
];

const KINDS = [
  { value: 'natural', label: 'natural' },
  { value: 'integer', label: 'integer' },
  { value: 'mult3', label: 'multiple of 3' },
  { value: 'mult5', label: 'multiple of 5' },
];
const KIND_LABEL = Object.fromEntries(KINDS.map((k) => [k.value, k.label]));

/** The rule's own membership test, before the bounds are applied. Naturals start at 1. */
const isMember = (kind, n) => (kind === 'natural' ? n >= 1
  : kind === 'integer' ? true
    : kind === 'mult3' ? n % 3 === 0 : n % 5 === 0);

export class TuneTheSetGameScene extends withChallenge(SvgScene) {
  static WIDTH = 680;
  static HEIGHT = 580;
  static PORTRAIT_WIDTH = 320;   // mini-game@1 gives a scene 320 px on a phone: scale 1
  static PORTRAIT_HEIGHT = 700;
  static ARIA_LABEL =
    'A number line from -6 to 12 with a tick at every whole number. A lower bound handle and an '
    + 'upper bound handle sit on the line and can be dragged; the upper handle latches open past the '
    + 'right end so the rule has no end. The span between the handles is shaded and every member the '
    + 'rule picks out is marked with a dot. Under the line sits a rule card with the three parts of '
    + 'the rule, and at the top right a chip counts the members picked out. Four chips choose the '
    + 'kind of number: natural, integer, multiple of 3 or multiple of 5. Three rounds ask for a rule '
    + 'with exactly 4 members, then no members at all, then no end at all.';
  static OBJECTIVE = {
    prompt: {
      en: 'Tune one rule so it picks out exactly 4 members, then no members at all, then a rule with '
        + 'no end at all.',
    },
  };
  // Rounds cleared out of 3, judged with tolerance 0, so the host's XP pays only when all three
  // are done. The per-round win is the scene's own and never reaches the host.
  static SCORING = { mode: 'accuracy', tolerance: 0, maxAttempts: Infinity };
  static CONTROLS = [];

  css() {
    // The rule card is wide (it must hold "kind of number" beside its value), so its rows read
    // label-then-value from the left instead of pushing the short values to the far edge.
    // The row wraps and neither part breaks: the longest value ("multiple of 5", 140 px) does not
    // fit beside "kind of number" (132 px) in the card's 232 px of inner width, and without this
    // the value broke mid-phrase ("multiple" / "of 5"). With it, the value drops to its own line
    // whole, and the card grows 12 px - still 20 px inside the stage in both orientations.
    return `${NUMBER_LINE_CSS}
.tt-row { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--sim-space-1); width: 100%; }
.tt-btn { appearance: none; min-height: 44px; padding: 4px 12px; cursor: pointer; border-radius: var(--look-pill); background: var(--sim-bg-surface); color: var(--sim-label);
  border: calc(2.5px * var(--look-rim)) solid var(--sim-stroke); box-shadow: 0 calc(3px * var(--look-lip)) 0 var(--sim-stroke); font: 700 var(--sim-text-md)/1.1 var(--sim-font-display, var(--sim-font)); }
.tt-btn[aria-pressed="true"] { background: color-mix(in oklab, var(--sim-series-1) 26%, var(--sim-bg-surface)); border-color: var(--sim-series-1); }
.tt-btn:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.sv-card__row { justify-content: flex-start; gap: 14px; flex-wrap: wrap; }
.sv-card__row > span { white-space: nowrap; }
.sv-card__row > b { white-space: nowrap; }
`;
  }

  constructor(container, config) {
    super(container, config);
    this._round = 0;
    this._won = new Array(ROUND_COUNT).fill(false);
    this._lo = 0;
    this._hi = 8;
    this._kind = 'natural';
    this._touched = false;
    this._grab = null;
    this._resetRound();
  }

  async setup() {
    await super.setup();
    this._ttClick = (e) => this.tapControl(e);
    this.root.addEventListener('click', this._ttClick);
    this.root.insertAdjacentHTML('beforeend', noteLineHtml([
      { text: 'Natural numbers start at 1. Drag the upper handle past the right end to give the rule no end.' },
    ]));
  }

  // ---- rounds ------------------------------------------------------------

  /** A beat-less mount: `enter` opens the current round at its own start values. */
  enter() { this._resetRound(); }

  /** Put the current round's own starting rule back; `_round` and `_won` are progress, not state. */
  _resetRound() {
    const r = ROUNDS[this._round];
    this._lo = r.lo;
    this._hi = r.hi;
    this._kind = r.kind;
    this._touched = false;
    this._grab = null;
  }


  /** The kind chips and Reset sit in the scene, next to the line they change. */
  controlsHtml() {
    const kinds = KINDS.map((k) => `<button type="button" class="tt-btn" data-kind="${k.value}" aria-pressed="${k.value === this._kind}">${k.label}</button>`).join('');
    return `<div class="tt-row" role="group" aria-label="Kind of number">${kinds}<button type="button" class="tt-btn tt-btn--reset" data-reset>Reset round</button></div>`;
  }

  tapControl(e) {
    const k = e.target?.closest?.('[data-kind]');
    if (k) { this._kind = k.getAttribute('data-kind'); this._touched = true; this._judge(); this.repaint(); return; }
    if (e.target?.closest?.('[data-reset]')) { this._resetRound(); this.repaint(); this.requestUiUpdate?.(); }
  }

  // ---- the model, live ---------------------------------------------------

  /** The rule's bounds; the upper is the line's end when the rule has no end. */
  bounds() { return { lo: this._lo, hi: this._hi === null ? MAX : this._hi }; }

  /** The members the current rule picks out, counted once each (wrong dots are impossible). */
  members() {
    const { lo, hi } = this.bounds();
    const out = [];
    for (let n = MIN; n <= MAX; n++) if (n >= lo && n <= hi && isMember(this._kind, n)) out.push(n);
    return out;
  }

  /** The value this round is judged on: the count, or 1/0 for the open end, or Infinity past the end. */
  roundValue() {
    if (this._round === 2) return this._hi === null ? 1 : 0;
    if (this._hi === null) return Infinity;
    return this.members().length;
  }

  /**
   * The scene's own per-round judge: latch the round when the live value meets the round's target,
   * celebrate, load the next round at once (the last round asks the host for the one verdict).
   * Nothing is judged before the learner has touched the rule, so no round opens already won.
   */
  _judge() {
    if (!this._touched || this._won[this._round] || this.roundValue() !== TARGET[this._round]) {
      this.repaint();
      return;
    }
    this._won[this._round] = true;
    this.celebrate();
    if (this._round < ROUND_COUNT - 1) {
      this._round += 1;
      this._resetRound();
    } else {
      this.requestCheck?.();
    }
    this.repaint();
    this.requestUiUpdate?.();
  }

  // ---- input -------------------------------------------------------------

  pointerDown(p) {
    const nl = this.spec(this.sv);
    // The band reaches high enough for the raised upper pin and its chip, and stops short of the
    // rule card under the line, so a tap on the card never grabs a handle.
    if (p.y < nl.y - 150 || p.y > nl.y + 40) return false;
    const loX = nl.x(this._lo);
    const hiX = this._hi === null ? nl.x1 + 12 : nl.x(this._hi);
    const dLo = Math.abs(p.x - loX);
    const dHi = Math.abs(p.x - hiX);
    if (dHi <= GRAB && dHi <= dLo + 8) { this._grab = 'hi'; return true; }
    if (dLo <= GRAB) { this._grab = 'lo'; return true; }
    return false;
  }

  pointerMove(p) {
    if (!this._grab) return false;
    const nl = this.spec(this.sv);
    if (this._grab === 'hi') {
      if (p.x >= nl.x1 + OPEN_PAD) {
        if (this._hi !== null) { this._hi = null; this._touched = true; return true; }
        return false;
      }
      const v = Math.round(nl.snap(p.x));
      if (v === this._hi) return false;
      this._hi = v;
      this._touched = true;
      return true;
    }
    const v = Math.round(nl.snap(p.x));
    if (v === this._lo) return false;
    this._lo = v;
    this._touched = true;
    return true;
  }

  pointerUp() {
    if (!this._grab) return;
    this._grab = null;
    this._judge();
  }

  /**
   * Test seam: drive the real pointer handlers with stage points (the browser path enters through
   * `sv.point`). `value` past 12 on the upper handle opens the rule ("no end"). The tests file uses
   * this because a drag has no drive step and a raw pointer-event probe exceeds the probe limit.
   */
  dragTo(which, value) {
    const nl = this.spec(this.sv);
    const from = which === 'hi'
      ? (this._hi === null ? nl.x1 + 12 : nl.x(this._hi))
      : nl.x(this._lo);
    const to = which === 'hi' && value > MAX ? nl.x1 + OPEN_PAD + 4 : nl.x(value);
    this.pointerDown({ x: from, y: nl.y });
    this.pointerMove({ x: to, y: nl.y });
    this.pointerUp({ x: to, y: nl.y });
    return this.testState();
  }

  // ---- layout and paint --------------------------------------------------

  stageHeight(st) { return st.portrait ? 430 : 420; }

  /** The line fills the stage width; portrait gets the same model at a narrower pad. */
  spec(st) {
    return numberLine({
      rect: { x: 0, y: 0, w: st.W, h: st.H },
      min: MIN, max: MAX, step: 1, pad: 48, at: st.portrait ? 0.56 : 0.545,
    });
  }

  shadeBand(nl) {
    const { lo, hi } = this.bounds();
    if (lo > hi) return '';
    const xa = nl.x(lo);
    const xb = this._hi === null ? nl.x1 + 26 : nl.x(hi);
    return `<rect x="${xa}" y="${nl.y - 9}" width="${Math.max(0, xb - xa)}" height="18" rx="9" ${fill(tone(3), 'opacity:0.42')}/>`;
  }

  /**
   * The open end takes the line's own right arrowhead over, in the open tone: the kit's grey
   * arrowhead is drawn again, exactly, in amber, so the end of the line reads as one open arrow
   * instead of two arrowheads fighting at the right edge.
   */
  openArrow(nl) {
    const ax = nl.x1 + 26;
    return `<path d="M${ax + 16} ${nl.y}L${ax - 2} ${nl.y - 13}Q${ax - 6} ${nl.y} ${ax - 2} ${nl.y + 13}Z" ${fill(tone(2))}/>`;
  }

  /**
   * The member dots. They are drawn LAST, over the two bound pins: the kit's pin foot is a circle
   * of about r 8.5 on the line, and a member dot under it would be invisible - the count chip would
   * say "3 members" with one dot on the screen.
   */
  dots(nl) {
    return this.members()
      .map((n) => `<circle cx="${nl.x(n)}" cy="${nl.y}" r="7.5" ${fill(tone(1), 'stroke:var(--sim-bg-deep);stroke-width:2.5')}/>`)
      .join('');
  }

  countChip(st) {
    const open = this._hi === null;
    const n = this.members().length;
    // Right-aligned: the chip is centred on its x by default, so a long reading ("still counting")
    // would run off the right edge of the stage. It sits in the top band, where only the pins are,
    // so it is clear of the rule card under the line in both orientations.
    return chip(open ? 'still counting' : `${n} member${n === 1 ? '' : 's'}`, st.W - 10, 34, {
      tone: open ? 2 : 3,
      size: st.portrait ? 'sm' : 'big',
      align: 'right',
    });
  }

  ruleCard(st) {
    // The card sits UNDER the line in both orientations. The band above the line belongs to the
    // pins: the raised upper pin's chip rides 112 px up and the count chip owns the top right, so a
    // card up there had the upper bound's chip land on its rows as soon as the bound sat to the
    // left (the round-2 win, "naturals from -6 to -1"). Under the line the card is clear of every
    // handle, and it is wide enough for "kind of number" to sit on one line beside its value.
    const nl = this.spec(st);
    return cardHtml(10, nl.y + 48, 260, '', [
      { label: 'lower bound', value: String(this._lo) },
      { label: 'upper bound', value: this._hi === null ? 'no end' : String(this._hi) },
      { label: 'kind of number', value: KIND_LABEL[this._kind] },
    ]);
  }

  headHtml() {
    const r = ROUNDS[this._round];
    return chip(`round ${this._round + 1} of ${ROUND_COUNT}`, 0, 0, { static: true, size: 'sm', tone: 'plain' })
      + chip(r.goal, 0, 0, { static: true, size: 'sm', tone: 3 })
      + chip(`cleared ${this._won.filter(Boolean).length} of ${ROUND_COUNT}`, 0, 0, { static: true, size: 'sm', tone: 1 });
  }

  paint(st) {
    const nl = this.spec(st);
    // The shaded span sits on the line, then the two bound pins, and the member dots LAST so a
    // member that lands on a bound still shows its dot over the pin's foot.
    const parts = [numberLineSvg(nl), { svg: this.shadeBand(nl) }];
    parts.push(markerSvg(nl, this._lo, { tone: 4, text: String(this._lo) }));
    parts.push(this._hi === null
      ? markerSvg(nl, MAX, { tone: 2, text: 'no end', lift: UPPER_LIFT })
      : markerSvg(nl, this._hi, { tone: 2, text: String(this._hi), lift: UPPER_LIFT }));
    parts.push({ svg: this.dots(nl) });
    const out = join(...parts);
    if (this._hi === null) out.svg += this.openArrow(nl);
    out.over += this.ruleCard(st) + this.countChip(st);
    return { ...out, head: this.headHtml() + this.controlsHtml() };
  }

  // ---- challenge plumbing ------------------------------------------------

  checkObjective() {
    return {
      value: this._won.filter(Boolean).length,
      target: ROUND_COUNT,
      hint: 'tune the two bounds and the kind of number until the count this round asks for is exact',
    };
  }

  resetChallenge() {
    super.resetChallenge();
    this._round = 0;
    this._won = new Array(ROUND_COUNT).fill(false);
    this._resetRound();
    this.repaint();
  }

  /** The values the tests read; nothing here is a pixel or a DOM node. */
  testState() {
    return {
      round: this._round,
      cleared: this._won.filter(Boolean).length,
      won: this._won.slice(),
      lo: this._lo,
      hi: this._hi,
      open: this._hi === null,
      kind: this._kind,
      count: this.members().length,
      value: this.roundValue(),
      goal: ROUNDS[this._round].goal,
    };
  }
}
