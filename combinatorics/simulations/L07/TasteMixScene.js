/**
 * TasteMixScene - the L07 board about six unnamed tastes and the mixtures they
 * make. Six round chips (A to F) are the tastes: tapping a chip adds it to the
 * mixture or takes it out, and the counter card reads the size of the mixture
 * and how many mixtures of that size there are. Two route cards count the same
 * 63 mixtures two ways: add the six size counts, or take the empty subset off
 * the 2 to the 6. The chips stay letters and colours - the source names no
 * taste - and the scene never says which route is better.
 *
 * Base: withBeats (three beats, one route lit each) over withClock (the frame
 * clock that drives the route sums).
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats as kitBeats } from 'simulations/base/DomBeats.js';
import { withClock } from 'simulations/base/kit/SimClock.js';
import { countUp } from 'simulations/base/kit/SimMorphSpec.js';
import { fmtNum, supHtml } from 'simulations/base/kit/SimText.js';
import { burst, SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';

const W = 720;
const H = 390;

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],   // the chips and the counter
  [{ idx: 1, dwellMs: null }],   // route 1: add the sizes
  [{ idx: 2, dwellMs: null }],   // route 2: subsets minus one
];

const NOTES = [
  'The chips are letters and colours only - the source names no taste, and the counter is not an answer key.',
  'Route 1 adds the six size counts; the cases cannot overlap, so the sum is the total.',
  'Route 2 counts every subset and takes the empty one off. Both routes land on 63, and the scene does not rank them.',
];

const CHIPS = ['A', 'B', 'C', 'D', 'E', 'F'];
const CLAIM = '63 mixtures';

// How many mixtures there are of each size, 1 to 6: 6, 15, 20, 15, 6, 1. Size 0
// is the empty mixture, which the source does not count as a mixture at all.
const MIXTURES = [0, 6, 15, 20, 15, 6, 1];

// Route 1 adds the six size counts one at a time.
const TERMS = [6, 15, 20, 15, 6, 1];
const SUMS = TERMS.reduce((acc, t) => acc.concat([(acc[acc.length - 1] || 0) + t]), []);

const ROUTES = [
  { id: 'sizes', title: 'add the sizes', beat: 1 },
  { id: 'subsets', title: 'subsets minus one', beat: 2 },
];

// The subsets route writes 2 to the 6 as a superscript, the way the slide does.
// Both working lines are kept short enough to sit on one line inside the card:
// the card's own title says "subsets", and the count tag carries the number.
const SUBSET_WORK = 'each taste in or out: ' + supHtml('2', '6') + ' = 64';
const SUBSET_END = supHtml('2', '6') + ' = 64 subsets - 1 empty = 63';

// The masked working line of a route card that has not rolled yet: a quiet
// ellipsis, so the card reads as waiting rather than as a broken box.
const MASKED_WORK = '…';

const ROLL = 1.6;          // route 1: the sum rolls to 63
const SUBSET_HOLD = 1.0;   // route 2: the count reaches 64 after this
const SUBSET_DROP = 1.4;   // route 2: and settles at 63 after this
const SUBSET_LEN = 1.7;

// The kit's look CSS comes first: it carries the backdrop texture and the
// confetti burst, and this scene uses both.
const CSS = SIM_LOOK_DOM_CSS + `
.tm-root { display: flex; flex-direction: column; gap: var(--sim-space-3); }
/* The backdrop: the kit's dotted texture, so the board is never a bare void.
   The two-class selector beats the base .sim-ui background shorthand, which
   would otherwise reset the dots. */
.sim-ui.sl-backdrop { background-color: var(--sim-bg-deep);
  background-image: radial-gradient(color-mix(in oklab, var(--sim-series-2) 14%, transparent) 2px, transparent 2.6px);
  background-size: 34px 34px; }
.tm-counter { gap: var(--sim-space-2); }
.tm-read { font-size: var(--sim-text-lg); font-weight: 800; line-height: 1.25; max-width: 100%;
  font-family: var(--sim-font-display, var(--sim-font)); }
/* The reading is set in three pieces: the size and the dash, the space, and the
   count phrase. The two word groups never break inside, so a narrow column
   wraps between them instead of leaving one word alone on a second line. */
.tm-read-head, .tm-read-tail { white-space: nowrap; }
.tm-readings { display: flex; align-items: center; justify-content: space-between; gap: var(--sim-space-2); flex-wrap: wrap; }
/* The counter card's title is a quiet caption, so the live reading is the
   biggest thing in the card. */
