/**
 * TaskQueueScene - the L07 board about one queue of eight tasks and the three
 * questions that can be asked of it (every order, the first three in order, any
 * three side by side). Each question card has a count tag under it: the tag is
 * face down ("?") until the learner taps the card, and the count then rolls up
 * to its value like an odometer. The eight chips stand in their queue: they
 * never run, they are never reordered, and no card names a tool - the prose
 * does that.
 *
 * Base: withBeats (three beats, one question lit each) over withClock (the
 * frame clock that drives the count roll).
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { withClock } from 'simulations/base/kit/SimClock.js';
import { countUp } from 'simulations/base/kit/SimMorphSpec.js';
import { fmtNum } from 'simulations/base/kit/SimText.js';

const W = 760;
const H = 480;

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],   // the every-order question is lit
  [{ idx: 1, dwellMs: null }],   // the first-three question is lit
  [{ idx: 2, dwellMs: null }],   // the side-by-side question is lit
];

// The three questions and their counts. The counts are the slide's own
// numbers; the cards name the question in words and never a tool.
const QUESTIONS = [
  { id: 'all', q: 'every order?', count: 40320, note: 'all 8 tasks, order matters' },
  { id: 'first3', q: 'first 3 in order?', count: 336, note: '3 of the 8, order matters' },
  { id: 'side3', q: 'any 3 side by side?', count: 56, note: '3 of the 8, order does not matter' },
];

const NOTES = [
  'Only the counts are shown: the queue never runs, the chips are never reordered, and no card names a tool.',
  'The queue stands still; each question counts it a different way.',
  'Three questions, three counts; the scene does not say which is best.',
];

const ROLL = 1.4;   // seconds of the count roll
const CHIPS = 8;
const STEPS = 10;   // readable steps in one roll

const CSS = `
.tq-root { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: var(--sim-space-4); align-items: stretch; }
.tq-left { display: flex; flex-direction: column; justify-content: center; gap: var(--sim-space-3); min-width: 0; }
/* the server card is a poster: the machine stands above its own title */
.tq-server { gap: var(--sim-space-2); align-items: center; text-align: center; }
.tq-server-head { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-2); }
/* the server machine: a rack with a friendly screen face and one hand at its side */
.tq-figure { display: flex; align-items: flex-end; gap: 0.1em; flex: none; font-size: 46px; }
.tq-bot { display: flex; flex-direction: column; gap: 0.26em; width: 2.4em; padding: 0.3em 0.28em 0.32em;
  border: var(--sim-border); border-radius: 0.42em; background: var(--sim-bg-cell); }
.tq-screen { display: flex; flex-direction: column; align-items: center; gap: 0.16em; padding-top: 0.4em;
  height: 1.8em; border: var(--sim-border); border-radius: 0.28em; background: var(--sim-bg-deep); }
.tq-eyes { display: flex; justify-content: space-around; width: 100%; }
.tq-eye { width: 0.36em; height: 0.36em; border-radius: 50%; background: var(--sim-accent); }
.tq-mouth { width: 0.8em; height: 0.42em; border-bottom: 0.14em solid var(--sim-accent);
  border-radius: 0 0 0.5em 0.5em; }
.tq-bay { height: 0.26em; border-radius: 0.13em; background: var(--sim-border); opacity: 0.5; }
/* the arm at its side: a short upper arm and a mitten hand (the nub is its thumb) */
.tq-arm { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; width: 0.9em;
  transform: rotate(8deg); transform-origin: 50% 12%; }
.tq-arm-stem { width: 0.3em; height: 0.72em; border-radius: 0.15em; background: var(--sim-accent); }
.tq-hand { width: 0.72em; height: 0.58em; margin-top: -0.06em; border-radius: 0.2em 0.2em 0.3em 0.3em;
  background: var(--sim-accent); box-shadow: 0.16em 0.1em 0 -0.05em var(--sim-accent); }
.tq-titles { min-width: 0; text-align: center; }
.tq-sub { margin: 0; font: var(--sim-text-sm)/1.35 var(--sim-font); color: var(--sim-label-muted); }
.tq-caption { font: var(--sim-text-sm)/1.2 var(--sim-font); color: var(--sim-label-muted); }
.tq-track { padding-top: 0.35em; }
/* the track the chips stand on, and the chips themselves */
.tq-rail { display: flex; flex-wrap: wrap; align-items: flex-end; gap: var(--sim-space-1);
  border-bottom: 4px solid var(--sim-label-muted); }
.tq-chip { font: 700 15px/1 var(--sim-font); padding: 6px 9px; border: var(--sim-border);
  border-radius: var(--sim-radius-sm); background: var(--sim-bg-cell); color: var(--sim-label); }