.tm-counter .sim-title { font-size: var(--sim-text-md); color: var(--sim-label-muted); }
/* The claim is a chip, like every other label in the scene. Its text keeps the
   full label colour, because the muted grey on a pale cell is near the
   contrast floor in the light theme. */
.tm-claim { font-size: var(--sim-text-md); font-weight: 700; line-height: 1.2; font-family: var(--sim-font);
  color: var(--sim-label); background: var(--sim-bg-cell); border: var(--sim-border);
  border-radius: var(--sim-radius-pill); padding: 1px var(--sim-space-2); }
/* The claim turns into the verdict chip when both routes have rolled: the one
   number the learner is asked to believe, seen to be reached two ways. The
   green border and fill carry the success; the text stays the label colour, so
   it reads in both themes. */
/* The claim turns into the verdict chip when both routes have rolled: the one
   number the learner is asked to believe, seen to be reached two ways. The
   green border and fill carry the success; the text keeps the label colour,
   because the light theme's success green is too light on a pale green fill. */
.tm-claim--done { color: var(--sim-label); font-weight: 800; font-size: var(--sim-text-lg);
  background: color-mix(in oklab, var(--sim-success) 16%, var(--sim-bg-surface));
  border-color: var(--sim-success);
  animation: tm-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1); }
/* The six chips span the board edge to edge, so the top band is filled and the
   chips sit at the edges instead of leaving half the row empty. */
.tm-chips { display: flex; flex-wrap: nowrap; justify-content: space-between; gap: var(--sim-space-2); }
.tm-chip { width: 58px; height: 58px; padding: 0; border-radius: var(--sim-radius-pill); border: 2.5px solid var(--c);
  background: var(--sim-bg-cell); color: var(--sim-label); font: 800 var(--sim-text-lg)/1 var(--sim-font);
  cursor: pointer; }
.tm-chip[aria-pressed="true"] { background: color-mix(in oklab, var(--c) 26%, var(--sim-bg-surface));
  color: var(--sim-label); box-shadow: 0 var(--sim-lift) 0 var(--c);
  animation: tm-pop 0.35s cubic-bezier(0.34, 1.56, 0.64, 1); }
.tm-routes { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--sim-space-3); }
.tm-route { gap: var(--sim-space-1); text-align: left; font: inherit; color: var(--sim-label); cursor: pointer; }
.tm-route--live { border-color: var(--sim-accent); box-shadow: 0 var(--sim-lift) 0 var(--sim-accent); }
.tm-route--done { border-color: var(--sim-success); background: color-mix(in oklab, var(--sim-success) 12%, var(--sim-bg-surface)); }
.tm-work { font: var(--sim-text-md)/1.35 var(--sim-font); color: var(--sim-label-muted); margin: 0; min-height: 1.35em; }
/* The kit sets a superscript at 0.68em; on a 16px working line that is 10.9px
   and unreadable on a phone, so the exponent is set at 0.9em (14.4px). */
.tm-work .sim-sup { font-size: 0.9em; }
/* The route's own number is the result of that route, so it is the biggest
   number on its card. */
.tm-tag { align-self: flex-start; font-size: var(--sim-text-xl); font-weight: 800; font-variant-numeric: tabular-nums; }
/* A route's number pops as it lands, so the result arrives with a little
   character instead of only changing. */
.tm-tag--pop { animation: tm-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1); }
.tm-hint { font: var(--sim-text-sm)/1.2 var(--sim-font); color: var(--sim-label-muted); }
.tm-hint--live { color: var(--sim-accent); animation: tm-pulse 1.4s ease-in-out infinite; }
@keyframes tm-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }
@keyframes tm-pop { 0% { transform: scale(0.82); } 100% { transform: scale(1); } }
.sim-dom-root--portrait .tm-routes { grid-template-columns: minmax(0, 1fr); }
/* Portrait: the six chips keep one row (six at 48px and a 6px gap fit the 380px
   column), so no chip is left alone on a second row. The claim chip sits under
   the reading, and the reading keeps one line. */
.sim-dom-root--portrait .tm-chips { flex-wrap: nowrap; justify-content: space-between; gap: 6px; }
.sim-dom-root--portrait .tm-chip { width: 48px; height: 48px; }
.sim-dom-root--portrait .tm-readings { flex-direction: column; align-items: flex-start; }
/* The narrow column leaves less room for the reading, so the counter card
   takes less padding in portrait. */