.tq-chip--front { border-color: var(--sim-accent); color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 20%, var(--sim-bg-cell)); }
.tq-questions { display: flex; flex-direction: column; gap: var(--sim-space-3); min-width: 0; }
.tq-qrow { display: flex; flex-direction: column; align-items: flex-start; gap: var(--sim-space-1); }
.tq-card { display: flex; flex-direction: column; align-items: flex-start; gap: var(--sim-space-1);
  width: 100%; padding: var(--sim-space-2) var(--sim-space-3); border: var(--sim-border);
  border-radius: var(--sim-radius-md); background: var(--sim-bg-surface); color: var(--sim-label);
  font: inherit; text-align: left; cursor: pointer; }
.tq-card--live { border-color: var(--sim-accent); box-shadow: 0 var(--sim-lift) 0 var(--sim-accent); }
.tq-card--done { border-color: var(--sim-good); background: color-mix(in oklab, var(--sim-good) 12%, var(--sim-bg-surface)); }
.tq-q { font: 700 var(--sim-text-md)/1.3 var(--sim-font); }
.tq-note { font: var(--sim-text-sm)/1.3 var(--sim-font); color: var(--sim-label-muted); }
.tq-count { min-width: 74px; text-align: center; font-size: var(--sim-text-xl); font-weight: 800;
  font-variant-numeric: tabular-nums; padding: var(--sim-space-1) var(--sim-space-3); }
.tq-count--empty { color: var(--sim-label-muted); }
.tq-count--set { border-color: var(--sim-good); background: color-mix(in oklab, var(--sim-good) 18%, var(--sim-bg-deep)); }
.tq-count--pop { transform-origin: left center; animation: tq-pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1); }
@keyframes tq-pop { 0% { transform: scale(0.7); } 55% { transform: scale(1.1); } 100% { transform: scale(1); } }
.tq-hint { font: var(--sim-text-sm)/1.2 var(--sim-font); color: var(--sim-label-muted); }
.tq-hint--live { color: var(--sim-accent); font-weight: 700; animation: tq-pulse 1.4s ease-in-out infinite; }
.tq-hint--done { color: var(--sim-good); font-weight: 700; }
@keyframes tq-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }
.sim-dom-root--portrait .tq-root { grid-template-columns: minmax(0, 1fr); }
.sim-dom-root--portrait .tq-figure { font-size: 26px; }
`;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

/** A count that climbs in `steps` readable jumps and lands exactly on `to`. */
function stepped(from, to, p, steps) {
  const k = Math.min(steps, Math.max(0, Math.round(p * steps)));
  return from + Math.round(((to - from) * k) / steps);
}

// withBeats (the beat map and the note line) under withClock (the count roll's clock).
// The chain is written out in the extends expression so the layout checker can
// still read the DOM base class.
class BeatsBase extends withBeats(DomSimulation) {}

export class TaskQueueScene extends withClock(BeatsBase) {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 850;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static NOTES = NOTES;
  static ARIA_LABEL =
    'One server with a queue of eight task chips, beside three question cards: every order, the first three in '
    + 'order, and any three side by side. Tapping a question card posts its count in the tag under the card.';
  static CONTROLS = [];

  async setup() {
    await super.setup();
    this._cards = [];
    this._roll = null;
    this.render({ css: CSS });
    this.root.appendChild(this._build());
    this.onStep(this.stepIndex ?? 0);
  }

  // ---- build (createElement only: the headless fake DOM cannot see inside an HTML mount) ----
  _build() {
    const root = el('div', 'tq-root');

    const left = el('div', 'tq-left');
    const server = el('div', 'sim-card tq-server');
    const head = el('div', 'tq-server-head');
    const figure = el('span', 'tq-figure');
    figure.setAttribute('aria-hidden', 'true');
    const bot = el('span', 'tq-bot');
    const screen = el('span', 'tq-screen');
    const eyes = el('span', 'tq-eyes');
    eyes.appendChild(el('i', 'tq-eye'));
    eyes.appendChild(el('i', 'tq-eye'));
    screen.appendChild(eyes);
    screen.appendChild(el('i', 'tq-mouth'));
    bot.appendChild(screen);
    bot.appendChild(el('i', 'tq-bay'));
    bot.appendChild(el('i', 'tq-bay'));
    const arm = el('span', 'tq-arm');
    arm.appendChild(el('i', 'tq-arm-stem'));
    arm.appendChild(el('i', 'tq-hand'));
    figure.appendChild(bot);
    figure.appendChild(arm);
    head.appendChild(figure);
    const titles = el('div', 'tq-titles');
    titles.appendChild(el('h3', 'sim-title', '1 server - 8 tasks'));
    titles.appendChild(el('p', 'tq-sub', '8 different tasks in one queue'));
    head.appendChild(titles);
    server.appendChild(head);
    left.appendChild(server);
    left.appendChild(el('span', 'tq-caption', 'the queue - T1 at the front, T8 at the end'));
    const track = el('div', 'tq-track');
    const rail = el('div', 'tq-rail');
    rail.setAttribute('aria-label', 'the queue of eight tasks');
    for (let i = 0; i < CHIPS; i++) {
      rail.appendChild(el('span', i === 0 ? 'tq-chip tq-chip--front' : 'tq-chip', 'T' + (i + 1)));
    }
    track.appendChild(rail);
    left.appendChild(track);
    root.appendChild(left);

    const questions = el('div', 'tq-questions');
    QUESTIONS.forEach((qd, i) => {
      const row = el('div', 'tq-qrow');
      const card = el('button', 'tq-card');
      card.type = 'button';
      card.dataset.q = qd.id;
      card.setAttribute('aria-label', qd.q + ' - count the ways');
      card.appendChild(el('span', 'tq-q', qd.q));
      card.appendChild(el('span', 'tq-note', qd.note));
      const hint = el('span', 'tq-hint', 'not yet asked');
      card.appendChild(hint);
      card.addEventListener('click', () => this._post(i));
      const count = el('span', 'sim-tag tq-count tq-count--empty', '?');
      count.id = 'tq-count-' + i;
      row.appendChild(card);
      row.appendChild(count);
      this._cards.push({ card, count, hint, q: qd, posted: false });
      questions.appendChild(row);
    });
    root.appendChild(questions);

    return root;
  }

  // ---- the count roll -----------------------------------------------------------------------
  /** Post the count of card i: the tag rolls up from 0 to the value. */
  _post(i) {
    const c = this._cards[i];
    if (!c || c.posted || !c.live) return;   // only the live card takes a tap
    this._endRoll();                       // a roll already running lands at once
    c.count.textContent = '0';
    c.count.classList.remove('tq-count--empty');
    c.count.classList.add('tq-count--set');
    this._roll = { i, to: c.q.count, dur: ROLL };
    this.play(ROLL);
  }

  /** Finish the running roll at its end value (a new tap, or a beat change). */
  _endRoll() {
    if (!this._roll) return;
    const c = this._cards[this._roll.i];
    this._roll = null;
    this._settle(c);
  }

  /** The card shows its final count and is done. */
  _settle(c) {
    c.count.textContent = fmtNum(c.q.count);
    c.count.classList.remove('tq-count--empty');
    c.count.classList.add('tq-count--set', 'tq-count--pop');
    c.posted = true;
    c.live = false;
    c.card.classList.add('tq-card--done');
    c.card.classList.remove('tq-card--live');
    c.hint.textContent = 'counted';
    c.hint.classList.remove('tq-hint--live');
    c.hint.classList.add('tq-hint--done');
  }

  animate(st, t) {
    const r = this._roll;
    if (!r) return;
    const c = this._cards[r.i];
    if (t >= r.dur) {
      this._roll = null;
      this._settle(c);
      return;
    }
    // An odometer: the number climbs in a few readable steps and lands exactly.
    const p = countUp(0, 1, t, r.dur, (x) => x);
    c.count.textContent = fmtNum(stepped(0, r.to, p, STEPS));
  }

  // ---- beats ---------------------------------------------------------------------------------
  onStep(step, beat) {
    const s = Number.isFinite(beat) ? beat : step;
    this._endRoll();                       // a roll does not survive into the next beat
    this._cards.forEach((c, i) => {
      if (c.posted) { c.live = false; return; }
      const live = i === s;                // this is the question the prose asks now
      c.live = live;
      c.card.classList.toggle('tq-card--live', live);
      c.card.setAttribute('aria-disabled', live ? 'false' : 'true');
      c.hint.classList.toggle('tq-hint--live', live);
      c.hint.classList.remove('tq-hint--done');
      c.hint.textContent = live ? 'tap to count' : 'not yet asked';
    });
  }

  // ---- what a test can read -------------------------------------------------------------------
  testState() {
    return {
      stage: Number.isFinite(this.stepIndex) ? this.stepIndex : 0,
      counts: this._cards.map((c) => (c.posted ? c.q.count : '')).join(','),
      tags: this._cards.map((c) => c.count.textContent).join('|'),
      numbers: this._cards.map((c) => (c.posted ? c.q.count : 0)),
      posted: this._cards.filter((c) => c.posted).length,
      cards: this._cards.length,
      busy: this.busy(),
    };
  }

  destroy() {
    this._cards = null;
    this._roll = null;
    super.destroy();
  }
}