.sim-dom-root--portrait .tm-counter { padding: var(--sim-space-2); }
`;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

// withBeats (the count-keyed beat maps and the note line) under withClock (the
// roll's clock). The chain is written as one mixin over DomSimulation in the
// extends expression, because the check tools follow a single mixin argument
// to find the DOM base class (a nested chain reads as a canvas scene).
const withBeats = (Base) => withClock(kitBeats(Base));

export class TasteMixScene extends withBeats(DomSimulation) {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 660;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static NOTES = NOTES;
  static ARIA_LABEL =
    'Six round taste chips labelled A to F, a counter card that reads the size of the current mixture and how '
    + 'many mixtures of that size there are, and two route cards: add the sizes, and subsets minus one. Each '
    + 'route card rolls its own sum.';
  static CONTROLS = [];

  async setup() {
    await super.setup();
    this._lit = new Set();
    this._chips = [];
    this._routes = [];
    this._roll = null;
    this._celebrated = false;
    this.render({ css: CSS, rootClass: 'sl-backdrop' });
    this.root.appendChild(this._build());
    this.onStep(this.stepIndex ?? 0);
  }

  // ---- build (createElement only: the headless fake DOM cannot see inside an HTML mount) ----
  _build() {
    const root = el('div', 'tm-root');

    // The counter card: the size of the current mixture, how many mixtures of
    // that size there are, and the claim the prose opens with.
    const counter = el('div', 'sim-card tm-counter');
    counter.appendChild(el('h3', 'sim-title', 'the mixture counter'));
    const readings = el('div', 'tm-readings');
    this._read = el('span', 'tm-read');
    this._read.id = 'tm-counter';
    readings.appendChild(this._read);
    this._claim = el('span', 'tm-claim', CLAIM);
    readings.appendChild(this._claim);
    counter.appendChild(readings);

    // The six taste chips: letters and colours only.
    const chips = el('div', 'tm-chips');
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', 'the six tastes');
    CHIPS.forEach((name, i) => {
      const chip = el('button', 'tm-chip', name);
      chip.type = 'button';
      chip.dataset.chip = name;
      chip.style.setProperty('--c', `var(--sim-series-${i + 1})`);
      chip.setAttribute('aria-pressed', 'false');
      chip.setAttribute('aria-label', 'taste ' + name + ' - add it to the mixture or take it out');
      chip.addEventListener('click', () => this._toggle(name));
      this._chips.push(chip);
      chips.appendChild(chip);
    });
    root.appendChild(chips);
    root.appendChild(counter);   // the chips sit on top, the counter reads under them

    // The two route cards, side by side.
    const routes = el('div', 'tm-routes');
    ROUTES.forEach((r, i) => {
      const card = el('button', 'sim-card tm-route');
      card.type = 'button';
      card.dataset.route = r.id;
      card.setAttribute('aria-label', r.title + ' - roll its sum');
      card.appendChild(el('span', 'sim-title', r.title));
      // A masked route shows a quiet placeholder in its working line, so the
      // card reads as waiting for its turn rather than as a broken box.
      const work = el('p', 'tm-work', MASKED_WORK);
      work.id = 'tm-work-' + i;
      card.appendChild(work);
      const tag = el('span', 'sim-tag tm-tag', '?');
      tag.id = 'tm-route-' + i;
      card.appendChild(tag);
      const hint = el('span', 'tm-hint', 'tap to roll');
      card.appendChild(hint);
      card.addEventListener('click', () => this._rollRoute(i));
      this._routes.push({ card, work, tag, hint, r, done: false });
      routes.appendChild(card);
    });
    root.appendChild(routes);

    return root;
  }

  // ---- the chips -----------------------------------------------------------------------------
  _toggle(name) {
    if (this._lit.has(name)) this._lit.delete(name);
    else this._lit.add(name);
    this._paint();
  }

  _paint() {
    const k = this._lit.size;
    this._chips.forEach((chip, i) => {
      chip.setAttribute('aria-pressed', this._lit.has(CHIPS[i]) ? 'true' : 'false');
    });
    const n = MIXTURES[k];
    const text = k === 0
      ? '0 of 6 - no mixture yet'
      : k + ' of 6 - ' + n + (n === 1 ? ' mixture this size' : ' mixtures this size');
    // The reading is set in three pieces: the size and the dash stay together,
    // the count phrase never breaks, and the space between them is the only
    // place the line may break. A narrow column then wraps between the two
    // halves instead of leaving one word alone on a second line. The text of
    // the three pieces together is the whole reading.
    const cut = text.indexOf(' - ');
    this._read.textContent = '';
    this._read.appendChild(el('span', 'tm-read-head', text.slice(0, cut + 2)));
    this._read.appendChild(el('span', 'tm-read-gap', ' '));
    this._read.appendChild(el('span', 'tm-read-tail', text.slice(cut + 3)));
  }

  // ---- the route rolls -----------------------------------------------------------------------
  _rollRoute(i) {
    const c = this._routes[i];
    if (!c || c.done) return;
    this._endRoll();
    this._roll = { i, dur: c.r.id === 'subsets' ? SUBSET_LEN : ROLL };
    this.play(this._roll.dur);
  }

  /** Finish the running roll at its end value (a new tap, or a beat change). */
  _endRoll() {
    if (!this._roll) return;
    const c = this._routes[this._roll.i];
    this._roll = null;
    this._settle(c);
  }

  /** The card shows its final count and is done. */
  _settle(c) {
    c.tag.textContent = fmtNum(63);
    c.tag.classList.add('tm-tag--pop');
    c.done = true;
    c.card.classList.add('tm-route--done');
    c.card.classList.remove('tm-route--live');
    c.hint.hidden = true;
    if (c.r.id === 'sizes') c.work.textContent = TERMS.join(' + ') + ' = ' + fmtNum(63);
    else c.work.innerHTML = SUBSET_END;
    this._verdict();
  }

  /** Both routes rolled: the claim chip becomes the verdict - 63, reached two ways. */
  _verdict() {
    if (!this._claim) return;
    const both = this._routes.length > 1 && this._routes.every((c) => c.done);
    this._claim.textContent = both ? 'both routes: 63' : CLAIM;
    this._claim.classList.toggle('tm-claim--done', both);
    // The concept is found when the two routes agree, so that is where the
    // celebration goes: a one-shot confetti burst over the board. It never
    // ranks the routes - it celebrates the agreement.
    if (both && !this._celebrated) {
      this._celebrated = true;
      burst(this.root);
    }
  }

  animate(st, t) {
    const r = this._roll;
    if (!r) return;
    const c = this._routes[r.i];
    if (c.r.id === 'subsets') {
      // Every subset: 64. Then the empty mixture comes off: 63.
      if (t < SUBSET_HOLD) {
        c.work.innerHTML = SUBSET_WORK;
        c.tag.textContent = fmtNum(Math.round(countUp(0, 64, t, SUBSET_HOLD)));
      } else if (t < SUBSET_DROP) {
        c.work.innerHTML = SUBSET_WORK;
        c.tag.textContent = fmtNum(64);
      } else {
        c.work.innerHTML = SUBSET_END;
        c.tag.textContent = fmtNum(63);
      }
    } else {
      // The six size counts go in one at a time; the tag is the running total.
      const k = Math.min(TERMS.length - 1, Math.floor((t / r.dur) * TERMS.length));
      c.work.textContent = TERMS.slice(0, k + 1).join(' + ');
      c.tag.textContent = fmtNum(SUMS[k]);
    }
    if (t >= r.dur) {
      this._roll = null;
      this._settle(c);
    }
  }

  // ---- beats ---------------------------------------------------------------------------------
  onStep(step) {
    this._endRoll();                       // a roll does not survive into the next beat
    this._routes.forEach((c, i) => {
      const live = ROUTES[i].beat === step && !c.done;   // the route the prose asks now
      c.card.classList.toggle('tm-route--live', live);
      c.hint.hidden = !live;
      c.hint.classList.toggle('tm-hint--live', live);
      // A route that has not rolled yet shows the waiting placeholder in its
      // working line; the roll replaces it with the sum.
      if (!c.done) c.work.textContent = MASKED_WORK;
    });
    this._paint();
  }

  // ---- what a test can read -------------------------------------------------------------------
  testState() {
    return {
      stage: Number.isFinite(this.stepIndex) ? this.stepIndex : 0,
      picked: [...this._lit].sort().join(','),
      locked: this._routes.filter((c) => c.done).map((c) => c.r.id).join(','),
      size: this._lit.size,
      mixtures: MIXTURES[this._lit.size],
      reading: this._read.textContent,
      routes: this._routes.map((c) => c.tag.textContent).join('|'),
      numbers: this._routes.map((c) => (c.done ? 63 : 0)),
      busy: this.busy(),
    };
  }

  destroy() {
    this._lit = null;
    this._chips = null;
    this._routes = null;
    this._roll = null;
    this._claim = null;
    this._celebrated = null;
    super.destroy();
  }
}
